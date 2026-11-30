import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, JenisList } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

export default function IzinScreen({ navigation }) {
  const { master } = useApp();
  const items = master.jenisPengajuan.filter((j) => j.grup === 'izin');
  return (
    <Screen>
      <Header title="Izin" onBack={() => navigation.goBack()} />
      <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Pilih jenis izin</Text>
      <JenisList items={items} onPick={(j) => navigation.navigate('FormPengajuan', { jenis: j.id })} />
    </Screen>
  );
}
