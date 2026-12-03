import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Hero, Body, LightBar, Logo, Avatar, BellBtn, Card, Tap, Btn, MenuGrid, StatRow, Times, Pill, SectionHead, Mut, T, GalatMuat, initial } from '../ui';
import { C, F } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { hhmm, hari, tglPanjang, durasi, jarak, sapaan, ymd, shiftOf } from '../util';

function useArea(master) {
  const [a, setA] = useState(null);
  const kunci = JSON.stringify(master ? master.lokasi : []); // master dibuat ulang tiap refresh; cek lokasi hanya bila daftar lokasi berubah
  useEffect(() => {
    if (!master || !master.lokasi.length) return;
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
  }, [kunci]); // eslint-disable-line react-hooks/exhaustive-deps
  return a;
}

const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Strip kehadiran Senin–Minggu: hadir (hijau), terlambat (oranye), hari ini (cincin biru), libur/mendatang (putus-putus)
function Minggu({ now, history, master }) {
  const sen = new Date(now); sen.setHours(0, 0, 0, 0); sen.setDate(sen.getDate() - ((sen.getDay() + 6) % 7));
  const hariIni = ymd(now);
  const sel = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sen); d.setDate(sen.getDate() + i);
    const k = ymd(d);
    return { label: HARI3[d.getDay()], rec: history.find((x) => x.date === k), today: k === hariIni, future: k > hariIni, libur: !shiftOf(master, d) };
  });
  const hadir = sel.filter((s) => s.rec).length;
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>Minggu ini</Text>
        <Mut>{hadir} hari hadir</Mut>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {sel.map((s) => {
          const late = s.rec && s.rec.status === 'TERLAMBAT';
          const filled = s.rec ? (late ? C.clay : C.ok) : null;
          const kosong = !s.rec && (s.future || s.libur);
          return (
            <View key={s.label} style={{ alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: s.today ? F.sansB : F.sansS, fontSize: 11, color: s.today ? C.blue : C.mut }}>{s.label}</Text>
              <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
                backgroundColor: filled || (kosong ? C.paper : C.line),
                borderWidth: s.today && !s.rec ? 2 : kosong ? 1 : 0, borderColor: s.today && !s.rec ? C.blue : C.line, borderStyle: s.today && !s.rec ? 'solid' : 'dashed' }}>
                {s.rec ? <Feather name={late ? 'clock' : 'check'} size={14} color="#fff" /> : null}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

export default function HomeScreen({ navigation }) {
  const { user, master, data, unread, error, refresh } = useApp();
  const [now, setNow] = useState(new Date());
  const area = useArea(master);
  useFocusEffect(useCallback(() => { refresh().catch(() => {}); }, [refresh])); // data terbaru setiap Beranda dibuka
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 10000); return () => clearInterval(t); }, []);
  if (!master || !data) return <View style={{ flex: 1, backgroundColor: C.paper }} />;

  const shift = shiftOf(master, now);
  const t = data.today;
  const state = !shift ? 'libur' : !t ? 'belum' : !t.out ? 'masuk' : 'selesai';
  const tab = (screen) => navigation.navigate('Tabs', { screen });
  const info = (type) => navigation.navigate('Info', { type });

  const menu = [
    { icon: 'clock', label: 'Absen', onPress: () => navigation.navigate('AbsenMenu') },
    { icon: 'sun', label: 'Cuti', onPress: () => navigation.navigate('Cuti') },
    { icon: 'user-check', label: 'Izin', onPress: () => navigation.navigate('Izin') },
    { icon: 'briefcase', label: 'Overtime', onPress: () => navigation.navigate('Overtime') },
    { icon: 'file-text', label: 'Pengajuan', onPress: () => navigation.navigate('Pengajuan') },
    { icon: 'grid', label: 'Lainnya', onPress: () => info('lainnya') },
  ];
  const lokasi = state === 'libur' || !master.lokasi.length ? null : area === 'out' ? ['Di luar area kantor', C.clay, 'alert-circle'] : ['Di area kantor', C.ok, 'map-pin'];
  const lembur = data.history.reduce((s, x) => s + (x.lembur || 0), 0);
  const hadirBulan = data.history.filter((x) => x.status === 'HADIR' || x.status === 'TERLAMBAT').length;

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
          <Avatar uri={user.foto} text={initial(user.nama)} size={46} onDark />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>{sapaan(now)},</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 18, color: '#fff' }}>{user.nama}</Text>
          </View>
        </Tap>
      </Hero>

      <Body up>
        <GalatMuat pesan={error} onUlang={() => refresh().catch(() => {})} />
        {/* Kartu absen: pusat layar */}
        <Card raised style={{ gap: 14, padding: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Mut style={{ fontFamily: F.sansS, flexShrink: 1 }}>{hari(now)}, {tglPanjang(now)}</Mut>
            {lokasi ? <Pill label={lokasi[0]} color={lokasi[1]} icon={lokasi[2]} /> : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 44, lineHeight: 50, letterSpacing: -1, color: C.ink }}>{hhmm(now)}</Text>
            <Text style={{ fontFamily: F.sansS, fontSize: 14, color: C.mut }}>WIB</Text>
          </View>
          <Mut style={{ fontFamily: F.sansS, marginTop: -6 }}>{shift ? `${shift.nama} · ${shift.mulai} – ${shift.selesai}` : master.shifts.length ? 'Hari libur · tidak ada jadwal kerja' : 'Jadwal kerja belum diatur'}</Mut>
          {t ? <Times masuk={t.in} pulang={t.out} /> : null}
          {state === 'belum' && <Btn title="Absen masuk" onPress={() => navigation.navigate('Absen', { mode: 'masuk' })} style={{ minHeight: 54 }} />}
          {state === 'masuk' && <Btn title="Absen pulang" onPress={() => navigation.navigate('Absen', { mode: 'keluar' })} style={{ minHeight: 54 }} />}
          {state === 'selesai' && <Mut style={{ textAlign: 'center', color: C.ok, fontFamily: F.sansS }}>Absensi hari ini selesai</Mut>}
        </Card>

        <Minggu now={now} history={data.history} master={master} />

        <MenuGrid items={menu} />

        <SectionHead title="Ringkasan bulan ini" />
        <StatRow items={[{ v: `${data.kuota.sisa} hari`, l: 'Sisa cuti' }, { v: hadirBulan, l: 'Hari hadir' }, { v: durasi(lembur), l: 'Lembur' }]} />
      </Body>
    </ScrollView>
  );
}