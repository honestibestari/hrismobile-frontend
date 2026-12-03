import React, { useState } from 'react';
import { Screen, Header, Mut, Btn, useToast } from '../ui';
import { useApp } from '../store';
import { ymd } from '../util';
import { validasiKaryawan, dataKaryawan } from '../hrData';
import { KaryawanForm, salinTeks } from '../FormKaryawan';

export default function HRKaryawanBaruScreen({ navigation }) {
  const { hr, master, addEmployee } = useApp();
  const toast = useToast();
  const maks = master ? master.kuotaCuti.total : 12;
  const [busy, setBusy] = useState(false);
  const [passwordAwal, setPasswordAwal] = useState(''); // diisi dari respons backend setelah simpan
  const [selesai, setSelesai] = useState(false);
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '', telepon: '',
    shiftId: '', atasan1: '', atasan2: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
    alamat: '', rekening: '', kontakDarurat: '',
  });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const salin = () => (passwordAwal ? salinTeks(passwordAwal, toast, 'Password disalin') : toast('Password awal akan dibuat oleh sistem'));

  async function simpan() {
    const err = validasiKaryawan(f, maks, hr ? hr.employees : []);
    if (err) return toast(err);
    setBusy(true);
    try {
      const r = await addEmployee(dataKaryawan(f));
      toast('Karyawan ditambahkan');
      if (r && r.passwordAwal) { setPasswordAwal(r.passwordAwal); setSelesai(true); setBusy(false); return; } // tampilkan agar HR bisa menyalinnya
      navigation.goBack();
    } catch (e) { setBusy(false); toast(e.message || 'Gagal menyimpan karyawan'); }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />
      <Mut>Tanda * wajib diisi.</Mut>
      <KaryawanForm f={f} set={set} master={master} passwordAwal={passwordAwal} onSalin={salin} />
      {selesai ? <Btn title="Selesai" onPress={() => navigation.goBack()} /> : <Btn title="Simpan karyawan" onPress={simpan} disabled={busy} />}
    </Screen>
  );
}