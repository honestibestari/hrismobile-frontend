export const pad = (n) => String(n).padStart(2, '0');
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BLN_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const asDate = (s) => (typeof s === 'string' ? new Date(s + 'T00:00:00') : s);
export const tgl = (s) => { const d = asDate(s); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
// Tanggal dengan nama bulan penuh, mis. "3 November 2026" (dipakai di kartu Beranda)
export const tglPanjang = (s) => { const d = asDate(s); return `${d.getDate()} ${BLN_FULL[d.getMonth()]} ${d.getFullYear()}`; };
export const hari = (s) => HARI[asDate(s).getDay()];
export const bulanPanjang = (ym) => { const [y, m] = ym.split('-'); return `${BLN_FULL[Number(m) - 1]} ${y}`; };
export const durasi = (m) => `${Math.floor(m / 60)}j ${pad(m % 60)}m`;
// Jarak dua koordinat (meter) - rumus haversine
export function jarak(lat1, lng1, lat2, lng2) {
  const R = 6371000, r = (x) => (x * Math.PI) / 180;
  const dl = r(lat2 - lat1), dn = r(lng2 - lng1);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Jumlah hari kerja (Sen-Jum) di luar hari libur nasional/cuti bersama
export function hariKerja(a, b, libur = []) {
  let n = 0;
  const d = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const end = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  while (d <= end) {
    const w = d.getDay();
    if (w !== 0 && w !== 6 && !libur.includes(ymd(d))) n++;
    d.setDate(d.getDate() + 1);
  }
  return n;
}
export const ringkasTanggal = (r) => {
  const x = r.data || {};
  if (x.mulai) return x.selesai && x.selesai !== x.mulai ? `${tgl(x.mulai)} – ${tgl(x.selesai)}` : tgl(x.mulai);
  return x.tanggal ? tgl(x.tanggal) : '';
};

export const sapaan = (d = new Date()) => { const h = d.getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
export const waktuRelatif = (iso) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'Baru saja';
  if (m < 60) return `${m} menit lalu`;
  const j = Math.floor(m / 60);
  if (j < 24) return `${j} jam lalu`;
  const h = Math.floor(j / 24);
  return h < 7 ? `${h} hari lalu` : tgl(new Date(iso));
};
export const sisaHari = (k) => (k ? Math.ceil((new Date(k + 'T00:00:00') - new Date()) / 864e5) : null);
export const bulanIni = () => new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' });

export const rupiah = (n) => 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Rincian slip gaji per bulan dari data gaji karyawan (contoh perhitungan)
export function slipDari(emp, ym) {
  const g = emp && emp.gaji; if (!g) return null;
  const jamLembur = Number(ym.split('-')[1]) % 3;
  const pendapatan = [['Gaji pokok', g.pokok], ['Tunjangan transport', g.transport], ['Tunjangan makan', g.makan]];
  if (jamLembur) pendapatan.push([`Lembur (${jamLembur} jam)`, jamLembur * g.tarifLembur]);
  const bruto = pendapatan.reduce((s, x) => s + x[1], 0);
  const potongan = [['BPJS Kesehatan (1%)', g.pokok * 0.01], ['BPJS JHT (2%)', g.pokok * 0.02], ['BPJS JP (1%)', g.pokok * 0.01], ['PPh 21', Math.round((bruto * 0.015) / 1000) * 1000]];
  const totalPotongan = potongan.reduce((s, x) => s + x[1], 0);
  return { pendapatan, potongan, bruto, totalPotongan, bersih: bruto - totalPotongan };
}