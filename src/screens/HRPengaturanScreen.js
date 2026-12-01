import React, { useEffect, useRef, useState } from 'react';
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

// Validasi seluruh isian. Mengembalikan { err } atau { patch } siap disimpan ke master.
function susun(master, lok, ab, lembur, tol) {
  const l0 = master.lokasi[0];
  if (!lok.nama.trim()) return { err: 'Nama lokasi tidak boleh kosong' };
  if ([lok.lat, lok.lng, lok.radius, lok.maxAkurasi, lembur, tol].some((v) => String(v).trim() === '')) return { err: 'Semua kolom angka wajib diisi' };
  const lat = Number(lok.lat), lng = Number(lok.lng), radius = Number(lok.radius), acc = Number(lok.maxAkurasi), mnt = Number(lembur), tl = Number(tol);
  if ([lat, lng, radius, acc, mnt, tl].some(Number.isNaN)) return { err: 'Periksa angka koordinat, radius, toleransi, dan batas lembur' };
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { err: 'Koordinat tidak valid' };
  if (radius < 10 || radius > 1000) return { err: 'Radius harus 10–1000 meter' };
  if (acc < 5 || acc > 200) return { err: 'Akurasi GPS harus 5–200 meter' };
  if (tl < 0 || tl > 120) return { err: 'Toleransi harus 0–120 menit' };
  if (mnt < 0) return { err: 'Batas lembur tidak valid' };
  return {
    patch: {
      lokasi: [{ ...l0, nama: lok.nama.trim(), lat, lng, radius, maxAkurasi: acc }, ...master.lokasi.slice(1)],
      aturanAbsen: { ...ab, toleransiMenit: tl },
      aturanLembur: { minMenit: mnt },
    },
  };
}

export default function HRPengaturanScreen(props) {
  const { master } = useApp();
  if (!master) return null;
  return <Form {...props} />;
}

// Master data lokasi, geofence, dan aturan. Tersimpan otomatis ke master dan langsung dipakai layar absen.
function Form({ navigation }) {
  const { master, saveMaster, logout, user } = useApp();
  const toast = useToast();
  const l0 = master.lokasi[0];
  const [lok, setLok] = useState({ nama: l0.nama, lat: String(l0.lat), lng: String(l0.lng), radius: String(l0.radius), maxAkurasi: String(l0.maxAkurasi) });
  const [ab, setAb] = useState(master.aturanAbsen);
  const [lembur, setLembur] = useState(String(master.aturanLembur.minMenit));
  const [tol, setTol] = useState(String(master.aturanAbsen.toleransiMenit));
  const [galat, setGalat] = useState('');
  const set = (k) => (v) => setLok((x) => ({ ...x, [k]: v }));
  const info = (type) => navigation.navigate('Info', { type });

  // --- Simpan otomatis ---
  const simpanRef = useRef(saveMaster); simpanRef.current = saveMaster;
  const terakhir = useRef(JSON.stringify([lok, ab, lembur, tol])); // isian yang sudah tersimpan
  const tunda = useRef(null);                                       // { patch, kini } yang menunggu disimpan

  const kirim = async () => {
    const p = tunda.current;
    if (!p) return;
    tunda.current = null;
    await simpanRef.current(p.patch);
    terakhir.current = p.kini;
  };

  useEffect(() => {
    const kini = JSON.stringify([lok, ab, lembur, tol]);
    if (kini === terakhir.current) { tunda.current = null; setGalat(''); return; }
    const r = susun(master, lok, ab, lembur, tol);
    if (r.err) { tunda.current = null; setGalat(r.err); return; } // isian belum valid: jangan simpan
    setGalat('');
    tunda.current = { patch: r.patch, kini };
    const t = setTimeout(async () => {
      try { await kirim(); toast('Pengaturan tersimpan'); } catch (e) { setGalat('Gagal menyimpan, coba lagi'); }
    }, 700);
    return () => clearTimeout(t);
  }, [lok, ab, lembur, tol]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keluar dari layar sebelum jeda 700 ms selesai: simpan sisanya
  useEffect(() => () => { kirim().catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen>
      <H1>Pengaturan</H1>
      <Mut style={{ marginTop: -4, color: galat ? C.bad : C.mut }}>
        {galat ? `Belum disimpan: ${galat}` : 'Perubahan tersimpan otomatis dan berlaku untuk semua karyawan.'}
      </Mut>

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
        <ListItem last icon="lock" title="Ubah PIN" sub="Ganti PIN 4 digit" onPress={() => navigation.navigate('UbahPin')} />
      </Card>
      <Btn variant="danger" title="Keluar"
        onPress={() => Alert.alert('Keluar', 'Anda harus login ulang dan membuat PIN baru.', [{ text: 'Batal', style: 'cancel' }, { text: 'Keluar', style: 'destructive', onPress: logout }])} />
    </Screen>
  );
}