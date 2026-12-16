// Adaptor data HR: satu tempat membaca bentuk data dari api.hrData().
import { ymd } from './util';

export const requests = (hr) => (hr && hr.requests) || [];
export const namaPemohon = (r) => r.nama || 'Karyawan';
export const alasanOf = (r) => (r.data && r.data.alasan) || '-';
export const lampiranOf = (r) => {
  const l = r.data && r.data.lampiran;
  return l ? (typeof l === 'string' ? l : l.nama || l.name || 'Lampiran') : null;
};

export const stepAktif = (r) => (r.steps || []).find((s) => s.status === 'pending');
// Pengajuan yang sekarang menunggu keputusan HR
export const menungguHR = (r) =>
  r.status === 'pending' &&
  (r.giliranSaya === true || (!!stepAktif(r) && stepAktif(r).level === 'HRD'));
// Validasi tanggal 'YYYY-MM-DD' dan format tampilan dd/mm/yyyy
export const tglValid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(new Date(s + 'T00:00:00')) === s;
export const fdmy = (s) => (s ? s.split('-').reverse().join('/') : '-');

// Hari cuti tahunan yang sudah dipakai/diajukan seorang karyawan
export const cutiDipakai = (hr, userId) => requests(hr)
  .filter((r) => r.userId === userId && r.jenisId === 'cuti' && r.status !== 'rejected' && r.status !== 'cancelled')
  .reduce((s, r) => s + ((r.data && r.data.hari) || 0), 0);

// Rekap absen hari ini dari hr.employees + hr.attendance
export function rekapHariIni(hr) {
  if (!hr) return { rows: [], hadir: 0, terlambat: 0, belum: 0, luar: 0 };
  const t = ymd(new Date());
  const absen = (hr.attendance || []).filter((a) => a.date === t);
  const rows = (hr.employees || [])
    .filter((e) => e.role === 'employee' && e.aktif !== false)
    .map((e) => {
      const a = absen.find((x) => x.userId === e.id);
      return { nama: e.nama, masuk: a ? a.in : null, status: !a ? 'Belum absen' : a.status === 'TERLAMBAT' ? 'Terlambat' : 'Hadir' };
    })
    .sort((a, b) => (a.masuk || '99:99').localeCompare(b.masuk || '99:99'));
  return {
    rows,
    hadir: rows.filter((r) => r.status === 'Hadir').length,
    terlambat: rows.filter((r) => r.status === 'Terlambat').length,
    belum: rows.filter((r) => r.status === 'Belum absen').length,
    luar: (hr.summary && hr.summary.luarRadius) || 0,
  };
}

// ---------- Karyawan: validasi dan bentuk data ----------
const tt = (f, k) => String(f[k] == null ? '' : f[k]).trim();

// Mengembalikan pesan error (string) atau null bila valid. `lain` = karyawan lain (untuk cek duplikat).
export function validasiKaryawan(f, maks, lain = []) {
  const kosong = [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['telepon', 'Nomor telepon'], ['kontrakSampai', 'Tanggal kontrak']].find(([k]) => !tt(f, k));
  if (kosong) return `${kosong[1]} wajib diisi`;
  if (!/^\S+@\S+\.\S+$/.test(tt(f, 'email'))) return 'Format email tidak valid';
  if (!tglValid(tt(f, 'kontrakSampai'))) return 'Tanggal kontrak harus berformat TTTT-BB-HH';
  const kq = Number(tt(f, 'kuotaCuti'));
  if (tt(f, 'kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return `Kuota cuti harus 0–${maks} hari`;
  const a1 = tt(f, 'atasan1');
  const a2 = tt(f, 'atasan2');
  if (a1 && a2 && a1 === a2) return 'Atasan 1 dan Atasan 2 tidak boleh orang yang sama';
  if (lain.some((e) => e.nama.toLowerCase() === tt(f, 'nama').toLowerCase())) return 'Nama sudah dipakai';
  if (lain.some((e) => (e.email || '').toLowerCase() === tt(f, 'email').toLowerCase())) return 'Email sudah terdaftar';
  return null;
}

// Data bersih siap disimpan ke api (teks di-trim, kuota jadi angka)
export const dataKaryawan = (f) => ({
  nama: tt(f, 'nama'), jabatan: tt(f, 'jabatan'), departemen: tt(f, 'departemen'),
  email: tt(f, 'email'), telepon: tt(f, 'telepon'),
  shiftId: tt(f, 'shiftId'), atasan1: tt(f, 'atasan1'), atasan2: tt(f, 'atasan2'),
  kontrakSampai: tt(f, 'kontrakSampai'), kuotaCuti: Number(tt(f, 'kuotaCuti')),
  alamat: tt(f, 'alamat'), rekening: tt(f, 'rekening'), kontakDarurat: tt(f, 'kontakDarurat'),
});

// ---------- Shift ----------
export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']; // indeks = getDay()
export const NAMA_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const URUT_HARI = [1, 2, 3, 4, 5, 6, 0];                                             // tampil Senin..Minggu
// Ketik "0800" -> "08:00"
export const formatJam = (v) => { const d = String(v).replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
export const jamValid = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const menitJam = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const durasiShift = (mulai, selesai) => { const m = menitJam(selesai) - menitJam(mulai); const j = Math.floor(m / 60), s = m % 60; return s ? `${j} jam ${s} menit` : `${j} jam`; };
// Nama-nama hari yang memakai shift ini di jadwal mingguan
export const hariDipakai = (master, shiftId) => master.jadwalMingguan.map((id, i) => (id === shiftId ? NAMA_HARI[i] : null)).filter(Boolean);

// ---------- Dokumen (slip gaji, kontrak kerja) ----------
// Ketik "202610" -> "2026-10"
export const formatPeriode = (v) => { const d = String(v).replace(/\D/g, '').slice(0, 6); return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d; };
export const periodeValid = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export const ukuranFile = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((b || 0) / 1024))} KB`);
// Dokumen satu karyawan menurut jenis ('slip' | 'kontrak'). Yang terakhir diunggah paling atas.
export const dokumenOf = (e, jenis) => ((e && e.dokumen) || [])
  .filter((d) => d.jenis === jenis)
  .sort((a, b) => String(b.diunggah).localeCompare(String(a.diunggah)));

// Warna shift: pilihan HR, atau otomatis menurut urutan bila belum dipilih
export const WARNA_SHIFT = ['#1B56E0', '#0E7C66', '#C2410C', '#7C3AED', '#0891B2', '#BE185D'];
export const warnaShift = (master, s) => {
  if (s.warna) return s.warna;
  const i = master.shifts.findIndex((x) => x.id === s.id);
  return WARNA_SHIFT[(i < 0 ? 0 : i) % WARNA_SHIFT.length];
};

// Jumlah karyawan yang absen tiap hari pada minggu ini (Senin..Minggu), untuk grafik dashboard HR
export function kehadiranMingguan(hr) {
  const now = new Date();
  const sen = new Date(now); sen.setHours(0, 0, 0, 0); sen.setDate(sen.getDate() - ((sen.getDay() + 6) % 7));
  const total = Math.max(1, ((hr && hr.employees) || []).filter((e) => e.role === 'employee' && e.aktif !== false).length);
  const hariIni = ymd(now);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sen); d.setDate(sen.getDate() + i);
    const k = ymd(d);
    const n = ((hr && hr.attendance) || []).filter((a) => a.date === k).length;
    return { label: NAMA_PENDEK[d.getDay()], n, pct: Math.min(1, n / total), today: k === hariIni, future: k > hariIni };
  });
}