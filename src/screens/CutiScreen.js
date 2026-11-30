import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, JenisList } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

export default function CutiScreen({ navigation }) {
  const { master, data } = useApp();
  const items = master.jenisPengajuan.filter((j) => j.grup === 'cuti');
  return (
    <Screen>
      <Header title="Cuti" onBack={() => navigation.goBack()} />
      <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Pilih jenis cuti</Text>
      <JenisList items={items} kuota={data.kuota} onPick={(j) => navigation.navigate('FormPengajuan', { jenis: j.id })} />
    </Screen>
  );
}
