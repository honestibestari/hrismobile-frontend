import React, { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { View, Text, Alert } from 'react-native';
import { Screen, H1, Mut, Field, Btn, Card, ListItem, Sw, SectionHead } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';

const JEDA = 300; // ms sebelum dikirim ke server; isi 0 untuk simpan seketika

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
  const l0 = master.lokasi[0] || {};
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

// Master data lokasi, geofence, dan aturan. Setiap perubahan langsung diperbarui ke database.
function Form({ navigation }) {
  const { master, saveMaster, logout, user } = useApp();
  const l0 = master.lokasi[0] || {};
  const teks = (v) => (v == null ? '' : String(v));
  const [lok, setLok] = useState({ nama: teks(l0.nama), lat: teks(l0.lat), lng: teks(l0.lng), radius: teks(l0.radius), maxAkurasi: teks(l0.maxAkurasi) });
  const [ab, setAb] = useState(master.aturanAbsen);
  const [lembur, setLembur] = useState(String(master.aturanLembur.minMenit));
  const [tol, setTol] = useState(String(master.aturanAbsen.toleransiMenit));
  const [galat, setGalat] = useState('');
  const [status, setStatus] = useState(''); // '', 'menyimpan', 'tersimpan'
  const set = (k) => (v) => setLok((x) => ({ ...x, [k]: v }));
  const hidup = useRef(true);

  // --- Ambil lokasi HP ---
  // manual=true : tombol ditekan (selalu menimpa dan menampilkan pesan error).
  // manual=false: otomatis saat halaman dibuka (hanya jika koordinat masih kosong).
  const [mencari, setMencari] = useState(false);
  const sedangCari = useRef(false);

  const ambilLokasiSaya = async (manual = false) => {
    if (sedangCari.current) return;
    if (!manual && lok.lat && lok.lng) return; // jangan timpa data tersimpan saat otomatis
    sedangCari.current = true;
    if (hidup.current) setMencari(true);
    try {
      const { status: izin } = await Location.requestForegroundPermissionsAsync();
      if (izin !== 'granted') {
        if (manual) Alert.alert('Izin Lokasi', 'Aktifkan izin lokasi di pengaturan HP untuk mengisi koordinat kantor.');
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        if (manual) Alert.alert('GPS mati', 'Nyalakan GPS / layanan lokasi di HP Anda.');
        return;
      }

      let pos;
      try {
        pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      } catch {
        pos = await Location.getLastKnownPositionAsync(); // cadangan
      }
      if (!pos) {
        if (manual) Alert.alert('Gagal', 'Tidak bisa mengambil lokasi saat ini.');
        return;
      }
      if (!hidup.current) return;

      setLok((old) => ({
        ...old,
        lat: String(pos.coords.latitude),
        lng: String(pos.coords.longitude),
      }));
    } catch (e) {
      if (manual) Alert.alert('Gagal', 'Tidak bisa mengambil lokasi saat ini.');
    } finally {
      sedangCari.current = false;
      if (hidup.current) setMencari(false);
    }
  };

  // Otomatis saat halaman dibuka
  useEffect(() => { ambilLokasiSaya(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Simpan otomatis ke database ---
  const sedangKirim = useRef(false);
  const simpanRef = useRef(saveMaster); simpanRef.current = saveMaster;
  const terakhir = useRef(JSON.stringify([lok, ab, lembur, tol])); // yang sudah ada di database
  const tunda = useRef(null); // { patch, kini } yang menunggu dikirim

  // Kirim satu per satu; selama masih ada perubahan baru, terus kirim yang terbaru
  const kirim = async () => {
    if (sedangKirim.current) return;
    sedangKirim.current = true;
    try {
      while (tunda.current) {
        const p = tunda.current;
        if (hidup.current) setStatus('menyimpan');
        try {
          await simpanRef.current(p.patch);
          terakhir.current = p.kini;
          if (tunda.current === p) tunda.current = null; // hapus hanya jika tidak ada perubahan lebih baru
          if (hidup.current) { setStatus('tersimpan'); setGalat(''); }
        } catch (e) {
          if (hidup.current) { setStatus(''); setGalat('Gagal menyimpan, periksa koneksi'); }
          break; // data tetap di tunda, dicoba lagi saat ada perubahan berikutnya
        }
      }
    } finally {
      sedangKirim.current = false;
    }
  };

  useEffect(() => {
    const kini = JSON.stringify([lok, ab, lembur, tol]);
    if (kini === terakhir.current) { tunda.current = null; setGalat(''); return; }
    const r = susun(master, lok, ab, lembur, tol);
    if (r.err) { tunda.current = null; setGalat(r.err); return; } // belum valid: jangan simpan
    setGalat('');
    tunda.current = { patch: r.patch, kini };
    const t = setTimeout(kirim, JEDA);
    return () => clearTimeout(t);
  }, [lok, ab, lembur, tol]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keluar layar: kirim sisa yang belum tersimpan
  useEffect(() => {
    hidup.current = true;
    return () => { hidup.current = false; kirim(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen>
      <H1>Pengaturan</H1>
      <Mut style={{ marginTop: -4, color: galat ? C.bad : C.mut }}>
        {galat
          ? `Belum disimpan: ${galat}`
          : status === 'menyimpan' ? 'Menyimpan…'
          : status === 'tersimpan' ? 'Tersimpan ✓'
          : 'Perubahan tersimpan otomatis dan berlaku untuk seluruh karyawan.'}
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
        <Btn
          title={mencari ? 'Mengambil lokasi…' : 'Gunakan Lokasi Saya'}
          onPress={() => ambilLokasiSaya(true)}
        />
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

      <SectionHead title="Jadwal kerja" />
      <Card style={{ paddingVertical: 2 }}>
        <ListItem last icon="clock" title="Pola shift" sub="Atur shift dan hari kerja" onPress={() => navigation.navigate('HRShift')} />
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