import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, masterKosong, dataSayaKosong, hrKosong } from './api';
import { ringkasGalat } from './http';

const Ctx = createContext(null);
const SK = 'hris.session.v1';
export const useApp = () => useContext(Ctx);

// Kamera/galeri membuat app sempat "background" di Android; jangan kunci PIN saat itu.
let bypass = false;
export async function tanpaKunci(fn) {
  bypass = true;
  try { return await fn(); } finally { setTimeout(() => { bypass = false; }, 1500); }
}

const awal = () => ({ ready: false, user: null, pin: null, unlocked: false, master: masterKosong(), data: null, hr: null, notifs: [], error: null });

export function AppProvider({ children }) {
  const [s, setS] = useState(awal);
  const ref = useRef(s); ref.current = s;
  const patch = useCallback((p) => setS((x) => ({ ...x, ...p })), []);

  // Muat ulang semua data dari backend. Bila gagal: layar tetap tampil (kosong) dan `error` berisi penyebab aslinya.
  const refresh = useCallback(async (u) => {
    u = u || ref.current.user; if (!u) return;
    try {
      const [master, data, hr, notifs] = await Promise.all([
        api.master(), api.myData(), u.role === 'hr' ? api.hrData() : Promise.resolve(null), api.notifs(),
      ]);
      // Request opsional yang gagal tidak membatalkan refresh, tapi penyebabnya tetap ditampilkan
      const masalah = [...new Set([...(data.masalah || []), ...(master.galat ? [master.galat] : [])])];
      if (masalah.length) console.warn('[HRIS] sebagian data gagal dimuat:\n' + masalah.join('\n'));
      patch({
        master, data, hr, notifs,
        error: masalah.length ? `Sebagian data gagal dimuat: ${masalah.join(' | ')}` : null,
      });
    } catch (e) {
      const pesan = ringkasGalat(e);
      console.warn('[HRIS] refresh gagal:', pesan);
      patch({
        error: pesan,
        data: ref.current.data || dataSayaKosong(),
        hr: ref.current.hr || (u.role === 'hr' ? hrKosong() : null),
      });
      throw e;
    }
  }, [patch]);

  useEffect(() => {
    api.onUnauthorized(() => patch({ ...awal(), ready: true })); // sesi habis di server → kembali ke login
    (async () => {
      await api.init();
      let ses = {};
      try { const raw = await AsyncStorage.getItem(SK); ses = raw ? JSON.parse(raw) : {}; } catch (e) { ses = {}; }
      const masuk = !!(ses.user && api.hasToken()); // tanpa token = harus login ulang
      patch({ user: masuk ? ses.user : null, pin: masuk ? ses.pin || null : null, ready: true, unlocked: false });
      if (masuk) refresh(ses.user).catch(() => {});
    })();
  }, [patch, refresh]);

  useEffect(() => { // simpan sesi: login hanya sekali, selanjutnya cukup PIN
    if (s.ready) AsyncStorage.setItem(SK, JSON.stringify({ user: s.user, pin: s.pin }));
  }, [s.ready, s.user, s.pin]);

  // Jalankan aksi ke backend, lalu segarkan data. Kegagalan menyegarkan tidak membatalkan aksi yang sudah sukses.
  const run = (fn) => async (...a) => { const r = await fn(...a); try { await refresh(); } catch (e) { /* error sudah tercatat di state */ } return r; };
  const v = {
    ...s,
    unread: s.notifs.filter((n) => !n.read).length,
    refresh,
    login: async (email, pw) => {
      const u = await api.login(email, pw);
      patch({ user: u, pin: null, unlocked: false, error: null });
      try { await refresh(u); } catch (e) { /* login tetap berhasil; error tampil di Beranda */ }
    },
    setPin: (pin) => patch({ pin, unlocked: true }),
    unlock: () => patch({ unlocked: true }),
    lock: () => { if (!bypass && ref.current.pin) patch({ unlocked: false }); },
    logout: () => { api.logout(); patch({ ...awal(), ready: true }); },
    updateProfile: async (p) => {
      const u = await api.updateProfile(p);
      patch({ user: { ...ref.current.user, ...p, ...(u || {}) } });
    },
    clockIn: run((info) => api.clockIn(info)),
    clockOut: run(() => api.clockOut()),
    submit: run((payload) => api.submitRequest(payload)),
    cancel: run((id) => api.cancelRequest(id)),
    decide: run((id, ok, note) => api.decide(id, ok, note)),
    readNotif: run((id) => api.readNotif(id)),
    readAllNotif: run(() => api.readAllNotif()),
    saveMaster: run((p) => api.saveMaster(p)),
    addEmployee: run((e) => api.addEmployee(e)),
    updateEmployee: run((id, p) => api.updateEmployee(id, p)),
    saveShift: run((sh) => api.saveShift(sh)),
    deleteShift: run((id) => api.deleteShift(id)),
    deleteEmployee: run((id) => api.deleteEmployee(id)),
    addDokumen: run((id, doc) => api.addDokumen(id, doc)),
    deleteDokumen: run((id, docId) => api.deleteDokumen(id, docId)),
    setAktif: run((id, aktif) => api.setAktif(id, aktif)),
    kirimUlangPassword: run((id) => api.kirimUlangPassword(id)),
    forgotPassword: (email) => api.forgotPassword(email),
    changePassword: async (lama, baru) => {
      const u = await api.changePassword(lama, baru);
      patch({ user: { ...ref.current.user, ...u, mustChangePassword: false } }); // navigasi lanjut ke buat PIN
    },
  };
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}