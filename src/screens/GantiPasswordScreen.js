import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, H1, Card, Field, Btn, Mut, Tap, useToast } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

const MIN = 8; // sesuai PDF: minimal 8 karakter

const Syarat = ({ ok, children }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Feather name={ok ? 'check-circle' : 'circle'} size={15} color={ok ? C.ok : C.mut} />
    <Text style={{ fontFamily: F.sansM, fontSize: 12.5, color: ok ? C.ok : C.mut }}>{children}</Text>
  </View>
);

// mode 'wajib': dibuka otomatis setelah login pertama dengan password awal dari HR (tidak bisa dilewati)
// mode 'ubah' : dibuka dari menu Profil > Ubah password
export default function GantiPasswordScreen({ route, navigation }) {
  const wajib = route.params?.mode === 'wajib';
  const { changePassword, logout } = useApp();
  const toast = useToast();
  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const okPanjang = baru.length >= MIN;
  const okBeda = baru.length > 0 && baru !== lama;
  const okSama = ulang.length > 0 && ulang === baru;
  const siap = !!lama && okPanjang && okBeda && okSama;

  const mata = (
    <Tap onPress={() => setShow(!show)}>
      <Feather name={show ? 'eye-off' : 'eye'} size={18} color={C.mut} />
    </Tap>
  );

  async function simpan() {
    setErr('');
    if (!lama) return setErr(wajib ? 'Isi password awal dari HR.' : 'Isi password saat ini.');
    if (!okPanjang) return setErr(`Password baru minimal ${MIN} karakter.`);
    if (!okBeda) return setErr('Password baru harus berbeda dari password lama.');
    if (!okSama) return setErr('Konfirmasi password tidak sama.');
    setBusy(true);
    try {
      await changePassword(lama, baru);
      if (wajib) toast('Password diperbarui. Buat PIN untuk melanjutkan.');
      else { Alert.alert('Berhasil', 'Password diperbarui.'); navigation.goBack(); }
    } catch (e) {
      setErr(e.message || 'Gagal mengganti password.');
      setBusy(false);
    }
  }

  const keluar = () => Alert.alert('Keluar', 'Anda harus login ulang untuk melanjutkan.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: logout },
  ]);

  return (
    <Screen>
      <Header
        title={wajib ? 'Buat password baru' : 'Ubah password'}
        onBack={wajib ? undefined : () => navigation.goBack()}
        right={wajib ? <Tap onPress={keluar}><Text style={{ fontFamily: F.sansS, fontSize: 13, color: C.bad }}>Keluar</Text></Tap> : undefined}
      />

      {wajib ? (
        <View style={{ gap: 6 }}>
          <H1>Selamat datang</H1>
          <Mut>Password awal dari HR hanya untuk sekali pakai. Buat password Anda sendiri sebelum melanjutkan.</Mut>
        </View>
      ) : null}

      <Card style={{ gap: 14 }}>
        <Field label={wajib ? 'Password awal (dari HR)' : 'Password saat ini'} icon="lock" value={lama} onChangeText={setLama}
          secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} right={mata} />
        <Field label="Password baru" icon="key" value={baru} onChangeText={setBaru}
          secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} />
        <Field label="Ulangi password baru" icon="key" value={ulang} onChangeText={setUlang}
          secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} />
      </Card>

      <Card style={{ gap: 8 }}>
        <Syarat ok={okPanjang}>Minimal {MIN} karakter</Syarat>
        <Syarat ok={okBeda}>Berbeda dari password lama</Syarat>
        <Syarat ok={okSama}>Konfirmasi password sama</Syarat>
        <Mut style={{ marginTop: 4 }}>Tidak boleh sama dengan 3 password terakhir. Perangkat lain akan keluar otomatis setelah password diganti.</Mut>
      </Card>

      {err ? <Text style={{ fontFamily: F.sansB, fontSize: 13, color: C.bad }}>{err}</Text> : null}
      <Btn title={busy ? 'Menyimpan…' : 'Simpan password'} onPress={simpan} disabled={busy || !siap} />
    </Screen>
  );
}