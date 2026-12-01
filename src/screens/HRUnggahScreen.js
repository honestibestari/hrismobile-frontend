import React, { useState } from 'react';
import { View, Text } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Field, Btn, Mut, Lbl, Tap, Empty, useToast } from '../ui';
import { C, F, R } from '../theme';
import { useApp, tanpaKunci } from '../store';
import { ymd, bulanPanjang } from '../util';
import { dokumenOf, formatPeriode, periodeValid, ukuranFile } from '../hrData';

const MAKS = 5 * 1048576; // 5 MB

export default function HRUnggahScreen({ navigation, route }) {
  const { hr, addDokumen } = useApp();
  const toast = useToast();
  const { jenis = 'slip', id } = route.params || {};
  const slip = jenis === 'slip';
  const judul = slip ? 'Unggah slip gaji' : 'Unggah kontrak kerja';
  const [file, setFile] = useState(null);
  const [periode, setPeriode] = useState(ymd(new Date()).slice(0, 7));
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const e = hr && hr.employees.find((x) => x.id === id);

  if (!e) {
    return (
      <Screen>
        <Header title={judul} onBack={() => navigation.goBack()} />
        <Empty icon="user" title="Karyawan tidak ditemukan" />
      </Screen>
    );
  }

  async function pilih() {
    try {
      // Pemilih berkas membuat app sempat background: jangan kunci PIN saat itu
      const r = await tanpaKunci(() => DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true, multiple: false }));
      if (r.canceled) return;
      const a = r.assets[0];
      if (a.size && a.size > MAKS) return toast('Ukuran berkas maksimal 5 MB');
      setFile(a);
      if (!slip && !label.trim()) setLabel(a.name.replace(/\.[^.]+$/, ''));
    } catch (er) { toast('Gagal memilih berkas'); }
  }

  async function unggah() {
    if (!file) return toast('Pilih berkas terlebih dahulu');
    if (slip) {
      if (!periodeValid(periode)) return toast('Periode harus berformat TTTT-BB, mis. 2026-10');
      if (dokumenOf(e, 'slip').some((d) => d.periode === periode)) return toast('Slip periode ini sudah ada. Hapus dulu untuk menggantinya.');
    } else if (!label.trim()) return toast('Nama dokumen wajib diisi');
    setBusy(true);
    try {
      await addDokumen(e.id, {
        jenis,
        periode: slip ? periode : null,
        label: slip ? `Slip gaji ${bulanPanjang(periode)}` : label.trim(),
        nama: file.name, uri: file.uri, mime: file.mimeType || 'application/octet-stream', ukuran: file.size || 0,
      });
      toast(slip ? 'Slip gaji diunggah' : 'Kontrak kerja diunggah');
      navigation.goBack();
    } catch (er) { setBusy(false); toast(er.message || 'Gagal mengunggah berkas'); }
  }

  return (
    <Screen footer={<Btn title={judul} onPress={unggah} disabled={busy} />}>
      <Header title={judul} onBack={() => navigation.goBack()} />
      <Mut>Untuk {e.nama}. Karyawan akan menerima notifikasi setelah berkas diunggah.</Mut>

      <Card style={{ gap: 14 }}>
        <View>
          <Lbl>Berkas *</Lbl>
          <Tap onPress={pilih}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: R.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: file ? C.ok : C.pale, backgroundColor: C.soft }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name={file ? 'check' : 'upload'} size={19} color={file ? C.ok : C.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{file ? file.name : 'Pilih berkas'}</Text>
              <Mut>{file ? `${ukuranFile(file.size)} · ketuk untuk mengganti` : 'PDF atau gambar, maks. 5 MB'}</Mut>
            </View>
          </Tap>
        </View>

        {slip ? (
          <>
            <Field label="Periode (TTTT-BB) *" value={periode} onChangeText={(v) => setPeriode(formatPeriode(v))} keyboardType="number-pad" placeholder="2026-10" maxLength={7} />
            {periodeValid(periode) ? <Mut style={{ marginTop: -6 }}>{bulanPanjang(periode)}</Mut> : null}
          </>
        ) : (
          <Field label="Nama dokumen *" value={label} onChangeText={setLabel} placeholder="mis. Kontrak PKWT 2026" />
        )}
      </Card>
    </Screen>
  );
}