import {
  request, getDevice, setTokens, clearTokens, hasSession, uuid, init, hasToken, onSessionExpired, ringkasGalat,
} from './http';
import { ymd } from './util';

export { onSessionExpired };
export { ApiError } from './http';

/* ------------- Katalog jenis pengajuan (konfigurasi tampilan) ------------- */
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
  { id: 'tukar', nama: 'Tukar Shift', grup: 'umum', ikon: 'repeat', desk: 'Tukar jadwal dengan rekan satu tim', fields: ['tanggal', 'rekan'] },
  { id: 'shift', nama: 'Ganti Shift', grup: 'umum', ikon: 'calendar', desk: 'Pindah ke jadwal shift lain', fields: ['rentang', 'shiftTujuan'] },
  { id: 'koreksi', nama: 'Koreksi Absen', grup: 'umum', ikon: 'edit-3', desk: 'Perbaiki jam absen yang keliru', hrOnly: true, fields: ['tanggal', 'jam'] },
  { id: 'klaim', nama: 'Klaim Reimbursement', grup: 'umum', ikon: 'credit-card', desk: 'Biaya transport, kesehatan, atau dinas', hrOnly: true, lampiranWajib: true, fields: ['tanggal', 'klaim'] },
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
  pendingSync: 0, today: null, history: [], requests: [], dokumen: [], slip: [], kuota: { total: 0, sisa: 0 }, masalah: [],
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

// Timestamp ISO dari server bisa berakhiran +07:00 atau Z (UTC). Keduanya diubah ke jam WIB
// supaya jam tidak mundur 7 jam. Nilai 'YYYY-MM-DD' dan 'HH:MM' dipakai apa adanya.
const WIB_MS = 7 * 60 * 60 * 1000;
const wibIso = (v) => {
  const s = String(v);
  if (s.length <= 10 || !/T\d{2}:\d{2}/.test(s)) return null;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t + WIB_MS).toISOString(); // jam dinding WIB, ditulis dengan format ISO
};
const day = (v) => {
  if (!v) return null;
  if (typeof v !== 'string') return v;
  const w = wibIso(v);
  return (w || v).slice(0, 10);
};
const hm = (s) => {
  if (!s) return null;
  const str = String(s);
  if (str.length <= 5) return str;
  const w = wibIso(str);
  return (w || str).slice(11, 16);
};

