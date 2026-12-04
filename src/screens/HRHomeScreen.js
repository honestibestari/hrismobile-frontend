import React, { useCallback } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Hero, Body, LightBar, Logo, Avatar, BellBtn, Card, ListItem, SectionHead, Badge, Pill, Mut, GalatMuat, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { sapaan } from '../util';
import { rekapHariIni, kehadiranMingguan } from '../hrData';

const WARNA = { Hadir: [C.ok], Terlambat: [C.clay], 'Belum absen': [C.mut, C.line] };

const Angka = ({ v, l, c }) => (
  <Card raised style={{ flex: 1, padding: 14, gap: 2 }}>
    <Text style={{ fontFamily: F.sansB, fontSize: 26, color: c }}>{v}</Text>
    <Mut style={{ fontFamily: F.sansS }}>{l}</Mut>
  </Card>
);

export default function HRHomeScreen({ navigation }) {
  const { user, master, hr, unread, error, refresh } = useApp();
  useFocusEffect(useCallback(() => { refresh().catch(() => {}); }, [refresh]));
  if (!hr) return <View style={{ flex: 1, backgroundColor: C.paper }} />;

  const rk = rekapHariIni(hr);
  const minggu = kehadiranMingguan(hr);
  const TINGGI = 84;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} showsVerticalScrollIndicator={false}>
      <LightBar />
      <Hero style={{ paddingBottom: 70 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Logo size={34} onDark />
            <View>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: '#fff' }}>HRIS Mobile</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.pale }}>{master && master.perusahaan}</Text>
            </View>
          </View>
          <BellBtn count={unread} onPress={() => navigation.navigate('Notifikasi')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar uri={user.foto} text={initial(user.nama)} size={46} onDark />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>{sapaan()},</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 18, color: '#fff' }}>{user.nama}</Text>
          </View>
        </View>
      </Hero>

      <Body style={{ marginTop: -60 }}>
        <GalatMuat pesan={error} onUlang={() => refresh().catch(() => {})} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Angka v={rk.hadir} l="Hadir" c={C.ok} />
          <Angka v={rk.terlambat} l="Terlambat" c={C.clay} />
          <Angka v={rk.belum} l="Belum absen" c={C.mut} />
        </View>

        <Card style={{ gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Kehadiran minggu ini</Text>
            <Mut>Jumlah karyawan yang absen per hari</Mut>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: TINGGI + 18 }}>
            {minggu.map((d) => (
              <View key={d.label} style={{ width: 30, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                {d.n > 0 ? <Text style={{ fontFamily: F.sansB, fontSize: 11, color: C.ink }}>{d.n}</Text> : null}
                <View style={{ width: 30, height: Math.max(8, Math.round(d.pct * TINGGI)), borderRadius: 8, backgroundColor: d.n > 0 ? C.blue : C.line, opacity: d.today || d.n === 0 ? 1 : 0.75 }} />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {minggu.map((d) => (
              <Text key={d.label} style={{ width: 30, textAlign: 'center', fontFamily: d.today ? F.sansB : F.sansS, fontSize: 11, color: d.today ? C.blue : C.mut }}>{d.label}</Text>
            ))}
          </View>
        </Card>

        <SectionHead title="Absen hari ini" />
        {rk.luar > 0 ? <Pill label={`${rk.luar} absen di luar radius`} color={C.clay} icon="alert-circle" /> : null}
        {rk.rows.length ? (
          <Card style={{ paddingVertical: 2 }}>
            {rk.rows.map((x, i) => (
              <ListItem key={x.nama + i} last={i === rk.rows.length - 1}
                avatar={<Avatar text={initial(x.nama)} size={40} />}
                title={x.nama} sub={x.masuk ? `Masuk ${x.masuk}` : 'Belum ada absen masuk'}
                right={<Badge label={x.status} color={WARNA[x.status][0]} bg={WARNA[x.status][1]} />} />
            ))}
          </Card>
        ) : <Mut style={{ textAlign: 'center', paddingVertical: 20 }}>Belum ada data absensi hari ini.</Mut>}
      </Body>
    </ScrollView>
  );
}