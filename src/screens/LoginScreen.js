import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LightBar, Logo, Field, Btn, Mut, Tap } from '../ui';
import { C, F, GRAD_LOGIN } from '../theme';
import { useApp } from '../store';

export default function LoginScreen() {
  const { login } = useApp();
  const { top, bottom } = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [lihat, setLihat] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function masuk() {
    setErr('');
    if (!email.trim() || !pw) return setErr('Email dan kata sandi wajib diisi.');
    setBusy(true);
    try {
      await login(email.trim(), pw); // berhasil: navigasi berpindah otomatis
    } catch (e) {
      setErr(e.message || 'Gagal masuk. Coba lagi.');
      setBusy(false);
    }
  }

  return (
    <LinearGradient colors={GRAD_LOGIN} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <LightBar />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}>
          <View style={{ paddingTop: top + 56, paddingHorizontal: 28, paddingBottom: 32, gap: 12 }}>
            <Logo size={56} onDark />
            <Text style={{ fontFamily: F.sansB, fontSize: 30, lineHeight: 38, color: '#fff', marginTop: 12 }}>Selamat datang di HRIS Mobile</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 15, lineHeight: 22, color: C.pale }}>Absen, cuti, dan slip gaji dalam satu aplikasi.</Text>
          </View>

          <View style={{ backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 28 + bottom, gap: 16 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 20, color: C.ink }}>Masuk</Text>
            <Field label="Email" icon="mail" value={email} onChangeText={setEmail} placeholder="nama@perusahaan.id"
              autoCapitalize="none" autoCorrect={false} keyboardType="email-address" editable={!busy} />
            <Field label="Kata sandi" icon="lock" value={pw} onChangeText={setPw} placeholder="Masukkan kata sandi"
              secureTextEntry={!lihat} autoCapitalize="none" editable={!busy} onSubmitEditing={masuk} returnKeyType="go"
              right={(
                <Tap onPress={() => setLihat((v) => !v)} accessibilityLabel={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  <Feather name={lihat ? 'eye-off' : 'eye'} size={18} color={C.mut} />
                </Tap>
              )} />
            {err ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="alert-circle" size={15} color={C.bad} />
                <Text style={{ flex: 1, fontFamily: F.sansS, fontSize: 12.5, color: C.bad }}>{err}</Text>
              </View>
            ) : null}
            <Btn title={busy ? 'Memproses…' : 'Masuk'} onPress={masuk} disabled={busy} style={{ minHeight: 52 }} />
            <Mut style={{ textAlign: 'center' }}>Lupa kata sandi? Hubungi HR perusahaan.</Mut>
            {__DEV__ ? <Mut style={{ textAlign: 'center', color: C.clay }}>Mode pengembangan: pakai email dari data contoh (mis. rina@perusahaan.id atau hr@perusahaan.id), sandi bebas.</Mut> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}