const mapAbsen = (a, userId) => ({
  id: a.id, userId, date: day(a.date), in: hm(a.clock_in), out: hm(a.clock_out),
  lembur: a.overtime_minutes || 0,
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
  const lampiran = r.attachments && r.attachments[0] ? r.attachments[0].name : undefined;
  const balasan = r.reply_attachment
    ? [{ id: r.reply_attachment.id, name: `Surat balasan HR: ${r.reply_attachment.name}`, mime: r.reply_attachment.mime, size: r.reply_attachment.size, url: r.reply_attachment.url || null }]
    : [];
  const lampiranList = [
    ...(r.attachments || []).map((a) => ({ id: a.id, name: a.name, mime: a.mime, size: a.size, url: a.url || null })),
    ...balasan,
  ];
  return {
    id: r.id,
    userId: (r.employee && r.employee.id) || r.employee_id || (me && me.id),
    nama: (r.employee && r.employee.name) || (me && me.nama),
    jenisId: CODE_TO_TYPE[r.type] || r.type,
    jenisNama: r.type_name || r.type,
    jumlahLampiran: r.attachment_count != null ? r.attachment_count : (r.attachments || []).length + balasan.length,
    hrOnly: (r.steps || []).length ? r.steps.every((s) => s.type === 'hr') : false,
    data: {
      ...(r.details || {}),
      jamMulai: r.details && r.details.start_time, jamSelesai: r.details && r.details.end_time,
      dataJenis: r.details && (LABEL_DATA[r.details.field] || r.details.field), dataBaru: r.details && r.details.new_value,
      tanggal: day(r.start_date), mulai: day(r.start_date), selesai: day(r.end_date),
      hari: r.working_days == null ? undefined : r.working_days, alasan: r.reason || '',
      ...(lampiran ? { lampiran } : {}),
      lampiranList,
    },
    steps, step: r.current_step, status: r.status, createdAt: r.created_at,
    note: ditolak ? ditolak.note : undefined,
  };
}

const FIELD_DATA = { Alamat: 'address', 'Nomor telepon': 'phone', Email: 'email', Rekening: 'bank_account', 'Kontak darurat': 'emergency_contact' };
const LABEL_DATA = Object.fromEntries(Object.entries(FIELD_DATA).map(([k, v]) => [v, k]));

const mapDok = (d) => ({
  id: d.id, jenis: d.kind, periode: d.period, label: d.label, nama: d.name,
  ukuran: d.size, mime: d.mime, diunggah: d.uploaded_at,
});

const mapEmp = (e) => ({
  id: e.id, kode: e.code, nama: e.name, role: 'employee', aktif: e.is_active !== false,
  jabatan: e.position, departemen: e.department, email: e.email, telepon: e.phone,
  shiftId: e.shift_id || '',
  atasan1: e.supervisor_1 ? e.supervisor_1.name : '', atasan2: e.supervisor_2 ? e.supervisor_2.name : '',
  // Id dipakai form HR (nilai yang dikirim backend), nama di atas dipakai tampilan.
  atasan1Id: e.supervisor_1 ? e.supervisor_1.id : '', atasan2Id: e.supervisor_2 ? e.supervisor_2.id : '',
  kontrakSampai: e.contract_end_date, kuotaCuti: e.annual_quota,
  alamat: e.address || '', rekening: e.bank_account || '', kontakDarurat: e.emergency_contact || '',
  dokumen: (e.documents || []).map(mapDok),
});

const bodyKaryawan = (d) => ({
  name: d.nama, position: d.jabatan, department: d.departemen, email: d.email, phone: d.telepon,
  shift_id: d.shiftId || null, supervisor_1: d.atasan1 || null, supervisor_2: d.atasan2 || null,
  contract_end_date: d.kontrakSampai || null, annual_quota: d.kuotaCuti,
  address: d.alamat, bank_account: d.rekening, emergency_contact: d.kontakDarurat,
});

function mapMaster(m) {
  const base = masterKosong();
  const o = m.office;
  const rules = m.attendance_rules || {};
  return {
    ...base,
    perusahaan: (m.company && m.company.name) || '',
    lokasi: o ? [{ id: o.id, nama: o.name, lat: o.lat, lng: o.lng, radius: o.radius_m, maxAkurasi: rules.max_accuracy_m }] : [],
    shifts: (m.shifts || []).map((s) => ({ id: s.id, nama: s.name, mulai: s.start, selesai: s.end, warna: s.color || undefined })),
    jadwalMingguan: Array.from({ length: 7 }, (_, i) => (m.weekly_schedule && m.weekly_schedule[i]) || null),
    hariLibur: (m.holidays || []).map((h) => h.date),
    aturanLembur: { minMenit: m.overtime ? m.overtime.min_minutes : 30 },
    aturanAbsen: {
      wajibSelfie: !!rules.selfie_required, tolakLokasiPalsu: !!rules.reject_mock, toleransiMenit: rules.late_tolerance_min || 0,
    },
    kuotaCuti: { total: m.leave ? m.leave.annual_quota : 12 },
    kebijakan: m.policies || [],
    kontakHR: {
      email: (m.hr_contact && m.hr_contact.email) || '',
      telepon: (m.hr_contact && m.hr_contact.phone) || '',
      jam: (m.hr_contact && m.hr_contact.hours) || '',
    },
  };
}

const TIPE_NOTIF = {
  'request.approved': 'ok', 'request.rejected': 'bad', 'request.submitted': 'info', 'request.forwarded': 'info',
};
function aksiNotif(n) {
  const m = /^hris:\/\/requests\/([0-9a-f-]{36})$/i.exec(n.deep_link || '');
  if (!m) return undefined;
  // Persetujuan masuk -> detail untuk atasan/HR; hasil pengajuan sendiri -> daftar status
  return n.event === 'request.submitted' || n.event === 'request.forwarded'
    ? { nama: 'HRDetail', params: { id: m[1] } }
    : { nama: 'Status' };
}
const mapNotif = (n) => ({
  id: n.id, tipe: TIPE_NOTIF[n.event] || 'info', judul: n.title, isi: n.body,
  read: !!n.read_at, createdAt: n.created_at, aksi: aksiNotif(n),
});

/* ---------------------------- Berkas & lokasi ---------------------------- */

const MIME_EKS = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  heic: 'image/heic', gif: 'image/gif', pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain', csv: 'text/csv', zip: 'application/zip',
};
const mimeDari = (uri = '') => {
  const m = /\.([a-z0-9]+)($|\?)/i.exec(uri);
  return (m && MIME_EKS[m[1].toLowerCase()]) || 'application/octet-stream';
};
function berkasForm(uri) { // bentuk file untuk FormData React Native
  const type = mimeDari(uri);
  let name = uri.split('?')[0].split('/').pop() || 'berkas';
  if (!/\.[a-z0-9]+$/i.test(name)) {
    const eks = Object.keys(MIME_EKS).find((k) => MIME_EKS[k] === type);
    if (eks) name += `.${eks}`;
  }
  return { uri, name, type };
}
const lokal = (v) => typeof v === 'string' && v !== '' && !/^https?:\/\//i.test(v);
// Butuh expo-file-system (npx expo install expo-file-system). Dibuka saat dipakai saja.
async function bacaBase64(uri) {
  let FS;
  try { FS = require('expo-file-system/legacy'); } catch (e) { FS = require('expo-file-system'); }
  return FS.readAsStringAsync(uri, { encoding: 'base64' });
}

