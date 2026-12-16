import { Linking } from 'react-native';
import { api } from './api';

// Buka berkas dokumen (slip/kontrak) lewat tautan sementara dari backend.
// Lempar error bila gagal; pemanggil menampilkan toast.
export async function bukaBerkas(d) {
  const url = await api.linkDokumen(d.id);
  await Linking.openURL(url);
}

// Buka lampiran pengajuan (PDF, dokumen, dll.) dengan URL baru agar tidak kedaluwarsa
export async function bukaLampiran(requestId, a) {
  const url = await api.urlLampiran(requestId, a.id);
  await Linking.openURL(url);
}