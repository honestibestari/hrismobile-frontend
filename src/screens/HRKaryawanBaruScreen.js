import React, { useState } from 'react';
import { Alert } from 'react-native';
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
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '', telepon: '',
    shiftId: '', atasan1: '', atasan2: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
    alamat: '', rekening: '', kontakDarurat: '',
  });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  async function simpan() {
    const err = validasiKaryawan(f, maks, hr ? hr.employees : []);
    if (err) return toast(err);
    setBusy(true);
    try {
      const r = await addEmployee(dataKaryawan(f));
      const pw = r && r.passwordAwal;
      const nama = f.nama.trim();
      const email = f.email.trim();

      navigation.goBack(); // langsung kembali ke daftar karyawan

      if (pw) {
        Alert.alert(
          'Karyawan ditambahkan',
          `${nama}\nEmail: ${email}\n\nPassword sementara:\n${pw}\n\nBerikan ke karyawan. Password ini hanya tampil sekali dan wajib diganti saat login pertama.`,
          [
            { text: 'Salin password', onPress: () => salinTeks(pw, toast, 'Password disalin') },
            { text: 'Tutup', style: 'cancel' },
          ],
          { cancelable: false }
        );
      } else {
        toast('Karyawan ditambahkan');
      }
    } catch (e) {
      setBusy(false);
      toast(e.message || 'Gagal menyimpan karyawan');
    }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />
      <Mut>Tanda * wajib diisi.</Mut>
      <KaryawanForm
        f={f} set={set} master={master} passwordAwal=""
        onSalin={() => toast('Password dibuat otomatis setelah karyawan disimpan')}
      />
      <Btn title={busy ? 'Menyimpan…' : 'Simpan karyawan'} onPress={simpan} disabled={busy} />
    </Screen>
  );
}