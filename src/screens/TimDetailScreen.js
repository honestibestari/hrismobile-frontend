import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Screen, Header, Card, Avatar, Pr, Mut } from '../ui';
import { C, F } from '../theme';
import { api } from '../api';
import { ringkasTanggal } from '../util';
import { fdmy } from '../hrData';

const STATUS_PENGAJUAN = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak', cancelled: 'Dibatalkan' };
const WARNA_ABSEN = { HADIR: C.ok, TERLAMBAT: C.clay };

// Tampilan baca-saja: atasan melihat data bawahan, tanpa tombol ubah/hapus.
export default function TimDetailScreen({ route, navigation }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api.timDetail(route.params.id).then(setD).catch((e) => setErr(e.message || 'Gagal memuat data karyawan.'));
  }, [route.params.id]);

  const kembali = () => navigation.goBack();
  if (err) return <Screen><Header title="Data karyawan" onBack={kembali} /><Mut style={{ color: C.bad }}>{err}</Mut></Screen>;
  if (!d) return <Screen><Header title="Data karyawan" onBack={kembali} /><ActivityIndicator color={C.blue} style={{ marginTop: 40 }} /></Screen>;

  const p = d.profil;
  const rows = [
    ['Kode', p.kode], ['Jabatan', p.jabatan], ['Departemen', p.departemen], ['Kantor', p.kantor],
    ['Email', p.email], ['Telepon', p.telepon],
    ['Atasan 1', p.atasan1], ['Atasan 2', p.atasan2],
    ['Kontrak sampai', p.kontrakSampai ? fdmy(p.kontrakSampai) : null],
    ['Sisa cuti', p.kuota ? `${p.kuota.sisa} dari ${p.kuota.total} hari` : null],
  ].filter(([, v]) => v);

  return (
    <Screen>
      <Header title="Data karyawan" onBack={kembali} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={(p.nama || '?')[0].toUpperCase()} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{p.nama}</Text>
          <Mut>{p.jabatan}</Mut>
        </View>
      </Card>

      <Card>{rows.map(([l, v]) => <Pr key={l} l={l} v={v} />)}</Card>

      <Card>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Absensi 14 hari terakhir</Text>
        {d.absensi.length === 0 ? <Mut>{d.terbatas ? 'Data absensi belum tersedia dari server.' : 'Belum ada data absensi.'}</Mut> : d.absensi.map((a) => (
          <Pr key={a.id} l={fdmy(a.date)} v={`${a.in || '--:--'} – ${a.out || '--:--'} · ${a.status}`} vc={WARNA_ABSEN[a.status] || C.mut} />
        ))}
      </Card>

      <Card>
        <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Pengajuan terakhir</Text>
        {d.pengajuan.length === 0 ? <Mut>Belum ada pengajuan.</Mut> : d.pengajuan.map((x) => (
          <Pr key={x.id} l={x.jenisNama} v={`${ringkasTanggal(x)} · ${STATUS_PENGAJUAN[x.status] || x.status}`} />
        ))}
      </Card>
    </Screen>
  );
}