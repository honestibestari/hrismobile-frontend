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
export const menungguHR = (r) => r.status === 'pending' && !!stepAktif(r) && stepAktif(r).level === 'HRD';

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

// ---------- Karyawan: password awal, validasi, dan bentuk data ----------
// Password awal acak 8 karakter (tanpa huruf/angka yang mirip: 0 O 1 l I).
// Catatan: ini lapisan MOCK. Di produksi, password awal dibuat dan di-hash oleh backend.
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
export const buatPasswordAwal = () => Array.from({ length: 8 }, () => ALFA[Math.floor(Math.random() * ALFA.length)]).join('');

const tt = (f, k) => String(f[k] == null ? '' : f[k]).trim();

// Mengembalikan pesan error (string) atau null bila valid. `lain` = karyawan lain (untuk cek duplikat).
export function validasiKaryawan(f, maks, lain = []) {
  const kosong = [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['telepon', 'Nomor telepon'], ['kontrakSampai', 'Tanggal kontrak']].find(([k]) => !tt(f, k));
  if (kosong) return `${kosong[1]} wajib diisi`;
  if (!/^\S+@\S+\.\S+$/.test(tt(f, 'email'))) return 'Format email tidak valid';
  if (!tglValid(tt(f, 'kontrakSampai'))) return 'Tanggal kontrak harus berformat TTTT-BB-HH';
  const kq = Number(tt(f, 'kuotaCuti'));
  if (tt(f, 'kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return `Kuota cuti harus 0–${maks} hari`;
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