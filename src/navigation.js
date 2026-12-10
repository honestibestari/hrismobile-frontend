import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, Pressable, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useApp } from './store';
import { C, F } from './theme';

import LoginScreen from './screens/LoginScreen';
import PinScreen from './screens/PinScreen';
import HomeScreen from './screens/HomeScreen';
import RiwayatScreen from './screens/RiwayatScreen';
import DokumenScreen from './screens/DokumenScreen';
import ProfilScreen from './screens/ProfilScreen';
import HRHomeScreen from './screens/HRHomeScreen';
import HRPersetujuanScreen from './screens/HRPersetujuanScreen';
import HRKaryawanScreen from './screens/HRKaryawanScreen';
import HRPengaturanScreen from './screens/HRPengaturanScreen';
import HRDetailScreen from './screens/HRDetailScreen';
import HRKaryawanDetailScreen from './screens/HRKaryawanDetailScreen';
import HRKaryawanBaruScreen from './screens/HRKaryawanBaruScreen';
import HRShiftScreen from './screens/HRShiftScreen';
import HRShiftFormScreen from './screens/HRShiftFormScreen';
import HRDokumenScreen from './screens/HRDokumenScreen';
import HRUnggahScreen from './screens/HRUnggahScreen';
import TimScreen from './screens/TimScreen';
import TimDetailScreen from './screens/TimDetailScreen';
import AbsenScreen from './screens/AbsenScreen';
import AbsenMenuScreen from './screens/AbsenMenuScreen';
import CutiScreen from './screens/CutiScreen';
import IzinScreen from './screens/IzinScreen';
import OvertimeScreen from './screens/OvertimeScreen';
import PengajuanScreen from './screens/PengajuanScreen';
import FormPengajuanScreen from './screens/FormPengajuanScreen';
import StatusScreen from './screens/StatusScreen';
import JadwalScreen from './screens/JadwalScreen';
import SlipGajiScreen from './screens/SlipGajiTerkunci'; // slip gaji wajib PIN
import NotifScreen from './screens/NotifScreen';
import InfoScreen from './screens/InfoScreen';
import UbahProfilScreen from './screens/UbahProfilScreen';
import GantiPasswordScreen from './screens/GantiPasswordScreen';
import LupaPasswordScreen from './screens/LupaPasswordScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICON_EMP = { Beranda: 'home', Riwayat: 'clock', Dokumen: 'file-text', Profil: 'user' };
const ICON_HR = { Beranda: 'home', Persetujuan: 'check-square', Karyawan: 'user', Menu: 'grid' };
const ICON_ATASAN = { Beranda: 'home', Persetujuan: 'check-square', Tim: 'users', Profil: 'user' };

// Menu bawah: bar putih rata dengan garis tipis, tab aktif berwarna biru (nav di HTML)
function TabBar({ state, navigation, icons }) {
  const { bottom } = useSafeAreaInsets();
  const { hr } = useApp();
  // Jumlah yang menunggu keputusan user ini (dari server). Cadangan: hitung dari daftar.
  const pending = hr
    ? (hr.summary && hr.summary.menunggu != null ? hr.summary.menunggu : hr.requests.filter((r) => r.status === 'pending').length)
    : 0;
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8, paddingBottom: Math.max(bottom, 8) }}>
      {state.routes.map((r, i) => {
        const on = state.index === i;
        return (
          <Pressable key={r.key} onPress={() => navigation.navigate(r.name)} style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 2 }}>
            <View>
              <Feather name={icons[r.name]} size={22} color={on ? C.blue : C.mut} />
              {r.name === 'Persetujuan' && pending > 0 && (
                <View style={{ position: 'absolute', top: -4, right: -9, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: C.clay, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.sansB, fontSize: 9.5, color: '#fff' }}>{pending}</Text>
                </View>
              )}
            </View>
            <Text style={{ fontFamily: on ? F.sansB : F.sansM, fontSize: 11, color: on ? C.blue : C.mut }}>{r.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const bar = (icons) => (p) => <TabBar {...p} icons={icons} />;

// Tab karyawan: Beranda, Riwayat, Dokumen, Profil (Pengajuan ada di menu Beranda)
function TabsKaryawan() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={bar(ICON_EMP)}>
      <Tab.Screen name="Beranda" component={HomeScreen} />
      <Tab.Screen name="Riwayat" component={RiwayatScreen} />
      <Tab.Screen name="Dokumen" component={DokumenScreen} />
      <Tab.Screen name="Profil" component={ProfilScreen} />
    </Tab.Navigator>
  );
}

// Tab HR: Beranda, Persetujuan, Karyawan, Menu
function TabsHR() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={bar(ICON_HR)}>
      <Tab.Screen name="Beranda" component={HRHomeScreen} />
      <Tab.Screen name="Persetujuan" component={HRPersetujuanScreen} />
      <Tab.Screen name="Karyawan" component={HRKaryawanScreen} />
      <Tab.Screen name="Menu" component={HRPengaturanScreen} />
    </Tab.Navigator>
  );
}

