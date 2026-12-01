import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Field, Btn, IconTile, Mut, Tap, useToast } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

// Dipakai dua cara:
//  - wajib (initialParams { wajib: true }): tampil sebelum buat PIN jika akun masih memakai password awal
//  - biasa: dibuka dari menu, ada tombol kembali
export default function UbahPasswordScreen({ navigation, route }) {
  const { ubahPassword, logout } = useApp();
  const toast = useToast();
  const wajib = !!(route.params && route.params.wajib);
  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const [lihat, setLihat] = useState(false);
  const [busy, setBusy] = useState(false);

  const mata = (
    <Tap onPress={() => setLihat((v) => !v)} accessibilityLabel={lihat ? 'Sembunyikan password' : 'Tampilkan password'}>
      <Feather name={lihat ? 'eye-off' : 'eye'} size={18} color={C.mut} />
    </Tap>
  );

  async function simpan() {
    if (!lama) return toast('Password saat ini wajib diisi');
    if (baru.length < 8) return toast('Password baru minimal 8 karakter');
    if (baru === lama) return toast('Password baru harus berbeda dari yang lama');
    if (baru !== ulang) return toast('Konfirmasi password tidak sama');
    setBusy(true);
    try {
      await ubahPassword(lama, baru);
      toast('Password berhasil diubah');
      if (!wajib) navigation.goBack(); // mode wajib: navigasi otomatis lanjut ke buat PIN
    } catch (e) {
      setBusy(false);
      toast(e.message || 'Gagal mengubah password');
    }
  }

  return (
    <Screen>
      <Header title={wajib ? 'Buat password baru' : 'Ubah password'} onBack={wajib ? undefined : () => navigation.goBack()} />
      {wajib ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
          <IconTile icon="lock" size={64} iconSize={28} />
          <Text style={{ fontFamily: F.sansB, fontSize: 17, color: C.ink }}>Ganti password awal</Text>
          <Mut style={{ textAlign: 'center' }}>Demi keamanan, buat password baru sebelum memakai aplikasi. Password awal berasal dari HR.</Mut>
        </View>
      ) : null}

      <Card style={{ gap: 14 }}>
        <Field label="Password saat ini" value={lama} onChangeText={setLama} secureTextEntry={!lihat} autoCapitalize="none" right={mata} />
        <Field label="Password baru (min. 8 karakter)" value={baru} onChangeText={setBaru} secureTextEntry={!lihat} autoCapitalize="none" />
        <Field label="Ulangi password baru" value={ulang} onChangeText={setUlang} secureTextEntry={!lihat} autoCapitalize="none" />
      </Card>

      <Btn title="Simpan password" onPress={simpan} disabled={busy} />
      {wajib ? <Btn variant="outline" title="Keluar" onPress={logout} disabled={busy} /> : null}
    </Screen>
  );
}