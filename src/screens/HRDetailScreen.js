import React, { useState } from 'react';
import { View, Text, Alert, Image } from 'react-native';
import { Screen, Header, Card, Field, Btn, Avatar, Status, Pr, Mut } from '../ui';
import { C, F, R } from '../theme';
import { useApp } from '../store';
import { ringkasTanggal } from '../util';

export default function HRDetailScreen({ route, navigation }) {
  const { hr, decide } = useApp();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const r = hr?.requests.find((x) => x.id === route.params.id);
  if (!r) return null;
  const d = r.data;
  const rows = [
    ['Jenis', r.jenisNama], ['Tanggal', ringkasTanggal(r)], d.hari && ['Durasi', `${d.hari} hari kerja`],
    d.jamMulai && ['Jam', `${d.jamMulai} – ${d.jamSelesai}`], 
    d.dataJenis && ['Data diubah', d.dataJenis], d.dataBaru && ['Data diajukan', d.dataBaru], ['Alasan', d.alasan || '-'],
  ].filter(Boolean);
  const aktif = r.steps.find((s) => s.status === 'pending');
  const stat = (s) => (s.status === 'approved' ? ['Disetujui', C.ok] : s.status === 'rejected' ? ['Ditolak', C.bad] : s === aktif ? ['Menunggu', C.clay] : ['—', C.mut]);

  async function putuskan(ok) {
    if (!ok && !note.trim()) return Alert.alert('Catatan wajib', 'Isi catatan untuk karyawan saat menolak.');
    setBusy(true);
    try { await decide(r.id, ok, note.trim()); navigation.goBack(); }
    catch (e) { Alert.alert('Gagal', e.message || 'Keputusan tidak dapat disimpan. Coba lagi.'); }
    finally { setBusy(false); }
  }
  return (
    <Screen>
      <Header title="Detail pengajuan" onBack={() => navigation.goBack()} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={(r.nama || '?')[0].toUpperCase()} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{r.nama}</Text>
          <Mut>{r.jenisNama}</Mut>
        </View>
        <Status s={r.status} />
      </Card>
      <Card>
        {rows.map(([l, v]) => <Pr key={l} l={l} v={v} />)}
        {d.lampiran ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.mut }}>Lampiran</Text>
            <Image source={{ uri: d.lampiran }} style={{ width: 64, height: 64, borderRadius: R.md }} />
          </View>
        ) : null}
      </Card>
      <Card>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Alur persetujuan</Text>
        {r.steps.map((s) => {
          const [t, c] = stat(s);
          const nama = s.level === 'HRD' ? 'HR (Anda)' : `${s.level}${s.by ? ` · ${s.by}` : ''}`;
          return <Pr key={s.level} l={nama} v={t} vc={c} />;
        })}
      </Card>
      {r.status === 'pending' ? (
        <>
          <Card><Field label="Catatan untuk karyawan" value={note} onChangeText={setNote} placeholder="Wajib diisi jika menolak" multiline /></Card>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Btn variant="danger" title="Tolak" style={{ flex: 1 }} onPress={() => putuskan(false)} disabled={busy} />
            <Btn title="Setujui" style={{ flex: 1 }} onPress={() => putuskan(true)} disabled={busy} />
          </View>
        </>
      ) : r.note ? <Mut style={{ color: C.bad }}>Catatan: {r.note}</Mut> : null}
    </Screen>
  );
}