// Tab atasan (Atasan 1/2): tampilan karyawan + Persetujuan (hanya giliran dia) + Tim (bawahan)
// Ingin tab Dokumen? Tukar 'Riwayat' dengan <Tab.Screen name="Dokumen" component={DokumenScreen} />
// dan tambahkan Dokumen: 'file-text' ke ICON_ATASAN.
function TabsAtasan() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={bar(ICON_ATASAN)}>
      <Tab.Screen name="Beranda" component={HRHomeScreen} />
      <Tab.Screen name="Persetujuan" component={HRPersetujuanScreen} />
      <Tab.Screen name="Tim" component={TimScreen} />
      <Tab.Screen name="Profil" component={ProfilScreen} />
    </Tab.Navigator>
  );
}

function Utama() {
  const { user } = useApp();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={user.role === 'hr' ? TabsHR : user.isApprover ? TabsAtasan : TabsKaryawan} />
      <Stack.Screen name="Absen" component={AbsenScreen} />
      <Stack.Screen name="AbsenMenu" component={AbsenMenuScreen} />
      <Stack.Screen name="Cuti" component={CutiScreen} />
      <Stack.Screen name="Izin" component={IzinScreen} />
      <Stack.Screen name="Overtime" component={OvertimeScreen} />
      <Stack.Screen name="Pengajuan" component={PengajuanScreen} />
      <Stack.Screen name="FormPengajuan" component={FormPengajuanScreen} />
      <Stack.Screen name="Status" component={StatusScreen} />
      <Stack.Screen name="Jadwal" component={JadwalScreen} />
      <Stack.Screen name="SlipGaji" component={SlipGajiScreen} />
      <Stack.Screen name="Notifikasi" component={NotifScreen} />
      <Stack.Screen name="Info" component={InfoScreen} />
      <Stack.Screen name="UbahProfil" component={UbahProfilScreen} />
      <Stack.Screen name="UbahPin" component={PinScreen} initialParams={{ mode: 'change' }} />
      <Stack.Screen name="GantiPassword" component={GantiPasswordScreen} initialParams={{ mode: 'ubah' }} />
      <Stack.Screen name="HRDetail" component={HRDetailScreen} />
      <Stack.Screen name="HRKaryawanDetail" component={HRKaryawanDetailScreen} />
      <Stack.Screen name="HRKaryawanBaru" component={HRKaryawanBaruScreen} />
      <Stack.Screen name="HRShift" component={HRShiftScreen} />
      <Stack.Screen name="HRShiftForm" component={HRShiftFormScreen} />
      <Stack.Screen name="HRDokumen" component={HRDokumenScreen} />
      <Stack.Screen name="HRUnggah" component={HRUnggahScreen} />
      <Stack.Screen name="TimDetail" component={TimDetailScreen} />
    </Stack.Navigator>
  );
}

const Memuat = () => <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.paper }}><ActivityIndicator color={C.blue} /></View>;

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.paper } };

export default function Navigation() {
  const { ready, user, pin, unlocked, lock, data } = useApp();

  // Kunci ulang (minta PIN) hanya saat benar-benar masuk background.
  // 'inactive' di iOS muncul saat dialog izin/kamera tampil, jangan dikunci.
  useEffect(() => {
    const s = AppState.addEventListener('change', (st) => { if (st === 'background') lock(); });
    return () => s.remove();
  }, [lock]);

  if (!ready) {
    return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.paper }}><ActivityIndicator color={C.blue} /></View>;
  }

  return (
    <NavigationContainer theme={theme}>
      {!user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="LupaPassword" component={LupaPasswordScreen} />
        </Stack.Navigator>
      ) : user.mustChangePassword ? ( // password awal dari HR wajib diganti sebelum buat PIN
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="GantiPassword" component={GantiPasswordScreen} initialParams={{ mode: 'wajib' }} />
        </Stack.Navigator>
      ) : !pin || !unlocked ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Pin" component={PinScreen} initialParams={{ mode: pin ? 'enter' : 'create' }} key={pin ? 'enter' : 'create'} />
        </Stack.Navigator>
      ) : !data ? ( // data pertama belum selesai dimuat (sukses atau gagal)
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Memuat" component={Memuat} />
        </Stack.Navigator>
      ) : <Utama />}
    </NavigationContainer>
  );
}