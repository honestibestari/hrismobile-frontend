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