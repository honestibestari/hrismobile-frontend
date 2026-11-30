import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Mut, Btn, JenisList } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

// Menu Pengajuan (dibuka dari Beranda): tukar shift, koreksi absen, klaim, surat, data pribadi
export default function PengajuanScreen({ navigation }) {
  const { master } = useApp();
  const items = master.jenisPengajuan.filter((j) => j.grup === 'umum');
  return (
    <Screen>
      <Header title="Pengajuan" onBack={() => navigation.goBack()} />
      <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Pilih jenis pengajuan</Text>
      <JenisList items={items} onPick={(j) => navigation.navigate('FormPengajuan', { jenis: j.id })} />
      <Mut>Cuti, izin, dan lembur ada di menu masing-masing di Beranda.</Mut>
      <Btn variant="outline" title="Lihat status pengajuan saya" onPress={() => navigation.navigate('Tabs', { screen: 'Riwayat', params: { seg: 'req' } })} />
    </Screen>
  );
}
