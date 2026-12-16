import React, { useState } from 'react';
import { View, Text, Image, Modal, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { C, F, R } from './theme';
import { bukaLampiran } from './berkas';

const gambar = (a) => /^image\//i.test(a.mime || '') && a.mime !== 'image/heic';
const ukuran = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function Lampiran({ items = [], requestId }) {
  const [zoom, setZoom] = useState(null);
  const [gagal, setGagal] = useState({});
  if (!items.length) return null;

  async function buka(a) {
    try { await bukaLampiran(requestId, a); }
    catch (e) { Alert.alert('Gagal', e.message || 'Lampiran tidak dapat dibuka.'); }
  }

  return (
    <View style={{ paddingVertical: 7 }}>
      <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.mut }}>Lampiran</Text>
      {items.map((a) => (gambar(a) && a.url && !gagal[a.id] ? (
        <TouchableOpacity key={a.id} activeOpacity={0.85} style={{ marginTop: 8 }} onPress={() => setZoom(a)}>
          <Image source={{ uri: a.url }} style={{ width: '100%', height: 180, borderRadius: R.md }} resizeMode="cover"
            onError={() => setGagal((g) => ({ ...g, [a.id]: true }))} />
          <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.mut, marginTop: 4 }}>{a.name}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity key={a.id} activeOpacity={0.7} onPress={() => buka(a)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <Feather name="file-text" size={20} color={C.blue} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.sansS, fontSize: 13, color: C.ink }}>{a.name}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 11.5, color: C.mut }}>{ukuran(a.size || 0)}</Text>
          </View>
          <Feather name="external-link" size={18} color={C.mut} />
        </TouchableOpacity>
      )))}
      <Modal visible={!!zoom} animationType="fade" onRequestClose={() => setZoom(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setZoom(null)}
          style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center' }}>
          {zoom ? <Image source={{ uri: zoom.url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}