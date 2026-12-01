import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Card, Avatar, Btn, Pr, Bar, Empty, SectionHead, Mut, useToast, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { sisaHari } from '../util';
import { fdmy, cutiDipakai, validasiKaryawan, dataKaryawan } from '../hrData';
import { KaryawanForm, PasswordAwal, salinTeks } from '../FormKaryawan';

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
  const shift = master.shifts.find((x) => x.id === e.shiftId);

  const mulaiEdit = () => {
    setF({
      nama: e.nama, jabatan: s(e.jabatan), departemen: s(e.departemen), email: s(e.email), telepon: s(e.telepon),
      shiftId: s(e.shiftId), atasan1: s(e.atasan1), atasan2: s(e.atasan2),
      kontrakSampai: s(e.kontrakSampai), kuotaCuti: String(total),
      alamat: s(e.alamat), rekening: s(e.rekening || (e.gaji && e.gaji.bank)), kontakDarurat: s(e.kontakDarurat),
    });
    setEdit(true);
  };

  async function simpan() {
    const err = validasiKaryawan(f, maks, hr.employees.filter((x) => x.id !== e.id));
    if (err) return toast(err);
    setBusy(true);
    try {
      await updateEmployee(e.id, dataKaryawan(f));
      setEdit(false); setBusy(false);
      toast('Data karyawan diperbarui');
    } catch (er) { setBusy(false); toast('Gagal menyimpan data'); }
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
          <KaryawanForm f={f} set={set} master={master} />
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
            <Pr l="Atasan 1" v={e.atasan1 || '-'} />
            <Pr l="Atasan 2" v={e.atasan2 || '-'} />
            <Pr l="Pola shift" v={shift ? shift.nama : 'Ikuti jadwal perusahaan'} />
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

          {e.password ? (
            <>
              <SectionHead title="Akun login" />
              <Card style={{ gap: 14 }}>
                {e.wajibGantiPassword ? (
                  <>
                    <PasswordAwal value={e.password} onSalin={() => salinTeks(e.password, toast, 'Password disalin')} />
                    <Mut style={{ marginTop: -6 }}>Karyawan belum mengganti password awal ini.</Mut>
                  </>
                ) : <Mut>Karyawan sudah mengganti password sendiri.</Mut>}
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}