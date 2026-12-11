import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Card, Btn, Row, Mut } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { hari, shiftOf, ymd } from '../util';
import { api } from '../api';

export default function JadwalScreen({ navigation }) {
  const { master } = useApp();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  // Jadwal dari server sudah memperhitungkan Ganti/Tukar Shift yang disetujui dan libur nasional.
  // Selama belum termuat (atau gagal), tampilkan perkiraan dari pola mingguan.
  const [server, setServer] = useState(null);
  const dari = ymd(days[0]);
  const sampai = ymd(days[days.length - 1]);
  useEffect(() => {
    let aktif = true;
    api.jadwal(dari, sampai)
      .then((rows) => { if (aktif && rows) setServer(Object.fromEntries(rows.map((r) => [r.date, r]))); })
      .catch(() => {});
    return () => { aktif = false; };
  }, [dari, sampai]);
  const shiftHari = (d) => {
    const r = server && server[ymd(d)];
    if (!r) return shiftOf(master, d);
    return r.libur ? null : { nama: r.nama, mulai: r.mulai, selesai: r.selesai, sumber: r.sumber };
  };
  const labelLibur = (d) => {
    const r = server && server[ymd(d)];
    return r && r.libur && r.sumber === 'holiday' ? r.nama : 'Libur';
  };
  return (
    <Screen>
      <Header title="Jadwal kerja" onBack={() => navigation.goBack()} />
      <Card style={{ paddingVertical: 2 }}>
        {days.map((d, i) => {
          const s = shiftHari(d);
          return (
            <Row key={i} last={i === days.length - 1} style={{ justifyContent: 'flex-start', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.blue }}>{d.getDate()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{s ? s.nama : labelLibur(d)}</Text>
                <Mut>{hari(d)}{s && (s.sumber === 'shift_change' || s.sumber === 'shift_swap') ? (s.sumber === 'shift_swap' ? ' · Tukar shift' : ' · Ganti shift') : ''}</Mut>
              </View>
              <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{s ? `${s.mulai}–${s.selesai}` : ''}</Text>
            </Row>
          );
        })}
      </Card>
      <Btn variant="outline" title="Ajukan tukar shift" onPress={() => navigation.navigate('FormPengajuan', { jenis: 'tukar' })} />
    </Screen>
  );
}