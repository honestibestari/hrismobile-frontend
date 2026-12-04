import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Screen, H1, Card, Avatar, ListItem } from '../ui';
import { C, F } from '../theme';
import { api } from '../api';

const WARNA = { HADIR: C.ok, TERLAMBAT: C.clay, 'BELUM ABSEN': C.mut };
const LABEL = { HADIR: 'Hadir', TERLAMBAT: 'Terlambat', 'BELUM ABSEN': 'Belum absen' };

const Angka = ({ n, label, color }) => (
  <View style={{ flex: 1, alignItems: 'center' }}>
    <Text style={{ fontFamily: F.sansB, fontSize: 22, color }}>{n}</Text>
    <Text style={{ fontFamily: F.sans, fontSize: 11.5, color: C.mut }}>{label}</Text>
  </View>
);

// Atasan melihat bawahannya (Atasan 1/2); HR melihat semua karyawan aktif.
export default function TimScreen({ navigation }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try { setList(await api.tim()); setErr(null); }
    catch (e) { setErr(e.message || 'Gagal memuat data tim.'); setList((x) => x || []); }
  }, []);

  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [load, navigation]);

  if (list === null) {
    return <Screen><H1>Tim</H1><ActivityIndicator color={C.blue} style={{ marginTop: 40 }} /></Screen>;
  }
  const n = (s) => list.filter((e) => e.hariIni.status === s).length;
  const terbatas = list.some((e) => e.terbatas);

  return (
    <Screen>
      <H1>Tim</H1>
      {err ? <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.bad, marginBottom: 8 }}>{err}</Text> : null}
      {terbatas ? (
        <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.mut, marginBottom: 10 }}>
          Menampilkan karyawan yang pernah mengajukan ke Anda. Data absensi tim belum tersedia dari server.
        </Text>
      ) : (
        <Card style={{ flexDirection: 'row' }}>
          <Angka n={n('HADIR')} label="Hadir" color={C.ok} />
          <Angka n={n('TERLAMBAT')} label="Terlambat" color={C.clay} />
          <Angka n={n('BELUM ABSEN')} label="Belum absen" color={C.mut} />
        </Card>
      )}
      {list.length === 0 ? (
        <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.mut, textAlign: 'center', paddingVertical: 40 }}>
          {err ? 'Data tim belum bisa ditampilkan.' : 'Belum ada anggota tim.'}
        </Text>
      ) : (
        <Card style={{ paddingVertical: 2 }}>
          {list.map((e, i) => {
            const st = e.hariIni.status;
            return (
              <ListItem
                key={e.id} last={i === list.length - 1}
                avatar={<Avatar text={(e.nama || '?')[0].toUpperCase()} size={40} />}
                title={e.nama} sub={[e.jabatan, e.departemen].filter(Boolean).join(' · ')}
                right={e.terbatas ? undefined : <Text style={{ fontFamily: F.sansM, fontSize: 12, color: WARNA[st] || C.mut }}>{(LABEL[st] || st) + (e.hariIni.masuk ? ` · ${e.hariIni.masuk}` : '')}</Text>}
                onPress={() => navigation.navigate('TimDetail', { id: e.id })}
              />
            );
          })}
        </Card>
      )}
    </Screen>
  );
}