async function unggahBerkas({ uri, base64, mime, nama }) {
  const type = mime || mimeDari(nama || uri || '');
  const eks = Object.keys(MIME_EKS).find((k) => MIME_EKS[k] === type);
  let name = nama || (uri || '').split('?')[0].split('/').pop() || 'berkas';
  if (!/\.[a-z0-9]+$/i.test(name) && eks) name += `.${eks}`;

  const kirimJson = async (b64) => {
    const r = await request('/uploads', { method: 'POST', body: { file_base64: b64, file_name: name, file_mime: type } });
    return r.file_id;
  };

  if (base64) return kirimJson(base64);
  try {
    const f = new FormData();
    f.append('file', { uri, name, type });
    const up = await request('/uploads', { method: 'POST', form: f });
    return up.file_id;
  } catch (e) {
    if (e && e.status) throw e; // error dari server tidak diulang
    return kirimJson(await bacaBase64(uri)); // gagal jaringan: coba lewat JSON
  }
}

// Menerima objek lokasi dari expo-location (location / location.coords) atau bentuk sederhana
function lokasi(info = {}) {
  const c = info.coords || info;
  const lat = c.lat ?? c.latitude;
  const lng = c.lng ?? c.longitude;
  const acc = info.accuracy_m ?? c.accuracy_m ?? c.accuracy ?? c.akurasi ?? info.acc;
  const palsu = info.is_mock ?? info.isMock ?? info.mocked ?? c.mocked ?? false;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new Error('Lokasi belum tersedia. Aktifkan GPS lalu coba lagi.');
  }
  return { lat, lng, accuracy_m: typeof acc === 'number' ? acc : 9999, is_mock: palsu === true };
}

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
  return {
    id: p.id,                                   // id karyawan (sama dengan yang dipakai pengajuan & absensi)
    userId: base.id,                            // id akun login
    employeeId: base.employee_id || p.id,
    nama: p.name,
    foto: p.photo_url || null,
    email: p.contact && p.contact.email,
    role: roles.includes('hr') ? 'hr' : (p.is_approver || roles.includes('approver')) ? 'approver' : 'employee',
    roles,
    isApprover: !!p.is_approver,
    mustChangePassword: !!base.must_change_password,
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

/* --------- Cadangan tab Tim bila server belum punya /team --------- */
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

// Koreksi absen memerlukan id absensi; dicari dari riwayat bulan pada tanggal yang dipilih
async function idAbsen(tanggal) {
  const r = await request('/attendance/history', { query: { month: String(tanggal).slice(0, 7), per_page: 100 } });
  const a = (r.data || []).find((x) => x.date === tanggal);
  if (!a) throw new Error('Tidak ada data absensi pada tanggal itu. Koreksi hanya untuk tanggal yang sudah tercatat.');
  return a.id;
}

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

  /* ---------- Profil ---------- */
  async updateProfile(p) {
    const hasil = {};
    if (p.foto !== undefined) {
      if (p.foto === null) {
        await request('/me/photo', { method: 'DELETE' });
        hasil.foto = null;
      } else if (lokal(p.foto)) {
        let r;
        try {
          const f = new FormData();
          f.append('file', berkasForm(p.foto));
          r = await request('/me/photo', { method: 'PUT', form: f });
        } catch (e) {
          if (e && e.status) throw e;
          r = await request('/me/photo', { method: 'PUT', body: { file_base64: await bacaBase64(p.foto), file_name: 'foto.jpg', file_mime: 'image/jpeg' } });
        }
        hasil.foto = r.photo_url;
      }
    }
    if (p.telepon !== undefined || p.email !== undefined) {
      const r = await request('/me', { method: 'PATCH', body: { phone: p.telepon, email: p.email } });
      hasil.telepon = r.contact && r.contact.phone;
      hasil.email = r.contact && r.contact.email;
    }
    return hasil;
  },

  /* ---------- Master ---------- */
  async master() {
    try {
      const r = await request('/master');
      return mapMaster((r && r.data) || {});
    } catch (e) {
      return { ...masterKosong(), galat: ringkasGalat(e) };
    }
  },

  async saveMaster(p) {
    const body = {};
    if (p.lokasi && p.lokasi[0]) {
      const l = p.lokasi[0];
      body.office = { name: l.nama, lat: l.lat, lng: l.lng, radius_m: l.radius };
      if (l.maxAkurasi != null) body.attendance_rules = { max_accuracy_m: l.maxAkurasi };
    }
    if (p.aturanAbsen) {
      body.attendance_rules = {
        ...(body.attendance_rules || {}),
        selfie_required: p.aturanAbsen.wajibSelfie,
        reject_mock: p.aturanAbsen.tolakLokasiPalsu,
        late_tolerance_min: p.aturanAbsen.toleransiMenit,
      };
    }
    if (p.aturanLembur) body.overtime = { min_minutes: p.aturanLembur.minMenit };
    if (p.jadwalMingguan) body.weekly_schedule = p.jadwalMingguan;
    if (p.hariLibur) body.holidays = p.hariLibur;
    if (p.kuotaCuti) body.leave = { annual_quota: p.kuotaCuti.total };
    if (p.perusahaan !== undefined) body.company = { name: p.perusahaan };
    if (p.kontakHR) body.hr_contact = { email: p.kontakHR.email, phone: p.kontakHR.telepon, hours: p.kontakHR.jam };
    await request('/master', { method: 'PUT', body });
  },

  /* ---------- Data karyawan ---------- */
  async myData() {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const bulan = (d) => ymd(d).slice(0, 7);

    const masalah = [];
    const coba = (path, opts, cadangan) =>
      request(path, opts).catch((e) => { masalah.push(ringkasGalat(e)); return cadangan; });

    const [todayR, meR, reqR, h1, h2, docR] = await Promise.all([
      coba('/attendance/today', undefined, null),
      coba('/me', undefined, null),
      request('/requests', { query: { limit: 50 } }), // wajib: bila gagal, errornya dilempar apa adanya
      coba('/attendance/history', { query: { month: bulan(now), per_page: 100 } }, { data: [] }),
      coba('/attendance/history', { query: { month: bulan(prev), per_page: 100 } }, { data: [] }),
      coba('/me/documents', undefined, { data: [] }),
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

    const items = reqR.data || [];
    const pending = items.filter((r) => r.status === 'pending' || r.status === 'rejected').slice(0, 20);
    const detail = {};
    await Promise.all(pending.map((r) =>
      request(`/requests/${r.id}`).then((x) => { detail[r.id] = x.data; }).catch(() => {})
    ));
    const requests = items.map((r) => mapRequest(detail[r.id] || r, { id: userId, nama: prof && prof.name }));

    const dokumen = (docR.data || []).map(mapDok);
    const slip = dokumen.filter((d) => d.jenis === 'slip').map((d) => d.periode).sort().reverse();

    const lb = prof && prof.leave_balance;
    return {
      pendingSync: 0, today, history, requests, dokumen, slip,
      kuota: { total: lb ? lb.annual_quota : 0, sisa: lb ? lb.remaining : 0 },
      server: { today: todayR },
      masalah,
    };
  },

  async slipDetail() {
    throw new Error('Rincian slip tidak tersedia. Buka PDF slip gaji dari tab Dokumen.');
  },

  // Tautan sementara (5 menit) untuk membuka berkas dokumen di peramban/penampil PDF
  async linkDokumen(docId) {
    const r = await request(`/documents/${encodeURIComponent(docId)}/link`);
    if (!r || !r.url) throw new Error('Tautan berkas tidak tersedia.');
    return r.url;
  },

  /* ---------- Jadwal ---------- */
  // Jadwal shift per hari dari server (sudah termasuk Ganti/Tukar Shift yang disetujui dan hari libur).
  // Mengembalikan null bila server belum punya endpoint ini, supaya layar memakai pola mingguan.
  async jadwal(dari, sampai) {
    let r;
    try {
      r = await request('/me/schedule', { query: { from: dari, to: sampai } });
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
    return (r.data || []).map((x) => ({
      date: x.date,
      libur: x.shift === 'off',
      nama: x.shift === 'off' ? (x.holiday_name || 'Libur') : (x.shift_name || x.shift),
      mulai: x.start,
      selesai: x.end,
      sumber: x.source,
    }));
  },

  /* ---------- Absensi ---------- */
  async clockIn(info) {
    const body = await ambilLokasi(info);
    if (info && (info.foto || info.fotoB64)) {
      body.selfie_file_id = await unggahBerkas({ uri: info.foto, base64: info.fotoB64, mime: 'image/jpeg', nama: 'selfie.jpg' });
    }
    const r = await request('/attendance/clock-in', { method: 'POST', body });
    const d = r.data || r;
    return {
      id: d.id, date: day(d.clock_in), in: hm(d.clock_in), out: null, lembur: 0,
      status: statusAbsen(d.status), terlambatMenit: d.late_minutes,
    };
  },

  async clockOut(info) {
    const r = await request('/attendance/clock-out', { method: 'POST', body: await ambilLokasi(info) });
    const d = r.data || r;
    return { id: d.id, out: hm(d.clock_out), lembur: 0, status: statusAbsen(d.status) };
  },

  /* ---------- Pengajuan ---------- */
  async submitRequest(payload) {
    const type = TYPE_TO_CODE[payload.jenisId];
    if (!type) throw new Error('Jenis pengajuan tidak dikenal.');

    const {
      tanggal, mulai, selesai, hari, alasan, lampiran, lampiranNama, lampiranB64, lampiranMime,
      dataJenis, dataBaru, kategori, jumlah, rekanId, shiftTujuan, ...rest
    } = payload.data || {};

    const jamMulai = rest.jamMulai ?? rest.jam_mulai ?? rest.start_time;
    const jamSelesai = rest.jamSelesai ?? rest.jam_selesai ?? rest.end_time;
    delete rest.jamMulai; delete rest.jam_mulai; delete rest.jamSelesai; delete rest.jam_selesai;
    if (rest.tujuan !== undefined && rest.destination === undefined) { rest.destination = rest.tujuan; delete rest.tujuan; }

    // Field khusus tiap jenis, sesuai yang diwajibkan backend
    const extra = {};
    if (type === 'personal_data_change') { extra.field = FIELD_DATA[dataJenis] || dataJenis; extra.new_value = dataBaru; }
    if (type === 'reimbursement') { extra.category = kategori; extra.amount = jumlah; }
    if (type === 'employment_letter') extra.purpose = alasan;
    if (type === 'business_trip' && !rest.destination) extra.destination = alasan;
    if (type === 'shift_swap') extra.partner_employee_id = rekanId;
    if (type === 'shift_change') extra.target_shift = shiftTujuan;
    if (type === 'attendance_correction') extra.attendance_id = await idAbsen(mulai || tanggal);

    const details = {
      ...rest,
      ...extra,
      ...(jamMulai ? { start_time: jamMulai } : {}),
      ...(jamSelesai ? { end_time: jamSelesai } : {}),
    };

    let attachment_ids;
    if (lokal(lampiran)) {
      attachment_ids = [await unggahBerkas({ uri: lampiran, base64: lampiranB64, mime: lampiranMime, nama: lampiranNama })];
    }

    const r = await request('/requests', {
      method: 'POST',
      headers: { 'Idempotency-Key': payload.idempotencyKey || uuid() },
      body: {
        type, start_date: mulai || tanggal || undefined, end_date: selesai || undefined,
        reason: alasan || undefined, details, ...(attachment_ids ? { attachment_ids } : {}),
      },
    });
    return mapRequest(r.data);
  },

  /* ---------- HR / atasan ---------- */
  // Alur persetujuan sebenarnya menurut server, per jenis pengajuan frontend.
  // Dipakai pratinjau di form pengajuan supaya tidak lagi menebak dari profil.
  async alurPersetujuan() {
    const r = await request('/request-types');
    const out = {};
    for (const t of r.data || []) {
      const jenisId = CODE_TO_TYPE[t.code];
      if (!jenisId) continue;
      let n = 0;
      out[jenisId] = (t.approval_flow || []).map((s) => (
        s.type === 'hr'
          ? { l: 'HR', nama: 'Tim HR' }
          : { l: `Atasan ${++n}`, nama: (s.approver && s.approver.name) || 'Atasan' }
      ));
    }
    return out;
  },

  // Daftar karyawan aktif untuk pilihan Atasan 1/2 di form HR.
  async pilihanAtasan() {
    const r = await request('/employees');
    return (r.data || [])
      .filter((e) => e.is_active !== false)
      .map((e) => ({ id: e.id, nama: e.name, kode: e.code, jabatan: e.position }))
      .sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || '')));
  },

  async hrData() {
    const hariIni = ymd(new Date());
    const [p, d, c, empR] = await Promise.all([
      request('/approvals', { query: { status: 'pending', limit: 50 } }),
      request('/approvals', { query: { status: 'done', limit: 50 } }).catch(() => ({ data: [] })),
      request('/approvals/count').catch(() => ({ pending: 0 })),
      request('/employees').catch(() => null), // hanya HR; atasan biasa dapat 403 lalu memakai /team
    ]);

    const menunggu = p.data || [];
    const detail = {};
    await Promise.all(menunggu.slice(0, 15).map((r) =>
      request(`/requests/${r.id}`).then((x) => { detail[r.id] = x.data; }).catch(() => {})
    ));
    const requests = [
      ...menunggu.map((r) => ({ ...mapRequest({ ...r, ...(detail[r.id] || {}), employee: r.employee }), giliranSaya: true })),
      ...(d.data || []).map((r) => mapRequest(r)),
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    let employees;
    let attendance;
    if (empR) {
      const list = empR.data || [];
      employees = list.map(mapEmp);
      attendance = list
        .filter((e) => e.is_active && e.clock_in)
        .map((e) => ({
          id: `${e.id}-${hariIni}`, userId: e.id, date: hariIni,
          in: hm(e.clock_in), out: hm(e.clock_out), status: statusAbsen(e.today_status),
        }));
    } else {
      const tim = ((await real.tim().catch(() => [])) || []).filter((e) => !e.terbatas);
      employees = tim.map((e) => ({
        id: e.id, nama: e.nama, role: 'employee', aktif: true,
        jabatan: e.jabatan, departemen: e.departemen, kontrakSampai: e.kontrakSampai,
      }));
      attendance = tim
        .filter((e) => e.hariIni && e.hariIni.masuk)
        .map((e) => ({
          id: `${e.id}-${hariIni}`, userId: e.id, date: hariIni,
          in: hm(e.hariIni.masuk), out: hm(e.hariIni.keluar), status: e.hariIni.status,
        }));
    }

    return {
      employees, attendance, requests,
      summary: { hadir: 0, terlambat: 0, belumAbsen: 0, luarRadius: 0, menunggu: c.pending || 0 },
    };
  },

  approvalsCount: () => request('/approvals/count'),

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

  // replyFileId (opsional): file_id surat balasan HR, wajib untuk Surat Keterangan Kerja
  async decide(id, approve, note, replyFileId) {
    const r = await request(`/requests/${id}/${approve ? 'approve' : 'reject'}`, {
      method: 'POST',
      body: {
        note: note ? String(note).trim() : undefined,
        ...(replyFileId ? { reply_attachment_id: replyFileId } : {}),
      },
    });
    return r.data;
  },

  // Batalkan pengajuan milik sendiri (hanya saat masih menunggu)
  async cancelRequest(id) {
    const r = await request(`/requests/${id}/cancel`, { method: 'POST' });
    return r.data;
  },
  cancel(id) { return real.cancelRequest(id); },

  // Unggah surat balasan HR; mengembalikan file_id. f = asset dari DocumentPicker
  async unggahBalasan(f) {
    const nama = f.name || 'surat.pdf';
    const mime = f.mimeType || mimeDari(nama);
    let b64;
    try {
      b64 = await bacaBase64(f.uri);
    } catch (e) {
      // Cadangan: ambil isi file lewat fetch lalu ubah ke base64
      const blob = await (await fetch(f.uri)).blob();
      b64 = await new Promise((ok, gagal) => {
        const rd = new FileReader();
        rd.onloadend = () => ok(String(rd.result).split(',')[1]);
        rd.onerror = gagal;
        rd.readAsDataURL(blob);
      });
    }
    return unggahBerkas({ base64: b64, mime, nama });
  },

  async requestDetail(id) {
    const r = await request(`/requests/${id}`);
    return mapRequest(r.data);
  },

  // URL bertanda tangan hanya berlaku 5 menit, jadi diambil baru saat lampiran dibuka.
  // Mencakup lampiran karyawan dan surat balasan HR.
  async urlLampiran(requestId, fileId) {
    const r = await request(`/requests/${requestId}`);
    const d = r.data || {};
    const semua = [...(d.attachments || []), ...(d.reply_attachment ? [d.reply_attachment] : [])];
    const f = semua.find((x) => x.id === fileId);
    if (!f || !f.url) throw new Error('Lampiran tidak tersedia.');
    return f.url;
  },

  async detailAbsen(id) {
    const r = await request(`/attendance/${id}`);
    const d = r.data || r;
    return {
      id: d.id, date: day(d.date), in: hm(d.clock_in), out: hm(d.clock_out),
      status: statusAbsen(d.status),
      jarak: d.distance_m == null ? null : Math.round(Number(d.distance_m)),
      akurasi: d.accuracy_m == null ? null : Math.round(Number(d.accuracy_m)),
      lokasiNama: d.office_name || null, nama: d.employee_name || null,
      selfieUrl: d.selfie_url || null,
    };
  },

  async colleagues() {
    const r = await request('/colleagues');
    return (r.data || []).map((e) => ({ id: e.id, nama: e.name, departemen: e.department }));
  },

  // Daftarkan token push ke server. Aman dipanggil berulang; gagal diam-diam bila tidak didukung.
  async registerPush() {
    try {
      const Notifications = require('expo-notifications');
      let { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
      if (status !== 'granted') return;
      const tok = await Notifications.getDevicePushTokenAsync(); // token FCM (backend memakai firebase-admin)
      const device = await getDevice();
      if (!tok || !tok.data || !['android', 'ios'].includes(device.platform)) return;
      await request('/devices', {
        method: 'POST',
        body: { device_id: device.id, platform: device.platform, push_token: String(tok.data), push_enabled: true },
      });
    } catch (e) {
      console.warn('[push] dilewati:', e && e.message ? e.message : e);
    }
  },

  /* ---------- Notifikasi ---------- */
  async notifs() {
    const r = await request('/notifications', { query: { per_page: 50 } });
    return (r.data || []).map(mapNotif);
  },
  async readNotif(id) { await request('/notifications/read', { method: 'PATCH', body: { ids: [id] } }); },
  async readAllNotif() { await request('/notifications/read', { method: 'PATCH', body: { all: true } }); },

  /* ---------- HR: karyawan ---------- */
  async addEmployee(d) {
    const r = await request('/employees', { method: 'POST', body: bodyKaryawan(d) });
    return { ...mapEmp(r.data), passwordAwal: r.initial_password };
  },
  async updateEmployee(id, d) {
    const r = await request(`/employees/${id}`, { method: 'PATCH', body: bodyKaryawan(d) });
    return mapEmp(r.data);
  },
  async deleteEmployee(id) { await request(`/employees/${id}`, { method: 'DELETE' }); },
  async setAktif(id, aktif) { await request(`/employees/${id}/active`, { method: 'PATCH', body: { active: !!aktif } }); },
  async kirimUlangPassword(id) {
    const r = await request(`/employees/${id}/reset-password`, { method: 'POST' });
    return { passwordAwal: r.initial_password };
  },

  /* ---------- HR: shift ---------- */
  saveShift(s) {
    const body = { name: s.nama, start: s.mulai, end: s.selesai, color: s.warna || null };
    return s.id
      ? request(`/shifts/${s.id}`, { method: 'PUT', body })
      : request('/shifts', { method: 'POST', body });
  },
  deleteShift: (id) => request(`/shifts/${id}`, { method: 'DELETE' }),

  /* ---------- HR: dokumen ---------- */
  async addDokumen(employeeId, doc) { // doc: { jenis:'slip'|'kontrak', periode, label, nama, uri, mime }
    const jalur = `/employees/${employeeId}/documents`;
    const nama = doc.nama || 'berkas';
    const tipe = doc.mime || mimeDari(nama);
    let r;
    try {
      const f = new FormData();
      f.append('kind', doc.jenis);
      f.append('label', doc.label || '');
      if (doc.periode) f.append('period', doc.periode);
      f.append('file', { uri: doc.uri, name: nama, type: tipe });
      r = await request(jalur, { method: 'POST', form: f });
    } catch (e) {
      if (e && e.status) throw e;
      r = await request(jalur, {
        method: 'POST',
        body: {
          kind: doc.jenis, label: doc.label || '', ...(doc.periode ? { period: doc.periode } : {}),
          file_base64: await bacaBase64(doc.uri), file_name: nama, file_mime: tipe,
        },
      });
    }
    return mapDok(r.data);
  },
  async deleteDokumen(employeeId, docId) {
    await request(`/employees/${employeeId}/documents/${docId}`, { method: 'DELETE' });
  },
};

export const api = real;