// ---------------------------------------------------------------------------
// LAPISAN API (HTTP) — tanpa data contoh.
// Semua layar membaca data lewat fungsi di sini. Tidak ada seed/mock: jika backend
// belum menjawab, layar menampilkan keadaan kosong.
//
// Kontrak lengkap endpoint (request & bentuk response) ada di API_CONTRACT.md.
// Aturan umum:
//   - Auth: header  Authorization: Bearer <token>  (token dari POST /auth/login)
//   - Body/response JSON polos (tanpa pembungkus {data: ...})
//   - Error: status HTTP 4xx/5xx + body { "message": "pesan untuk pengguna" }
//   - 401 pada endpoint ber-token = sesi habis → aplikasi otomatis logout
// ---------------------------------------------------------------------------
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, TIMEOUT_MS } from './config';

const TOKEN_KEY = 'hris.token.v1';
let token = null;
let saatSesiHabis = null;

const setToken = async (t) => {
  token = t || null;
  try { if (token) await AsyncStorage.setItem(TOKEN_KEY, token); else await AsyncStorage.removeItem(TOKEN_KEY); } catch (e) { /* abaikan */ }
};

/* ---------- Bentuk data kosong (dipakai sebagai nilai awal & pengaman) ---------- */
export const masterKosong = () => ({
  perusahaan: '',
  lokasi: [],                                   // [{ id, nama, lat, lng, radius, maxAkurasi }]
  shifts: [],                                   // [{ id, nama, mulai:'HH:MM', selesai:'HH:MM', warna? }]
  jadwalMingguan: [null, null, null, null, null, null, null], // indeks = getDay() (0=Minggu), isi = id shift / null
  hariLibur: [],                                // ['YYYY-MM-DD']
  aturanLembur: { minMenit: 0 },
  aturanAbsen: { wajibSelfie: false, tolakLokasiPalsu: false, toleransiMenit: 0 },
  approvalLevels: [],                           // mis. ['Atasan 1','Atasan 2','HRD']
  kuotaCuti: { total: 0 },
  kebijakan: [],
  kontakHR: { email: '', telepon: '', jam: '' },
  jenisPengajuan: [],
});
export const dataSayaKosong = () => ({
  pendingSync: 0, today: null, history: [], requests: [], dokumen: [], slip: [], kuota: { total: 0, sisa: 0 },
});
export const hrKosong = () => ({
  employees: [], attendance: [], requests: [],
  summary: { hadir: 0, terlambat: 0, belumAbsen: 0, luarRadius: 0, menunggu: 0 },
});

/* ---------- Normalisasi: layar tidak boleh crash bila backend mengirim field kosong/hilang ---------- */
const arr = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (v && typeof v === 'object' ? v : {});
const normReq = (r) => ({ ...r, data: obj(r.data), steps: arr(r.steps) });

const normMaster = (m) => {
  const k = masterKosong(); m = obj(m);
  return {
    ...k, ...m,
    perusahaan: m.perusahaan || '',
    lokasi: arr(m.lokasi), shifts: arr(m.shifts), hariLibur: arr(m.hariLibur),
    jadwalMingguan: Array.from({ length: 7 }, (_, i) => arr(m.jadwalMingguan)[i] ?? null),
    aturanLembur: { ...k.aturanLembur, ...obj(m.aturanLembur) },
    aturanAbsen: { ...k.aturanAbsen, ...obj(m.aturanAbsen) },
    kuotaCuti: { ...k.kuotaCuti, ...obj(m.kuotaCuti) },
    kontakHR: { ...k.kontakHR, ...obj(m.kontakHR) },
    approvalLevels: arr(m.approvalLevels), kebijakan: arr(m.kebijakan),
    jenisPengajuan: arr(m.jenisPengajuan).map((j) => ({ ...j, desk: j.desk || '', fields: arr(j.fields) })),
  };
};
const normSaya = (d) => {
  d = obj(d); const k = obj(d.kuota);
  return {
    pendingSync: d.pendingSync || 0, today: d.today || null,
    history: arr(d.history), requests: arr(d.requests).map(normReq),
    dokumen: arr(d.dokumen), slip: arr(d.slip),
    kuota: { total: k.total || 0, sisa: k.sisa || 0 },
  };
};
const normHr = (d) => {
  d = obj(d); const k = hrKosong();
  return {
    employees: arr(d.employees).map((e) => ({ ...e, dokumen: arr(e.dokumen) })),
    attendance: arr(d.attendance), requests: arr(d.requests).map(normReq),
    summary: { ...k.summary, ...obj(d.summary) },
  };
};

