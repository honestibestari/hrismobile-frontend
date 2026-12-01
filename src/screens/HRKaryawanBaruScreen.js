import React, { useState } from 'react';
import { Screen, Header, Mut, Btn, useToast } from '../ui';
import { useApp } from '../store';
import { ymd } from '../util';
import { validasiKaryawan, dataKaryawan } from '../hrData';
import { KaryawanForm, salinTeks } from '../FormKaryawan';

// Password awal nanti dibuat oleh backend. Sementara dikosongkan: tampilan tetap ada.
// Saat backend siap, isi nilai ini dari respons server (dan tampilkan setelah simpan).
const PASSWORD_AWAL = '';

export default function HRKaryawanBaruScreen({ navigation }) {
  const { hr, master, addEmployee } = useApp();
  const toast = useToast();
  const maks = master ? master.kuotaCuti.total : 12;
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '', telepon: '',
    shiftId: '', atasan1: '', atasan2: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
    alamat: '', rekening: '', kontakDarurat: '',
  });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const salin = () => (PASSWORD_AWAL ? salinTeks(PASSWORD_AWAL, toast, 'Password disalin') : toast('Password awal akan dibuat oleh sistem'));

  async function simpan() {
    const err = validasiKaryawan(f, maks, hr ? hr.employees : []);
    if (err) return toast(err);
    setBusy(true);
    try {
      await addEmployee(dataKaryawan(f));
      toast('Karyawan ditambahkan');
      navigation.goBack();
    } catch (e) { setBusy(false); toast('Gagal menyimpan karyawan'); }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />
      <Mut>Tanda * wajib diisi.</Mut>
      <KaryawanForm f={f} set={set} master={master} passwordAwal={PASSWORD_AWAL} onSalin={salin} />
      <Btn title="Simpan karyawan" onPress={simpan} disabled={busy} />
    </Screen>
  );
}