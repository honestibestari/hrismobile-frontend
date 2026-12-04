// src/api.js  (versi terhubung backend, sesuai kontrak store.js)
// File lama harus diganti nama menjadi src/apiMock.js (isinya jangan diubah).
// Fungsi yang belum punya endpoint di backend ditolak dengan pesan jelas,
// supaya tidak diam-diam menyimpan data palsu di HP.
import { api as mock, shiftOf } from './apiMock';
import {
  request, getDevice, setTokens, clearTokens, hasSession, uuid, init, hasToken, onSessionExpired, ringkasGalat,
} from './http';
import { ymd } from './util';

export { shiftOf, onSessionExpired };
export { ApiError } from './http';

/* ------------- Katalog jenis pengajuan (konfigurasi tampilan) ------------- */
// grup: cuti | izin | absen | umum (menu Pengajuan) | lembur
// hrOnly = cukup persetujuan HR. fields: rentang, tanggal, jam, dataPribadi. Alasan selalu ada.
// id harus cocok dengan TYPE_TO_CODE di bawah.
const JENIS_PENGAJUAN = [
  { id: 'cuti', nama: 'Cuti Tahunan', grup: 'cuti', ikon: 'sun', desk: 'Sisa {sisa} dari {total} hari', kuota: true, fields: ['rentang'] },
  { id: 'sakit', nama: 'Cuti Sakit', grup: 'cuti', ikon: 'thermometer', desk: 'Lampirkan surat keterangan dokter', hrOnly: true, lampiranWajib: true, fields: ['rentang'] },
  { id: 'duka', nama: 'Cuti Meninggal', grup: 'cuti', ikon: 'heart', desk: 'Keluarga inti meninggal dunia', hrOnly: true, lampiranWajib: true, fields: ['rentang'] },
  { id: 'bencana', nama: 'Cuti Bencana', grup: 'cuti', ikon: 'alert-triangle', desk: 'Banjir, gempa, atau bencana lain', hrOnly: true, lampiranWajib: true, fields: ['rentang'] },
  { id: 'half', nama: 'Izin Setengah Hari', grup: 'izin', ikon: 'clock', desk: 'Pagi atau siang', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'telat', nama: 'Izin Datang Terlambat', grup: 'izin', ikon: 'clock', desk: 'Beri tahu sebelum jam masuk', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'cepat', nama: 'Izin Pulang Cepat', grup: 'izin', ikon: 'clock', desk: 'Pulang sebelum jam selesai', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'pribadi', nama: 'Izin Keperluan Pribadi', grup: 'izin', ikon: 'user', desk: 'Tidak masuk satu hari penuh', hrOnly: true, fields: ['tanggal'] },
  { id: 'keluar', nama: 'Izin Keluar Kantor', grup: 'izin', ikon: 'map-pin', desk: 'Keluar sementara saat jam kerja', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'wfh', nama: 'Absen Online (WFH)', grup: 'absen', ikon: 'home', desk: 'Bekerja dari rumah', hrOnly: true, fields: ['tanggal'] },
  { id: 'perdin', nama: 'Dinas Luar', grup: 'absen', ikon: 'briefcase', desk: 'Perjalanan dinas atau ke luar kota', fields: ['rentang'] },
  { id: 'tukar', nama: 'Tukar Shift', grup: 'umum', ikon: 'repeat', desk: 'Tukar jadwal dengan rekan satu tim', fields: ['tanggal'] },
  { id: 'shift', nama: 'Ganti Shift', grup: 'umum', ikon: 'calendar', desk: 'Pindah ke jadwal shift lain', fields: ['rentang'] },
  { id: 'koreksi', nama: 'Koreksi Absen', grup: 'umum', ikon: 'edit-3', desk: 'Perbaiki jam absen yang keliru', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'klaim', nama: 'Klaim Reimbursement', grup: 'umum', ikon: 'credit-card', desk: 'Biaya transport, kesehatan, atau dinas', hrOnly: true, lampiranWajib: true, fields: ['tanggal'] },
  { id: 'skk', nama: 'Surat Keterangan Kerja', grup: 'umum', ikon: 'file-text', desk: 'Untuk bank, visa, atau keperluan lain', hrOnly: true, fields: [] },
  { id: 'data', nama: 'Ubah Data Pribadi', grup: 'umum', ikon: 'user', desk: 'Alamat, rekening, kontak darurat', hrOnly: true, fields: ['dataPribadi'] },
  { id: 'lembur', nama: 'Pengajuan Lembur', grup: 'lembur', ikon: 'briefcase', desk: 'Lembur terencana', hrOnly: true, fields: ['tanggal', 'jam'] },
];

