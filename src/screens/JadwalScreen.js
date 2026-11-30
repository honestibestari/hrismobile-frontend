import React from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Card, Btn, Row, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { shiftOf } from '../api';
import { hari } from '../util';

export default function JadwalScreen({ navigation }) {
  const { master } = useApp();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  return (
    <Screen>
      <Header title="Jadwal kerja" onBack={() => navigation.goBack()} />
      <Card style={{ paddingVertical: 2 }}>
        {days.map((d, i) => {
          const s = shiftOf(master, d);
          return (
            <Row key={i} last={i === days.length - 1} style={{ justifyContent: 'flex-start', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.blue }}>{d.getDate()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{s ? s.nama : 'Libur'}</Text>
                <Mut>{hari(d)}</Mut>
              </View>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{s ? `${s.mulai}–${s.selesai}` : ''}</Text>
            </Row>
          );
        })}
      </Card>
      <Btn variant="outline" title="Ajukan tukar shift" onPress={() => navigation.navigate('FormPengajuan', { jenis: 'tukar' })} />
    </Screen>
  );
}
