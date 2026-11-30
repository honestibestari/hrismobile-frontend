// Palet warna TIDAK diubah.
export const C = {
  blue: '#1B56E0', ink: '#14213D', paper: '#F4F7FD', line: '#DFE7F5', soft: '#EAF1FF',
  mut: '#5A6785', pale: '#D3E1FF', clay: '#C2410C', ok: '#0E7C66', bad: '#A3321F',
  white: '#FFFFFF',
};
export const F = {
  sans: 'PlusJakartaSans_400Regular',
  sansM: 'PlusJakartaSans_500Medium',
  sansS: 'PlusJakartaSans_600SemiBold',
  sansB: 'PlusJakartaSans_700Bold',
};
export const R = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
// Tanpa bayangan: kartu hanya memakai garis tipis (sama dengan tampilan HTML)
export const SH = { shadowOpacity: 0, elevation: 0 };
export const tint = (hex, a = '1F') => hex + a;

// Gaya tab bar bawah sesuai HTML (nav: latar putih, garis atas tipis, label 11px).
// Pakai di navigator: <Tab.Navigator screenOptions={tabScreenOptions}>
export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: C.blue,
  tabBarInactiveTintColor: C.mut,
  tabBarStyle: { backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, elevation: 0, shadowOpacity: 0, paddingTop: 8 },
  tabBarLabelStyle: { fontFamily: F.sansM, fontSize: 11 },
};
