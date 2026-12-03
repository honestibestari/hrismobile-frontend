import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Field, Btn, Avatar, Tap, Mut, initial } from '../ui';
import { C } from '../theme';
import { useApp } from '../store';
import { pilihFoto } from './ProfilScreen';

export default function UbahProfilScreen({ navigation }) {
  const { user, updateProfile } = useApp();
  const [telepon, setTelepon] = useState(user.telepon || '');
  const [email, setEmail] = useState(user.email);
  const [busy, setBusy] = useState(false);
  async function simpan() {
    setBusy(true);
    try { await updateProfile({ telepon, email }); Alert.alert('Tersimpan', 'Profil diperbarui.'); navigation.goBack(); }
    catch (e) { setBusy(false); Alert.alert('Gagal', e.message || 'Profil tidak dapat disimpan.'); }
  }
  return (
    <Screen>
      <Header title="Ubah profil" onBack={() => navigation.goBack()} />
      <View style={{ alignItems: 'center', gap: 12, marginVertical: 4 }}>
        <Tap onPress={() => pilihFoto(updateProfile)}>
          <Avatar uri={user.foto} text={initial(user.nama)} size={112} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: C.blue, borderWidth: 3, borderColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="camera" size={17} color="#fff" />
          </View>
        </Tap>
        <Mut>Ketuk foto untuk memilih dari kamera atau galeri</Mut>
      </View>
      <Card style={{ gap: 14 }}>
        <Field label="Nama lengkap" value={user.nama} editable={false} />
        <Field label="Nomor telepon" value={telepon} onChangeText={setTelepon} keyboardType="phone-pad" />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      </Card>
      <Mut>Jabatan, departemen, dan atasan dikelola oleh HR.</Mut>
      <Btn title={busy ? 'Menyimpan…' : 'Simpan perubahan'} onPress={simpan} disabled={busy} />
    </Screen>
  );
}