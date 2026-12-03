import React from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Mut, Card, Badge, ListItem, JenisList } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { shiftOf } from '../util';

const Waktu = ({ label, v, second }) => (
  <View style={[{ flex: 1 }, second && { borderLeftWidth: 1, borderLeftColor: C.line, paddingLeft: 16 }]}>
    <Mut>{label}</Mut>
    <Text style={{ fontFamily: F.sansB, fontSize: 20, color: C.ink }}>{v || '--:--'}</Text>
  </View>
);

// Menu Absen: status hari ini, absen masuk/pulang, absen online & dinas luar
export default function AbsenMenuScreen({ navigation }) {
  const { master, data } = useApp();
  const t = data.today;
  const sh = shiftOf(master, new Date());
  const items = master.jenisPengajuan.filter((j) => j.grup === 'absen');
  const badge = t ? (t.status === 'HADIR' ? <Badge label="Hadir" color={C.ok} /> : <Badge label="Terlambat" color={C.clay} />) : <Badge label="Belum absen" color={C.mut} bg={C.line} />;
  return (
    <Screen>
      <Header title="Absen" onBack={() => navigation.goBack()} />
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>Absensi hari ini</Text>
          {badge}
        </View>
        <View style={{ flexDirection: 'row', paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
          <Waktu label="Jam masuk" v={t?.in} />
          <Waktu label="Jam pulang" v={t?.out} second />
        </View>
        <Mut>{sh ? `Jam kerja ${sh.mulai} – ${sh.selesai} · toleransi ${master.aturanAbsen.toleransiMenit} menit` : 'Tidak ada jadwal kerja hari ini'}</Mut>
      </Card>
      <JenisList items={items} onPick={(j) => navigation.navigate('FormPengajuan', { jenis: j.id })}
        awal={<ListItem icon="clock" title="Absen Masuk / Pulang" sub="Selfie dan lokasi di area kantor" onPress={() => navigation.navigate('Absen', { mode: t && !t.out ? 'keluar' : 'masuk' })} />} />
      <Mut>Absen online baru sah setelah disetujui HR.</Mut>
    </Screen>
  );
}