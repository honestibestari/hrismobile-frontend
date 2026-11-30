import React, { useState } from 'react';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Tap, Lbl, ListItem } from './ui';
import { C, F, R } from './theme';

const box = {
  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 46,
  paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.white,
};

// Pilihan (select): kotak yang membuka lembar daftar. options = [[nilai, label], ...]
export default function Pilih({ label, value, onChange, options, placeholder = 'Pilih' }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o[0] === value);
  return (
    <View>
      {label ? <Lbl>{label}</Lbl> : null}
      <Tap onPress={() => setOpen(true)} style={box}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sansM, fontSize: 14.5, color: cur ? C.ink : C.mut }}>{cur ? cur[1] : placeholder}</Text>
        <Feather name="chevron-down" size={18} color={C.mut} />
      </Tap>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end' }}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />
          <View style={{ backgroundColor: C.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginTop: 4, marginBottom: 12 }} />
            <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {options.map((o, i) => (
                <ListItem key={String(o[0])} last={i === options.length - 1} title={o[1]}
                  right={o[0] === value ? <Feather name="check" size={18} color={C.blue} /> : null}
                  onPress={() => { onChange(o[0]); setOpen(false); }} />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}