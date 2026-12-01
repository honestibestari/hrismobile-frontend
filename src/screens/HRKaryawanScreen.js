import React, { useState } from 'react';
import { Screen, H1, Mut, Field, Btn, Card, Avatar, Badge, ListItem, initial } from '../ui';
import { C } from '../theme';
import { useApp } from '../store';
import { sisaHari } from '../util';

export default function HRKaryawanScreen({ navigation }) {
  const { hr } = useApp();
  const [q, setQ] = useState('');
  if (!hr) return null;

  const pegawai = hr.employees.filter((e) => e.role === 'employee');
  const kata = q.trim().toLowerCase();
  const list = pegawai.filter((e) => e.nama.toLowerCase().includes(kata) || e.id.toLowerCase().includes(kata));

  return (
    <Screen
      footerInset={false}
      footer={<Btn title="Tambah karyawan" onPress={() => navigation.navigate('HRKaryawanBaru')} />}
    >
      <H1>Karyawan</H1>
      <Mut style={{ marginTop: -10 }}>{pegawai.length} karyawan terdaftar</Mut>
      <Field value={q} onChangeText={setQ} placeholder="Cari nama karyawan" />

      {list.length === 0 ? (
        <Mut style={{ textAlign: 'center', paddingVertical: 30 }}>Karyawan tidak ditemukan.</Mut>
      ) : (
        <Card style={{ paddingVertical: 2 }}>
          {list.map((e, i) => {
            const s = sisaHari(e.kontrakSampai);
            const tag = e.aktif === false ? ['Nonaktif', C.mut, C.line]
              : s != null && s < 0 ? ['Kontrak habis', C.bad]
                : s != null && s <= 60 ? [`Kontrak ${s} hari`, C.clay]
                  : ['Aktif', C.ok];
            return (
              <ListItem key={e.id} last={i === list.length - 1}
                avatar={<Avatar text={initial(e.nama)} size={40} />}
                title={e.nama} sub={`${e.jabatan} · ${e.departemen}`}
                right={<Badge label={tag[0]} color={tag[1]} bg={tag[2]} />}
                onPress={() => navigation.navigate('HRKaryawanDetail', { id: e.id })} />
            );
          })}
        </Card>
      )}

    </Screen>
  );
}