/* ---------- HTTP ---------- */
async function request(method, path, { body, form, auth = true, expire401 = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form; // jangan isi Content-Type: React Native menambahkan boundary sendiri
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(API_URL + path, { method, headers, body: payload, signal: ctl.signal });
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  } finally { clearTimeout(timer); }

  let json = null;
  try { json = await res.json(); } catch (e) { /* 204 atau bukan JSON */ }
  if (!res.ok) {
    if (res.status === 401 && auth && token && expire401) { await setToken(null); if (saatSesiHabis) saatSesiHabis(); }
    throw new Error((json && (json.message || json.error)) || `Permintaan gagal (${res.status}).`);
  }
  return json;
}

const mimeDari = (uri = '') => (/\.png$/i.test(uri) ? 'image/png' : /\.pdf$/i.test(uri) ? 'application/pdf' : 'image/jpeg');
const namaDari = (uri = '', cadangan = 'berkas') => uri.split('?')[0].split('/').pop() || cadangan;
const berkas = (uri, name, type) => ({ uri, name: name || namaDari(uri), type: type || mimeDari(uri) }); // bentuk file untuk FormData RN
const lokal = (v) => typeof v === 'string' && v !== '' && !/^https?:\/\//i.test(v); // true = file di perangkat (perlu diunggah)

