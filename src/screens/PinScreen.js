import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Alert } from 'react-native';
import { Screen, LightBar, Header, H1, Mut, Avatar, IconTile, Tap, Card, Field, Btn, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

const TITLES = {
  create: ['Buat PIN Anda', 'Ulangi PIN Anda'],
  enter: ['Masukkan PIN Anda'],
  change: ['Masukkan PIN lama', 'Masukkan PIN baru', 'Ulangi PIN baru'],
};

function Kunci({ route, navigation }) {
  const mode = route.params?.mode || 'enter';
  const { user, pin, setPin, unlock, logout } = useApp();
  const [step, setStep] = useState(0);
  const [val, setVal] = useState('');
  const [tmp, setTmp] = useState(null);
  const [err, setErr] = useState('');
  const dark = mode !== 'change';
  const fg = dark ? '#fff' : C.ink;
  const reset = (m = '') => { setVal(''); setErr(m); };

  useEffect(() => {
    if (val.length < 4) return;
    const t = setTimeout(() => submit(val), 120);
    return () => clearTimeout(t);
  }, [val]); // eslint-disable-line

  async function submit(v) {
    if (mode === 'enter') return v === pin ? unlock() : reset('PIN salah, coba lagi');
    if (mode === 'create') {
      if (step === 0) { setTmp(v); setStep(1); return reset(); }
      if (v === tmp) return setPin(v);
      setStep(0); setTmp(null); return reset('PIN tidak sama, ulangi dari awal');
    }
    if (step === 0) { if (v !== pin) return reset('PIN lama salah'); setStep(1); return reset(); }
    if (step === 1) { setTmp(v); setStep(2); return reset(); }
    if (v === tmp) { await setPin(v); navigation.goBack(); return; }
    setStep(1); setTmp(null); reset('PIN tidak sama, ulangi');
  }

  const press = (k) => {
    if (k === 'del') return setVal((x) => x.slice(0, -1));
    if (val.length < 4) setVal((x) => x + k);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <Screen scroll={false} bg={dark ? C.blue : C.paper} style={{ justifyContent: 'space-between', paddingBottom: 24 }}>
      {dark && <LightBar />}
      {mode === 'change' ? <Header title="Ubah PIN" onBack={() => navigation.goBack()} /> : <View />}
      <View style={{ alignItems: 'center', gap: 10 }}>
        {mode === 'enter' ? (
          <>
            <Avatar uri={user?.foto} text={initial(user?.nama)} size={72} onDark />
            <Text style={{ fontFamily: F.sansM, fontSize: 13, color: C.pale }}>Selamat datang kembali</Text>
            <Text style={{ fontFamily: F.sansB, fontSize: 24, color: '#fff' }}>{user?.nama}</Text>
          </>
        ) : (
          <>
            {mode === 'create' && <View style={{ marginBottom: 6 }}><IconTile icon="lock" color="#fff" size={56} /></View>}
            <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: dark ? C.pale : C.mut }}>Langkah {step + 1} dari {TITLES[mode].length}</Text>
            <H1 style={{ color: fg }}>{TITLES[mode][step]}</H1>
            {mode === 'create' && step === 0 ? <Mut style={{ color: C.pale, textAlign: 'center' }}>PIN 4 digit dipakai untuk membuka aplikasi.{'\n'}Anda hanya perlu login sekali.</Mut> : null}
          </>
        )}
        <View style={{ flexDirection: 'row', gap: 16, marginVertical: 14 }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: dark ? '#fff' : C.blue, backgroundColor: i < val.length ? (dark ? '#fff' : C.blue) : 'transparent' }} />
          ))}
        </View>
        <Text style={{ fontFamily: F.sansB, fontSize: 13, color: dark ? '#FFD9CC' : C.bad, minHeight: 18 }}>{err}</Text>
      </View>
      <View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 }}>
          {keys.map((k, i) => (
            <View key={i} style={{ width: '33.33%', height: 76, alignItems: 'center', justifyContent: 'center' }}>
              {k !== '' && (
                <Tap onPress={() => press(k)} style={[{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: k === 'del' ? 'transparent' : dark ? 'rgba(255,255,255,.14)' : C.white }]}>
                  {k === 'del' ? <Feather name="delete" size={24} color={fg} /> : <Text style={{ fontFamily: F.sansB, fontSize: 26, color: fg }}>{k}</Text>}
                </Tap>
              )}
            </View>
          ))}
        </View>
        {mode === 'enter' ? (
          <Tap onPress={logout} style={{ marginTop: 10 }}>
            <Text style={{ textAlign: 'center', fontFamily: F.sansB, color: '#fff' }}>Lupa PIN? Masuk dengan kata sandi</Text>
          </Tap>
        ) : null}
      </View>
    </Screen>
  );
}

// Ubah PIN: tiga kolom dalam satu kartu + tombol "Simpan PIN" (sama dengan HTML)
function UbahPin({ navigation }) {
  const { pin, setPin } = useApp();
  const [v, setV] = useState(['', '', '']);
  const set = (i) => (t) => setV((x) => x.map((y, k) => (k === i ? t.replace(/\D/g, '').slice(0, 4) : y)));
  async function simpan() {
    if (v.some((z) => !/^\d{4}$/.test(z))) return Alert.alert('PIN tidak valid', 'PIN harus 4 digit angka');
    if (v[0] !== pin) return Alert.alert('PIN tidak valid', 'PIN lama salah');
    if (v[1] !== v[2]) return Alert.alert('PIN tidak valid', 'PIN baru tidak sama');
    await setPin(v[1]);
    Alert.alert('Tersimpan', 'PIN berhasil diganti');
    navigation.goBack();
  }
  return (
    <Screen>
      <Header title="Ubah PIN" onBack={() => navigation.goBack()} />
      <Card style={{ gap: 14 }}>
        <Field label="PIN lama" value={v[0]} onChangeText={set(0)} secureTextEntry keyboardType="number-pad" maxLength={4} />
        <Field label="PIN baru" value={v[1]} onChangeText={set(1)} secureTextEntry keyboardType="number-pad" maxLength={4} />
        <Field label="Ulangi PIN baru" value={v[2]} onChangeText={set(2)} secureTextEntry keyboardType="number-pad" maxLength={4} />
      </Card>
      <Btn title="Simpan PIN" onPress={simpan} />
    </Screen>
  );
}

export default function PinScreen(props) {
  return props.route.params?.mode === 'change' ? <UbahPin {...props} /> : <Kunci {...props} />;
}
