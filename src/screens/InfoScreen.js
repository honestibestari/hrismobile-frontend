import React from 'react';
import { View, Text } from 'react-native';
import { Screen, Header, Card, Bar, Badge, ListItem, Avatar, Empty, Mut, T, initial } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { tgl, durasi, sisaHari, ymd, bulanPanjang } from '../util';
import { dokumenOf } from '../hrData';

const JUDUL = {
  kuota: 'Kuota cuti', lainnya: 'Lainnya', hubungi: 'Hubungi HR', 'hr-kuota': 'Kuota cuti', 'hr-kontrak': 'Kontrak karyawan',
  'hr-rekap': 'Rekap hari ini', 'hr-shift': 'Pola shift', 'hr-slip': 'Slip gaji',
};
const STS = { pending: ['Menunggu', C.clay], approved: ['Disetujui', C.ok], rejected: ['Ditolak', C.bad], cancelled: ['Dibatalkan', C.mut, C.line] };
const H2 = ({ children }) => <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{children}</Text>;
const Lst = ({ children }) => <Card style={{ paddingVertical: 2 }}>{children}</Card>;
const Av = ({ nama, warn }) => <Avatar text={initial(nama)} size={40} color={warn ? C.clay : C.blue} />;

// Satu layar informasi, isinya diambil dari master data / data karyawan
export default function InfoScreen({ route, navigation }) {
  const type = route.params.type;
  const { master, data, hr } = useApp();
  const emp = (hr?.employees || []).filter((e) => e.role === 'employee');
  let body = null;
  const perluHr = String(type).startsWith('hr-');
  if (!data || (perluHr && !hr)) return <Screen><Header title={JUDUL[type]} onBack={() => navigation.goBack()} /></Screen>;

  if (type === 'kuota') {
    const cuti = data.requests.filter((r) => r.jenisId === 'cuti');
    body = (
      <>
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Mut>Sisa kuota cuti tahunan</Mut>
            <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{data.kuota.sisa} dari {data.kuota.total} hari</Text>
          </View>
          <Bar pct={data.kuota.total ? (data.kuota.sisa / data.kuota.total) * 100 : 0} />
        </Card>
        {cuti.length > 0 && (
          <>
            <H2>Riwayat cuti</H2>
            <Lst>{cuti.map((r, i) => {
              const [l, c, bg] = STS[r.status];
              return <ListItem key={r.id} last={i === cuti.length - 1} icon="sun" title={tgl(r.data.mulai)} sub={`${r.data.hari} hari`} right={<Badge label={l} color={c} bg={bg} />} />;
            })}</Lst>
          </>
        )}
      </>
    );
  } else if (type === 'lainnya') {
    body = (
      <>
        <Lst>
          <ListItem icon="sun" title="Kuota cuti" sub="Lihat sisa cuti tahunan" onPress={() => navigation.navigate('Info', { type: 'kuota' })} />
          <ListItem last icon="calendar" title="Jadwal kerja" sub="Shift 7 hari ke depan" onPress={() => navigation.navigate('Jadwal')} />
        </Lst>
      </>
    );
  } else if (type === 'hubungi') {
    body = (
      <Lst>
        <ListItem icon="mail" title={master.kontakHR.email} sub="Email" right={null} />
        <ListItem last icon="phone" title={master.kontakHR.telepon} sub={master.kontakHR.jam} right={null} />
      </Lst>
    );
  } else if (type === 'hr-kuota') {
    body = emp.length === 0 ? <Empty icon="user" title="Belum ada karyawan" /> : (
      <Lst>{emp.map((e, i) => {
        const pakai = hr.requests.filter((r) => r.userId === e.id && r.jenisId === 'cuti' && r.status === 'approved').reduce((s, r) => s + (r.data.hari || 0), 0);
        const total = e.kuotaCuti != null ? e.kuotaCuti : master.kuotaCuti.total;
        return <ListItem key={e.id} last={i === emp.length - 1} avatar={<Av nama={e.nama} />} title={e.nama} sub={e.departemen} right={<T b style={{ fontSize: 13 }}>{total - pakai} / {total} hari</T>} />;
      })}</Lst>
    );
  } else if (type === 'hr-kontrak') {
    const urut = [...emp].sort((a, b) => (a.kontrakSampai || '').localeCompare(b.kontrakSampai || ''));
    body = urut.length === 0 ? <Empty icon="user" title="Belum ada karyawan" /> : (
      <Lst>{urut.map((e, i) => {
        const s = sisaHari(e.kontrakSampai);
        const warn = s != null && s <= 60;
        return <ListItem key={e.id} last={i === urut.length - 1} avatar={<Av nama={e.nama} warn={warn} />} title={e.nama} sub={`Sampai ${e.kontrakSampai ? tgl(e.kontrakSampai) : '—'}`} right={<Badge label={s == null ? '—' : `${s} hari`} color={warn ? C.clay : C.ok} />} />;
      })}</Lst>
    );
  } else if (type === 'hr-rekap') {
    const t = ymd(new Date());
    const rows = (hr.attendance || []).filter((a) => a.date === t);
    body = rows.length === 0 ? <Empty icon="clipboard" title="Belum ada absensi hari ini" /> : (
      <Lst>{rows.map((a, i) => {
        const nama = hr.employees.find((e) => e.id === a.userId)?.nama;
        return <ListItem key={a.id} last={i === rows.length - 1} avatar={<Av nama={nama} />} title={nama} sub={`${a.in} – ${a.out || '…'}${a.lembur ? ` · Lembur ${durasi(a.lembur)}` : ''}`} right={<Badge label={a.status === 'HADIR' ? 'Hadir' : 'Terlambat'} color={a.status === 'HADIR' ? C.ok : C.clay} />} />;
      })}</Lst>
    );
  } else if (type === 'hr-shift') {
    body = master.shifts.length === 0 ? <Empty icon="clock" title="Belum ada shift" /> : <Lst>{master.shifts.map((s, i, a) => <ListItem key={s.id} last={i === a.length - 1} icon="clock" title={s.nama} sub="Pola shift" right={<T b style={{ fontSize: 13 }}>{s.mulai} – {s.selesai}</T>} />)}</Lst>;
  } else if (type === 'hr-slip') {
    body = emp.length === 0 ? <Empty icon="user" title="Belum ada karyawan" /> : (
      <Lst>{emp.map((e, i) => {
        const terakhir = dokumenOf(e, 'slip')[0];
        return <ListItem key={e.id} last={i === emp.length - 1} avatar={<Av nama={e.nama} />} title={e.nama} sub={terakhir ? `Slip terakhir: ${bulanPanjang(terakhir.periode)}` : 'Belum ada slip gaji'} right={<Badge label="Unggah" color={C.blue} />} onPress={() => navigation.navigate('HRDokumen', { jenis: 'slip', id: e.id })} />;
      })}</Lst>
    );
  }

  return (
    <Screen>
      <Header title={JUDUL[type]} onBack={() => navigation.goBack()} />
      {body}
    </Screen>
  );
}