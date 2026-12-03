import React, { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Card, ListItem, Mut, SectionHead, useToast } from './ui';
import { useApp } from './store';
import { tgl, bulanPanjang } from './util';
import { dokumenOf, ukuranFile } from './hrData';
import { bukaBerkas } from './berkas';

const META = {
  kontrak: { judul: 'Dokumen kontrak kerja', ikon: 'briefcase', kosong: 'Belum ada dokumen kontrak dari HR.' },
  slip: { judul: 'Slip gaji dari HR', ikon: 'file-text', kosong: 'Belum ada slip gaji dari HR.' },
};

// Daftar berkas yang diunggah HR untuk karyawan yang sedang login. Yang terakhir diunggah paling atas.
// Pakai di DokumenScreen:  <BerkasSaya jenis="kontrak" />  dan  <BerkasSaya jenis="slip" />
export default function BerkasSaya({ jenis = 'kontrak' }) {
  const { data, refresh } = useApp();
  const toast = useToast();
  const m = META[jenis] || META.kontrak;

  // Muat ulang data setiap tab Dokumen dibuka, supaya berkas baru dari HR langsung muncul
  useFocusEffect(useCallback(() => { refresh().catch(() => {}); }, [refresh]));

  const docs = dokumenOf({ dokumen: (data && data.dokumen) || [] }, jenis);

  async function buka(d) {
    try { await bukaBerkas(d); } catch (e) { toast(e.message || 'Berkas tidak dapat dibuka'); }
  }

  return (
    <>
      <SectionHead title={m.judul} />
      {docs.length ? (
        <Card style={{ paddingVertical: 2 }}>
          {docs.map((d, i) => (
            <ListItem key={d.id} last={i === docs.length - 1} icon={m.ikon}
              title={jenis === 'slip' ? bulanPanjang(d.periode) : d.label}
              sub={`${d.nama} · ${ukuranFile(d.ukuran)} · diunggah ${tgl(String(d.diunggah).slice(0, 10))}`}
              onPress={() => buka(d)} />
          ))}
        </Card>
      ) : <Mut style={{ textAlign: 'center', paddingVertical: 16 }}>{m.kosong}</Mut>}
    </>
  );
}