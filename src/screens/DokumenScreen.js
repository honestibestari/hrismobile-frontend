import React from 'react';
import { Text } from 'react-native';
import { Screen, H1, Card, Bar, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { tgl, sisaHari } from '../util';
import BerkasSaya from '../BerkasSaya';

export default function DokumenScreen() {
  const { user } = useApp();
  const sisa = sisaHari(user.kontrakSampai);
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
      <BerkasSaya jenis="slip" />
    </Screen>
  );
}