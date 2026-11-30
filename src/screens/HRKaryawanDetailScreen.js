import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Screen, Header, Card, Avatar, Btn, Pr, Field, Bar, Empty, SectionHead, Mut, Badge, useToast, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { sisaHari } from '../util';
import { tglValid, fdmy, cutiDipakai } from '../hrData';
import Pilih from '../pilih';

const s = (v) => (v == null ? '' : String(v));

// Yang boleh diubah HR mengikuti PATCH /hr/employees/{id} di PDF:
// jabatan, departemen, email, shift default, atasan, tanggal kontrak, kuota.
// Nama dan data pribadi tidak bisa diubah HR (data pribadi lewat pengajuan karyawan).
export default function HRKaryawanDetailScreen({ navigation, route }) {
  const { hr, master, updateEmployee, setAktif, kirimUlangPassword } = useApp();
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
  const aktif = e.aktif !== false;
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const t = (k) => s(f[k]).trim();

  const shifts = master.shifts;
  const shiftNama = (id) => { const x = shifts.find((y) => y.id === id); return x ? `${x.nama} · ${x.mulai}–${x.selesai}` : '-'; };
  const kandidat = hr.employees.filter((x) => x.role === 'employee' && x.aktif !== false && x.id !== e.id);
  const opsiAtasan = [['', 'Tidak ada'], ...kandidat.map((x) => [x.id, `${x.nama} · ${x.jabatan || '-'}`])];

  const mulaiEdit = () => {
    setF({
      jabatan: s(e.jabatan), departemen: s(e.departemen), email: s(e.email),
      shift: e.shift || (shifts[0] ? shifts[0].id : ''), atasan1: s(e.atasan1Id), atasan2: s(e.atasan2Id),
      kontrakSampai: s(e.kontrakSampai), kuotaCuti: String(total),
    });
    setEdit(true);
  };

  async function simpan() {
    const kosong = [['jabatan', 'Jabatan'], ['departemen', 'Departemen'], ['email', 'Email'], ['kontrakSampai', 'Tanggal kontrak']].find(([k]) => !t(k));
    if (kosong) return toast(`${kosong[1]} tidak boleh kosong`);
    if (!/^\S+@\S+\.\S+$/.test(t('email'))) return toast('Format email tidak valid');
    if (!tglValid(t('kontrakSampai'))) return toast('Tanggal kontrak harus berformat TTTT-BB-HH');
    const kq = Number(t('kuotaCuti'));
    if (t('kuotaCuti') === '' || !Number.isInteger(kq) || kq < 0 || kq > maks) return toast(`Kuota cuti harus 0–${maks} hari`);
    if (f.atasan1 && f.atasan1 === f.atasan2) return toast('Atasan 1 dan Atasan 2 tidak boleh sama');
    if (hr.employees.some((x) => x.id !== e.id && x.email.toLowerCase() === t('email').toLowerCase())) return toast('Email sudah terdaftar');
    const a1 = kandidat.find((x) => x.id === f.atasan1);
    const a2 = kandidat.find((x) => x.id === f.atasan2);
    setBusy(true);
    try {
      await updateEmployee(e.id, {
        jabatan: t('jabatan'), departemen: t('departemen'), email: t('email'), shift: f.shift,
        atasan1Id: f.atasan1 || null, atasan2Id: f.atasan2 || null, atasan1: a1 ? a1.nama : null, atasan2: a2 ? a2.nama : null,
        kontrakSampai: t('kontrakSampai'), kuotaCuti: kq,
      });
      setEdit(false); setBusy(false);
      toast('Data karyawan diperbarui');
    } catch (err) { setBusy(false); toast('Gagal menyimpan data'); }
  }

  function ubahStatus() {
    const judul = aktif ? `Nonaktifkan ${e.nama}?` : `Aktifkan kembali ${e.nama}?`;
    const isi = aktif ? 'Semua sesi login dicabut dan pengajuan yang masih pending dibatalkan otomatis.' : 'Karyawan bisa login lagi dengan password terakhirnya.';
    Alert.alert(judul, isi, [
      { text: 'Batal', style: 'cancel' },
      { text: aktif ? 'Nonaktifkan' : 'Aktifkan', style: aktif ? 'destructive' : 'default',
        onPress: async () => { try { await setAktif(e.id, !aktif); toast(aktif ? 'Akun dinonaktifkan' : 'Akun diaktifkan'); } catch (err) { toast('Gagal mengubah status'); } } },
    ]);
  }

  function kirimUlang() {
    Alert.alert('Kirim ulang password awal?', `Password awal baru dikirim ke ${e.email}. Password awal yang lama tidak berlaku lagi.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Kirim', onPress: async () => { try { await kirimUlangPassword(e.id); toast('Password awal baru dikirim ke email'); } catch (err) { toast('Gagal mengirim'); } } },
    ]);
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
            <Field label="Nama lengkap" value={e.nama} editable={false} />
            <Field label="Jabatan" value={f.jabatan} onChangeText={set('jabatan')} />
            <Field label="Departemen" value={f.departemen} onChangeText={set('departemen')} />
            <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
          </Card>
          <SectionHead title="Jadwal & atasan" />
          <Card style={{ gap: 14 }}>
            <Pilih label="Shift default" value={f.shift} onChange={set('shift')} options={shifts.map((x) => [x.id, `${x.nama} · ${x.mulai}–${x.selesai}`])} />
            <Pilih label="Atasan 1" value={f.atasan1} onChange={set('atasan1')} options={opsiAtasan} />
            <Pilih label="Atasan 2" value={f.atasan2} onChange={set('atasan2')} options={opsiAtasan} />
            <Mut>Perubahan atasan tidak mengubah pengajuan yang sedang berjalan.</Mut>
          </Card>
          <SectionHead title="Kontrak & cuti" />
          <Card style={{ gap: 14 }}>
            <Field label="Kontrak berakhir (TTTT-BB-HH)" value={f.kontrakSampai} onChangeText={set('kontrakSampai')} keyboardType="numbers-and-punctuation" />
            <Field label={`Jatah cuti tahunan (0–${maks} hari)`} value={f.kuotaCuti} onChangeText={set('kuotaCuti')} keyboardType="number-pad" />
          </Card>
          <Mut>Nama dan data pribadi tidak bisa diubah HR. Karyawan mengubahnya lewat pengajuan.</Mut>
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
            <Pr l="Shift default" v={shiftNama(e.shift)} />
            <Pr l="Atasan 1" v={e.atasan1 || '-'} />
            <Pr l="Atasan 2" v={e.atasan2 || '-'} />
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

          <SectionHead title="Akun" />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Mut>Status akun</Mut>
              <Badge label={aktif ? 'Aktif' : 'Nonaktif'} color={aktif ? C.ok : C.mut} bg={aktif ? undefined : C.line} />
            </View>
            {e.mustChangePassword ? (
              <>
                <Mut style={{ color: C.clay }}>Belum login pertama kali. Password awal belum diganti.</Mut>
                <Btn variant="outline" title="Kirim ulang password awal" onPress={kirimUlang} />
              </>
            ) : null}
          </Card>
          <Btn variant={aktif ? 'danger' : 'primary'} title={aktif ? 'Nonaktifkan akun' : 'Aktifkan kembali'} onPress={ubahStatus} />
        </>
      )}
    </Screen>
  );
}