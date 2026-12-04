import React, { useState } from 'react';
import { Text } from 'react-native';
import { Screen, H1, Card, Tabs, Avatar, ListItem, Status } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { ringkasTanggal } from '../util';
import { menungguHR } from '../hrData';

// Dipakai HR dan atasan. "Menunggu" = pengajuan yang sekarang menunggu keputusan user ini
// (HRD untuk HR, Atasan 1/2 untuk atasan). Sisanya masuk Riwayat.
export default function HRPersetujuanScreen({ navigation }) {
  const { hr } = useApp();
  const [tab, setTab] = useState('menunggu');
  if (!hr) return null;
  const giliran = hr.requests.filter(menungguHR);
  const list = tab === 'menunggu' ? giliran : hr.requests.filter((r) => !menungguHR(r));
  const n = giliran.length;
  return (
    <Screen>
      <H1>Persetujuan</H1>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'menunggu', nama: `Menunggu (${n})` }, { id: 'riwayat', nama: 'Riwayat' }]} />
      {list.length === 0 ? (
        <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.mut, textAlign: 'center', paddingVertical: 40 }}>
          {tab === 'menunggu' ? 'Tidak ada pengajuan yang menunggu persetujuan Anda.' : 'Belum ada riwayat persetujuan.'}
        </Text>
      ) : (
        <Card style={{ paddingVertical: 2 }}>
          {list.map((r, i) => (
            <ListItem key={r.id} last={i === list.length - 1} avatar={<Avatar text={(r.nama || '?')[0].toUpperCase()} size={40} />} title={r.nama} sub={`${r.jenisNama} · ${ringkasTanggal(r)}`}
              right={tab === 'riwayat' ? <Status s={r.status} /> : undefined} onPress={() => navigation.navigate('HRDetail', { id: r.id })} />
          ))}
        </Card>
      )}
    </Screen>
  );
}