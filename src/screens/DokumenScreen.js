import React from 'react';
import { Text } from 'react-native';
import { Screen, H1, Card, Bar, ListItem, Empty, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { bulanPanjang, tgl, sisaHari } from '../util';
import BerkasSaya from '../BerkasSaya';

export default function DokumenScreen({ navigation }) {
  const { user, data } = useApp();
  const sisa = sisaHari(user.kontrakSampai);
  const slip = (data && data.slip) || [];
  return (
    <Screen>
      <H1>Dokumen</H1>
      {user.kontrakSampai && (
        <Card style={{ gap: 8 }}>
          <Mut>Kontrak kerja</Mut>
          <Text style={{ fontFamily: F.sansB, fontSize: 17, color: C.ink }}>{user.jabatan || 'Kontrak kerja'}</Text>
          <Mut>Berlaku sampai {tgl(user.kontrakSampai)}</Mut>
          <Bar pct={Math.max(0, Math.min(100, 100 - (sisa / 365) * 100))} />
          <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.ink }}>{sisa > 0 ? `Berakhir ${sisa} hari lagi` : 'Kontrak telah berakhir'}</Text>
        </Card>
      )}
      <BerkasSaya jenis="kontrak" />
      <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Slip gaji</Text>
      {slip.length === 0 ? <Empty icon="credit-card" title="Belum ada slip gaji" /> : (
        <Card style={{ paddingVertical: 2 }}>
          {slip.map((m, i) => <ListItem key={m} last={i === slip.length - 1} icon="file-text" title={bulanPanjang(m)} sub="Diterbitkan tanggal 25" onPress={() => navigation.navigate('SlipGaji', { bulan: m })} />)}
        </Card>
      )}
    </Screen>
  );
}