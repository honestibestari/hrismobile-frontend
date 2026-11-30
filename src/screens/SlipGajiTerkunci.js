import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, IconTile, Tap, Mut, useToast } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import SlipGajiScreen from './SlipGajiScreen';

const PANJANG = 4;      // PIN 4 digit
const MAKS_SALAH = 5;   // setelah 5x salah, kembali ke layar sebelumnya

// Layar ini dipasang sebagai "SlipGaji" di navigation.js.
// Setiap kali dibuka, PIN diminta dulu; setelah benar baru SlipGajiScreen tampil.
export default function SlipGajiTerkunci(props) {
  const { pin } = useApp();
  const [ok, setOk] = useState(false);
  if (ok) return <SlipGajiScreen {...props} />;
  return <Gerbang pin={pin} onOk={() => setOk(true)} onBack={() => props.navigation.goBack()} />;
}

// Tombol bulat keypad; children null = ruang kosong
const Tombol = ({ children, onPress, label }) => (
  <Tap onPress={onPress} accessibilityLabel={label}
    style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: children === null ? 'transparent' : C.white, borderWidth: children === null ? 0 : 1, borderColor: C.line }}>
    {children}
  </Tap>
);

function Gerbang({ pin, onOk, onBack }) {
  const toast = useToast();
  const [val, setVal] = useState('');
  const [salah, setSalah] = useState(0);
  const [err, setErr] = useState('');

  const tekan = (d) => {
    if (val.length >= PANJANG) return;
    const n = val + d;
    setErr('');
    setVal(n);
    if (n.length < PANJANG) return;
    setTimeout(() => {
      if (n === String(pin)) return onOk();
      const s = salah + 1;
      setSalah(s);
      setVal('');
      if (s >= MAKS_SALAH) { toast('Terlalu banyak percobaan salah'); onBack(); return; }
      setErr(`PIN salah. Sisa percobaan ${MAKS_SALAH - s}`);
    }, 120);
  };
  const hapus = () => { setErr(''); setVal((v) => v.slice(0, -1)); };

  const angka = (d) => (
    <Tombol key={d} onPress={() => tekan(String(d))} label={`Angka ${d}`}>
      <Text style={{ fontFamily: F.sansB, fontSize: 24, color: C.ink }}>{d}</Text>
    </Tombol>
  );

  return (
    <Screen scroll={false}>
      <Header title="Slip gaji" onBack={onBack} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 24 }}>
        <IconTile icon="lock" size={64} iconSize={28} />
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 17, color: C.ink }}>Masukkan PIN</Text>
          <Mut style={{ textAlign: 'center' }}>Slip gaji bersifat rahasia. Masukkan PIN untuk melihatnya.</Mut>
        </View>

        <View style={{ flexDirection: 'row', gap: 16, height: 14 }}>
          {Array.from({ length: PANJANG }).map((_, i) => (
            <View key={i} style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: err ? C.bad : C.blue, backgroundColor: i < val.length ? (err ? C.bad : C.blue) : 'transparent' }} />
          ))}
        </View>
        <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.bad, height: 18 }}>{err}</Text>

        <View style={{ gap: 14 }}>
          {[[1, 2, 3], [4, 5, 6], [7, 8, 9]].map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 22 }}>{row.map(angka)}</View>
          ))}
          <View style={{ flexDirection: 'row', gap: 22 }}>
            <Tombol>{null}</Tombol>
            {angka(0)}
            <Tombol onPress={hapus} label="Hapus">
              <Feather name="delete" size={24} color={C.mut} />
            </Tombol>
          </View>
        </View>
      </View>
    </Screen>
  );
}