export const api = {
  /* ---------- Sesi ---------- */
  async init() { // panggil sekali saat aplikasi dibuka
    try { token = await AsyncStorage.getItem(TOKEN_KEY); AsyncStorage.removeItem('hris.db.v5'); } catch (e) { token = null; } // v5 = database contoh lama
  },
  hasToken: () => !!token,
  onUnauthorized(fn) { saatSesiHabis = fn; },

  async login(email, password) {
    const r = await request('POST', '/auth/login', { body: { email: String(email).trim(), password }, auth: false });
    if (!r || !r.token || !r.user) throw new Error('Respons server tidak valid.');
    await setToken(r.token);
    return r.user;
  },
  async logout() { // best-effort: token dibuang lebih dulu supaya login ulang tidak terganggu
    const t = token; await setToken(null);
    if (!t) return;
    try { await fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${t}` } }); } catch (e) { /* abaikan */ }
  },
  forgotPassword: (email) => request('POST', '/auth/forgot-password', { body: { email: String(email).trim() }, auth: false }),
  async changePassword(passwordLama, passwordBaru) {
    // 400/422 bila password lama salah (JANGAN 401, supaya tidak dianggap sesi habis)
    const r = await request('POST', '/auth/change-password', { body: { passwordLama, passwordBaru }, expire401: false });
    if (r && r.token) await setToken(r.token); // opsional: token baru bila sesi lain dicabut
    return (r && r.user) || {};
  },

  /* ---------- Master & pengaturan ---------- */
  async master() { return normMaster(await request('GET', '/master')); },
  saveMaster: (patch) => request('PUT', '/master', { body: patch }),

  /* ---------- Data karyawan yang sedang login ---------- */
  async myData() { return normSaya(await request('GET', '/me/data')); },
  async updateProfile(p) { // foto lokal (uri) → multipart; selain itu JSON. Mengembalikan objek user terbaru.
    const { foto, ...rest } = p;
    if (lokal(foto)) {
      const f = new FormData();
      Object.keys(rest).forEach((k) => f.append(k, String(rest[k])));
      f.append('foto', berkas(foto, 'foto.jpg'));
      return request('PATCH', '/me', { form: f });
    }
    return request('PATCH', '/me', { body: foto === null ? { ...rest, foto: null } : rest });
  },
  slipDetail: (periode) => request('GET', `/me/slip/${encodeURIComponent(periode)}`), // lihat API_CONTRACT.md

  /* ---------- Absensi ---------- */
  clockIn(info) {
    const f = new FormData();
    ['lat', 'lng', 'jarak', 'acc'].forEach((k) => { if (info[k] != null) f.append(k, String(info[k])); });
    if (info.foto) f.append('foto', berkas(info.foto, 'selfie.jpg', 'image/jpeg'));
    return request('POST', '/attendance/clock-in', { form: f });
  },
  clockOut: () => request('POST', '/attendance/clock-out', { body: {} }),

  /* ---------- Pengajuan ---------- */
  submitRequest({ jenisId, data = {} }) {
    const { lampiran, ...rest } = data;
    if (lokal(lampiran)) {
      const f = new FormData();
      f.append('jenisId', jenisId); f.append('data', JSON.stringify(rest)); f.append('lampiran', berkas(lampiran));
      return request('POST', '/requests', { form: f });
    }
    return request('POST', '/requests', { body: { jenisId, data: rest } });
  },
  cancelRequest: (id) => request('POST', `/requests/${encodeURIComponent(id)}/cancel`, { body: {} }),
  decide: (id, approve, note) => request('POST', `/requests/${encodeURIComponent(id)}/decision`, { body: { approve: !!approve, note: note || '' } }),

  /* ---------- Notifikasi ---------- */
  async notifs() { return arr(await request('GET', '/notifications')); },
  readNotif: (id) => request('POST', `/notifications/${encodeURIComponent(id)}/read`, { body: {} }),
  readAllNotif: () => request('POST', '/notifications/read-all', { body: {} }),

  /* ---------- HR: ringkasan, karyawan, shift, dokumen ---------- */
  async hrData() { return normHr(await request('GET', '/hr/overview')); },
  addEmployee: (e) => request('POST', '/employees', { body: e }), // respons boleh berisi { passwordAwal }
  updateEmployee: (id, patch) => request('PATCH', `/employees/${encodeURIComponent(id)}`, { body: patch }),
  deleteEmployee: (id) => request('DELETE', `/employees/${encodeURIComponent(id)}`),
  setAktif: (id, aktif) => request('PATCH', `/employees/${encodeURIComponent(id)}/aktif`, { body: { aktif: !!aktif } }),
  kirimUlangPassword: (id) => request('POST', `/employees/${encodeURIComponent(id)}/reset-password`, { body: {} }),

  saveShift: (s) => (s.id
    ? request('PUT', `/shifts/${encodeURIComponent(s.id)}`, { body: { nama: s.nama, mulai: s.mulai, selesai: s.selesai, warna: s.warna } })
    : request('POST', '/shifts', { body: { nama: s.nama, mulai: s.mulai, selesai: s.selesai, warna: s.warna } })),
  deleteShift: (id) => request('DELETE', `/shifts/${encodeURIComponent(id)}`),

  addDokumen(userId, doc) { // doc: { jenis:'slip'|'kontrak', periode, label, nama, uri, mime }
    const f = new FormData();
    f.append('jenis', doc.jenis); f.append('label', doc.label || '');
    if (doc.periode) f.append('periode', doc.periode);
    f.append('berkas', berkas(doc.uri, doc.nama, doc.mime));
    return request('POST', `/employees/${encodeURIComponent(userId)}/documents`, { form: f });
  },
  deleteDokumen: (userId, docId) => request('DELETE', `/employees/${encodeURIComponent(userId)}/documents/${encodeURIComponent(docId)}`),
  // Tautan sementara (signed URL) untuk membuka berkas. Respons: { url }
  async linkDokumen(docId) {
    const r = await request('GET', `/documents/${encodeURIComponent(docId)}/link`);
    if (!r || !r.url) throw new Error('Tautan berkas tidak tersedia.');
    return r.url;
  },
};