/* ------------------------- Nilai awal untuk store ------------------------- */

export const masterKosong = () => ({
  perusahaan: '', lokasi: [], shifts: [], jadwalMingguan: [null, null, null, null, null, null, null],
  hariLibur: [], aturanLembur: { minMenit: 30 },
  aturanAbsen: { wajibSelfie: true, tolakLokasiPalsu: true, toleransiMenit: 10 },
  approvalLevels: ['Atasan 1', 'Atasan 2', 'HRD'], kuotaCuti: { total: 12 }, kebijakan: [],
  kontakHR: { email: '', telepon: '', jam: '' }, jenisPengajuan: JENIS_PENGAJUAN,
});
export const dataSayaKosong = () => ({
  pendingSync: 0, today: null, history: [], requests: [], dokumen: [], kuota: { total: 0, sisa: 0 }, masalah: [],
});
export const hrKosong = () => ({
  employees: [], attendance: [], requests: [],
  summary: { hadir: 0, terlambat: 0, belumAbsen: 0, luarRadius: 0, menunggu: 0 },
});

/* ------------------------------ Pemetaan ------------------------------ */

const TYPE_TO_CODE = {
  cuti: 'annual_leave', sakit: 'sick_leave', duka: 'bereavement_leave', bencana: 'disaster_leave',
  half: 'half_day', telat: 'late_arrival', cepat: 'early_leave', pribadi: 'personal_permit',
  keluar: 'out_of_office', wfh: 'wfh', perdin: 'business_trip', tukar: 'shift_swap',
  shift: 'shift_change', koreksi: 'attendance_correction', klaim: 'reimbursement',
  skk: 'employment_letter', data: 'personal_data_change', lembur: 'overtime',
};
const CODE_TO_TYPE = Object.fromEntries(Object.entries(TYPE_TO_CODE).map(([k, v]) => [v, k]));

const STATUS_ABSEN = {
  present: 'HADIR', late: 'TERLAMBAT', incomplete: 'TIDAK LENGKAP', absent: 'ALPA',
  wfh: 'WFH', business_trip: 'DINAS LUAR', leave: 'CUTI', permit: 'IZIN', off: 'LIBUR',
  not_started: 'BELUM ABSEN',
};
const statusAbsen = (s) => STATUS_ABSEN[s] || String(s || '').toUpperCase();

const day = (v) => (typeof v === 'string' ? v.slice(0, 10) : v || null); // Date ISO atau 'YYYY-MM-DD'
const hm = (s) => (!s ? null : String(s).length > 5 ? String(s).slice(11, 16) : String(s)); // ISO atau 'HH:MM'

const mapAbsen = (a, userId) => ({
  id: a.id, userId, date: day(a.date), in: hm(a.clock_in), out: hm(a.clock_out),
  lembur: 0, // backend belum menghitung lembur (overtime_minutes = null)
  status: statusAbsen(a.status), note: a.note || null, perluKoreksi: !!(a.correction && a.correction.required),
});

function mapStep(s, i) {
  return {
    level: s.type === 'hr' ? 'HRD' : `Atasan ${i + 1}`, status: s.status,
    by: s.approver ? s.approver.name : undefined, note: s.note || undefined, at: s.decided_at || undefined,
  };
}

