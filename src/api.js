// ---------------------------------------------------------------------------
// LAPISAN DATA (MOCK). Semua data dinamis (jenis pengajuan, shift, lokasi,
// aturan lembur, alur persetujuan) berasal dari "master" di sini, bukan hardcode
// di layar. Untuk produksi, ganti isi fungsi dengan fetch() ke backend Anda
// dan pertahankan bentuk datanya.
// ---------------------------------------------------------------------------
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ymd, hhmm, toMin, hariKerja } from './util';

const KEY = 'hris.db.v5';
let db = null;

const mkNotif = (untuk, tipe, judul, isi, aksi, ago = 0, read = false) => ({
  id: 'N' + Date.now() + Math.random().toString(36).slice(2, 7), untuk, tipe, judul, isi, aksi, read,
  createdAt: new Date(Date.now() - ago).toISOString(),
});
const JAM = 3600e3, HARI = 24 * JAM;

const seed = () => {
  const today = new Date();
  const attendance = [];
  for (let i = 1; i <= 8; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const late = i % 3 === 0, ot = i === 1;
    attendance.push({
      id: 'A' + i, userId: 'E1', date: ymd(d),
      in: late ? '08:21' : ot ? '07:58' : '07:55', out: ot ? '18:30' : late ? '16:10' : '16:02',
      lembur: ot ? 150 : 0, status: late ? 'TERLAMBAT' : 'HADIR',
    });
  }
  const steps = (n) => ['Atasan 1', 'Atasan 2', 'HRD'].map((l, i) => ({
    level: l, status: i < n ? 'approved' : i === n ? 'pending' : 'waiting',
  }));
  return {
    master: {
      perusahaan: 'PT Contoh Nusantara',
      lokasi: [{ id: 'L1', nama: 'Kantor Pusat Jakarta', lat: -6.2088, lng: 106.8456, radius: 100, maxAkurasi: 30 }],
      shifts: [
        { id: 'S1', nama: 'Shift Pagi', mulai: '08:00', selesai: '16:00' },
        { id: 'S2', nama: 'Shift Siang', mulai: '14:00', selesai: '22:00' },
      ],
      jadwalMingguan: [null, 'S1', 'S1', 'S1', 'S2', 'S2', null], // indeks = getDay()
      hariLibur: ['2026-12-25'],
      aturanLembur: { minMenit: 30 },
      aturanAbsen: { wajibSelfie: true, tolakLokasiPalsu: true, toleransiMenit: 10 },
      approvalLevels: ['Atasan 1', 'Atasan 2', 'HRD'],
      kuotaCuti: { total: 12 },
      kebijakan: [
        { judul: 'Jam kerja & toleransi', isi: 'Keterlambatan dihitung setelah toleransi 10 menit dari jam mulai shift.' },
        { judul: 'Lembur otomatis', isi: 'Absen keluar lebih dari 30 menit setelah jam selesai dihitung lembur tanpa pengajuan.' },
        { judul: 'Cuti & izin', isi: 'Ajukan minimal 1 hari sebelumnya, kecuali sakit dan force majeure.' },
      ],
      kontakHR: { email: 'hr@perusahaan.id', telepon: '021 5555 0101', jam: 'Senin–Jumat, 08:00–16:00' },
      // grup: cuti | izin | absen | umum (menu Pengajuan) | lembur. hrOnly = cukup persetujuan HR.
      // fields: rentang (mulai–selesai), tanggal, jam (mulai–selesai), dataPribadi, alasan selalu ada.
      jenisPengajuan: [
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
      ],
    },
    employees: [
      { id: 'E1', nama: 'Rina Anggraini', email: 'rina@perusahaan.id', role: 'employee', jabatan: 'Staf Keuangan', departemen: 'Keuangan', atasan1: 'Dewi Pratama', atasan2: 'Hendra Kusuma', kontrakSampai: '2026-12-31', telepon: '0812 3456 7890', slip: ['2026-09', '2026-08', '2026-07', '2026-06'], gaji: { pokok: 8500000, transport: 750000, makan: 660000, tarifLembur: 60000, bank: 'BCA •••• 4821' } },
      { id: 'E2', nama: 'Bimo Santoso', email: 'bimo@perusahaan.id', role: 'employee', jabatan: 'Staf Gudang', departemen: 'Operasional', kontrakSampai: '2027-06-30' },
      { id: 'E3', nama: 'Nadia Aulia', email: 'nadia@perusahaan.id', role: 'employee', jabatan: 'Desainer', departemen: 'Kreatif', kontrakSampai: '2026-11-26' },
      { id: 'E4', nama: 'Yoga Pratama', email: 'yoga@perusahaan.id', role: 'employee', aktif: false, jabatan: 'Sales', departemen: 'Pemasaran', kontrakSampai: '2027-03-31' },
      { id: 'HR1', nama: 'Tim HR', email: 'hr@perusahaan.id', role: 'hr', jabatan: 'HR Manager', departemen: 'HR' },
    ],
    notifs: [
      mkNotif('E1', 'ok', 'Lembur tercatat', 'Lembur 2j 30m kemarin sudah masuk ke rekap bulan ini.', { nama: 'Tabs', params: { screen: 'Riwayat' } }, 3 * JAM),
      mkNotif('E1', 'info', 'Jadwal diperbarui', 'HRD memperbarui jadwal kerja minggu ini. Cek shift Anda.', { nama: 'Jadwal' }, 1 * HARI),
      mkNotif('E1', 'warn', 'Kontrak segera berakhir', 'Kontrak kerja Anda berakhir 31 Des 2026. Hubungi HR untuk perpanjangan.', { nama: 'Tabs', params: { screen: 'Dokumen' } }, 2 * HARI),
      mkNotif('E1', 'ok', 'Slip gaji September terbit', 'Slip gaji bulan September sudah bisa diunduh.', { nama: 'Tabs', params: { screen: 'Dokumen' } }, 4 * HARI, true),
      mkNotif('hr', 'info', 'Pengajuan baru', 'Bimo Santoso mengajukan Izin hari ini.', { nama: 'HRDetail', params: { id: 'R1' } }, 2 * JAM),
      mkNotif('hr', 'info', 'Pengajuan baru', 'Nadia Aulia mengajukan Sakit hari ini.', { nama: 'HRDetail', params: { id: 'R2' } }, 5 * JAM),
      mkNotif('hr', 'warn', 'Kontrak segera habis', 'Kontrak Nadia Aulia berakhir 28 hari lagi.', { nama: 'Info', params: { type: 'hr-kontrak' } }, 1 * HARI),
      mkNotif('hr', 'warn', 'Absen di luar radius', '3 absensi tercatat di luar radius kantor.', { nama: 'Info', params: { type: 'hr-rekap' } }, 2 * HARI, true),
    ],
    attendance, pendingSync: 2, luarRadius: 3,
    requests: [
      { id: 'R1', userId: 'E2', nama: 'Bimo Santoso', jenisId: 'pribadi', jenisNama: 'Izin Keperluan Pribadi', hrOnly: true, data: { tanggal: ymd(today), alasan: 'Keperluan keluarga mendadak' }, steps: [{ level: 'HRD', status: 'pending' }], status: 'pending', createdAt: new Date().toISOString() },
      { id: 'R2', userId: 'E3', nama: 'Nadia Aulia', jenisId: 'sakit', jenisNama: 'Cuti Sakit', hrOnly: true, data: { mulai: ymd(today), selesai: ymd(today), hari: 1, alasan: 'Demam dan rawat jalan' }, steps: [{ level: 'HRD', status: 'pending' }], status: 'pending', createdAt: new Date().toISOString() },
    ],
  };
};

