import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, SectionHead, Btn, Empty, Mut, Tap, useToast } from '../ui';
import { C, F, tint } from '../theme';
import { useApp } from '../store';
import { TrackJam } from '../ShiftUi';
import { NAMA_PENDEK, URUT_HARI, durasiShift, warnaShift } from '../hrData';

export default function HRShiftScreen({ navigation }) {
  const { master, saveMaster } = useApp();
  const toast = useToast();
  const [opt, setOpt] = useState(null); // tampilan langsung sebelum tersimpan
  if (!master) return null;

  const shifts = master.shifts;
  const jadwal = opt || master.jadwalMingguan;
  const kerja = URUT_HARI.filter((i) => shifts.some((s) => s.id === jadwal[i])).length;

  // Ketuk hari pada kartu shift: tetapkan hari itu ke shift tersebut (ketuk lagi = libur). Tersimpan otomatis.
  const atur = async (idx, shiftId) => {
    const j = [...jadwal];
    j[idx] = j[idx] === shiftId ? null : shiftId;
    setOpt(j);
    try { await saveMaster({ jadwalMingguan: j }); } catch (e) { toast('Gagal menyimpan jadwal'); } finally { setOpt(null); }
  };

  return (
    <Screen footer={<Btn title="Tambah shift" onPress={() => navigation.navigate('HRShiftForm')} />}>
      <Header title="Pola shift" onBack={() => navigation.goBack()} />

      <SectionHead title="Ringkasan minggu ini" />
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {URUT_HARI.map((idx) => {
            const s = shifts.find((x) => x.id === jadwal[idx]);
            const w = s ? warnaShift(master, s) : null;
            return (
              <View key={idx} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Text style={{ fontFamily: F.sansS, fontSize: 11, color: C.mut }}>{NAMA_PENDEK[idx]}</Text>
                <View style={{ width: '100%', height: 34, borderRadius: 10, backgroundColor: w ? tint(w, '22') : C.line, alignItems: 'center', justifyContent: 'center' }}>
                  {w ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: w }} /> : <Text style={{ fontFamily: F.sansB, fontSize: 11, color: C.mut }}>—</Text>}
                </View>
              </View>
            );
          })}
        </View>
        <Mut>{kerja} hari kerja · {7 - kerja} hari libur per minggu</Mut>
      </Card>

      <SectionHead title={`Shift (${shifts.length})`} />
      {shifts.length ? (
        <>
          <Mut style={{ marginTop: -8 }}>Ketuk hari untuk menetapkan shift. Satu hari hanya punya satu shift. Perubahan tersimpan otomatis.</Mut>
          {shifts.map((s) => {
            const w = warnaShift(master, s);
            return (
              <Card key={s.id} style={{ padding: 0, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row' }}>
                  <View style={{ width: 5, backgroundColor: w }} />
                  <View style={{ flex: 1, padding: 16, gap: 14 }}>
                    <Tap onPress={() => navigation.navigate('HRShiftForm', { id: s.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tint(w, '22'), alignItems: 'center', justifyContent: 'center' }}>
                        <Feather name="clock" size={19} color={w} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{s.nama}</Text>
                        <Mut>{s.mulai} – {s.selesai} · {durasiShift(s.mulai, s.selesai)}</Mut>
                      </View>
                      <Feather name="edit-2" size={17} color={C.mut} />
                    </Tap>

                    <TrackJam mulai={s.mulai} selesai={s.selesai} warna={w} />

                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {URUT_HARI.map((idx) => {
                        const on = jadwal[idx] === s.id;
                        return (
                          <Tap key={idx} onPress={() => atur(idx, s.id)} accessibilityLabel={`${NAMA_PENDEK[idx]} ${on ? 'aktif' : 'tidak aktif'}`}
                            style={{ flex: 1, aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? w : 'transparent', borderWidth: 1, borderColor: on ? w : C.line }}>
                            <Text style={{ fontFamily: F.sansB, fontSize: 10.5, color: on ? '#fff' : C.mut }}>{NAMA_PENDEK[idx]}</Text>
                          </Tap>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </Card>
            );
          })}
        </>
      ) : <Empty icon="clock" title="Belum ada shift" sub="Tambahkan shift untuk menyusun jadwal kerja." />}
    </Screen>
  );
}