function mapRequest(r, me) {
  const steps = (r.steps || []).map(mapStep);
  const ditolak = steps.find((s) => s.status === 'rejected');
  return {
    id: r.id,
    userId: (r.employee && r.employee.id) || r.employee_id || (me && me.id),
    nama: (r.employee && r.employee.name) || (me && me.nama),
    jenisId: CODE_TO_TYPE[r.type] || r.type,
    jenisNama: r.type_name || r.type,
    hrOnly: (r.steps || []).length ? r.steps.every((s) => s.type === 'hr') : false,
    data: {
      ...(r.details || {}),
      // nama field yang dibaca HRDetailScreen
      jamMulai: r.details && r.details.start_time, jamSelesai: r.details && r.details.end_time,
      dataJenis: r.details && r.details.field, dataBaru: r.details && r.details.new_value,
      tanggal: day(r.start_date), mulai: day(r.start_date), selesai: day(r.end_date),
      hari: r.working_days == null ? undefined : r.working_days, alasan: r.reason || '',
    },
    steps, step: r.current_step, status: r.status, createdAt: r.created_at,
    note: ditolak ? ditolak.note : undefined,
  };
}

// Menerima objek lokasi dari expo-location (location / location.coords) atau bentuk sederhana
function lokasi(info = {}) {
  const c = info.coords || info;
  const lat = c.lat ?? c.latitude;
  const lng = c.lng ?? c.longitude;
  const acc = info.accuracy_m ?? c.accuracy_m ?? c.accuracy ?? c.akurasi;
  const palsu = info.is_mock ?? info.isMock ?? info.mocked ?? c.mocked ?? false;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new Error('Lokasi belum tersedia. Aktifkan GPS lalu coba lagi.');
  }
  return { lat, lng, accuracy_m: typeof acc === 'number' ? acc : 9999, is_mock: palsu === true };
}

// Bila layar tidak mengirim koordinat (mis. clockOut() tanpa argumen), ambil sendiri lewat expo-location
async function ambilLokasi(info) {
  try {
    return lokasi(info || {});
  } catch (e) {
    let Location;
    try { Location = require('expo-location'); } catch { throw e; }
    const izin = await Location.requestForegroundPermissionsAsync();
    if (izin.status !== 'granted') throw new Error('Izin lokasi ditolak. Aktifkan izin lokasi untuk absen.');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return lokasi(pos);
  }
}

async function muatUser(base = {}) {
  const raw = await request('/me');
  const p = (raw && raw.data) || raw;
  const roles = p.roles || base.roles || [];
  console.log('[ME]', JSON.stringify(p));
  return {
    id: base.id || p.id,
    employeeId: base.employee_id || p.id,
    nama: p.name,
    email: p.contact && p.contact.email,
        role: roles.includes('hr') ? 'hr' : (p.is_approver || roles.includes('approver')) ? 'approver' : 'employee',
    roles,
    isApprover: !!p.is_approver,
    kodePegawai: p.code,
    jabatan: p.position,
    departemen: p.department,
    telepon: p.contact && p.contact.phone,
    atasan1: p.supervisor_1 && p.supervisor_1.name,
    atasan2: p.supervisor_2 && p.supervisor_2.name,
    kontrakSampai: p.contract && p.contract.end_date,
    kuotaCuti: p.leave_balance ? p.leave_balance.annual_quota : undefined,
    aktif: true,
  };
}

const belumAda = (nama) => async () => {
  throw new Error(`${nama} belum tersedia di server.`);
};

/* --------- Cadangan tab Tim bila server belum punya /team --------- */
// Daftar dibangun dari pengajuan yang masuk ke user ini, jadi hanya berisi karyawan yang pernah mengajukan.
async function pengajuanMasuk() {
  const [p, d] = await Promise.all([
    request('/approvals', { query: { status: 'pending', limit: 50 } }),
    request('/approvals', { query: { status: 'done', limit: 50 } }).catch(() => ({ data: [] })),
  ]);
  return [...(p.data || []), ...(d.data || [])];
}

async function timTerbatas() {
  const seen = {};
  (await pengajuanMasuk()).forEach((r) => {
    const e = r.employee;
    if (e && !seen[e.id]) {
      seen[e.id] = { id: e.id, nama: e.name, departemen: e.department, jabatan: '', kuota: null, hariIni: { status: null }, terbatas: true };
    }
  });
  return Object.values(seen);
}