async function get() {
  if (!db) { const r = await AsyncStorage.getItem(KEY); db = r ? JSON.parse(r) : seed(); if (!db.notifs) db.notifs = []; }
  return db;
}
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(db));
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));

export const shiftOf = (master, date) => {
  if (master.hariLibur.includes(ymd(date))) return null;
  const id = master.jadwalMingguan[date.getDay()];
  return master.shifts.find((s) => s.id === id) || null;
};

export const api = {
  async login(email, password) {
    const d = await get(); await wait();
    const u = d.employees.find((e) => e.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || !password) throw new Error('Email atau kata sandi salah.'); // demo: sandi apa pun diterima
    return u;
  },
  async master() { return (await get()).master; },
  async saveMaster(patch) { const d = await get(); Object.assign(d.master, patch); await save(); },
  async myData(userId) {
    const d = await get(); const now = new Date();
    const today = d.attendance.find((a) => a.userId === userId && a.date === ymd(now)) || null;
    const history = d.attendance.filter((a) => a.userId === userId).sort((a, b) => b.date.localeCompare(a.date));
    const requests = d.requests.filter((r) => r.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const dipakai = requests.filter((r) => r.jenisId === 'cuti' && r.status !== 'rejected' && r.status !== 'cancelled').reduce((s, r) => s + (r.data.hari || 0), 0);
    const emp = d.employees.find((e) => e.id === userId);
    const total = emp && emp.kuotaCuti != null ? emp.kuotaCuti : d.master.kuotaCuti.total; // jatah cuti per karyawan
    return {
      pendingSync: d.pendingSync || 0, today, history, requests,
      dokumen: (emp && emp.dokumen) || [], // slip gaji & kontrak kerja yang diunggah HR
      kuota: { total, sisa: total - dipakai },
    };
  },
  async clockIn(userId, info) {
    const d = await get(); await wait(); const now = new Date();
    const shift = shiftOf(d.master, now);
    const late = shift && toMin(hhmm(now)) > toMin(shift.mulai) + d.master.aturanAbsen.toleransiMenit;
    const rec = { id: 'A' + Date.now(), userId, date: ymd(now), in: hhmm(now), out: null, lembur: 0, status: late ? 'TERLAMBAT' : 'HADIR', jarak: info.jarak, foto: info.foto };
    d.attendance.push(rec); await save(); return rec;
  },
  async clockOut(userId) {
    const d = await get(); await wait(); const now = new Date();
    const rec = d.attendance.find((a) => a.userId === userId && a.date === ymd(now));
    if (!rec) throw new Error('Anda belum absen masuk hari ini.');
    rec.out = hhmm(now);
    const shift = shiftOf(d.master, now);
    if (shift) { // lembur otomatis, tanpa pengajuan
      const lebih = toMin(rec.out) - toMin(shift.selesai);
      rec.lembur = lebih >= d.master.aturanLembur.minMenit ? lebih : 0;
    }
    if (rec.lembur) d.notifs.push(mkNotif(userId, 'ok', 'Lembur tercatat', `Lembur ${Math.floor(rec.lembur / 60)}j ${String(rec.lembur % 60).padStart(2, '0')}m hari ini masuk ke rekap.`, { nama: 'Tabs', params: { screen: 'Riwayat' } }));
    await save(); return rec;
  },
  async submitRequest(user, payload) {
    const d = await get(); await wait();
    const levels = payload.hrOnly ? ['HRD'] : d.master.approvalLevels;
    const steps = levels.map((l, i) => ({ level: l, status: i === 0 ? 'pending' : 'waiting' }));
    const r = { id: 'R' + Date.now(), userId: user.id, nama: user.nama, ...payload, steps, status: 'pending', createdAt: new Date().toISOString() };
    d.requests.push(r);
    d.notifs.push(mkNotif(user.id, 'info', 'Pengajuan terkirim', `${payload.jenisNama} Anda menunggu persetujuan ${levels[0] === 'HRD' ? 'HR' : levels[0]}.`, { nama: 'Status' }));
    d.notifs.push(mkNotif('hr', 'info', 'Pengajuan baru', `${user.nama} mengajukan ${payload.jenisNama}.`, { nama: 'HRDetail', params: { id: r.id } }));
    await save(); return r;
  },
  async notifs(user) {
    const d = await get(); const k = user.role === 'hr' ? 'hr' : user.id;
    return d.notifs.filter((n) => n.untuk === k).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async readNotif(id) { const d = await get(); const n = d.notifs.find((x) => x.id === id); if (n) n.read = true; await save(); },
  async readAllNotif(user) { const d = await get(); const k = user.role === 'hr' ? 'hr' : user.id; d.notifs.forEach((n) => { if (n.untuk === k) n.read = true; }); await save(); },
  async cancelRequest(id) { const d = await get(); const r = d.requests.find((x) => x.id === id); if (r) r.status = 'cancelled'; await save(); },

  /* ---------- Karyawan ---------- */
  async addEmployee(e) { const d = await get(); d.employees.push({ id: 'E' + Date.now(), role: 'employee', aktif: true, ...e }); await save(); },
  async updateEmployee(id, patch) {
    const d = await get(); const e = d.employees.find((x) => x.id === id); if (!e) return;
    const lama = e.nama; Object.assign(e, patch);
    if (patch.nama && patch.nama !== lama) d.requests.forEach((r) => { if (r.userId === id) r.nama = patch.nama; });
    await save();
  },
  // Hapus permanen karyawan beserta absensi, pengajuan, notifikasi, dan dokumennya
  async deleteEmployee(id) {
    const d = await get(); await wait();
    const e = d.employees.find((x) => x.id === id);
    if (!e || e.role !== 'employee') throw new Error('Data karyawan tidak dapat dihapus.');
    d.employees = d.employees.filter((x) => x.id !== id);
    d.attendance = d.attendance.filter((a) => a.userId !== id);
    d.requests = d.requests.filter((r) => r.userId !== id);
    d.notifs = d.notifs.filter((n) => n.untuk !== id);
    await save();
  },

  /* ---------- Shift ---------- */
  async saveShift(s) {
    const d = await get(); await wait();
    const m = d.master;
    if (s.id) {
      const x = m.shifts.find((v) => v.id === s.id);
      if (!x) throw new Error('Shift tidak ditemukan.');
      Object.assign(x, { nama: s.nama, mulai: s.mulai, selesai: s.selesai, warna: s.warna });
    } else {
      m.shifts.push({ id: 'S' + Date.now(), nama: s.nama, mulai: s.mulai, selesai: s.selesai, warna: s.warna });
    }
    await save();
  },
  async deleteShift(id) {
    const d = await get(); await wait();
    if (d.master.jadwalMingguan.includes(id)) throw new Error('Shift masih dipakai di jadwal mingguan.');
    d.master.shifts = d.master.shifts.filter((x) => x.id !== id);
    d.employees.forEach((e) => { if (e.shiftId === id) e.shiftId = ''; });
    await save();
  },

  /* ---------- Dokumen karyawan (slip gaji, kontrak kerja) ---------- */
  async addDokumen(userId, doc) {
    const d = await get(); await wait();
    const e = d.employees.find((x) => x.id === userId);
    if (!e) throw new Error('Karyawan tidak ditemukan.');
    e.dokumen = e.dokumen || [];
    e.dokumen.push({ id: 'D' + Date.now(), ...doc, diunggah: new Date().toISOString() });
    d.notifs.push(mkNotif(userId, 'ok', doc.jenis === 'slip' ? 'Slip gaji baru' : 'Kontrak kerja baru', `${doc.label} sudah tersedia di menu Dokumen.`, { nama: 'Tabs', params: { screen: 'Dokumen' } }));
    await save();
  },
  async deleteDokumen(userId, docId) {
    const d = await get(); await wait();
    const e = d.employees.find((x) => x.id === userId);
    if (e && e.dokumen) e.dokumen = e.dokumen.filter((x) => x.id !== docId);
    await save();
  },

  async hrData() {
    const d = await get(); const t = ymd(new Date());
    const hadirHariIni = d.attendance.filter((a) => a.date === t);
    const pegawai = d.employees.filter((e) => e.role === 'employee');
    return {
      employees: d.employees, attendance: d.attendance,
      requests: [...d.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      summary: {
        hadir: hadirHariIni.length, terlambat: hadirHariIni.filter((a) => a.status === 'TERLAMBAT').length,
        belumAbsen: Math.max(0, pegawai.length - hadirHariIni.length), luarRadius: d.luarRadius || 0, menunggu: d.requests.filter((r) => r.status === 'pending').length,
      },
    };
  },
  async decide(id, approve, note, by) {
    const d = await get(); await wait(); const r = d.requests.find((x) => x.id === id);
    const i = r.steps.findIndex((s) => s.status === 'pending'); if (i < 0) return;
    Object.assign(r.steps[i], { status: approve ? 'approved' : 'rejected', by, note, at: new Date().toISOString() });
    if (!approve) { r.status = 'rejected'; r.note = note; }
    else if (r.steps[i + 1]) r.steps[i + 1].status = 'pending';
    else r.status = 'approved';
    const aksi = { nama: 'Status' };
    if (!approve) d.notifs.push(mkNotif(r.userId, 'bad', 'Pengajuan ditolak', `${r.jenisNama} ditolak oleh ${by}${note ? `: ${note}` : '.'}`, aksi));
    else if (r.status === 'approved') d.notifs.push(mkNotif(r.userId, 'ok', 'Pengajuan disetujui', `${r.jenisNama} Anda telah disetujui sepenuhnya.`, aksi));
    else d.notifs.push(mkNotif(r.userId, 'info', 'Pengajuan diproses', `${r.jenisNama} disetujui ${by}, lanjut ke ${r.steps[i + 1].level}.`, aksi));
    await save();
  },
  hariKerja,
};