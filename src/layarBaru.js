// Layar stack yang HARUS didaftarkan di navigator utama (App.js) agar menu Beranda berfungsi.
// Di App.js, di dalam <Stack.Navigator> Anda (yang berisi 'Tabs'):
//
//   import { layarBaru } from './src/layarBaru';
//   ...
//   {layarBaru.map((s) => <Stack.Screen key={s.name} name={s.name} component={s.component} />)}
//
import AbsenMenuScreen from './screens/AbsenMenuScreen';
import CutiScreen from './screens/CutiScreen';
import IzinScreen from './screens/IzinScreen';
import OvertimeScreen from './screens/OvertimeScreen';
import PengajuanScreen from './screens/PengajuanScreen';

export const layarBaru = [
  { name: 'AbsenMenu', component: AbsenMenuScreen },
  { name: 'Cuti', component: CutiScreen },
  { name: 'Izin', component: IzinScreen },
  { name: 'Overtime', component: OvertimeScreen },
  { name: 'Pengajuan', component: PengajuanScreen },
];
