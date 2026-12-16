import React from 'react';
import { View, Text } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { Card, Field, Lbl, Mut, SectionHead, Tap } from './ui';
import { C, F, R } from './theme';
// pilih.js juga mengekspor komponen bernama Pilih; diberi alias agar tidak
// bentrok dengan Pilih (pil) yang didefinisikan di berkas ini.
import PilihOpsi from './pilih';

// Salin teks ke clipboard + toast
export async function salinTeks(teks, toast, pesan = 'Disalin') {
  try { await Clipboard.setStringAsync(String(teks)); toast(pesan); } catch (e) { toast('Gagal menyalin'); }
}

// Password awal: hanya-baca, tapi bisa disalin (tombol Salin atau tekan lama pada teks).
// Nilai kosong = belum diisi (akan dibuat oleh backend).
export function PasswordAwal({ value, onSalin }) {
  const ada = !!value;
  return (
    <View style={{ gap: 6 }}>
      <Lbl style={{ marginBottom: 0 }}>Password awal (otomatis)</Lbl>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.soft }}>
        <Feather name="lock" size={17} color={C.mut} />
        {ada ? (
          <Text selectable style={{ flex: 1, fontFamily: F.sansB, fontSize: 15, color: C.ink, letterSpacing: 1 }}>{value}</Text>
        ) : (
          <Text style={{ flex: 1, fontFamily: F.sansM, fontSize: 14.5, color: '#9AA6BF' }}>Dibuat oleh sistem</Text>
        )}
        <Tap onPress={onSalin} accessibilityLabel="Salin password"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: R.sm, backgroundColor: C.white, opacity: ada ? 1 : 0.5 }}>
          <Feather name="copy" size={15} color={C.blue} />
          <Text style={{ fontFamily: F.sansB, fontSize: 12.5, color: C.blue }}>Salin</Text>
        </Tap>
      </View>
    </View>
  );
}

// Pilihan tunggal berupa pil, boleh turun baris
export function Pilih({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((i) => {
        const on = value === i.id;
        return (
          <Tap key={i.id || 'none'} onPress={() => onChange(i.id)}
            style={{ borderRadius: R.pill, paddingHorizontal: 15, paddingVertical: 8, backgroundColor: on ? C.blue : C.white, borderWidth: 1, borderColor: on ? C.blue : C.line }}>
            <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: on ? '#fff' : C.mut }}>{i.nama}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

// Lima bagian seperti di HTML: Informasi pekerjaan, Kontak, Jadwal & atasan, Kontrak & cuti, Data pribadi lainnya.
// passwordAwal (boleh string kosong) hanya dikirim saat menambah karyawan baru; undefined = baris password tidak tampil.
export function KaryawanForm({ f, set, master, passwordAwal, onSalin, atasanOpsi = [], selfId }) {
  const maks = master ? master.kuotaCuti.total : 12;
  // Nilai yang disimpan adalah id karyawan. Diri sendiri dan orang yang sudah
  // dipilih di kolom sebelah tidak ditawarkan, supaya tidak bisa dipilih ganda.
  const opsiAtasan = (dipakaiLain) => [
    ['', 'Tidak ada'],
    ...atasanOpsi
      .filter((a) => a.id !== selfId && a.id !== dipakaiLain)
      .map((a) => [a.id, a.jabatan ? `${a.nama} — ${a.jabatan}` : a.nama]),
  ];
  const shifts = [{ id: '', nama: 'Ikuti jadwal perusahaan' }, ...((master && master.shifts) || []).map((s) => ({ id: s.id, nama: `${s.nama} (${s.mulai}–${s.selesai})` }))];
  return (
    <>
      <SectionHead title="Informasi pekerjaan" />
      <Card style={{ gap: 14 }}>
        <Field label="Nama lengkap *" value={f.nama} onChangeText={set('nama')} />
        <Field label="Jabatan *" value={f.jabatan} onChangeText={set('jabatan')} />
        <Field label="Departemen *" value={f.departemen} onChangeText={set('departemen')} />
      </Card>

      <SectionHead title="Kontak" />
      <Card style={{ gap: 14 }}>
        <Field label="Email *" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Nomor telepon *" value={f.telepon} onChangeText={set('telepon')} keyboardType="phone-pad" />
        {passwordAwal != null ? (
          <>
            <PasswordAwal value={passwordAwal} onSalin={onSalin} />
            <Mut style={{ marginTop: -6 }}>Password awal dibuat otomatis oleh sistem. Karyawan wajib menggantinya saat login pertama.</Mut>
          </>
        ) : null}
      </Card>

      <SectionHead title="Jadwal & atasan" />
      <Card style={{ gap: 14 }}>
        <View>
          <Lbl>Pola shift</Lbl>
          <Pilih items={shifts} value={f.shiftId || ''} onChange={set('shiftId')} />
        </View>
        <PilihOpsi label="Atasan 1" value={f.atasan1 || ''} onChange={set('atasan1')}
          options={opsiAtasan(f.atasan2)} placeholder="Tidak ada" />
        <PilihOpsi label="Atasan 2" value={f.atasan2 || ''} onChange={set('atasan2')}
          options={opsiAtasan(f.atasan1)} placeholder="Tidak ada" />
      </Card>

      <SectionHead title="Kontrak & cuti" />
      <Card style={{ gap: 14 }}>
        <Field label="Kontrak berakhir (TTTT-BB-HH)" value={f.kontrakSampai} onChangeText={set('kontrakSampai')} keyboardType="numbers-and-punctuation" />
        <Field label={`Jatah cuti tahunan (0–${maks} hari)`} value={f.kuotaCuti} onChangeText={set('kuotaCuti')} keyboardType="number-pad" />
      </Card>

      <SectionHead title="Data pribadi lainnya" />
      <Card style={{ gap: 14 }}>
        <Field label="Alamat" value={f.alamat} onChangeText={set('alamat')} />
        <Field label="Rekening" value={f.rekening} onChangeText={set('rekening')} />
        <Field label="Kontak darurat" value={f.kontakDarurat} onChangeText={set('kontakDarurat')} />
      </Card>
    </>
  );
}