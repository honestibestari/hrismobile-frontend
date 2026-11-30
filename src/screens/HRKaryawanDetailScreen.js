import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Card, Avatar, Btn, Pr, Field, Bar, Empty, SectionHead, Mut, useToast, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { sisaHari } from '../util';
import { tglValid, fdmy, cutiDipakai } from '../hrData';

const s = (v) => (v == null ? '' : String(v));

export default function HRKaryawanDetailScreen({ navigation, route }) {
  const { hr, master, updateEmployee } = useApp();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);

  const e = hr && hr.employees.find((x) => x.id === (route.params && route.params.id));
  if (!e || !master) {
    return (
      <Screen>
        <Header title="Detail karyawan" onBack={() => navigation.goBack()} />
        <Empty icon="user" title="Karyawan tidak ditemukan" />
      </Screen>
    );
  }

  const maks = master.kuotaCuti.total;
  const total = e.kuotaCuti != null ? e.kuotaCuti : maks;
  const sisa = total - cutiDipakai(hr, e.id);
  const sk = sisaHari(e.kontrakSampai);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const t = (k) => s(f[k]).trim();

  const mulaiEdit = () => {
    setF({
      nama: e.nama, jabatan: s(e.jabatan), departemen: s(e.departemen), kontrakSampai: s(e.kontrakSampai), kuotaCuti: String(total),
      alamat: s(e.alamat), telepon: s(e.telepon), email: s(e.email), rekening: s(e.rekening || (e.gaji && e.gaji.bank)), kontakDarurat: s(e.kontakDarurat),
    });
    setEdit(true);
  };

  async function simpan() {
    const kosong = [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['telepon', 'Nomor telepon'], ['kontrakSampai', 'Tanggal kontrak']].find(([k]) => !t(k));
    if (kosong) return toast(`${kosong[1]} tidak boleh kosong`);
    if (!/^\S+@\S+\.\S+$/.test(t('email'))) return toast('Format email tidak valid');
    if (!tglValid(t('kontrakSampai'))) return toast('Tanggal kontrak harus berformat TTTT-BB-HH');
    const kq = Number(t('kuotaCuti'));
    if (t('kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return toast(`Kuota cuti harus 0–${maks} hari`);
    const lain = hr.employees.filter((x) => x.id !== e.id);
    if (lain.some((x) => x.nama.toLowerCase() === t('nama').toLowerCase())) return toast('Nama sudah dipakai');
    if (lain.some((x) => x.email.toLowerCase() === t('email').toLowerCase())) return toast('Email sudah terdaftar');
    setBusy(true);
    try {
      await updateEmployee(e.id, {
        nama: t('nama'), jabatan: t('jabatan'), departemen: t('departemen'), kontrakSampai: t('kontrakSampai'), kuotaCuti: kq,
        alamat: t('alamat'), telepon: t('telepon'), email: t('email'), rekening: t('rekening'), kontakDarurat: t('kontakDarurat'),
      });
      setEdit(false); setBusy(false);
      toast('Data karyawan diperbarui');
    } catch (err) { setBusy(false); toast('Gagal menyimpan data'); }
  }

  const pribadi = [
    ['Alamat', e.alamat], ['Nomor telepon', e.telepon], ['Email', e.email],
    ['Rekening', e.rekening || (e.gaji && e.gaji.bank)], ['Kontak darurat', e.kontakDarurat],
  ];

  return (
    <Screen>
      <Header title="Detail karyawan" onBack={() => navigation.goBack()} />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={initial(e.nama)} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{e.nama}</Text>
          <Mut>{e.jabatan} · {e.departemen}</Mut>
        </View>
        {edit ? null : <Btn sm title="Edit" onPress={mulaiEdit} />}
      </Card>

      {edit ? (
        <>
          <SectionHead title="Informasi pekerjaan" />
          <Card style={{ gap: 14 }}>
            <Field label="Nama lengkap" value={f.nama} onChangeText={set('nama')} />
            <Field label="Jabatan" value={f.jabatan} onChangeText={set('jabatan')} />
            <Field label="Departemen" value={f.departemen} onChangeText={set('departemen')} />
          </Card>
          <SectionHead title="Kontrak & cuti" />
          <Card style={{ gap: 14 }}>
            <Field label="Kontrak berakhir (TTTT-BB-HH)" value={f.kontrakSampai} onChangeText={set('kontrakSampai')} keyboardType="numbers-and-punctuation" />
            <Field label={`Jatah cuti tahunan (0–${maks} hari)`} value={f.kuotaCuti} onChangeText={set('kuotaCuti')} keyboardType="number-pad" />
          </Card>
          <SectionHead title="Data pribadi" />
          <Card style={{ gap: 14 }}>
            <Field label="Alamat" value={f.alamat} onChangeText={set('alamat')} />
            <Field label="Nomor telepon" value={f.telepon} onChangeText={set('telepon')} keyboardType="phone-pad" />
            <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Rekening" value={f.rekening} onChangeText={set('rekening')} />
            <Field label="Kontak darurat" value={f.kontakDarurat} onChangeText={set('kontakDarurat')} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Btn variant="outline" title="Batal" style={{ flex: 1 }} onPress={() => setEdit(false)} disabled={busy} />
            <Btn title="Simpan" style={{ flex: 1 }} onPress={simpan} disabled={busy} />
          </View>
        </>
      ) : (
        <>
          <SectionHead title="Informasi pekerjaan" />
          <Card>
            <Pr l="Departemen" v={e.departemen || '-'} />
            <Pr l="Jabatan" v={e.jabatan || '-'} />
          </Card>

          <SectionHead title="Data pribadi" />
          <Card>{pribadi.map(([l, v]) => <Pr key={l} l={l} v={v || '-'} />)}</Card>

          <SectionHead title="Kontrak" />
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Mut>Berlaku sampai</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{fdmy(e.kontrakSampai)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Mut>Sisa masa kontrak</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: sk != null && sk < 0 ? C.bad : C.ink }}>{sk == null ? '-' : `${sk} hari`}</Text>
            </View>
            <Bar pct={sk == null ? 0 : Math.max(4, Math.min(100, (sk / 365) * 100))} />
          </Card>

          <SectionHead title="Kuota cuti" />
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Mut>Sisa cuti tahunan</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{sisa} / {total} hari</Text>
            </View>
            <Bar pct={total ? (sisa / total) * 100 : 0} />
          </Card>
        </>
      )}
    </Screen>
  );
}