async function timDetailTerbatas(id) {
  const items = (await pengajuanMasuk()).filter((r) => r.employee && r.employee.id === id);
  const e = items[0] && items[0].employee;
  return {
    terbatas: true,
    profil: { id, nama: e ? e.name : 'Karyawan', departemen: e && e.department, jabatan: '', kuota: null },
    absensi: [],
    pengajuan: items.map((r) => mapRequest(r)),
  };
}

/* ------------------------------ API ------------------------------ */

const real = {
  /* ---------- Sesi ---------- */
  init,
  hasToken,
  onUnauthorized: (fn) => onSessionExpired(fn),

  async login(email, password) {
    const device = await getDevice();
    const r = await request('/auth/login', {
      method: 'POST', auth: false,
      body: {
        email: String(email || '').trim(), password,
        device: { id: device.id, ...(['android', 'ios'].includes(device.platform) ? { platform: device.platform } : {}) },
      },
    });
    await setTokens(r.access_token, r.refresh_token);
    return muatUser(r.user);
  },

  async restoreSession() {
    if (!(await hasSession())) return null;
    try {
      return await muatUser();
    } catch (e) {
      if (e.status === 401 || e.status === 403) { await clearTokens(); return null; }
      throw e;
    }
  },

  async logout() {
    try { await request('/auth/logout', { method: 'POST' }); } catch {}
    await clearTokens();
  },

  async changePassword(current_password, new_password) {
    await request('/auth/password', { method: 'PUT', body: { current_password, new_password } });
    return {};
  },
  forgotPassword: (email) => request('/auth/password/forgot', { method: 'POST', auth: false, body: { email } }),
  resetPassword: (token, new_password) =>
    request('/auth/password/reset', { method: 'POST', auth: false, body: { token, new_password } }),

  /* ---------- Master (daftar jenis pengajuan & alur dari konfigurasi lokal; lokasi & aturan absen dari server) ---------- */
  async master() {
    const base = masterKosong();
    try {
      const t = await request('/attendance/today');
      const o = (t.rules && t.rules.office) || t.office;
      return {
        ...base,
        lokasi: o
          ? [{ id: 'L1', nama: o.name, lat: Number(o.lat), lng: Number(o.lng), radius: Number(o.radius_m), maxAkurasi: t.rules.max_accuracy_m }]
          : base.lokasi,
        aturanAbsen: { ...base.aturanAbsen, wajibSelfie: t.rules.selfie_required, tolakLokasiPalsu: t.rules.reject_mock },
      };
    } catch (e) {
      // Tetap pakai data dasar, tapi catat penyebab aslinya supaya bisa ditampilkan
      return { ...base, galat: ringkasGalat(e) };
    }
  },

  /* ---------- Data karyawan ---------- */
  async myData() {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const bulan = (d) => ymd(d).slice(0, 7);

    // Request opsional: bila gagal, layar tetap tampil, tapi penyebabnya dicatat di `masalah`
    const masalah = [];
    const coba = (path, opts, cadangan) =>
      request(path, opts).catch((e) => { masalah.push(ringkasGalat(e)); return cadangan; });

    const [todayR, meR, reqR, h1, h2] = await Promise.all([
      coba('/attendance/today', undefined, null),
      coba('/me', undefined, null),
      request('/requests', { query: { limit: 50 } }), // wajib: bila gagal, errornya dilempar apa adanya
      coba('/attendance/history', { query: { month: bulan(now), per_page: 100 } }, { data: [] }),
      coba('/attendance/history', { query: { month: bulan(prev), per_page: 100 } }, { data: [] }),
    ]);

    const prof = meR && (meR.data || meR);
    const userId = prof && prof.id;

    const t = todayR;
    const today = t && t.clock_in
      ? mapAbsen({ id: t.date, date: t.date, clock_in: t.clock_in, clock_out: t.clock_out, status: t.status }, userId)
      : null;

    const history = [...(h1.data || []), ...(h2.data || [])]
      .map((a) => mapAbsen(a, userId))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    // Daftar pengajuan tidak memuat langkah persetujuan; ambil detail hanya untuk yang masih pending
    const items = reqR.data || [];
    const pending = items.filter((r) => r.status === 'pending').slice(0, 10);
    const detail = {};
    await Promise.all(pending.map((r) =>
      request(`/requests/${r.id}`).then((x) => { detail[r.id] = x.data; }).catch(() => {})
    ));
    const requests = items.map((r) => mapRequest(detail[r.id] || r, { id: userId, nama: prof && prof.name }));

    const lb = prof && prof.leave_balance;
    return {
      pendingSync: 0, today, history, requests,
      dokumen: [], // belum ada endpoint slip gaji / kontrak
      kuota: { total: lb ? lb.annual_quota : 0, sisa: lb ? lb.remaining : 0 },
      server: { today: todayR }, // shift, rules, office, incomplete_count apa adanya
      masalah,
    };
  },

  /* ---------- Absensi ---------- */
  async clockIn(info) {
    const r = await request('/attendance/clock-in', { method: 'POST', body: await ambilLokasi(info) });
    const d = r.data;
    return {
      id: d.id, date: day(d.clock_in), in: hm(d.clock_in), out: null, lembur: 0,
      status: statusAbsen(d.status), terlambatMenit: d.late_minutes,
    };
  },

  async clockOut(info) {
    const r = await request('/attendance/clock-out', { method: 'POST', body: await ambilLokasi(info) });
    const d = r.data;
    return { id: d.id, out: hm(d.clock_out), lembur: 0, status: statusAbsen(d.status) };
  },

  /* ---------- Pengajuan ---------- */
  async submitRequest(payload) {
    const type = TYPE_TO_CODE[payload.jenisId];
    if (!type) throw new Error('Jenis pengajuan tidak dikenal.');

    const { tanggal, mulai, selesai, hari, alasan, lampiran, ...rest } = payload.data || {};

    // Nama field jam sama dengan yang dibaca HRDetailScreen: jamMulai / jamSelesai
    const jamMulai = rest.jamMulai ?? rest.jam_mulai ?? rest.start_time;
    const jamSelesai = rest.jamSelesai ?? rest.jam_selesai ?? rest.end_time;
    delete rest.jamMulai; delete rest.jam_mulai; delete rest.jamSelesai; delete rest.jam_selesai;
    if (rest.tujuan !== undefined && rest.destination === undefined) { rest.destination = rest.tujuan; delete rest.tujuan; }

    const details = {
      ...rest,
      ...(jamMulai ? { start_time: jamMulai } : {}),
      ...(jamSelesai ? { end_time: jamSelesai } : {}),
    };

    const r = await request('/requests', {
      method: 'POST',
      headers: { 'Idempotency-Key': payload.idempotencyKey || uuid() },
      body: { type, start_date: mulai || tanggal || undefined, end_date: selesai || undefined, reason: alasan || undefined, details },
    });
    return mapRequest(r.data);
  },

  async cancelRequest(id) {
    const r = await request(`/requests/${id}/cancel`, { method: 'POST' });
    return mapRequest(r.data);
  },

  async requestDetail(id) {
    const r = await request(`/requests/${id}`);
    return mapRequest(r.data);
  },

  /* ---------- HR / atasan: daftar persetujuan ---------- */
  async hrData() {
    const hariIni = ymd(new Date());
    const [p, d, c, timR] = await Promise.all([
      request('/approvals', { query: { status: 'pending', limit: 50 } }),
      request('/approvals', { query: { status: 'done', limit: 50 } }).catch(() => ({ data: [] })),
      request('/approvals/count').catch(() => ({ pending: 0 })),
      real.tim().catch(() => []), // bila /team gagal, Beranda tetap tampil (kosong)
    ]);

    // Daftar /approvals tidak memuat langkah persetujuan. Ambil detail untuk yang menunggu giliran
    // user ini (maks 15, supaya ringan) agar stepAktif() / menungguHR() di hrData.js bekerja.
    const menunggu = p.data || [];
    const detail = {};
    await Promise.all(menunggu.slice(0, 15).map((r) =>
      request(`/requests/${r.id}`).then((x) => { detail[r.id] = x.data; }).catch(() => {})
    ));
    const requests = [
      // detail tidak memuat data pemohon, jadi `employee` diambil dari baris daftar
      ...menunggu.map((r) => ({ ...mapRequest({ ...r, ...(detail[r.id] || {}), employee: r.employee }), giliranSaya: true })),
      ...(d.data || []).map((r) => mapRequest(r)),
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    // Karyawan + absen hari ini dari /team. Entri `terbatas` (cadangan tanpa data absen) dilewati
    // supaya tidak dihitung "belum absen" padahal datanya memang tidak ada.
    const tim = (timR || []).filter((e) => !e.terbatas);
    const employees = tim.map((e) => ({
      id: e.id, nama: e.nama, role: 'employee', aktif: true,
      jabatan: e.jabatan, departemen: e.departemen, kontrakSampai: e.kontrakSampai,
    }));
    const attendance = tim
      .filter((e) => e.hariIni && e.hariIni.masuk)
      .map((e) => ({
        id: `${e.id}-${hariIni}`, userId: e.id, date: hariIni,
        in: hm(e.hariIni.masuk), out: hm(e.hariIni.keluar), status: e.hariIni.status,
      }));

    return {
      employees, attendance,
      requests,
      summary: { hadir: 0, terlambat: 0, belumAbsen: 0, luarRadius: 0, menunggu: c.pending || 0 },
    };
  },

  approvalsCount: () => request('/approvals/count'),

  /* ---------- Tim (atasan melihat bawahan; HR melihat semua) ---------- */
  async tim() {
    let r;
    try { r = await request('/team'); } catch (e) { if (e.status === 404) return timTerbatas(); throw e; }
    return (r.data || []).map((e) => ({
      id: e.id, kode: e.code, nama: e.name, jabatan: e.position, departemen: e.department,
      email: e.email, telepon: e.phone, kontrakSampai: e.contract_end_date,
      kuota: { total: e.annual_quota, sisa: Number(e.quota_remaining) },
      hariIni: { status: e.today_status ? statusAbsen(e.today_status) : 'BELUM ABSEN', masuk: e.clock_in, keluar: e.clock_out },
    }));
  },

  async timDetail(id) {
    let r;
    try { r = await request(`/team/${id}`); } catch (e) { if (e.status === 404) return timDetailTerbatas(id); throw e; }
    const d = r.data;
    const e = d.employee;
    return {
      profil: {
        id: e.id, kode: e.code, nama: e.name, jabatan: e.position, departemen: e.department,
        email: e.email, telepon: e.phone, kontrakSampai: e.contract_end_date, kantor: e.office_name,
        atasan1: e.supervisor_1_name, atasan2: e.supervisor_2_name,
        kuota: { total: e.annual_quota, sisa: Number(e.quota_remaining) },
      },
      absensi: (d.attendance || []).map((a) => mapAbsen({ id: a.date, ...a }, e.id)),
      pengajuan: (d.requests || []).map((x) => mapRequest({ ...x, employee: { id: e.id, name: e.name } })),
    };
  },

  async decide(id, approve, note) {
    const r = await request(`/requests/${id}/${approve ? 'approve' : 'reject'}`, {
      method: 'POST', body: { note: note ? String(note).trim() : undefined },
    });
    return r.data;
  },

  /* ---------- Belum ada endpoint di backend ---------- */
  async notifs() { return []; },
  async readNotif() {},
  async readAllNotif() {},
  updateProfile: belumAda('Ubah profil'),
  saveMaster: belumAda('Pengaturan master'),
  addEmployee: belumAda('Tambah karyawan'),
  updateEmployee: belumAda('Ubah karyawan'),
  deleteEmployee: belumAda('Hapus karyawan'),
  setAktif: belumAda('Ubah status karyawan'),
  kirimUlangPassword: belumAda('Kirim ulang password'),
  saveShift: belumAda('Pengaturan shift'),
  deleteShift: belumAda('Hapus shift'),
  addDokumen: belumAda('Unggah dokumen'),
  deleteDokumen: belumAda('Hapus dokumen'),
};

export const api = { ...mock, ...real };