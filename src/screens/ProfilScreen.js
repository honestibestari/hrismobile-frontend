import React, { useState } from 'react';
import { ScrollView, View, Text, Alert, Modal, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { Hero, LightBar, Card, Tap, Avatar, Btn, ListItem, Sw, Mut, initial } from '../ui';
import { C, F } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { sisaHari, durasi } from '../util';

export async function ambilFoto(kamera, updateProfile) {
  const izin = await tanpaKunci(() => (kamera ? ImagePicker.requestCameraPermissionsAsync() : ImagePicker.requestMediaLibraryPermissionsAsync()));
  if (!izin.granted) return Alert.alert('Izin diperlukan', 'Aktifkan izin di pengaturan perangkat.');
  const opt = { allowsEditing: true, aspect: [1, 1], quality: 0.6 };
  const r = await tanpaKunci(() => (kamera ? ImagePicker.launchCameraAsync(opt) : ImagePicker.launchImageLibraryAsync(opt)));
  if (r.canceled) return;
  try { await updateProfile({ foto: r.assets[0].uri }); } catch (e) { Alert.alert('Gagal', e.message || 'Foto tidak dapat disimpan.'); }
}
export function pilihFoto(updateProfile) {
  Alert.alert('Foto profil', undefined, [
    { text: 'Kamera', onPress: () => ambilFoto(true, updateProfile) },
    { text: 'Galeri', onPress: () => ambilFoto(false, updateProfile) },
    { text: 'Hapus foto', style: 'destructive', onPress: () => updateProfile({ foto: null }).catch((e) => Alert.alert('Gagal', e.message)) },
    { text: 'Batal', style: 'cancel' },
  ]);
}

// Lembar bawah "Foto profil" (#sheet di HTML)
function FotoSheet({ visible, onClose, foto, updateProfile }) {
  const aksi = (fn) => () => { onClose(); setTimeout(fn, 250); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={{ backgroundColor: C.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginTop: 4, marginBottom: 12 }} />
          <Text style={{ fontFamily: F.sansB, fontSize: 16, color: C.ink, marginBottom: 4 }}>Foto profil</Text>
          <View style={{ paddingHorizontal: 16 }}>
            <ListItem icon="camera" title="Ambil foto" sub="Buka kamera" right={null} onPress={aksi(() => ambilFoto(true, updateProfile))} />
            <ListItem icon="image" title="Pilih dari galeri" sub="Pilih foto yang sudah ada" right={null} last={!foto} onPress={aksi(() => ambilFoto(false, updateProfile))} />
            {foto ? <ListItem last icon="trash-2" title="Hapus foto" sub="Kembali ke inisial" right={null} onPress={aksi(() => updateProfile({ foto: null }).catch((e) => Alert.alert('Gagal', e.message)))} /> : null}
          </View>
          <Btn variant="outline" title="Batal" style={{ marginTop: 12 }} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const Stat = ({ v, l, last }) => (
  <View style={{ flex: 1, alignItems: 'center', borderRightWidth: last ? 0 : 1, borderRightColor: C.line }}>
    <Text style={{ fontFamily: F.sansB, fontSize: 17, color: C.ink }}>{v}</Text>
    <Mut>{l}</Mut>
  </View>
);
const H2 = ({ children }) => <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{children}</Text>;

export default function ProfilScreen({ navigation }) {
  const { user, master, data, updateProfile, logout } = useApp();
  const [sheet, setSheet] = useState(false);
  const notif = user.notifOn !== false;
  const kontrak = sisaHari(user.kontrakSampai);
  const lembur = (data?.history || []).reduce((s, x) => s + (x.lembur || 0), 0);
  const kerja = [
    ['briefcase', 'Departemen', user.departemen],
    ['user', 'Atasan 1', user.atasan1],
    ['users', 'Atasan 2', user.atasan2],
    ['map-pin', 'Lokasi kerja', master.lokasi[0] && master.lokasi[0].nama],
  ].filter((x) => x[2]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <LightBar />
      <Hero style={{ paddingBottom: 64, alignItems: 'center' }}>
        <Text style={{ fontFamily: F.sansB, fontSize: 18, color: '#fff', alignSelf: 'stretch' }}>Profil</Text>
        <Tap onPress={() => setSheet(true)}>
          <Avatar uri={user.foto} text={initial(user.nama)} size={92} onDark />
          <View style={{ position: 'absolute', right: -4, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="camera" size={15} color={C.blue} />
          </View>
        </Tap>
        <Text style={{ fontFamily: F.sansB, fontSize: 20, color: '#fff' }}>{user.nama}</Text>
        <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.pale, textAlign: 'center', lineHeight: 18 }}>{user.jabatan || ''}{'\n'}ID {user.id}{user.departemen ? ` · ${user.departemen}` : ''}</Text>
      </Hero>

      <View style={{ paddingHorizontal: 20, marginTop: -30, gap: 16 }}>
        <Card style={{ flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 4 }}>
          <Stat v={`${data?.kuota.sisa ?? 0} hari`} l="Sisa cuti" />
          <Stat v={kontrak != null ? `${kontrak} hari` : '—'} l="Sisa kontrak" />
          <Stat v={durasi(lembur)} l="Lembur" last />
        </Card>

        <H2>Informasi pekerjaan</H2>
        <Card style={{ paddingVertical: 2 }}>
          {kerja.map(([ic, l, v], i) => <ListItem key={l} last={i === kerja.length - 1} icon={ic} title={v} sub={l} right={null} />)}
        </Card>

        <H2>Kontak</H2>
        <Card style={{ paddingVertical: 2 }}>
          <ListItem icon="mail" color={C.ok} iconBg="#E3F4EC" title={user.email} sub="Email" right={null} onPress={() => navigation.navigate('UbahProfil')} />
          <ListItem last icon="phone" color={C.ok} iconBg="#E3F4EC" title={user.telepon || 'Belum diisi'} sub="Telepon" right={null} onPress={() => navigation.navigate('UbahProfil')} />
        </Card>

        <H2>Akun & pengaturan</H2>
        <Card style={{ paddingVertical: 2 }}>
          <ListItem icon="lock" title="Ubah PIN" sub="Ganti PIN 4 digit" onPress={() => navigation.navigate('UbahPin')} />
          <ListItem icon="key" title="Ubah password" sub="Ganti password akun" onPress={() => navigation.navigate('GantiPassword')} />
          <ListItem icon="bell" title="Notifikasi" sub={notif ? 'Aktif' : 'Nonaktif'} right={<Sw value={notif} onValueChange={(v) => updateProfile({ notifOn: v }).catch((e) => Alert.alert('Gagal', e.message))} />} />
          <ListItem last icon="help-circle" title="Bantuan & kebijakan" sub="Hubungi HR" onPress={() => navigation.navigate('Info', { type: 'hubungi' })} />
        </Card>

        <Btn variant="danger" title="Keluar"
          onPress={() => Alert.alert('Keluar', 'Anda harus login ulang dan membuat PIN baru.', [{ text: 'Batal', style: 'cancel' }, { text: 'Keluar', style: 'destructive', onPress: logout }])} />
      </View>
      <FotoSheet visible={sheet} onClose={() => setSheet(false)} foto={user.foto} updateProfile={updateProfile} />
    </ScrollView>
  );
}