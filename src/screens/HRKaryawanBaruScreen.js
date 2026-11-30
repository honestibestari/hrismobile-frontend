import React, { useState } from 'react';
import { Screen, Header, Mut, Field, Btn, Card, SectionHead, useToast } from '../ui';
import { useApp } from '../store';
import { ymd } from '../util';
import { tglValid } from '../hrData';

export default function HRKaryawanBaruScreen({ navigation }) {
  const { hr, master, addEmployee } = useApp();
  const toast = useToast();
  const maks = master ? master.kuotaCuti.total : 12;
  const [f, setF] = useState({
    nama: '', jabatan: '', departemen: '', email: '', telepon: '',
    kontrakSampai: ymd(new Date(Date.now() + 365 * 864e5)), kuotaCuti: String(maks),
    alamat: '', rekening: '', kontakDarurat: '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const t = (k) => String(f[k]).trim();

  async function simpan() {
    const kosong = [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['telepon', 'Nomor telepon']].find(([k]) => !t(k));
    if (kosong) return toast(`${kosong[1]} wajib diisi`);
    if (!/^\S+@\S+\.\S+$/.test(t('email'))) return toast('Format email tidak valid');
    if (!tglValid(t('kontrakSampai'))) return toast('Tanggal kontrak harus berformat TTTT-BB-HH');
    const kq = Number(t('kuotaCuti'));
    if (t('kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return toast(`Kuota cuti harus 0–${maks} hari`);
    const ada = hr ? hr.employees : [];
    if (ada.some((e) => e.nama.toLowerCase() === t('nama').toLowerCase())) return toast('Nama sudah dipakai');
    if (ada.some((e) => e.email.toLowerCase() === t('email').toLowerCase())) return toast('Email sudah terdaftar');
    setBusy(true);
    try {
      await addEmployee({
        nama: t('nama'), jabatan: t('jabatan'), departemen: t('departemen'), email: t('email'), telepon: t('telepon'),
        kontrakSampai: t('kontrakSampai'), kuotaCuti: kq, alamat: t('alamat'), rekening: t('rekening'), kontakDarurat: t('kontakDarurat'),
      });
      toast('Karyawan ditambahkan');
      navigation.goBack();
    } catch (e) { setBusy(false); toast('Gagal menyimpan karyawan'); }
  }

  return (
    <Screen>
      <Header title="Karyawan baru" onBack={() => navigation.goBack()} />
      <Mut>Tanda * wajib diisi.</Mut>

      <SectionHead title="Informasi pekerjaan" />
      <Card style={{ gap: 14 }}>
        <Field label="Nama lengkap *" value={f.nama} onChangeText={set('nama')} />
        <Field label="Jabatan *" value={f.jabatan} onChangeText={set('jabatan')} />
        <Field label="Departemen *" value={f.departemen} onChangeText={set('departemen')} />
      </Card>

      <SectionHead title="Kontak" />
      <Card style={{ gap: 14 }}>
        <Field label="Email *" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Nomor telepon *" value={f.telepon} onChangeText={set('telepon')} keyboardType="phone-pad" />
      </Card>

      <SectionHead title="Kontrak & cuti" />
      <Card style={{ gap: 14 }}>
        <Field label="Kontrak berakhir (TTTT-BB-HH)" value={f.kontrakSampai} onChangeText={set('kontrakSampai')} keyboardType="numbers-and-punctuation" />
        <Field label={`Jatah cuti tahunan (0–${maks} hari)`} value={f.kuotaCuti} onChangeText={set('kuotaCuti')} keyboardType="number-pad" />
      </Card>

      <SectionHead title="Data pribadi lainnya" />
      <Card style={{ gap: 14 }}>
        <Field label="Alamat" value={f.alamat} onChangeText={set('alamat')} />
        <Field label="Rekening" value={f.rekening} onChangeText={set('rekening')} />
        <Field label="Kontak darurat" value={f.kontakDarurat} onChangeText={set('kontakDarurat')} />
      </Card>

      <Btn title="Simpan karyawan" onPress={simpan} disabled={busy} />
    </Screen>
  );
}