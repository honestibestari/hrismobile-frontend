import React, { useEffect, useState } from 'react';
import { View, Text, Linking } from 'react-native';
import { Screen, Header, Card, Btn, Logo, Empty, Mut, Pr, useToast } from '../ui';
import { C, F } from '../theme';
import { useApp } from '../store';
import { api } from '../api';
import { bulanPanjang, rupiah, tgl } from '../util';

const Judul = ({ children }) => <Text style={{ fontFamily: F.sansS, fontSize: 12, color: C.blue, marginTop: 12 }}>{children}</Text>;

// Rincian satu slip dari backend (GET /me/slip/:periode). Lihat API_CONTRACT.md untuk bentuk datanya.
export default function SlipGajiScreen({ route, navigation }) {
  const { user, master, data } = useApp();
  const toast = useToast();
  const ym = (route.params && route.params.bulan) || (data && data.slip[0]) || null;
  const [s, setS] = useState(null);
  const [status, setStatus] = useState(ym ? 'loading' : 'kosong'); // loading | ok | kosong | error
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    if (!ym) { setStatus('kosong'); return undefined; }
    let batal = false;
    setStatus('loading');
    api.slipDetail(ym)
      .then((r) => { if (!batal) { setS(r || null); setStatus(r ? 'ok' : 'kosong'); } })
      .catch((e) => { if (!batal) { setPesan(e.message || 'Slip gaji tidak dapat dimuat.'); setStatus('error'); } });
    return () => { batal = true; };
  }, [ym]);

  async function unduh() {
    try { await Linking.openURL(s.pdfUrl); } catch (e) { toast('Berkas tidak dapat dibuka'); }
  }

  return (
    <Screen>
      <Header title="Slip gaji" onBack={() => navigation.goBack()} />
      {status === 'loading' ? <Mut style={{ textAlign: 'center', paddingVertical: 40 }}>Memuat slip gaji…</Mut> : null}
      {status === 'error' ? <Empty icon="alert-circle" title="Slip gaji gagal dimuat" sub={pesan} /> : null}
      {status === 'kosong' ? <Empty icon="credit-card" title="Belum ada slip gaji" sub="Slip gaji akan muncul setelah diterbitkan HR." /> : null}
      {status === 'ok' && s ? (
        <>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Logo size={34} onDark={false} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{master.perusahaan || 'Slip gaji'}</Text>
                <Mut>Slip gaji · {bulanPanjang(ym)}</Mut>
              </View>
            </View>
            <View style={{ padding: 16 }}>
              <Pr l="Nama" v={user.nama} />
              <Pr l="ID karyawan" v={user.id} />
              <Pr l="Jabatan" v={user.jabatan || '-'} />

              <Judul>PENDAPATAN</Judul>
              {(s.pendapatan || []).map((x) => <Pr key={x.label} l={x.label} v={rupiah(x.jumlah)} />)}
              <Pr total l="Total pendapatan" v={rupiah(s.bruto || 0)} />

              <Judul>POTONGAN</Judul>
              {(s.potongan || []).map((x) => <Pr key={x.label} l={x.label} v={`– ${rupiah(x.jumlah)}`} />)}
              <Pr total l="Total potongan" v={rupiah(s.totalPotongan || 0)} c={C.bad} />
            </View>
            <View style={{ backgroundColor: C.soft, padding: 16 }}>
              <Mut>Gaji bersih (take home pay)</Mut>
              <Text style={{ fontFamily: F.sansB, fontSize: 24, color: C.blue }}>{rupiah(s.bersih || 0)}</Text>
              {s.bank || s.tanggalTransfer ? <Mut>{`Ditransfer${s.bank ? ` ke ${s.bank}` : ''}${s.tanggalTransfer ? ` pada ${tgl(s.tanggalTransfer)}` : ''}`}</Mut> : null}
            </View>
          </Card>
          {s.pdfUrl ? <Btn title="Unduh PDF" onPress={unduh} /> : null}
        </>
      ) : null}
    </Screen>
  );
}