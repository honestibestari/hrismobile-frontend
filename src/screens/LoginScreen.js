import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, LightBar, Logo, Field, Btn, Mut, Tap } from '../ui';
import { C, F, R } from '../theme';
import { useApp } from '../store';

export default function LoginScreen() {
  const { login, forgotPassword } = useApp();
  const [email, setEmail] = useState('rina@perusahaan.id');
  const [pw, setPw] = useState('password123');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setErr('');
    try { await login(email, pw); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function lupa() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Isi email Anda dulu untuk reset password.'); return; }
    setErr('');
    try { await forgotPassword(email.trim()); } catch (e) { /* respons sengaja selalu sama */ }
    Alert.alert('Cek email Anda', 'Jika email terdaftar, tautan reset password telah dikirim.');
  }
  return (
    <Screen bg={C.blue} style={{ padding: 0, paddingTop: 0, paddingBottom: 0, gap: 0, flexGrow: 1 }}>
      <LightBar />
      <View style={{ padding: 24, paddingTop: 36, paddingBottom: 40, gap: 18 }}>
        <Logo size={52} onDark />
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 26, lineHeight: 33, color: '#fff' }}>Selamat datang di HRIS Mobile</Text>
          <Text style={{ fontFamily: F.sansM, fontSize: 14.5, lineHeight: 21, color: C.pale }}>Absensi, pengajuan, jadwal, dan slip gaji dalam satu aplikasi.</Text>
        </View>
      </View>
      <View style={{ flexGrow: 1, backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 24, paddingBottom: 40, gap: 16 }}>
        <Text style={{ fontFamily: F.sansB, fontSize: 20, color: C.ink }}>Masuk ke akun</Text>
        <Field label="Email" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Kata sandi" icon="lock" value={pw} onChangeText={setPw} secureTextEntry={!show}
          right={<Tap onPress={() => setShow(!show)}><Feather name={show ? 'eye-off' : 'eye'} size={18} color={C.mut} /></Tap>} />
        {err ? <Text style={{ fontFamily: F.sansB, color: C.bad }}>{err}</Text> : null}
        <Btn title={busy ? 'Memproses…' : 'Masuk'} onPress={go} disabled={busy} />
        <Tap onPress={lupa} style={{ alignSelf: 'center' }}>
          <Text style={{ fontFamily: F.sansS, fontSize: 13, color: C.blue }}>Lupa password?</Text>
        </Tap>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn variant="soft" title="Akun karyawan" style={{ flex: 1, minHeight: 44 }} onPress={() => setEmail('rina@perusahaan.id')} />
          <Btn variant="soft" title="Akun HR" style={{ flex: 1, minHeight: 44 }} onPress={() => setEmail('hr@perusahaan.id')} />
        </View>
        <Mut style={{ textAlign: 'center' }}>Login hanya sekali. Selanjutnya masuk dengan PIN 4 digit.</Mut>
      </View>
    </Screen>
  );
}
