import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Screen, Header, Mut, Field, Btn, Card, SectionHead, IconTile } from '../ui';
import { useApp } from '../store';
import { ymd } from '../util';
import { tglValid } from '../hrData';
import Pilih from '../pilih';

// Field mengikuti POST /hr/employees di PDF:
// name, position, department, email, default_shift, supervisor_1_id, supervisor_2_id, contract_end_date, annual_quota.
// Password TIDAK diisi HR: dibuat otomatis oleh sistem dan dikirim ke email karyawan.
export default function HRKaryawanBaruScreen({ navigation }) {
  const { hr, master, addEmployee } = useApp();
  const maks = master ? master.kuotaCuti.total : 12;
  const shifts = master ? master.shifts : [];
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '',
    shift: shifts[0] ? shifts[0].id : '', atasan1: '', atasan2: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const t = (k) => String(f[k]).trim();

  const pegawai = (hr ? hr.employees : []).filter((e) => e.role === 'employee' && e.aktif !== false);
  const opsiAtasan = [['', 'Tidak ada'], ...pegawai.map((e) => [e.id, `${e.nama} · ${e.jabatan || '-'}`])];

  function toastErr(m) { Alert.alert('Lengkapi data', m); }

  async function simpan() {
    const kosong = [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['kontrakSampai', 'Tanggal kontrak']].find(([k]) => !t(k));
    if (kosong) return toastErr(`${kosong[1]} wajib diisi`);
    if (!/^\S+@\S+\.\S+$/.test(t('email'))) return toastErr('Format email tidak valid');
    if (!tglValid(t('kontrakSampai'))) return toastErr('Tanggal kontrak harus berformat TTTT-BB-HH');
    const kq = Number(t('kuotaCuti'));
    if (t('kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return toastErr(`Kuota cuti harus 0–${maks} hari`);
    if (f.atasan1 && f.atasan1 === f.atasan2) return toastErr('Atasan 1 dan Atasan 2 tidak boleh orang yang sama');
    if ((hr ? hr.employees : []).some((e) => e.email.toLowerCase() === t('email').toLowerCase())) return toastErr('Email sudah terdaftar');

    const a1 = pegawai.find((e) => e.id === f.atasan1);
    const a2 = pegawai.find((e) => e.id === f.atasan2);
    setBusy(true);
    try {
      await addEmployee({
        nama: t('nama'), jabatan: t('jabatan'), departemen: t('departemen'), email: t('email'),
        shift: f.shift, atasan1Id: f.atasan1 || null, atasan2Id: f.atasan2 || null,
        atasan1: a1 ? a1.nama : null, atasan2: a2 ? a2.nama : null,
        kontrakSampai: t('kontrakSampai'), kuotaCuti: kq,
      });
      Alert.alert('Akun dibuat', `Password awal dikirim ke ${t('email')}. Karyawan wajib menggantinya saat login pertama.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      setBusy(false);
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan.');
    }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />

      <Card style={{ flexDirection: 'row', gap: 12 }}>
        <IconTile icon="mail" size={38} />
        <View style={{ flex: 1 }}>
          <Mut>Password awal dibuat otomatis dan dikirim ke email karyawan. HR tidak melihat password. Pastikan email benar.</Mut>
        </View>
      </Card>
      <Mut>Tanda * wajib diisi.</Mut>

      <SectionHead title="Informasi pekerjaan" />
      <Card style={{ gap: 14 }}>
        <Field label="Nama lengkap *" value={f.nama} onChangeText={set('nama')} />
        <Field label="Jabatan *" value={f.jabatan} onChangeText={set('jabatan')} />
        <Field label="Departemen *" value={f.departemen} onChangeText={set('departemen')} />
        <Field label="Email *" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
      </Card>

      <SectionHead title="Jadwal & atasan" />
      <Card style={{ gap: 14 }}>
        <Pilih label="Shift default" value={f.shift} onChange={set('shift')} options={shifts.map((s) => [s.id, `${s.nama} · ${s.mulai}–${s.selesai}`])} />
        <Pilih label="Atasan 1" value={f.atasan1} onChange={set('atasan1')} options={opsiAtasan} />
        <Pilih label="Atasan 2" value={f.atasan2} onChange={set('atasan2')} options={opsiAtasan} />
        <Mut>Tanpa atasan, tahap persetujuan atasan dilewati dan pengajuan langsung ke HR.</Mut>
      </Card>

      <SectionHead title="Kontrak & cuti" />
      <Card style={{ gap: 14 }}>
        <Field label="Kontrak berakhir * (TTTT-BB-HH)" value={f.kontrakSampai} onChangeText={set('kontrakSampai')} keyboardType="numbers-and-punctuation" />
        <Field label={`Jatah cuti tahunan (0–${maks} hari)`} value={f.kuotaCuti} onChangeText={set('kuotaCuti')} keyboardType="number-pad" />
      </Card>

      <Mut>Data pribadi (alamat, telepon, rekening, kontak darurat) diisi karyawan sendiri lewat pengajuan Ubah Data Pribadi.</Mut>
      <Btn title={busy ? 'Menyimpan…' : 'Buat akun karyawan'} onPress={simpan} disabled={busy} />
    </Screen>
  );
}