import React from 'react';
import { ScrollView, View, Text } from 'react-native';
import { Hero, LightBar, Logo, Avatar, BellBtn, Card, Btn, ListItem, StatRow, Badge, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { sapaan, ymd } from '../util';

export default function HRHomeScreen({ navigation }) {
  const { user, hr, master, unread } = useApp();
  if (!hr) return null;
  const s = hr.summary;
  const pending = hr.requests.filter((r) => r.status === 'pending');
  const tab = (screen) => navigation.navigate('Tabs', { screen });
  const today = ymd(new Date());
  // Rekap absen hari ini: semua karyawan aktif, yang belum absen ditandai abu-abu
  const rekap = hr.employees.filter((e) => e.role === 'employee' && e.aktif !== false).map((e) => {
    const a = hr.attendance.find((x) => x.userId === e.id && x.date === today);
    return { e, a, label: !a ? 'Belum absen' : a.status === 'HADIR' ? 'Hadir' : 'Terlambat' };
  });
  const warna = { Hadir: [C.ok], Terlambat: [C.clay], 'Belum absen': [C.mut, C.line] };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <LightBar />
      <Hero>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Logo size={34} onDark />
            <View>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: '#fff' }}>HRIS Mobile</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.pale }}>{master.perusahaan}</Text>
            </View>
          </View>
          <BellBtn count={unread} onPress={() => navigation.navigate('Notifikasi')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar text={user.nama[0].toUpperCase()} size={44} uri={user.foto} onDark />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>{sapaan()},</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 17, color: '#fff' }}>{user.nama}</Text>
          </View>
        </View>
      </Hero>

      <View style={{ paddingHorizontal: 20, marginTop: -30, gap: 16 }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View>
            <Mut>Menunggu persetujuan</Mut>
            <Text style={{ fontFamily: F.sansB, fontSize: 26, color: C.ink }}>{pending.length} <Text style={{ fontFamily: F.sansM, fontSize: 14, color: C.mut }}>pengajuan</Text></Text>
          </View>
          <Btn sm title="Tinjau" style={{ minHeight: 38, paddingHorizontal: 16 }} onPress={() => tab('Persetujuan')} />
        </Card>

        <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Kehadiran hari ini</Text>
        <StatRow items={[{ v: s.hadir, l: 'Hadir', c: C.ok }, { v: s.terlambat, l: 'Terlambat', c: C.clay }, { v: s.belumAbsen, l: 'Belum absen' }, { v: s.luarRadius, l: 'Luar radius', c: C.bad }]} />

        <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Rekap absen hari ini</Text>
        <Card style={{ paddingVertical: 2 }}>
          {rekap.map(({ e, a, label }, i) => (
            <ListItem key={e.id} last={i === rekap.length - 1} avatar={<Avatar text={e.nama[0].toUpperCase()} size={40} />}
              title={e.nama} sub={`Masuk ${a ? a.in : '—'}`} right={<Badge label={label} color={warna[label][0]} bg={warna[label][1]} />} />
          ))}
        </Card>
      </View>
    </ScrollView>
  );
}
