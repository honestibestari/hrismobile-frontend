import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Screen, H1, Mut, Field, Btn, Card, ListItem, Sw, SectionHead, useToast } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

const Toggle = ({ label, sub, value, onChange, last }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{label}</Text>
      <Mut>{sub}</Mut>
    </View>
    <Sw value={!!value} onValueChange={onChange} />
  </View>
);

export default function HRPengaturanScreen(props) {
  const { master } = useApp();
  if (!master) return null;
  return <Form {...props} />;
}

// Master data lokasi, geofence, dan aturan -> disimpan ke master dan langsung dipakai layar absen
function Form({ navigation }) {
  const { master, saveMaster, logout, user } = useApp();
  const toast = useToast();
  const l0 = master.lokasi[0];
  const [lok, setLok] = useState({ nama: l0.nama, lat: String(l0.lat), lng: String(l0.lng), radius: String(l0.radius), maxAkurasi: String(l0.maxAkurasi) });
  const [ab, setAb] = useState(master.aturanAbsen);
  const [lembur, setLembur] = useState(String(master.aturanLembur.minMenit));
  const [tol, setTol] = useState(String(master.aturanAbsen.toleransiMenit));
  const set = (k) => (v) => setLok((x) => ({ ...x, [k]: v }));
  const info = (type) => navigation.navigate('Info', { type });

  async function simpan() {
    if (!lok.nama.trim()) return toast('Nama lokasi tidak boleh kosong');
    const lat = Number(lok.lat), lng = Number(lok.lng), radius = Number(lok.radius), acc = Number(lok.maxAkurasi), mnt = Number(lembur), tl = Number(tol);
    if ([lat, lng, radius, acc, mnt, tl].some(Number.isNaN)) return toast('Periksa angka koordinat, radius, toleransi, dan batas lembur');
    if (radius < 10 || radius > 1000) return toast('Radius harus 10–1000 meter');
    if (acc < 5 || acc > 200) return toast('Akurasi GPS harus 5–200 meter');
    if (tl < 0 || tl > 120) return toast('Toleransi harus 0–120 menit');
    if (mnt < 0) return toast('Batas lembur tidak valid');
    await saveMaster({
      lokasi: [{ ...l0, nama: lok.nama.trim(), lat, lng, radius, maxAkurasi: acc }, ...master.lokasi.slice(1)],
      aturanAbsen: { ...ab, toleransiMenit: tl }, aturanLembur: { minMenit: mnt },
    });
    toast('Pengaturan tersimpan, berlaku untuk semua karyawan');
  }

  return (
    <Screen>
      <H1>Pengaturan</H1>
      <Mut style={{ marginTop: -4 }}>Berlaku untuk semua karyawan setelah disimpan.</Mut>

      <SectionHead title="Lokasi kantor" />
      <Card style={{ gap: 14 }}>
        <Field label="Nama lokasi" value={lok.nama} onChangeText={set('nama')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Radius (m)" value={lok.radius} onChangeText={set('radius')} keyboardType="number-pad" />
          <Field style={{ flex: 1 }} label="Akurasi GPS maks (m)" value={lok.maxAkurasi} onChangeText={set('maxAkurasi')} keyboardType="number-pad" />
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Latitude" value={lok.lat} onChangeText={set('lat')} keyboardType="numbers-and-punctuation" />
          <Field style={{ flex: 1 }} label="Longitude" value={lok.lng} onChangeText={set('lng')} keyboardType="numbers-and-punctuation" />
        </View>
      </Card>

      <SectionHead title="Aturan absensi" />
      <Card style={{ gap: 14 }}>
        <Field label="Toleransi terlambat (menit)" value={tol} onChangeText={setTol} keyboardType="number-pad" />
        <Field label="Lembur otomatis mulai (menit)" value={lembur} onChangeText={setLembur} keyboardType="number-pad" />
      </Card>
      <Card style={{ paddingVertical: 2 }}>
        <Toggle label="Wajib foto selfie" sub="Saat absen masuk" value={ab.wajibSelfie} onChange={(v) => setAb({ ...ab, wajibSelfie: v })} />
        <Toggle last label="Tolak lokasi palsu" sub="Deteksi mock location" value={ab.tolakLokasiPalsu} onChange={(v) => setAb({ ...ab, tolakLokasiPalsu: v })} />
      </Card>
      <Btn title="Simpan perubahan" onPress={simpan} />

      <SectionHead title="Data HR" />
      <Card style={{ paddingVertical: 2 }}>
        <ListItem icon="sun" title="Kuota cuti" sub="Sisa cuti per karyawan" onPress={() => info('hr-kuota')} />
        <ListItem icon="shield" title="Kontrak karyawan" sub="Masa berlaku kontrak" onPress={() => info('hr-kontrak')} />
        <ListItem icon="clock" title="Pola shift" sub="Jam kerja per shift" onPress={() => info('hr-shift')} />
        <ListItem last icon="file-text" title="Slip gaji" sub="Unggah slip karyawan" onPress={() => info('hr-slip')} />
      </Card>

      <SectionHead title="Akun" />
      <Card style={{ paddingVertical: 2 }}>
        <ListItem icon="user" title={user.nama} sub={user.jabatan} right={null} />
        <ListItem icon="lock" title="Ubah PIN" sub="Ganti PIN 4 digit" onPress={() => navigation.navigate('UbahPin')} />
        <ListItem last icon="key" title="Ubah password" sub="Ganti password akun" onPress={() => navigation.navigate('GantiPassword')} />
      </Card>
      <Btn variant="danger" title="Keluar"
        onPress={() => Alert.alert('Keluar', 'Anda harus login ulang dan membuat PIN baru.', [{ text: 'Batal', style: 'cancel' }, { text: 'Keluar', style: 'destructive', onPress: logout }])} />
    </Screen>
  );
}