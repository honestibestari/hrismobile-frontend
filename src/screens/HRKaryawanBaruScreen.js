import React, { useEffect, useState } from 'react';
import { Screen, Header, Mut, Btn, useToast } from '../ui';
import { useApp } from '../store';
import { ymd } from '../util';
import { validasiKaryawan, dataKaryawan } from '../hrData';
import { KaryawanForm } from '../FormKaryawan';
import { api } from '../api';
import KredensialModal from '../KredensialModal';

export default function HRKaryawanBaruScreen({ navigation }) {
  const { hr, master, addEmployee } = useApp();
  const toast = useToast();
  const maks = master ? master.kuotaCuti.total : 12;
  const [busy, setBusy] = useState(false);
  const [kred, setKred] = useState(null); // { email, password } setelah karyawan tersimpan
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '', telepon: '',
    shiftId: '', atasan1: '', atasan2: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
    alamat: '', rekening: '', kontakDarurat: '',
  });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const [atasanOpsi, setAtasanOpsi] = useState([]);
  useEffect(() => { api.pilihanAtasan().then(setAtasanOpsi).catch(() => setAtasanOpsi([])); }, []);

  async function simpan() {
    const err = validasiKaryawan(f, maks, hr ? hr.employees : []);
    if (err) return toast(err);
    setBusy(true);
    try {
      const r = await addEmployee(dataKaryawan(f));
      const pw = r && r.passwordAwal;
      setBusy(false);

      if (pw) {
        // Tampilkan email dan password sementara; kembali ke daftar setelah jendela ditutup
        setKred({ email: (r && r.email) || f.email.trim(), password: pw });
      } else {
        toast('Karyawan ditambahkan');
        navigation.goBack();
      }
    } catch (e) {
      setBusy(false);
      toast(e.message || 'Gagal menyimpan karyawan');
    }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />
      <Mut>Tanda * wajib diisi. Password sementara dibuat otomatis dan ditampilkan setelah karyawan disimpan.</Mut>
      <KaryawanForm f={f} set={set} master={master} atasanOpsi={atasanOpsi} />
      <Btn title={busy ? 'Menyimpan…' : 'Simpan karyawan'} onPress={simpan} disabled={busy} />
      <KredensialModal
        data={kred}
        onClose={() => { setKred(null); navigation.goBack(); }}
      />
    </Screen>
  );
}