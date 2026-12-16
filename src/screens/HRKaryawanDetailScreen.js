import React, { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Avatar, Btn, Pr, Bar, Empty, ListItem, SectionHead, Mut, Badge, useToast, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { api } from '../api';
import { sisaHari } from '../util';
import { fdmy, cutiDipakai, validasiKaryawan, dataKaryawan, dokumenOf } from '../hrData';
import { KaryawanForm } from '../FormKaryawan';
import DetailAbsen, { warnaStatus, namaStatus } from '../DetailAbsen';

const s = (v) => (v == null ? '' : String(v));

export default function HRKaryawanDetailScreen({ navigation, route }) {
  const { hr, master, user, updateEmployee, deleteEmployee } = useApp();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const [abs, setAbs] = useState(null);
  const [detAbs, setDetAbs] = useState(null);
  const [atasanOpsi, setAtasanOpsi] = useState([]);
  const eid = route.params && route.params.id;

  useEffect(() => { api.pilihanAtasan().then(setAtasanOpsi).catch(() => setAtasanOpsi([])); }, []);

  useEffect(() => {
    if (!eid) return;
    api.timDetail(eid).then((d) => setAbs(d.absensi || [])).catch(() => setAbs([]));
  }, [eid]);

  const e = hr && hr.employees.find((x) => x.id === eid);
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
      shiftId: s(e.shiftId), atasan1: s(e.atasan1Id), atasan2: s(e.atasan2Id),
      kontrakSampai: s(e.kontrakSampai), kuotaCuti: String(total),
      alamat: s(e.alamat), rekening: s(e.rekening), kontakDarurat: s(e.kontakDarurat),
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

  function hapus() {
    Alert.alert('Hapus karyawan?', `${e.nama} beserta seluruh datanya (absensi, pengajuan, notifikasi, dan dokumen) akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          navigation.goBack();
          try { await deleteEmployee(e.id); toast('Karyawan dihapus'); } catch (er) { toast('Gagal menghapus karyawan'); }
        },
      },
    ]);
  }

  const docKontrak = dokumenOf(e, 'kontrak');
  const docSlip = dokumenOf(e, 'slip');
  const ringkas = (docs, kosong) => (docs.length ? `${docs.length} berkas · terakhir: ${docs[0].label}` : kosong);

  const pribadi = [
    ['Alamat', e.alamat], ['Nomor telepon', e.telepon], ['Email', e.email],
    ['Rekening', e.rekening], ['Kontak darurat', e.kontakDarurat],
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
          <KaryawanForm f={f} set={set} master={master} atasanOpsi={atasanOpsi} selfId={e.id} />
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
            <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 6 }}>
              <ListItem last icon="briefcase" title="Dokumen kontrak kerja"
                sub={ringkas(docKontrak, 'Belum ada berkas. Ketuk untuk mengunggah.')}
                onPress={() => navigation.navigate('HRDokumen', { jenis: 'kontrak', id: e.id })} />
            </View>
          </Card>

          <SectionHead title="Kuota cuti" />
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Mut>Sisa cuti tahunan</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{sisa} / {total} hari</Text>
            </View>
            <Bar pct={total ? (sisa / total) * 100 : 0} />
          </Card>

          <SectionHead title="Slip gaji" />
          <Card style={{ paddingVertical: 2 }}>
            <ListItem last icon="file-text" title="Slip gaji"
              sub={ringkas(docSlip, 'Belum ada berkas. Ketuk untuk mengunggah.')}
              onPress={() => navigation.navigate('HRDokumen', { jenis: 'slip', id: e.id })} />
          </Card>

          <SectionHead title="Absensi terakhir" />
          <Card style={{ paddingVertical: 2 }}>
            {abs === null ? <View style={{ paddingVertical: 12 }}><Mut>Memuat absensi…</Mut></View>
              : abs.length === 0 ? <View style={{ paddingVertical: 12 }}><Mut>Belum ada data absensi.</Mut></View>
                : abs.slice(0, 14).map((a, i, arr) => (
                  <ListItem key={a.id} last={i === arr.length - 1} title={fdmy(a.date)} sub={`${a.in || '--:--'} – ${a.out || '--:--'}`}
                    right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Badge label={namaStatus(a.status)} color={warnaStatus(a.status)} /><Feather name="chevron-right" size={18} color={C.mut} /></View>}
                    onPress={() => setDetAbs(a)} />
                ))}
          </Card>

          {e.role === 'employee' && e.id !== (user && user.id) ? (
            <Btn variant="danger" title="Hapus karyawan" onPress={hapus} />
          ) : null}
        </>
      )}

      {detAbs && <DetailAbsen x={detAbs} onClose={() => setDetAbs(null)} />}
    </Screen>
  );
}