import React, { useEffect, useState } from 'react';
import { View, Text, Modal } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, H1, Mut, Card, StatRow, Tabs, ListItem, Badge, IconTile, Pr, ReqCard, Empty } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { durasi, hari, toMin, shiftOf } from '../util';
import { Alert } from 'react-native';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const label = (s) => { const d = new Date(s + 'T00:00:00'); return `${hari(s)}, ${d.getDate()} ${BLN[d.getMonth()]}`; };
const warna = (st) => (st === 'HADIR' ? [C.ok] : [C.clay]);
const nama = (st) => (st === 'HADIR' ? 'Hadir' : 'Terlambat');

// Detail satu hari absensi (sama dengan layar "Detail absensi" di HTML)
function DetailAbsen({ x, master, onClose }) {
  const dur = x.out ? durasi(toMin(x.out) - toMin(x.in)) : 'Berjalan';
  const sh = x.shiftNama ? { nama: x.shiftNama, mulai: x.shiftMulai, selesai: x.shiftSelesai } : shiftOf(master, new Date(x.date + 'T00:00:00'));
  const lok = x.lokasiNama || (master.lokasi[0] && master.lokasi[0].nama) || '—';
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <Screen>
        <Header title="Detail absensi" onBack={onClose} />
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile icon="clock" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{label(x.date)}</Text>
            <Mut>{sh ? `${sh.nama}${sh.mulai ? ` · ${sh.mulai} – ${sh.selesai}` : ''}` : 'Tanpa jadwal shift'}</Mut>
          </View>
          <Badge label={nama(x.status)} color={warna(x.status)[0]} />
        </Card>
        <Card>
          <Pr l="Jam masuk" v={x.in} />
          <Pr l="Jam pulang" v={x.out || '—'} />
          <Pr l="Durasi kerja" v={dur} />
          <Pr l="Lokasi" v={`${lok}${x.jarak != null ? ` · ${x.jarak} m` : ''}`} />
          <Pr l="Foto selfie" v={master.aturanAbsen.wajibSelfie ? 'Terverifikasi' : 'Tidak diwajibkan'} />
          {x.lembur ? <Pr l="Catatan" v={`Lembur ${durasi(x.lembur)}`} /> : null}
        </Card>
      </Screen>
    </Modal>
  );
}

export default function RiwayatScreen({ route }) {
  const { data, master, cancel } = useApp();
  const [seg, setSeg] = useState(route?.params?.seg || 'absen');
  useEffect(() => { if (route?.params?.seg) setSeg(route.params.seg); }, [route?.params?.seg]);
  const [det, setDet] = useState(null);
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
            <ReqCard key={r.id} r={r} onCancel={() => Alert.alert('Batalkan pengajuan?', r.jenisNama, [{ text: 'Tidak' }, { text: 'Batalkan', style: 'destructive', onPress: () => cancel(r.id).catch((e) => Alert.alert('Gagal', e.message)) }])} />
          ))}
        </>
      )}
      {det && <DetailAbsen x={det} master={master} onClose={() => setDet(null)} />}
    </Screen>
  );
}