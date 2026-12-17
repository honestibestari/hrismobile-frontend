import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Avatar, Pr, Mut, ListItem, Badge } from '../ui';
import { C, F } from '../theme';
import { api } from '../api';
import { ringkasTanggal } from '../util';
import { fdmy } from '../hrData';
import DetailAbsen, { warnaStatus, namaStatus } from '../DetailAbsen';
import DetailPengajuan from '../DetailPengajuan';

const STATUS_PENGAJUAN = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak', cancelled: 'Dibatalkan' };
const warnaPengajuan = (s) => (s === 'approved' ? C.ok : s === 'rejected' ? C.bad : s === 'cancelled' ? C.mut : C.clay);

// Tampilan baca-saja: atasan melihat data bawahan, tanpa tombol ubah/hapus.
export default function TimDetailScreen({ route, navigation }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [det, setDet] = useState(null);
  const [detReq, setDetReq] = useState(null);

  useEffect(() => {
    api.timDetail(route.params.id).then(setD).catch((e) => setErr(e.message || 'Gagal memuat data karyawan.'));
  }, [route.params.id]);

  const kembali = () => navigation.goBack();
  if (err) return <Screen><Header title="Data karyawan" onBack={kembali} /><Mut style={{ color: C.bad }}>{err}</Mut></Screen>;
  if (!d) return <Screen><Header title="Data karyawan" onBack={kembali} /><ActivityIndicator color={C.blue} style={{ marginTop: 40 }} /></Screen>;

  const p = d.profil;
  const rows = [
    ['Kode', p.kode], ['Jabatan', p.jabatan], ['Departemen', p.departemen], ['Kantor', p.kantor],
    ['Email', p.email], ['Telepon', p.telepon],
    ['Atasan 1', p.atasan1], ['Atasan 2', p.atasan2],
    ['Kontrak sampai', p.kontrakSampai ? fdmy(p.kontrakSampai) : null],
    ['Sisa cuti', p.kuota ? `${p.kuota.sisa} dari ${p.kuota.total} hari` : null],
  ].filter(([, v]) => v);

  return (
    <Screen>
      <Header title="Data karyawan" onBack={kembali} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={(p.nama || '?')[0].toUpperCase()} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{p.nama}</Text>
          <Mut>{p.jabatan}</Mut>
        </View>
      </Card>

      <Card>{rows.map(([l, v]) => <Pr key={l} l={l} v={v} />)}</Card>

      <Card style={{ paddingVertical: 2 }}>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginVertical: 8 }}>Absensi terakhir (ketuk untuk detail & foto)</Text>
        {d.absensi.length === 0 ? <Mut>{d.terbatas ? 'Data absensi belum tersedia dari server.' : 'Belum ada data absensi.'}</Mut> : d.absensi.map((a, i) => (
          <ListItem key={a.id} last={i === d.absensi.length - 1} title={fdmy(a.date)} sub={`${a.in || '--:--'} – ${a.out || '--:--'}`}
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Badge label={namaStatus(a.status)} color={warnaStatus(a.status)} /><Feather name="chevron-right" size={18} color={C.mut} /></View>}
            onPress={() => setDet(a)} />
        ))}
      </Card>

      <Card style={{ paddingVertical: 2 }}>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginVertical: 8 }}>Pengajuan terakhir (ketuk untuk detail)</Text>
        {d.pengajuan.length === 0 ? <Mut>Belum ada pengajuan.</Mut> : d.pengajuan.map((x, i) => (
          <ListItem key={x.id} last={i === d.pengajuan.length - 1} title={x.jenisNama} sub={ringkasTanggal(x)}
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Badge label={STATUS_PENGAJUAN[x.status] || x.status} color={warnaPengajuan(x.status)} /><Feather name="chevron-right" size={18} color={C.mut} /></View>}
            onPress={() => setDetReq(x)} />
        ))}
      </Card>

      {det && <DetailAbsen x={det} onClose={() => setDet(null)} />}
      {detReq && <DetailPengajuan r={detReq} onClose={() => setDetReq(null)} />}
    </Screen>
  );
}