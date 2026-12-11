// src/http.js
// Klien HTTP untuk backend HRIS: simpan token, refresh otomatis, device id.
// Butuh: npx expo install expo-secure-store
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { BASE_URL } from './config';

const K_ACCESS = 'hris.access';
const K_REFRESH = 'hris.refresh';
const K_DEVICE = 'hris.deviceId';
const TIMEOUT_MS = 25000; // server gratis / serverless bisa lambat saat cold start

let accessToken = null;
let refreshToken = null;
let deviceId = null;
let loaded = false;
let refreshing = null; // satu proses refresh saja pada satu waktu
let onExpired = null;

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message || 'Terjadi kesalahan');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

async function load() {
  if (loaded) return;
  try {
    accessToken = await SecureStore.getItemAsync(K_ACCESS);
    refreshToken = await SecureStore.getItemAsync(K_REFRESH);
  } catch {
    accessToken = null;
    refreshToken = null;
  }
  deviceId = await AsyncStorage.getItem(K_DEVICE);
  if (!deviceId) {
    deviceId = uuid();
    await AsyncStorage.setItem(K_DEVICE, deviceId);
  }
  loaded = true;
}

export async function getDevice() {
  await load();
  return { id: deviceId, platform: Platform.OS };
}

export async function hasSession() {
  await load();
  return !!refreshToken;
}

// Dipakai store.js: init() sekali saat app dibuka, lalu hasToken() boleh dipanggil sinkron
export async function init() {
  await load();
}
export const hasToken = () => !!refreshToken;

export async function setTokens(access, refresh) {
  await load();
  accessToken = access;
  refreshToken = refresh;
  await SecureStore.setItemAsync(K_ACCESS, access);
  await SecureStore.setItemAsync(K_REFRESH, refresh);
}

export async function clearTokens() {
  accessToken = null;
  refreshToken = null;
  try {
    await SecureStore.deleteItemAsync(K_ACCESS);
    await SecureStore.deleteItemAsync(K_REFRESH);
  } catch {}
}

// Dipanggil saat sesi benar-benar tidak valid lagi (arahkan user ke layar login)
export const onSessionExpired = (fn) => {
  onExpired = fn;
};

async function send(path, { method = 'GET', body, form, query, auth = true, headers = {} } = {}) {
  await load();
  let url = `${BASE_URL}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      headers: {
        ...(form ? {} : { 'Content-Type': 'application/json' }), // FormData: biarkan RN mengisi boundary
        Accept: 'application/json',
        ...(auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: form !== undefined ? form : body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    return { res, data };
  } catch (e) {
    if (e && e.name === 'AbortError') {
      console.warn(`[http] ${method} ${path} timeout`);
      throw new ApiError(0, 'TIMEOUT', 'Koneksi timeout. Coba lagi.');
    }
    console.warn(`[http] ${method} ${path} gagal:`, e && e.message ? e.message : e);
    throw new ApiError(0, 'NETWORK', 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
  } finally {
    clearTimeout(timer);
  }
}

// Penting: backend mendeteksi refresh token yang dipakai ulang dan mencabut semua sesi.
// Karena itu refresh dijaga agar hanya berjalan satu kali pada satu waktu.
function refreshSession() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const { res, data } = await send('/auth/refresh', {
        method: 'POST',
        auth: false,
        body: { refresh_token: refreshToken, device_id: deviceId },
      });
      if (res.ok && data && data.access_token) {
        await setTokens(data.access_token, data.refresh_token);
        return true;
      }
      if ([401, 403, 422].includes(res.status)) {
        await clearTokens();
        if (onExpired) onExpired();
      }
      return false;
    } catch {
      return false; // masalah jaringan: jangan paksa logout
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

function toError(status, data) {
  const e = (data && typeof data === 'object' && (data.error || data)) || {};
  const err = new ApiError(status, e.code, e.message || `Error ${status}`, e.fields || e.details);
  // Info tambahan dari server, misalnya saat absen di luar radius:
  // details = { distance_m, radius_m }, alternatives = ['wfh', 'business_trip']
  if (e.details) err.details = e.details;
  if (Array.isArray(e.alternatives)) err.alternatives = e.alternatives;
  return err;
}

async function requestInner(path, opts = {}) {
  let first;
  try {
    first = await send(path, opts);
  } catch (e) {
    // GET aman diulang: cold start / koneksi terputus sesaat sering sembuh di percobaan kedua
    if ((opts.method || 'GET') === 'GET' && e && e.code === 'NETWORK') {
      await new Promise((r) => setTimeout(r, 700));
      first = await send(path, opts);
    } else {
      throw e;
    }
  }
  let { res, data } = first;
  if (res.status === 401 && opts.auth !== false && refreshToken) {
    if (await refreshSession()) {
      const again = await send(path, opts);
      res = again.res;
      data = again.data;
    }
  }
  if (!res.ok) throw toError(res.status, data);
  return data;
}

// Pembungkus: menempelkan rute ke galat (untuk ringkasGalat) dan mencatat respons gagal di log Metro
export async function request(path, opts = {}) {
  try {
    return await requestInner(path, opts);
  } catch (e) {
    if (e && typeof e === 'object') {
      if (!e.path) { e.path = path; e.method = opts.method || 'GET'; }
      if (e.status) console.warn(`[http] ${e.method} ${path} -> ${e.status} ${e.code || ''} ${e.message}`);
    }
    throw e;
  }
}

// Ringkasan galat untuk dicatat/ditampilkan: "GET /requests · HTTP 500 · pesan"
export function ringkasGalat(e) {
  if (!e) return 'Galat tidak diketahui';
  const rute = e.path ? `${e.method || 'GET'} ${e.path}` : '';
  const kode = e.status ? `HTTP ${e.status}` : e.code || '';
  return [rute, kode, e.message].filter(Boolean).join(' · ');
}