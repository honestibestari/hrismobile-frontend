import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen, Header, H1, Mut, Field, Btn, Tap, useToast } from '../ui';
import { Text } from 'react-native';
import { C, F } from '../theme';
import { api } from '../api';

const MIN_PASSWORD = 8;

// Dua langkah: (1) masukkan email -> server mengirim kode reset ke email,
// (2) masukkan kode dari email + password baru.
export default function LupaPasswordScreen({ navigation }) {
  const toast = useToast();
  const [langkah, setLangkah] = useState('email'); // 'email' | 'reset'
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [kode, setKode] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');

  async function kirimKode() {
    const e = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Masukkan alamat email yang valid');
    setBusy(true);
    try {
      await api.forgotPassword(e);
      toast('Jika email terdaftar, kode reset telah dikirim');
      setLangkah('reset');
    } catch (err) {
      toast(err.message || 'Gagal mengirim permintaan reset');
    } finally {
      setBusy(false);
    }
  }

  async function simpanPassword() {
    if (!kode.trim()) return toast('Kode dari email wajib diisi');
    if (baru.length < MIN_PASSWORD) return toast(`Password minimal ${MIN_PASSWORD} karakter`);
    if (baru !== ulang) return toast('Konfirmasi password tidak sama');
    setBusy(true);
    try {
      await api.resetPassword(kode.trim(), baru);
      toast('Password berhasil diubah. Silakan login.');
      navigation.navigate('Login');
    } catch (err) {
      toast(err.message || 'Kode tidak valid atau sudah kedaluwarsa');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Lupa kata sandi" onBack={() => navigation.goBack()} />

      {langkah === 'email' ? (
        <View style={{ gap: 14 }}>
          <H1>Reset kata sandi</H1>
          <Mut>Masukkan email akun Anda. Kami akan mengirim kode untuk membuat kata sandi baru.</Mut>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Btn title={busy ? 'Mengirim…' : 'Kirim kode reset'} onPress={kirimKode} disabled={busy} />
          <Tap onPress={() => setLangkah('reset')} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontFamily: F.sansS, fontSize: 13.5, color: C.blue }}>Saya sudah punya kode</Text>
          </Tap>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <H1>Buat kata sandi baru</H1>
          <Mut>Masukkan kode yang dikirim ke email Anda, lalu tentukan kata sandi baru.</Mut>
          <Field
            label="Kode dari email"
            value={kode}
            onChangeText={setKode}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Field label="Kata sandi baru" value={baru} onChangeText={setBaru} secureTextEntry autoCapitalize="none" />
          <Field label="Ulangi kata sandi baru" value={ulang} onChangeText={setUlang} secureTextEntry autoCapitalize="none" />
          <Btn title={busy ? 'Menyimpan…' : 'Simpan kata sandi'} onPress={simpanPassword} disabled={busy} />
          <Tap onPress={() => setLangkah('email')} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontFamily: F.sansS, fontSize: 13.5, color: C.blue }}>Kirim ulang kode</Text>
          </Tap>
        </View>
      )}
    </Screen>
  );
}