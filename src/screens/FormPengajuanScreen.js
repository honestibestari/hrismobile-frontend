import React, { useEffect, useState } from 'react';
import { View, Text, Platform, Alert, Image, Modal, Pressable } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Field, Btn, Card, Tap, Lbl, Pr, Mut, ListItem, Empty } from '../ui';
import { C, F, R } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { tgl, ymd, hhmm, hariKerja } from '../util';
import { api } from '../api';

const MAKS_MB = 3; // samakan dengan batas di backend (turunkan ke 4 jika memakai server Vercel)

const box = { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.white };

function PickerField({ label, icon, text, onPress, ios }) {
  return (
    <View style={{ flex: 1 }}>
      <Lbl>{label}</Lbl>
      {Platform.OS === 'ios' ? (
        <View style={[box, { paddingVertical: 4 }]}>{ios}</View>
      ) : (
        <Tap onPress={onPress} style={box}>
          <Text style={{ fontFamily: F.sansM, fontSize: 14.5, color: C.ink }}>{text}</Text>
        </Tap>
      )}
    </View>
  );
}
const DateField = ({ label, value, onChange, min }) => (
  <PickerField label={label} icon="calendar" text={tgl(value)}
    onPress={() => DateTimePickerAndroid.open({ value, mode: 'date', minimumDate: min, onChange: (e, d) => e.type === 'set' && d && onChange(d) })}
    ios={<DateTimePicker value={value} mode="date" display="compact" minimumDate={min} onChange={(e, d) => d && onChange(d)} />} />
);
function TimeField({ label, value, onChange }) {
  const asDate = () => { const d = new Date(); const [h, m] = value.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
  return (
    <PickerField label={label} icon="clock" text={value}
      onPress={() => DateTimePickerAndroid.open({ value: asDate(), mode: 'time', is24Hour: true, onChange: (e, d) => e.type === 'set' && d && onChange(hhmm(d)) })}
      ios={<DateTimePicker value={asDate()} mode="time" display="compact" is24Hour onChange={(e, d) => d && onChange(hhmm(d))} />} />
  );
}

const DATA = [['alamat', 'Alamat'], ['hp', 'Nomor telepon'], ['email', 'Email'], ['rek', 'Rekening'], ['kd', 'Kontak darurat']];
const KATEGORI = [['transport', 'Transport'], ['health', 'Kesehatan'], ['business_trip', 'Dinas'], ['other', 'Lainnya']];

// Pilihan (select) sederhana: kotak yang membuka lembar daftar
function Pilih({ label, value, onChange, options }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Lbl>{label}</Lbl>
      <Tap onPress={() => setOpen(true)} style={[box, { justifyContent: 'space-between' }]}>
        <Text style={{ fontFamily: F.sansM, fontSize: 14.5, color: C.ink }}>{options.find((o) => o[0] === value)?.[1]}</Text>
      </Tap>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end' }}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />
          <View style={{ backgroundColor: C.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginTop: 4, marginBottom: 12 }} />
            <View style={{ paddingHorizontal: 16 }}>
              {options.map((o, i) => <ListItem key={o[0]} last={i === options.length - 1} title={o[1]} right={null} onPress={() => { onChange(o[0]); setOpen(false); }} />)}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Form dinamis: kolom yang tampil ditentukan oleh `fields` pada master.jenisPengajuan
export default function FormPengajuanScreen({ route, navigation }) {
  const { master, data, user, submit } = useApp();
  const j = master.jenisPengajuan.find((x) => x.id === route.params.jenis) || master.jenisPengajuan[0];
  const [f, setF] = useState({
    mulai: new Date(), selesai: new Date(), tanggal: new Date(), jamMulai: '08:00', jamSelesai: '12:00',
    alasan: '', dataJenis: 'alamat', dataBaru: '', lampiran: null, lampiranNama: null, lampiranGambar: false,
    kategori: 'transport', jumlah: '', rekanId: '', shiftTujuan: '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const has = (k) => !!j && j.fields.includes(k);
  const hari = has('rentang') ? hariKerja(f.mulai, f.selesai, master.hariLibur) : 1;
  const [rekan, setRekan] = useState([]);
  useEffect(() => { if (j && j.fields.includes('rekan')) api.colleagues().then(setRekan).catch(() => {}); }, [j && j.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Alur persetujuan sebenarnya menurut server; null selama belum termuat atau bila gagal.
  const [alurServer, setAlurServer] = useState(null);
  useEffect(() => { api.alurPersetujuan().then(setAlurServer).catch(() => {}); }, []);

  // --- Lampiran: kamera, galeri, atau file apa saja ---
  function simpanLampiran(a) {
    const ukuran = a.fileSize ?? a.size;
    if (ukuran && ukuran > MAKS_MB * 1024 * 1024) {
      return Alert.alert('File terlalu besar', `Ukuran file maksimal ${MAKS_MB} MB.`);
    }
    setF((x) => ({
      ...x,
      lampiran: a.uri,
      lampiranNama: a.fileName || a.name || a.uri.split('/').pop(),
      lampiranMime: a.mimeType || null,
      lampiranB64: a.base64 || null,
      lampiranGambar: (a.mimeType || '').startsWith('image/') || a.type === 'image',
    }));
  }
  async function dariKamera() {
    const p = await tanpaKunci(() => ImagePicker.requestCameraPermissionsAsync());
    if (!p.granted) return Alert.alert('Izin kamera diperlukan', 'Aktifkan izin kamera untuk memotret lampiran.');
    const r = await tanpaKunci(() => ImagePicker.launchCameraAsync({ quality: 0.4, base64: true }));
    if (!r.canceled) simpanLampiran(r.assets[0]);
  }
  async function dariGaleri() {
    const r = await tanpaKunci(() => ImagePicker.launchImageLibraryAsync({ quality: 0.4, base64: true }));
    if (!r.canceled) simpanLampiran(r.assets[0]);
  }
  async function dariFile() {
    const r = await tanpaKunci(() => DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true }));
    if (!r.canceled) simpanLampiran(r.assets[0]);
  }
  function pilihLampiran() {
    Alert.alert('Pilih lampiran', 'Ambil foto, pilih dari galeri, atau pilih file.', [
      { text: 'Kamera', onPress: dariKamera },
      { text: 'Galeri', onPress: dariGaleri },
      { text: 'File', onPress: dariFile },
    ], { cancelable: true });
  }
  const hapusLampiran = () => setF((x) => ({ ...x, lampiran: null, lampiranNama: null, lampiranMime: null, lampiranB64: null, lampiranGambar: false }));

  async function kirim() {
    const err = (m) => Alert.alert('Lengkapi data', m);
    if (!f.alasan.trim()) return err('Alasan wajib diisi.');
    if (has('dataPribadi') && !f.dataBaru.trim()) return err('Data baru wajib diisi.');
    if (has('rentang') && f.selesai < f.mulai) return err('Tanggal selesai tidak boleh sebelum tanggal mulai.');
    if (has('rentang') && hari < 1) return err('Rentang tanggal tidak mengandung hari kerja.');
    if (j.kuota && hari > data.kuota.sisa) return err(`Sisa kuota cuti ${data.kuota.sisa} hari, pengajuan ${hari} hari.`);
    if (j.lampiranWajib && !f.lampiran) return err('Lampiran wajib untuk jenis ini.');
    if (has('klaim') && !(Number(f.jumlah) >= 1)) return err('Jumlah klaim wajib diisi.');
    if (has('rekan') && !f.rekanId) return err('Pilih rekan untuk tukar shift.');
    if (has('shiftTujuan') && !f.shiftTujuan) return err('Pilih shift tujuan.');
    const d = { alasan: f.alasan.trim() };
    if (has('rentang')) Object.assign(d, { mulai: ymd(f.mulai), selesai: ymd(f.selesai), hari });
    if (has('tanggal')) d.tanggal = ymd(f.tanggal);
    if (has('jam')) Object.assign(d, { jamMulai: f.jamMulai, jamSelesai: f.jamSelesai });
    if (has('dataPribadi')) Object.assign(d, { dataJenis: DATA.find((x) => x[0] === f.dataJenis)[1], dataBaru: f.dataBaru.trim() });
    if (has('klaim')) Object.assign(d, { kategori: f.kategori, jumlah: Number(f.jumlah) });
    if (has('rekan')) d.rekanId = f.rekanId;
    if (has('shiftTujuan')) d.shiftTujuan = f.shiftTujuan;
    if (f.lampiran) Object.assign(d, { lampiran: f.lampiran, lampiranNama: f.lampiranNama, lampiranMime: f.lampiranMime, lampiranB64: f.lampiranB64 });
    setBusy(true);
    try {
      const r = await submit({ jenisId: j.id, jenisNama: j.nama, hrOnly: !!j.hrOnly, data: d });
      // Tahap yang benar-benar menunggu, bukan tebakan dari konfigurasi jenis.
      const steps = (r && r.steps) || [];
      const tahap = steps.find((x) => x.status === 'pending') || steps[0];
      const menunggu = tahap ? (tahap.level === 'HRD' ? 'HR' : (tahap.by || tahap.level)) : 'HR';
      Alert.alert('Terkirim', `Pengajuan terkirim, menunggu ${menunggu}.`);
      navigation.navigate('Tabs', { screen: 'Riwayat', params: { seg: 'req' } });
    } catch (e) { Alert.alert('Gagal mengirim', e.message || 'Pengajuan tidak dapat dikirim. Coba lagi.'); } finally { setBusy(false); }
  }

  if (!j) {
    return (
      <Screen>
        <Header title="Pengajuan" onBack={() => navigation.goBack()} />
        <Empty icon="file-text" title="Jenis pengajuan tidak tersedia" sub="Daftar jenis pengajuan belum diatur oleh HR." />
      </Screen>
    );
  }

  // Cadangan selama alur dari server belum termuat atau gagal diambil.
  const perluAtasan = ['cuti', 'perdin', 'shift', 'tukar'].includes(j.id);
  const atasan = perluAtasan
    ? [user.atasan1, user.atasan2].filter(Boolean).map((nama, i) => ({ l: `Atasan ${i + 1}`, nama }))
    : [];
  // Tukar shift kini lewat atasan saja; HR hanya bila karyawan tidak punya atasan.
  const perkiraan = j.id === 'tukar' && atasan.length
    ? atasan
    : [...atasan, { l: 'HR', nama: 'Tim HR' }];
  const alur = (alurServer && alurServer[j.id]) || perkiraan;

  return (
    <Screen>
      <Header title={j.nama} onBack={() => navigation.goBack()} />

      <Card style={{ gap: 14 }}>
        {has('rentang') && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <DateField label="Mulai" value={f.mulai} onChange={(d) => { set('mulai', d); if (f.selesai < d) set('selesai', d); }} min={new Date()} />
            <DateField label="Selesai" value={f.selesai} onChange={(d) => set('selesai', d)} min={f.mulai} />
          </View>
        )}
        {has('tanggal') && <View style={{ flexDirection: 'row' }}><DateField label="Tanggal" value={f.tanggal} onChange={(d) => set('tanggal', d)} /></View>}
        {has('jam') && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TimeField label="Jam mulai" value={f.jamMulai} onChange={(v) => set('jamMulai', v)} />
            <TimeField label="Jam selesai" value={f.jamSelesai} onChange={(v) => set('jamSelesai', v)} />
          </View>
        )}
        {has('dataPribadi') && (
          <>
            <Pilih label="Data yang diubah" value={f.dataJenis} onChange={(v) => set('dataJenis', v)} options={DATA} />
            <Field label="Data baru" value={f.dataBaru} onChangeText={(v) => set('dataBaru', v)} />
          </>
        )}
        {has('klaim') && (
          <>
            <Pilih label="Kategori" value={f.kategori} onChange={(v) => set('kategori', v)} options={KATEGORI} />
            <Field label="Jumlah (Rp)" value={f.jumlah} onChangeText={(v) => set('jumlah', v.replace(/\D/g, ''))} keyboardType="number-pad" />
          </>
        )}
        {has('rekan') && (
          <Pilih label="Tukar dengan" value={f.rekanId} onChange={(v) => set('rekanId', v)}
            options={[['', 'Pilih rekan…'], ...rekan.map((r) => [r.id, r.nama])]} />
        )}
        {has('shiftTujuan') && (
          <Pilih label="Shift tujuan" value={f.shiftTujuan} onChange={(v) => set('shiftTujuan', v)}
            options={[['', 'Pilih shift…'], ...master.shifts.map((s) => [s.id, `${s.nama} (${s.mulai}–${s.selesai})`])]} />
        )}
        <Field label="Alasan" value={f.alasan} onChangeText={(v) => set('alasan', v)} multiline placeholder="Tulis alasan singkat" />
        {j.lampiranWajib && (
          <View>
            <Lbl>Lampiran (wajib)</Lbl>
            <Tap onPress={pilihLampiran} style={[box, { justifyContent: 'space-between' }]}>
              {f.lampiran
                ? (f.lampiranGambar
                  ? <Image source={{ uri: f.lampiran }} style={{ width: 28, height: 28, borderRadius: R.sm }} />
                  : <Feather name="file" size={20} color={C.blue} />)
                : null}
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sansM, fontSize: 14.5, color: f.lampiran ? C.ink : C.mut }}>
                {f.lampiran ? (f.lampiranNama || 'Berkas terlampir') : 'Foto atau file (maks 10 MB)'}
              </Text>
              {f.lampiran ? <Tap onPress={hapusLampiran}><Text style={{ fontFamily: F.sansS, fontSize: 13, color: C.bad }}>Hapus</Text></Tap> : null}
            </Tap>
          </View>
        )}
      </Card>

      <Card>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Alur persetujuan</Text>
        {alur.map((a) => <Pr key={a.l} l={a.l} v={a.nama} />)}
        {/* {j.hrOnly ? <Mut style={{ marginTop: 6, color: C.ok }}>Pengajuan ini tidak perlu persetujuan atasan, cukup HR.</Mut> : null} */}
      </Card>

      <Btn title={busy ? 'Mengirim…' : 'Kirim pengajuan'} onPress={kirim} disabled={busy} />
    </Screen>
  );
}