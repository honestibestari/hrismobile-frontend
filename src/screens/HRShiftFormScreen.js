import React, { useState } from 'react';
import { Alert, View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen, Header, Card, Field, Btn, Mut, Lbl, Tap, Empty, useToast } from '../ui';
import { C, F, tint } from '../theme';
import { useApp } from '../store';
import { TrackJam } from '../ShiftUi';
import { formatJam, jamValid, menitJam, durasiShift, hariDipakai, warnaShift, WARNA_SHIFT } from '../hrData';

export default function HRShiftFormScreen({ navigation, route }) {
  const { master, hr, saveShift, deleteShift } = useApp();
  const toast = useToast();
  const id = route.params && route.params.id;
  const ada = master && id ? master.shifts.find((s) => s.id === id) : null;
  const [nama, setNama] = useState(ada ? ada.nama : '');
  const [mulai, setMulai] = useState(ada ? ada.mulai : '');
  const [selesai, setSelesai] = useState(ada ? ada.selesai : '');
  const [warna, setWarna] = useState(ada ? warnaShift(master, ada) : WARNA_SHIFT[(master ? master.shifts.length : 0) % WARNA_SHIFT.length]);
  const [busy, setBusy] = useState(false);

  if (!master) return null;
  if (id && !ada) {
    return (
      <Screen>
        <Header title="Ubah shift" onBack={() => navigation.goBack()} />
        <Empty icon="clock" title="Shift tidak ditemukan" />
      </Screen>
    );
  }

  const jamOk = jamValid(mulai) && jamValid(selesai) && menitJam(selesai) > menitJam(mulai);
  const hari = ada ? hariDipakai(master, id) : [];

  async function simpan() {
    const n = nama.trim();
    if (!n) return toast('Nama shift wajib diisi');
    if (master.shifts.some((s) => s.id !== id && s.nama.toLowerCase() === n.toLowerCase())) return toast('Nama shift sudah dipakai');
    if (!jamValid(mulai) || !jamValid(selesai)) return toast('Jam harus berformat JJ:MM, mis. 08:00');
    if (menitJam(selesai) <= menitJam(mulai)) return toast('Jam selesai harus setelah jam mulai (shift lintas tengah malam belum didukung)');
    setBusy(true);
    try {
      await saveShift({ id, nama: n, mulai, selesai, warna });
      toast(id ? 'Shift diperbarui' : 'Shift ditambahkan');
      navigation.goBack();
    } catch (e) { setBusy(false); toast(e.message || 'Gagal menyimpan shift'); }
  }

  function hapus() {
    if (hari.length) {
      return Alert.alert('Shift masih dipakai', `Shift ini dipakai di hari: ${hari.join(', ')}. Pindahkan atau liburkan hari tersebut dulu di layar Pola shift, lalu hapus.`);
    }
    const n = hr ? hr.employees.filter((e) => e.shiftId === id).length : 0;
    Alert.alert('Hapus shift?', `"${ada.nama}" akan dihapus.${n ? ` ${n} karyawan yang memakai shift ini dikembalikan ke jadwal perusahaan.` : ''}`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          navigation.goBack();
          try { await deleteShift(id); toast('Shift dihapus'); } catch (e) { toast(e.message || 'Gagal menghapus shift'); }
        },
      },
    ]);
  }

  return (
    <Screen footer={<Btn title={id ? 'Simpan perubahan' : 'Tambah shift'} onPress={simpan} disabled={busy} />}>
      <Header title={id ? 'Ubah shift' : 'Shift baru'} onBack={() => navigation.goBack()} />

      {/* Pratinjau kartu shift */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 5, backgroundColor: warna }} />
          <View style={{ flex: 1, padding: 16, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tint(warna, '22'), alignItems: 'center', justifyContent: 'center' }}>
                <Feather name="clock" size={19} color={warna} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: F.sansB, fontSize: 15, color: nama.trim() ? C.ink : C.mut }}>{nama.trim() || 'Nama shift'}</Text>
                <Mut>{jamOk ? `${mulai} – ${selesai} · ${durasiShift(mulai, selesai)}` : 'Isi jam kerja di bawah'}</Mut>
              </View>
            </View>
            {jamOk ? <TrackJam mulai={mulai} selesai={selesai} warna={warna} /> : null}
          </View>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <Field label="Nama shift *" value={nama} onChangeText={setNama} placeholder="mis. Shift Pagi" />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Jam mulai *" value={mulai} onChangeText={(v) => setMulai(formatJam(v))} keyboardType="number-pad" placeholder="08:00" maxLength={5} />
          <Field style={{ flex: 1 }} label="Jam selesai *" value={selesai} onChangeText={(v) => setSelesai(formatJam(v))} keyboardType="number-pad" placeholder="16:00" maxLength={5} />
        </View>
        <View>
          <Lbl>Warna</Lbl>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {WARNA_SHIFT.map((w) => (
              <Tap key={w} onPress={() => setWarna(w)} accessibilityLabel={`Warna ${w}`}
                style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: w, alignItems: 'center', justifyContent: 'center', borderWidth: warna === w ? 3 : 0, borderColor: tint(w, '55') }}>
                {warna === w ? <Feather name="check" size={16} color="#fff" /> : null}
              </Tap>
            ))}
          </View>
        </View>
      </Card>

      {ada ? (
        <>
          <Mut>{hari.length ? `Dipakai di hari: ${hari.join(', ')}.` : 'Shift ini belum dipakai di hari mana pun.'}</Mut>
          <Btn variant="danger" title="Hapus shift" onPress={hapus} />
        </>
      ) : null}
    </Screen>
  );
}