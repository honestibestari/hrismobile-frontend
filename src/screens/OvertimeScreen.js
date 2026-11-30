import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Mut, Btn, Card, ListItem } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { durasi, hari } from '../util';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function OvertimeScreen({ navigation }) {
  const { data } = useApp();
  const rekap = data.history.filter((x) => x.lembur > 0);
  const total = rekap.reduce((s, x) => s + x.lembur, 0);
  return (
    <Screen>
      <Header title="Overtime" onBack={() => navigation.goBack()} />
      <Card>
        <Mut>Total lembur bulan ini</Mut>
        <Text style={{ fontFamily: F.sansB, fontSize: 26, color: C.ink }}>{durasi(total)}</Text>
        <Mut>Lembur dihitung otomatis dari absen pulang melewati jam shift.</Mut>
      </Card>
      <Btn title="Ajukan lembur" onPress={() => navigation.navigate('FormPengajuan', { jenis: 'lembur' })} />
      <Mut style={{ marginTop: -8, color: C.ok }}>Cukup persetujuan HR, tanpa atasan.</Mut>
      <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Rekap lembur</Text>
      <Card style={{ paddingVertical: 2 }}>
        {rekap.length === 0 ? <Mut style={{ paddingVertical: 14, textAlign: 'center' }}>Belum ada lembur.</Mut> : rekap.map((x, i) => {
          const d = new Date(x.date + 'T00:00:00');
          return <ListItem key={x.id} last={i === rekap.length - 1} icon="clock" title={`${hari(x.date)}, ${d.getDate()} ${BLN[d.getMonth()]}`} right={<Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{durasi(x.lembur)}</Text>} />;
        })}
      </Card>
    </Screen>
  );
}
