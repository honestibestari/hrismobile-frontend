import React, { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Field, Btn, Avatar, Status, Pr, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { api } from '../api';
import { ringkasTanggal } from '../util';
import { menungguHR } from '../hrData';
import Lampiran from '../Lampiran';

export default function HRDetailScreen({ route, navigation }) {
  const { hr, decide, refresh } = useApp();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [det, setDet] = useState(null);
  const [balasan, setBalasan] = useState(null);
  const base = hr?.requests.find((x) => x.id === route.params.id);

  // Selalu ambil detail terbaru: memuat alur persetujuan dan URL lampiran yang masih berlaku
  useEffect(() => {
    if (base) api.requestDetail(base.id).then(setDet).catch(() => {});
  }, [base && base.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!base) return null;
  const r = det ? { ...base, steps: det.steps, note: det.note || base.note, data: { ...base.data, ...det.data } } : base;
  const d = r.data || {};
  const rows = [
    ['Jenis', r.jenisNama], ['Tanggal', ringkasTanggal(r)], d.hari && ['Durasi', `${d.hari} hari kerja`],
    d.jamMulai && ['Jam', `${d.jamMulai} – ${d.jamSelesai}`],
    d.destination && ['Tujuan', d.destination],
    d.dataJenis && ['Data diubah', d.dataJenis], d.dataBaru && ['Data diajukan', d.dataBaru], ['Alasan', d.alasan || '-'],
  ].filter(Boolean);

  const giliran = menungguHR(r); // sekarang menunggu keputusan user ini?
  const aktif = (r.steps || []).find((s) => s.status === 'pending');
  const stat = (s) => (
    s.status === 'approved' ? ['Disetujui', C.ok]
      : s.status === 'rejected' ? ['Ditolak', C.bad]
        : s.status === 'skipped' ? ['Dilewati', C.mut]
          : s === aktif ? ['Menunggu', C.clay] : ['Menunggu giliran', C.mut]
  );

  // Surat Keterangan Kerja: HR wajib mengunggah surat balasan sebelum menyetujui
  const perluBalasan = giliran && r.jenisId === 'skk' && !!aktif && aktif.level === 'HRD';

  async function pilihBalasan() {
    const res = await tanpaKunci(() => DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true }));
    if (res.canceled) return;
    const a = res.assets[0];
    if (a.size && a.size > 3 * 1024 * 1024) return Alert.alert('File terlalu besar', 'Ukuran file maksimal 3 MB.');
    setBalasan(a);
  }

  async function putuskan(ok) {
    if (!ok && !note.trim()) return Alert.alert('Catatan wajib', 'Isi catatan untuk karyawan saat menolak.');
    if (ok && perluBalasan && !balasan) return Alert.alert('Surat balasan wajib', 'Unggah surat keterangan kerja sebelum menyetujui.');
    setBusy(true);
    try {
      if (ok && perluBalasan) {
        const fid = await api.unggahBalasan(balasan);
        await api.decide(r.id, true, note.trim(), fid);
        await refresh().catch(() => {});
      } else {
        await decide(r.id, ok, note.trim());
      }
      navigation.goBack();
    } catch (e) { Alert.alert('Gagal', e.message || 'Keputusan tidak dapat disimpan. Coba lagi.'); }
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
        <Lampiran items={det ? det.data.lampiranList : []} requestId={r.id} />
      </Card>
      <Card>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Alur persetujuan</Text>
        {(r.steps || []).length === 0 ? <Mut>Memuat alur persetujuan…</Mut> : null}
        {(r.steps || []).map((s) => {
          const [t, c] = stat(s);
          const peran = s.level === 'HRD' ? 'HR' : s.level;
          const nama = s === aktif && giliran ? `${peran} (Anda)` : `${peran}${s.by ? ` · ${s.by}` : ''}`;
          return <Pr key={s.level} l={nama} v={t} vc={c} />;
        })}
      </Card>
      {giliran ? (
        <>
          {perluBalasan ? (
            <Card style={{ gap: 10 }}>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>Surat balasan (wajib)</Text>
              <Mut>Unggah surat keterangan kerja (PDF atau foto) untuk dikirim ke karyawan.</Mut>
              <Btn variant="outline" sm style={{ alignSelf: 'flex-start' }} title={balasan ? 'Ganti file' : 'Pilih file'} onPress={pilihBalasan} />
              {balasan ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Feather name="file-text" size={18} color={C.blue} />
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sansS, fontSize: 13, color: C.ink }}>{balasan.name}</Text>
                </View>
              ) : null}
            </Card>
          ) : null}
          <Card><Field label="Catatan untuk karyawan" value={note} onChangeText={setNote} placeholder="Wajib diisi jika menolak" multiline /></Card>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Btn variant="danger" title="Tolak" style={{ flex: 1 }} onPress={() => putuskan(false)} disabled={busy} />
            <Btn title="Setujui" style={{ flex: 1 }} onPress={() => putuskan(true)} disabled={busy} />
          </View>
        </>
      ) : r.status === 'pending' ? <Mut>Sedang menunggu keputusan tahap lain.</Mut>
        : r.note ? <Mut style={{ color: C.bad }}>Catatan: {r.note}</Mut> : null}
    </Screen>
  );
}