import React, { useEffect, useState } from 'react';
import { View, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, H1, Mut, Card, StatRow, Tabs, ListItem, Badge, ReqCard, Empty } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { durasi, hari } from '../util';
import DetailAbsen from '../DetailAbsen';
import DetailPengajuan from '../DetailPengajuan';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const label = (s) => { const d = new Date(s + 'T00:00:00'); return `${hari(s)}, ${d.getDate()} ${BLN[d.getMonth()]}`; };
const warna = (st) => (st === 'HADIR' ? [C.ok] : [C.clay]);
const nama = (st) => (st === 'HADIR' ? 'Hadir' : 'Terlambat');

export default function RiwayatScreen({ route }) {
  const { data, cancel } = useApp();
  const [seg, setSeg] = useState(route?.params?.seg || 'absen');
  useEffect(() => { if (route?.params?.seg) setSeg(route.params.seg); }, [route?.params?.seg]);
  const [det, setDet] = useState(null);
  const [detReq, setDetReq] = useState(null);
  if (!data) return null;
  const h = data.history;
  const lembur = h.reduce((s, x) => s + (x.lembur || 0), 0);
  const izin = data.requests.filter((r) => r.status === 'approved').length;
  const menunggu = data.requests.filter((r) => r.status === 'pending').length;

  return (
    <Screen>
      <H1>Riwayat</H1>
      <Tabs value={seg} onChange={setSeg} items={[{ id: 'absen', nama: 'Absensi' }, { id: 'req', nama: `Pengajuan${menunggu ? ` (${menunggu})` : ''}` }]} />
      {seg === 'absen' ? (
        <>
          <StatRow items={[
            { v: h.filter((x) => x.status === 'HADIR').length, l: 'Hadir' },
            { v: h.filter((x) => x.status === 'TERLAMBAT').length, l: 'Terlambat' },
            { v: izin, l: 'Izin/Cuti' },
            { v: durasi(lembur), l: 'Lembur' },
          ]} />
          {h.length === 0 ? <Empty icon="calendar" title="Belum ada data absensi" sub="Absen pertama Anda akan muncul di sini." /> : (
            <Card style={{ paddingVertical: 2 }}>
              {h.map((x, i) => (
                <ListItem key={x.id} last={i === h.length - 1} title={label(x.date)} sub={`${x.in} – ${x.out || '…'}`}
                  right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Badge label={nama(x.status)} color={warna(x.status)[0]} /><Feather name="chevron-right" size={18} color={C.mut} /></View>}
                  onPress={() => setDet(x)} />
              ))}
            </Card>
          )}
          {data.pendingSync > 0 && <Mut style={{ color: C.clay, fontFamily: F.sansS }}>{data.pendingSync} absensi menunggu sinkronisasi</Mut>}
        </>
      ) : (
        <>
          {data.requests.length === 0 && <Empty icon="file-text" title="Belum ada pengajuan" sub="Pengajuan yang Anda buat akan tampil di sini." />}
          {data.requests.map((r) => (
            <ReqCard key={r.id} r={r} onOpen={() => setDetReq(r)}
              onCancel={() => Alert.alert('Batalkan pengajuan?', r.jenisNama, [{ text: 'Tidak' }, { text: 'Batalkan', style: 'destructive', onPress: () => cancel(r.id).catch((e) => Alert.alert('Gagal', e.message)) }])} />
          ))}
        </>
      )}
      {det && <DetailAbsen x={det} onClose={() => setDet(null)} />}
      {detReq && <DetailPengajuan r={detReq} onClose={() => setDetReq(null)} />}
    </Screen>
  );
}