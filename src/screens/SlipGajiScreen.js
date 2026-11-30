import React from 'react';
import { View, Text, Alert } from 'react-native';
import { Screen, Header, Card, Btn, Logo, Empty, Mut, Pr } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { bulanPanjang, rupiah, slipDari } from '../util';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const Judul = ({ children }) => <Text style={{ fontFamily: F.sansS, fontSize: 12, color: C.blue, marginTop: 12 }}>{children}</Text>;

export default function SlipGajiScreen({ route, navigation }) {
  const { user, master } = useApp();
  const daftar = user.slip || [];
  const ym = route.params?.bulan || daftar[0];
  const s = ym ? slipDari(user, ym) : null;
  const [y, m] = (ym || '0000-01').split('-');

  return (
    <Screen>
      <Header title="Slip gaji" onBack={() => navigation.goBack()} />
      {!s ? <Empty icon="credit-card" title="Belum ada slip gaji" sub="Slip gaji akan muncul setelah diterbitkan HR." /> : (
        <>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Logo size={34} onDark={false} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{master.perusahaan}</Text>
                <Mut>Slip gaji · {bulanPanjang(ym)}</Mut>
              </View>
            </View>
            <View style={{ padding: 16 }}>
              <Pr l="Nama" v={user.nama} />
              <Pr l="ID karyawan" v={user.id} />
              <Pr l="Jabatan" v={user.jabatan} />

              <Judul>PENDAPATAN</Judul>
              {s.pendapatan.map(([l, v]) => <Pr key={l} l={l} v={rupiah(v)} />)}
              <Pr total l="Total pendapatan" v={rupiah(s.bruto)} />

              <Judul>POTONGAN</Judul>
              {s.potongan.map(([l, v]) => <Pr key={l} l={l} v={`– ${rupiah(v)}`} />)}
              <Pr total l="Total potongan" v={rupiah(s.totalPotongan)} c={C.bad} />
            </View>
            <View style={{ backgroundColor: C.soft, padding: 16 }}>
              <Mut>Gaji bersih (take home pay)</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 24, color: C.blue }}>{rupiah(s.bersih)}</Text>
              <Mut>Ditransfer ke {user.gaji.bank} pada 25 {BLN[+m - 1]} {y}</Mut>
            </View>
          </Card>
          <Btn title="Unduh PDF" onPress={() => Alert.alert('Unduh slip gaji', 'Hubungkan tombol ini ke endpoint PDF di backend Anda.')} />
        </>
      )}
    </Screen>
  );
}
