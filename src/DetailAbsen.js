import React, { useEffect, useState } from 'react';
import { View, Text, Modal, Image, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Screen, Header, Card, Badge, IconTile, Pr, Mut } from './ui';
import { C, F, R } from './theme';
import { useApp } from './store';
import { api } from './api';
import { durasi, hari, toMin, shiftOf } from './util';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const label = (s) => { const d = new Date(s + 'T00:00:00'); return `${hari(s)}, ${d.getDate()} ${BLN[d.getMonth()]}`; };
export const warnaStatus = (st) => (st === 'HADIR' ? C.ok : st === 'TERLAMBAT' || st === 'TIDAK LENGKAP' ? C.clay : C.mut);
export const namaStatus = (st) => { const s = String(st || ''); return s.charAt(0) + s.slice(1).toLowerCase(); };

// x: { id, date, in, out, status, lembur } dari daftar; sisanya (selfie, jarak) diambil dari server
export default function DetailAbsen({ x, onClose }) {
  const { master } = useApp();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [fotoGagal, setFotoGagal] = useState(false);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    let batal = false;
    api.detailAbsen(x.id)
      .then((r) => { if (!batal) setD(r); })
      .catch((e) => { if (!batal) setErr(e.message || 'Gagal memuat detail absensi.'); });
    return () => { batal = true; };
  }, [x.id]);

  const a = d || x;
  const dur = a.in && a.out ? durasi(toMin(a.out) - toMin(a.in)) : a.in ? 'Berjalan' : '—';
  const sh = master ? shiftOf(master, new Date(x.date + 'T00:00:00')) : null;
  const lok = (d && d.lokasiNama) || (master && master.lokasi[0] && master.lokasi[0].nama) || '—';

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <Screen>
        <Header title="Detail absensi" onBack={onClose} />
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile icon="clock" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{label(x.date)}</Text>
            {d && d.nama ? <Mut>{d.nama}</Mut> : null}
            <Mut>{sh ? `${sh.nama}${sh.mulai ? ` · ${sh.mulai} – ${sh.selesai}` : ''}` : 'Tanpa jadwal shift'}</Mut>
          </View>
          <Badge label={namaStatus(a.status)} color={warnaStatus(a.status)} />
        </Card>
        <Card>
          <Pr l="Jam masuk" v={a.in || '—'} />
          <Pr l="Jam pulang" v={a.out || '—'} />
          <Pr l="Durasi kerja" v={dur} />
          <Pr l="Lokasi" v={`${lok}${d && d.jarak != null ? ` · ${d.jarak} m` : ''}`} />
          {d && d.akurasi != null ? <Pr l="Akurasi GPS" v={`${d.akurasi} m`} /> : null}
          {x.lembur ? <Pr l="Catatan" v={`Lembur ${durasi(x.lembur)}`} /> : null}
        </Card>
        <Card>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 8 }}>Foto selfie</Text>
          {err ? <Mut style={{ color: C.bad }}>{err}</Mut>
            : !d ? <ActivityIndicator color={C.blue} />
              : d.selfieUrl && !fotoGagal ? (
                <TouchableOpacity activeOpacity={0.85} onPress={() => setZoom(true)}>
                  <Image source={{ uri: d.selfieUrl }} style={{ width: '100%', height: 280, borderRadius: R.md }}
                    resizeMode="cover" onError={() => setFotoGagal(true)} />
                </TouchableOpacity>
              ) : <Mut>{fotoGagal ? 'Foto tidak dapat dimuat.' : 'Tidak ada foto selfie pada absensi ini.'}</Mut>}
        </Card>
      </Screen>
      <Modal visible={zoom} animationType="fade" onRequestClose={() => setZoom(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setZoom(false)}
          style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center' }}>
          {d && d.selfieUrl ? <Image source={{ uri: d.selfieUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}