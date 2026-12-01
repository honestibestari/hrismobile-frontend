import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';

const Ctx = createContext(null);
const SK = 'hris.session.v1';
export const useApp = () => useContext(Ctx);

// Kamera/galeri membuat app sempat "background" di Android; jangan kunci PIN saat itu.
let bypass = false;
export async function tanpaKunci(fn) {
  bypass = true;
  try { return await fn(); } finally { setTimeout(() => { bypass = false; }, 1500); }
}

export function AppProvider({ children }) {
  const [s, setS] = useState({ ready: false, user: null, pin: null, unlocked: false, master: null, data: null, hr: null, notifs: [] });
  const ref = useRef(s); ref.current = s;
  const patch = useCallback((p) => setS((x) => ({ ...x, ...p })), []);

  const refresh = useCallback(async (u) => {
    u = u || ref.current.user; if (!u) return;
    const master = await api.master();
    const data = await api.myData(u.id);
    const hr = u.role === 'hr' ? await api.hrData() : null;
    const notifs = await api.notifs(u);
    patch({ master, data, hr, notifs });
  }, [patch]);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(SK); const ses = raw ? JSON.parse(raw) : {};
      patch({ user: ses.user || null, pin: ses.pin || null, master: await api.master(), ready: true, unlocked: false });
      if (ses.user) refresh(ses.user);
    })();
  }, [patch, refresh]);

  useEffect(() => { // simpan sesi: login hanya sekali, selanjutnya cukup PIN
    if (s.ready) AsyncStorage.setItem(SK, JSON.stringify({ user: s.user, pin: s.pin }));
  }, [s.ready, s.user, s.pin]);

  const run = (fn) => async (...a) => { const r = await fn(...a); await refresh(); return r; };
  const v = {
    ...s,
    unread: s.notifs.filter((n) => !n.read).length,
    refresh,
    login: async (email, pw) => { const u = await api.login(email, pw); patch({ user: u, pin: null, unlocked: false }); await refresh(u); },
    setPin: (pin) => patch({ pin, unlocked: true }),
    unlock: () => patch({ unlocked: true }),
    lock: () => { if (!bypass && ref.current.pin) patch({ unlocked: false }); },
    logout: () => patch({ user: null, pin: null, unlocked: false, data: null, hr: null, notifs: [] }),
    updateProfile: (p) => patch({ user: { ...ref.current.user, ...p } }),
    clockIn: run((info) => api.clockIn(ref.current.user.id, info)),
    clockOut: run(() => api.clockOut(ref.current.user.id)),
    submit: run((payload) => api.submitRequest(ref.current.user, payload)),
    cancel: run((id) => api.cancelRequest(id)),
    decide: run((id, ok, note) => api.decide(id, ok, note, ref.current.user.nama)),
    readNotif: run((id) => api.readNotif(id)),
    readAllNotif: run(() => api.readAllNotif(ref.current.user)),
    saveMaster: run((p) => api.saveMaster(p)),
    addEmployee: run((e) => api.addEmployee(e)),
    updateEmployee: run((id, p) => api.updateEmployee(id, p)),
    saveShift: run((s) => api.saveShift(s)),
    deleteShift: run((id) => api.deleteShift(id)),
    deleteEmployee: run((id) => api.deleteEmployee(id)),
    addDokumen: run((id, doc) => api.addDokumen(id, doc)),
    deleteDokumen: run((id, docId) => api.deleteDokumen(id, docId)),
    ubahPassword: async (lama, baru) => { await api.changePassword(ref.current.user.id, lama, baru); patch({ user: { ...ref.current.user, wajibGantiPassword: false } }); },
    setAktif: run((id, aktif) => api.setAktif(id, aktif)),
    kirimUlangPassword: run((id) => api.kirimUlangPassword(id)),
    forgotPassword: (email) => api.forgotPassword(email),
    changePassword: async (lama, baru) => {
      const u = await api.changePassword(ref.current.user.id, lama, baru);
      patch({ user: { ...ref.current.user, ...u } }); // mustChangePassword jadi false -> navigasi lanjut ke buat PIN
    },
  };
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
