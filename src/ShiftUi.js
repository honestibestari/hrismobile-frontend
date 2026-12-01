import React from 'react';
import { View, Text } from 'react-native';
import { C, F } from './theme';
import { menitJam } from './hrData';

// Garis 24 jam; segmen berwarna = jam kerja shift (pola umum di aplikasi jadwal kerja)
export function TrackJam({ mulai, selesai, warna }) {
  const kiri = (menitJam(mulai) / 1440) * 100;
  const lebar = Math.max(((menitJam(selesai) - menitJam(mulai)) / 1440) * 100, 1);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${kiri}%`, width: `${lebar}%`, borderRadius: 4, backgroundColor: warna }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['00', '06', '12', '18', '24'].map((j) => (
          <Text key={j} style={{ fontFamily: F.sansM, fontSize: 10, color: C.mut }}>{j}</Text>
        ))}
      </View>
    </View>
  );
}