import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';
import { Hero, Body, LightBar, Logo, Avatar, BellBtn, Card, Tap, Btn, MenuGrid, StatRow, Times, Mut, T, initial } from '../ui';
import { C, F } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { shiftOf } from '../api';
import { hhmm, hari, tglPanjang, durasi, jarak, sapaan } from '../util';

function useArea(master) {
  const [a, setA] = useState(null);
  useEffect(() => {
    if (!master) return;
    (async () => {
      try {
        // dialog izin membuat app sempat inactive/background: jangan kunci PIN
        const { status } = await tanpaKunci(() => Location.requestForegroundPermissionsAsync());
        if (status !== 'granted') return;
        const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const sisa = Math.min(...master.lokasi.map((l) => jarak(p.coords.latitude, p.coords.longitude, l.lat, l.lng) - l.radius));
        setA(sisa <= 0 ? 'in' : 'out');
      } catch (e) { /* lokasi tidak tersedia */ }
    })();
  }, [master]);
  return a;
}

export default function HomeScreen({ navigation }) {
  const { user, master, data, unread } = useApp();
  const [now, setNow] = useState(new Date());
  const area = useArea(master);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 10000); return () => clearInterval(t); }, []);
  if (!master || !data) return <View style={{ flex: 1, backgroundColor: C.paper }} />;

  const shift = shiftOf(master, now);
  const t = data.today;
  const state = !shift ? 'libur' : !t ? 'belum' : !t.out ? 'masuk' : 'selesai';
  const tab = (screen) => navigation.navigate('Tabs', { screen });
  const info = (type) => navigation.navigate('Info', { type });

  // Menu sama dengan HTML: Absen, Cuti, Izin, Overtime, Pengajuan, Lainnya
  const menu = [
    { icon: 'clock', label: 'Absen', onPress: () => navigation.navigate('AbsenMenu') },
    { icon: 'sun', label: 'Cuti', onPress: () => navigation.navigate('Cuti') },
    { icon: 'user-check', label: 'Izin', onPress: () => navigation.navigate('Izin') },
    { icon: 'briefcase', label: 'Overtime', onPress: () => navigation.navigate('Overtime') },
    { icon: 'file-text', label: 'Pengajuan', onPress: () => navigation.navigate('Pengajuan') },
    { icon: 'grid', label: 'Lainnya', onPress: () => info('lainnya') },
  ];
  const lokasi = state === 'libur' ? null : area === 'out' ? ['Di luar area kantor', C.clay] : ['Di area kantor', C.ok];
  const hadir = data.history.filter((x) => x.status === 'HADIR' || x.status === 'TERLAMBAT').length;
  const lembur = data.history.reduce((s, x) => s + (x.lembur || 0), 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} showsVerticalScrollIndicator={false}>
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
        <Tap onPress={() => tab('Profil')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar uri={user.foto} text={initial(user.nama)} size={44} onDark />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>{sapaan(now)},</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 17, color: '#fff' }}>{user.nama}</Text>
          </View>
        </Tap>
      </Hero>

      <Body up>
        {/* Kartu kehadiran */}
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T b>{hari(now)}, {tglPanjang(now)}</T>
            <Mut>{hhmm(now)} WIB</Mut>
          </View>
          <Mut style={{ marginTop: -8 }}>{shift ? `${shift.nama} · ${shift.mulai} – ${shift.selesai}` : 'Hari libur · tidak ada jadwal kerja'}</Mut>
          <Times masuk={t?.in} pulang={t?.out} />
          {lokasi && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Feather name="map-pin" size={13} color={lokasi[1]} />
              <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: lokasi[1] }}>{lokasi[0]}</Text>
            </View>
          )}
          {state === 'belum' && <Btn title="Absen masuk" onPress={() => navigation.navigate('Absen', { mode: 'masuk' })} />}
          {state === 'masuk' && <Btn title="Absen pulang" onPress={() => navigation.navigate('Absen', { mode: 'keluar' })} />}
          {state === 'selesai' && <Mut style={{ textAlign: 'center', color: C.ok, fontFamily: F.sansS }}>Absensi hari ini selesai</Mut>}
        </Card>

        <MenuGrid items={menu} />

        <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Ringkasan bulan ini</Text>
        <StatRow items={[{ v: `${data.kuota.sisa} hari`, l: 'Sisa cuti' }, { v: hadir, l: 'Hari hadir' }, { v: durasi(lembur), l: 'Lembur' }]} />
      </Body>
    </ScrollView>
  );
}