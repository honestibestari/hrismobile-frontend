import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Screen, Header, Empty, ReqCard } from '../ui';
import { useApp } from '../store';
import DetailPengajuan from '../DetailPengajuan';

export default function StatusScreen({ navigation }) {
  const { data, cancel } = useApp();
  const [det, setDet] = useState(null);
  return (
    <Screen>
      <Header title="Status pengajuan" onBack={() => navigation.goBack()} />
      {data.requests.length === 0 && <Empty icon="file-text" title="Tidak ada pengajuan" sub="Pengajuan yang Anda buat akan tampil di sini." />}
      {data.requests.map((r) => (
        <ReqCard key={r.id} r={r} onOpen={() => setDet(r)}
          onCancel={() => Alert.alert('Batalkan pengajuan?', r.jenisNama, [{ text: 'Tidak' }, { text: 'Batalkan', style: 'destructive', onPress: () => cancel(r.id).catch((e) => Alert.alert('Gagal', e.message)) }])} />
      ))}
      {det && <DetailPengajuan r={det} onClose={() => setDet(null)} />}
    </Screen>
  );
}