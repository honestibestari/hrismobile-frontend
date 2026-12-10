import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Keyboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LightBar, Logo, Field, Btn, Mut, Tap } from '../ui';
import { C, F, GRAD_LOGIN } from '../theme';
import { useApp } from '../store';

export default function LoginScreen({ navigation }) {
  const { login } = useApp();
  const { top, bottom } = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [lihat, setLihat] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [kb, setKb] = useState(false); // keyboard sedang tampil

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKb(true);
      setTimeout(() => scrollRef.current && scrollRef.current.scrollToEnd({ animated: true }), 50);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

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
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}>
          <View style={{ paddingTop: top + (kb ? 16 : 56), paddingHorizontal: 28, paddingBottom: kb ? 16 : 32, gap: 12 }}>
            <Logo size={kb ? 44 : 56} onDark />
            <Text style={{ fontFamily: F.sansB, fontSize: kb ? 22 : 30, lineHeight: kb ? 28 : 38, color: '#fff', marginTop: kb ? 4 : 12 }}>
              Selamat datang di HRIS Mobile
            </Text>
            {!kb && (
              <Text style={{ fontFamily: F.sans, fontSize: 15, lineHeight: 22, color: C.pale }}>
                Absen, cuti, dan slip gaji dalam satu aplikasi.
              </Text>
            )}
          </View>

          <View style={{ backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 28 + bottom, gap: 16 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 20, color: C.ink }}>Masuk</Text>
            <Field label="Email" icon="mail" value={email} onChangeText={setEmail} placeholder="nama@email.com"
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
            <Tap onPress={() => navigation.navigate('LupaPassword')} style={{ alignItems: 'center', paddingVertical: 10 }}>
              <Text style={{ fontFamily: F.sansS, fontSize: 13.5, color: C.blue }}>Lupa kata sandi?</Text>
            </Tap>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}