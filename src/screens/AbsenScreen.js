import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, Alert } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { Screen, LightBar, Header, H1, Mut, Btn, Card, Tap, IconTile, Row, T, Pr } from '../ui';
import { C, F, R } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { jarak, durasi, hhmm, tgl, hari } from '../util';

const MSG = {
  loading: ['Memeriksa lokasi…', C.mut],
  ok: ['Valid · di area kantor', C.ok],
  out: ['Di luar area kantor', C.clay],
  acc: ['Akurasi GPS kurang baik', C.clay],
  fake: ['Lokasi palsu terdeteksi', C.bad],
  denied: ['Izin lokasi ditolak', C.bad],
  noloc: ['Lokasi kantor belum diatur HR', C.bad],
  error: ['Gagal membaca lokasi', C.bad],
};
export default function AbsenScreen({ route, navigation }) {
  const mode = route.params.mode;
  const { master, clockIn, clockOut } = useApp();
  const [loc, setLoc] = useState({ s: 'loading' });
  const [foto, setFoto] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const needSelfie = mode === 'masuk' && master.aturanAbsen.wajibSelfie;
  const masterRef = useRef(master); masterRef.current = master;
  const kunciLokasi = JSON.stringify([master.lokasi, master.aturanAbsen.tolakLokasiPalsu]);

  const check = useCallback(async () => {
    const master = masterRef.current;
    if (!master.lokasi.length) return setLoc({ s: 'noloc' });
    setLoc({ s: 'loading' });
    try {
      const { status } = await tanpaKunci(() => Location.requestForegroundPermissionsAsync());
      if (status !== 'granted') return setLoc({ s: 'denied' });
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const c = { ...p.coords, mocked: p.mocked };
      const best = master.lokasi.map((l) => ({ l, d: jarak(c.latitude, c.longitude, l.lat, l.lng) })).sort((a, b) => a.d - b.d)[0];
      let s = 'ok';
      if (c.mocked && master.aturanAbsen.tolakLokasiPalsu) s = 'fake';
      else if (best.d > best.l.radius) s = 'out';
      else if (c.accuracy > best.l.maxAkurasi) s = 'acc';
      setLoc({ s, d: Math.round(best.d), acc: Math.round(c.accuracy), l: best.l, c });
    } catch (e) { setLoc({ s: 'error' }); }
  }, [kunciLokasi]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { check(); }, [check]);

  async function kirim() {
    if (loc.s !== 'ok') return Alert.alert('Lokasi belum valid', MSG[loc.s][0]);
    let uri = foto;
    if (needSelfie) { // satu tombol: ambil foto lalu langsung absen
      const p = await tanpaKunci(() => ImagePicker.requestCameraPermissionsAsync());
      if (!p.granted) return Alert.alert('Izin kamera diperlukan', 'Aktifkan izin kamera untuk selfie.');
      const r = await tanpaKunci(() => ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, quality: 0.5 }));
      if (r.canceled) return;
      uri = r.assets[0].uri; setFoto(uri);
    }
    setBusy(true);
    try {
      setDone(mode === 'masuk'
        ? await clockIn({
            lat: loc.c.latitude,
            lng: loc.c.longitude,
            accuracy_m: loc.c.accuracy, // nama field harus accuracy_m, kalau tidak api.js mengirim 9999
            is_mock: !!loc.c.mocked,
            jarak: loc.d,
            foto: uri,
          })
        : await clockOut());
    } catch (e) { Alert.alert('Gagal', e.message); }
    setBusy(false);
  }

  if (done) {
    return (
      <Screen scroll={false} style={{ justifyContent: 'space-between', paddingBottom: 24 }}>
        <View style={{ gap: 16 }}>
          <View style={{ alignItems: 'center', gap: 10, paddingTop: 16 }}>
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: C.ok + '1A', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' }}>
                <Feather name="check" size={36} color="#fff" />
              </View>
            </View>
            <H1 style={{ textAlign: 'center' }}>{mode === 'masuk' ? 'Absen masuk berhasil' : 'Absen pulang berhasil'}</H1>
            <Mut>{hari(new Date())}, {tgl(new Date())}</Mut>
          </View>
          {mode === 'keluar' && (
            <View style={{ backgroundColor: C.blue, padding: 20, borderRadius: R.lg }}>
              <Text style={{ fontFamily: F.sansM, fontSize: 12.5, color: C.pale }}>Lembur otomatis hari ini</Text>
              <Text style={{ fontFamily: F.sansB, fontSize: 40, color: '#fff', letterSpacing: -1, marginVertical: 2 }}>{done.lembur ? durasi(done.lembur) : '0j 00m'}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>{done.lembur ? 'Dihitung dari selisih jam keluar dan jam selesai shift' : 'Tidak ada lembur hari ini'}</Text>
            </View>
          )}
          <Card style={{ paddingVertical: 4 }}>
            <Row><Mut>Absen masuk</Mut><T b>{done.in}</T></Row>
            {mode === 'keluar' && <Row><Mut>Absen pulang</Mut><T b>{done.out}</T></Row>}
            <Row last><Mut>Status</Mut><T b style={{ color: done.status === 'HADIR' ? C.ok : C.clay }}>{done.status}</T></Row>
          </Card>
          {mode === 'keluar' && (
            <Card style={{ flexDirection: 'row', gap: 12, backgroundColor: C.soft, }}>
              <IconTile icon="info" size={38} />
              <View style={{ flex: 1 }}><T b style={{ fontSize: 13 }}>Tidak perlu pengajuan</T><Mut>Lembur dihitung otomatis dari selisih jam keluar dan jam kerja, lalu tercatat di rekap.</Mut></View>
            </Card>
          )}
        </View>
        <Btn title="Selesai" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  const [msg, color] = MSG[loc.s];
  const lokOk = loc.s === 'ok';
  const aturan = master.aturanAbsen;
  return (
    <Screen bg={C.blue}>
      <LightBar />
      <Header dark title={mode === 'masuk' ? 'Absen masuk' : 'Absen pulang'} onBack={() => navigation.goBack()} />
      {needSelfie ? (
        <View style={{ alignItems: 'center', gap: 16 }}>
          <View style={{ width: 190, height: 190, borderRadius: 95, marginTop: 8, borderWidth: 4, borderColor: 'rgba(255,255,255,.7)', backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {foto ? <Image source={{ uri: foto }} style={{ width: 190, height: 190 }} /> : <Feather name="user" size={84} color="rgba(255,255,255,.6)" />}
          </View>
          <Text style={{ fontFamily: F.sans, fontSize: 12.5, color: C.pale }}>Posisikan wajah di dalam bingkai</Text>
        </View>
      ) : (
        <Text style={{ fontFamily: F.sansB, fontSize: 52, color: '#fff', textAlign: 'center', paddingVertical: 12 }}>{hhmm(new Date())}</Text>
      )}
      <Card>
        <Pr l="Lokasi" v={lokOk && loc.d != null ? `Valid · ${loc.d} m dari ${loc.l.nama}` : msg} vc={lokOk ? C.ok : color === C.mut ? C.ink : color} />
        <Pr l="Akurasi GPS" v={loc.acc != null ? `±${loc.acc} m${loc.l ? ` (maks ${loc.l.maxAkurasi} m)` : ''}` : '—'} vc={loc.s === 'acc' ? C.bad : C.ink} />
        {aturan.tolakLokasiPalsu ? <Pr l="Lokasi palsu" v={loc.s === 'fake' ? 'Terdeteksi' : 'Tidak terdeteksi'} vc={loc.s === 'fake' ? C.bad : C.ok} /> : null}
        <Pr l="Waktu" v="Jam server" />
      </Card>
      <Btn
        variant="light"
        disabled={busy || loc.s === 'loading'}
        title={
          busy
            ? 'Memproses…'
            : mode === 'masuk'
              ? (needSelfie ? 'Ambil foto dan absen masuk' : 'Absen masuk sekarang')
              : 'Absen pulang sekarang'
        }
        onPress={kirim}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
        <Tap onPress={() => check()}><Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.pale }}>↻  Periksa ulang lokasi</Text></Tap>
      </View>
    </Screen>
  );
}