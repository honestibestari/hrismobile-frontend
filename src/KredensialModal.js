import React, { useEffect, useState } from 'react';
import { View, Text, Modal } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Btn, Tap, Mut } from './ui';
import { C, F, R } from './theme';

// Menampilkan email dan password sementara karyawan baru, dengan tombol salin.
// Pemakaian: <KredensialModal data={{ email, password }} onClose={...} />  (data null = tersembunyi)
export default function KredensialModal({ data, onClose }) {
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => { if (data) setTersalin(false); }, [data]);
  useEffect(() => {
    if (!tersalin) return undefined;
    const t = setTimeout(() => setTersalin(false), 2500);
    return () => clearTimeout(t);
  }, [tersalin]);

  if (!data) return null;

  const teks = `Email : ${data.email}\nPassword Sementara : ${data.password}`;

  async function salin() {
    await Clipboard.setStringAsync(teks);
    setTersalin(true);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: C.white, borderRadius: R.lg, padding: 20, gap: 14 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 18, color: C.ink }}>Karyawan berhasil disimpan</Text>
          <Mut>Salin data berikut dan kirim ke karyawan. Password hanya ditampilkan sekarang.</Mut>

          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 14, gap: 6 }}>
            <Text selectable style={{ fontFamily: F.sansM, fontSize: 14.5, color: C.ink }}>Email : {data.email}</Text>
            <Text selectable style={{ fontFamily: F.sansM, fontSize: 14.5, color: C.ink }}>Password Sementara : {data.password}</Text>
          </View>

          <Btn title={tersalin ? 'Tersalin' : 'Salin'} onPress={salin} />
          <Tap onPress={onClose} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontFamily: F.sansS, fontSize: 14, color: C.blue }}>Selesai</Text>
          </Tap>
        </View>
      </View>
    </Modal>
  );
}