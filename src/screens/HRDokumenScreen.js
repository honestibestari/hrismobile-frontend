import React from 'react';
import { Alert, View, Text } from 'react-native';
import * as Sharing from 'expo-sharing';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, ListItem, Avatar, Btn, Empty, Mut, Tap, SectionHead, useToast, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { tgl, bulanPanjang } from '../util';
import { dokumenOf, ukuranFile } from '../hrData';

const META = {
  slip: { judul: 'Slip gaji', ikon: 'file-text', unggah: 'Unggah slip gaji', kosong: 'Belum ada slip gaji' },
  kontrak: { judul: 'Kontrak kerja', ikon: 'briefcase', unggah: 'Unggah kontrak kerja', kosong: 'Belum ada kontrak kerja' },
};

// Tanpa `id`: pilih karyawan. Dengan `id`: daftar dokumen karyawan itu.
export default function HRDokumenScreen({ navigation, route }) {
  const { hr } = useApp();
  const { jenis = 'slip', id } = route.params || {};
  const m = META[jenis] || META.slip;
  if (!hr) return null;
  return id
    ? <DaftarDokumen navigation={navigation} jenis={jenis} id={id} hr={hr} m={m} />
    : <PilihKaryawan navigation={navigation} jenis={jenis} hr={hr} m={m} />;
}

function PilihKaryawan({ navigation, jenis, hr, m }) {
  const pegawai = hr.employees.filter((e) => e.role === 'employee');
  return (
    <Screen>
      <Header title={m.judul} onBack={() => navigation.goBack()} />
      <Mut>Pilih karyawan untuk melihat atau mengunggah {m.judul.toLowerCase()}.</Mut>
      {pegawai.length ? (
        <Card style={{ paddingVertical: 2 }}>
          {pegawai.map((e, i) => (
            <ListItem key={e.id} last={i === pegawai.length - 1}
              avatar={<Avatar text={initial(e.nama)} size={40} />}
              title={e.nama} sub={`${e.jabatan} · ${dokumenOf(e, jenis).length} berkas`}
              onPress={() => navigation.push('HRDokumen', { jenis, id: e.id })} />
          ))}
        </Card>
      ) : <Empty icon="user" title="Belum ada karyawan" />}
    </Screen>
  );
}

function DaftarDokumen({ navigation, jenis, id, hr, m }) {
  const { deleteDokumen } = useApp();
  const toast = useToast();
  const e = hr.employees.find((x) => x.id === id);
  if (!e) {
    return (
      <Screen>
        <Header title={m.judul} onBack={() => navigation.goBack()} />
        <Empty icon="user" title="Karyawan tidak ditemukan" />
      </Screen>
    );
  }
  const docs = dokumenOf(e, jenis);

  async function buka(d) {
    try {
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(d.uri, { mimeType: d.mime, dialogTitle: d.nama });
      else toast('Berkas tidak bisa dibuka di perangkat ini');
    } catch (er) { toast('Berkas tidak dapat dibuka'); }
  }

  function hapus(d) {
    Alert.alert('Hapus berkas?', `"${jenis === 'slip' ? bulanPanjang(d.periode) : d.label}" milik ${e.nama} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => { try { await deleteDokumen(e.id, d.id); toast('Berkas dihapus'); } catch (er) { toast('Gagal menghapus berkas'); } } },
    ]);
  }

  return (
    <Screen footer={<Btn title={m.unggah} onPress={() => navigation.navigate('HRUnggah', { jenis, id })} />}>
      <Header title={m.judul} onBack={() => navigation.goBack()} />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={initial(e.nama)} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{e.nama}</Text>
          <Mut>{e.jabatan} · {e.departemen}</Mut>
        </View>
      </Card>

      <SectionHead title={`${m.judul} (${docs.length})`} />
      {docs.length ? (
        <Card style={{ paddingVertical: 2 }}>
          {docs.map((d, i) => (
            <ListItem key={d.id} last={i === docs.length - 1} icon={m.ikon}
              title={jenis === 'slip' ? bulanPanjang(d.periode) : d.label}
              sub={`${d.nama} · ${ukuranFile(d.ukuran)} · diunggah ${tgl(String(d.diunggah).slice(0, 10))}`}
              right={(
                <Tap onPress={() => hapus(d)} accessibilityLabel="Hapus berkas" style={{ padding: 6 }}>
                  <Feather name="trash-2" size={18} color={C.bad} />
                </Tap>
              )}
              onPress={() => buka(d)} />
          ))}
        </Card>
      ) : <Empty icon={m.ikon} title={m.kosong} sub="Ketuk tombol di bawah untuk mengunggah." />}
      {docs.length ? <Mut style={{ textAlign: 'center' }}>Ketuk berkas untuk membukanya.</Mut> : null}
    </Screen>
  );
}