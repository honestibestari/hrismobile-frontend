import React, { useEffect, useState } from 'react';
import { View, Text, Modal, ActivityIndicator } from 'react-native';
import { Screen, Header, Card, Pr, Mut, Status } from './ui';
import { C, F } from './theme';
import { useApp } from './store';
import { api } from './api';
import { ringkasTanggal } from './util';
import Lampiran from './Lampiran';

const KATEGORI = { transport: 'Transport', health: 'Kesehatan', business_trip: 'Dinas', other: 'Lainnya' };
const rupiah = (n) => `Rp ${String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

// r: pengajuan dari daftar; detail lengkap (alur, lampiran, nama rekan) diambil dari server
export default function DetailPengajuan({ r: awal, onClose }) {
  const { master } = useApp();
  const [det, setDet] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let batal = false;
    api.requestDetail(awal.id)
      .then((x) => { if (!batal) setDet(x); })
      .catch((e) => { if (!batal) setErr(e.message || 'Gagal memuat detail pengajuan.'); });
    return () => { batal = true; };
  }, [awal.id]);

  const r = det || awal;
  const d = r.data || {};
  const shift = d.target_shift && ((master && master.shifts) || []).find((s) => s.id === d.target_shift);

  const rows = [
    ['Jenis', r.jenisNama],
    ['Tanggal', ringkasTanggal(r)],
    d.hari && ['Durasi', `${d.hari} hari kerja`],
    d.jamMulai && ['Jam', `${d.jamMulai} – ${d.jamSelesai}`],
    d.partner_employee_id && ['Tukar dengan', d.partner_name || 'Memuat…'],
    d.target_shift && ['Shift tujuan', shift ? `${shift.nama} (${shift.mulai}–${shift.selesai})` : d.target_shift],
    d.destination && ['Tujuan', d.destination],
    d.category && ['Kategori', KATEGORI[d.category] || d.category],
    d.amount != null && d.category && ['Jumlah', rupiah(d.amount)],
    d.dataJenis && ['Data diubah', d.dataJenis],
    d.dataBaru && ['Data diajukan', d.dataBaru],
    ['Alasan', d.alasan || '-'],
  ].filter(Boolean);

  const steps = r.steps || [];
  const aktif = steps.find((s) => s.status === 'pending');
  const stat = (s) => (
    s.status === 'approved' ? ['Disetujui', C.ok]
      : s.status === 'rejected' ? ['Ditolak', C.bad]
        : s.status === 'skipped' ? ['Dilewati', C.mut]
          : s === aktif ? ['Menunggu', C.clay] : ['Menunggu giliran', C.mut]
  );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <Screen>
        <Header title="Detail pengajuan" onBack={onClose} />
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{r.jenisNama}</Text>
            <Mut>{ringkasTanggal(r)}</Mut>
          </View>
          <Status s={r.status} />
        </Card>
        <Card>
          {rows.map(([l, v]) => <Pr key={l} l={l} v={v} />)}
          <Lampiran items={det ? det.data.lampiranList : []} requestId={r.id} />
        </Card>
        <Card>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink, marginBottom: 6 }}>Alur persetujuan</Text>
          {err ? <Mut style={{ color: C.bad }}>{err}</Mut>
            : !det ? <ActivityIndicator color={C.blue} />
              : steps.map((s) => {
                const [t, c] = stat(s);
                const peran = s.level === 'HRD' ? 'HR' : s.level;
                return (
                  <View key={s.level}>
                    <Pr l={`${peran}${s.by ? ` · ${s.by}` : ''}`} v={t} vc={c} />
                    {s.note ? <Mut style={{ color: s.status === 'rejected' ? C.bad : C.mut, marginBottom: 4 }}>Catatan: {s.note}</Mut> : null}
                  </View>
                );
              })}
        </Card>
      </Screen>
    </Modal>
  );
}