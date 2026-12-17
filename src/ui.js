import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Image, KeyboardAvoidingView, Platform, Animated, Modal } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { C, F, R, tint, GRAD, SHADOW, SHADOW_BTN } from './theme';
import { ringkasTanggal } from './util';
import Lampiran from './Lampiran';

/* ---------- Teks ---------- */
export const Cap = ({ children, color = C.mut, style }) => (
  <Text style={[{ fontFamily: F.sansS, fontSize: 12.5, color }, style]}>{children}</Text>
);
export const H1 = ({ children, style }) => (
  <Text style={[{ fontFamily: F.sansB, fontSize: 21, color: C.ink, lineHeight: 28 }, style]}>{children}</Text>
);
export const Mut = ({ children, style, ...p }) => (
  <Text {...p} style={[{ fontFamily: F.sans, fontSize: 12.5, color: C.mut, lineHeight: 18 }, style]}>{children}</Text>
);
export const T = ({ children, style, b, ...p }) => (
  <Text {...p} style={[{ fontFamily: b ? F.sansB : F.sansS, fontSize: 14, color: C.ink }, style]}>{children}</Text>
);
export const initial = (n = '?') => n.trim()[0]?.toUpperCase();

/* ---------- Dasar ---------- */
export const Tap = ({ onPress, style, children, disabled, ...p }) => (
  <Pressable onPress={onPress} disabled={disabled} {...p} style={({ pressed }) => [style, pressed && onPress && { opacity: 0.75 }]}>{children}</Pressable>
);
export const LightBar = () => (useIsFocused() ? <StatusBar style="light" /> : null);

// Logo merek: kotak putih (di atas biru) berisi huruf "H"
export function Logo({ size = 34, onDark }) {
  const bg = onDark ? '#fff' : C.blue, fg = onDark ? C.blue : '#fff';
  return (
    <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.26), backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.sansB, fontSize: Math.round(size * 0.56), color: fg, includeFontPadding: false }}>H</Text>
    </View>
  );
}

export function Screen({ children, scroll = true, style, bg = C.paper, footer, footerInset = true }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            contentContainerStyle={[{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 16 }, style]}>{children}</ScrollView>
        ) : (
          <View style={[{ flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 16 }, style]}>{children}</View>
        )}
        {footer ? (
          <View style={{ padding: 16, paddingBottom: 16 + (footerInset ? bottom : 0), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line }}>{footer}</View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Kepala halaman biru bergradasi
export function Hero({ children, style }) {
  const { top } = useSafeAreaInsets();
  return (
    <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 62, gap: 16, borderBottomLeftRadius: R.xl, borderBottomRightRadius: R.xl }, style]}>
      {children}
    </LinearGradient>
  );
}

// Isi halaman di bawah Hero. `up` = naik 46px menimpa Hero (.pad.up di HTML)
export const Body = ({ children, up, style }) => (
  <View style={[{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 16 }, up && { marginTop: -46 }, style]}>{children}</View>
);

// Tinggi 48 = min-height 44 + padding atas 4 (.top di HTML)
export function Header({ title, onBack, right, dark }) {
  const fg = dark ? '#fff' : C.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, paddingTop: 4, marginTop: -16 }}>
      {onBack ? (
        <Tap onPress={onBack} style={{ width: 40, height: 40, alignItems: 'flex-start', justifyContent: 'center' }}>
          <Feather name="arrow-left" size={22} color={fg} />
        </Tap>
      ) : <View style={{ width: 40 }} />}
      <Text style={{ fontFamily: F.sansB, fontSize: 16.5, color: fg }}>{title}</Text>
      {right || <View style={{ width: 40 }} />}
    </View>
  );
}

// raised = kartu utama dengan bayangan lembut (tanpa garis tepi)
export const Card = ({ children, style, onPress, raised }) => (
  <Tap onPress={onPress} style={[{ backgroundColor: C.white, borderRadius: raised ? R.xl : R.lg, padding: 16, borderWidth: 1, borderColor: C.line }, raised && { ...SHADOW, borderWidth: 0 }, style]}>{children}</Tap>
);

// Ikon dalam lingkaran polos (.ic)
export const IconTile = ({ icon, color = C.blue, size = 40, solid, bg, iconSize }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg || (solid ? color : color === C.blue ? C.soft : tint(color, '18')), alignItems: 'center', justifyContent: 'center' }}>
    <Feather name={icon} size={iconSize || Math.round(size * 0.475)} color={solid ? '#fff' : color} />
  </View>
);

export function Avatar({ text, size = 44, uri, onDark, color = C.blue }) {
  const ring = onDark ? { borderWidth: 2, borderColor: 'rgba(255,255,255,.7)' } : null;
  if (uri) return <Image source={{ uri }} style={[{ width: size, height: size, borderRadius: size / 2 }, ring]} />;
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: onDark ? 'rgba(255,255,255,.2)' : C.soft, alignItems: 'center', justifyContent: 'center' }, ring]}>
      <Text style={{ fontFamily: F.sansB, fontSize: size * 0.38, color: onDark ? '#fff' : color }}>{text}</Text>
    </View>
  );
}

/* ---------- Tombol & input ---------- */
const VAR = {
  primary: { bg: C.blue, fg: '#fff', bd: C.blue },
  light: { bg: '#fff', fg: C.blue, bd: '#fff' },
  soft: { bg: C.soft, fg: C.blue, bd: C.soft },
  outline: { bg: C.white, fg: C.blue, bd: C.blue },
  ghostLight: { bg: 'transparent', fg: '#fff', bd: 'rgba(255,255,255,.55)' },
  danger: { bg: C.white, fg: C.bad, bd: tint(C.bad, '55') },
};
// sm = .btn.sm di HTML (tinggi 38, padding 16, font 13)
export function Btn({ title, onPress, variant = 'primary', disabled, style, sm }) {
  const v = VAR[variant];
  return (
    <Tap onPress={onPress} disabled={disabled}
      style={[{ minHeight: sm ? 38 : 50, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: sm ? 16 : 18, backgroundColor: v.bg, borderWidth: 1, borderColor: v.bd, opacity: disabled ? 0.5 : 1 }, variant === 'primary' && !disabled && SHADOW_BTN, style]}>
      <Text style={{ fontFamily: F.sansB, fontSize: sm ? 13 : 15, color: v.fg }}>{title}</Text>
    </Tap>
  );
}

export function Field({ label, style, dark, icon, right, ...p }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: dark ? C.pale : C.mut }}>{label}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: p.multiline ? 'flex-start' : 'center', gap: 10, minHeight: 46, paddingHorizontal: focus ? 13.5 : 14, borderRadius: R.md, borderWidth: focus ? 1.5 : 1, opacity: p.editable === false ? 0.6 : 1,
        borderColor: focus ? (dark ? '#fff' : C.blue) : dark ? 'rgba(255,255,255,.3)' : C.line, backgroundColor: dark ? 'rgba(255,255,255,.12)' : C.white }}>
        {icon ? <Feather name={icon} size={17} color={dark ? C.pale : C.mut} style={p.multiline ? { marginTop: 14 } : null} /> : null}
        <TextInput placeholderTextColor={dark ? 'rgba(255,255,255,.5)' : '#9AA6BF'} {...p}
          onFocus={(e) => { setFocus(true); p.onFocus && p.onFocus(e); }} onBlur={(e) => { setFocus(false); p.onBlur && p.onBlur(e); }}
          style={{ flex: 1, fontFamily: F.sansM, fontSize: 14.5, color: dark ? '#fff' : C.ink, paddingVertical: 11, minHeight: p.multiline ? 84 : undefined, textAlignVertical: p.multiline ? 'top' : 'center' }} />
        {right}
      </View>
    </View>
  );
}

/* ---------- Daftar ---------- */
export const Row = ({ children, onPress, last, style }) => (
  <Tap onPress={onPress} style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }, style]}>{children}</Tap>
);

export function ListItem({ icon, color, iconBg, title, sub, right, onPress, last, avatar, style }) {
  return (
    <Row onPress={onPress} last={last} style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
        {avatar || (icon ? <IconTile icon={icon} color={color} bg={iconBg} size={40} /> : null)}
        <View style={{ flex: 1 }}>
          <T b numberOfLines={1} style={{ fontSize: 14 }}>{title}</T>
          {sub ? <Mut numberOfLines={2}>{sub}</Mut> : null}
        </View>
      </View>
      {right !== undefined ? right : onPress ? <Feather name="chevron-right" size={18} color={C.mut} /> : null}
    </Row>
  );
}

export const Badge = ({ label, color = C.blue, icon, bg }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: bg || tint(color, '20'), borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 }}>
    {icon ? <Feather name={icon} size={12} color={color} /> : null}
    <Text style={{ fontFamily: F.sansB, fontSize: 11.5, color }}>{label}</Text>
  </View>
);
const ST = { pending: ['Menunggu', C.clay], approved: ['Disetujui', C.ok], rejected: ['Ditolak', C.bad], cancelled: ['Dibatalkan', C.mut, C.line], waiting: ['Belum', C.mut, C.line] };
export const Status = ({ s }) => { const [l, c, bg] = ST[s] || ST.pending; return <Badge label={l} color={c} bg={bg} />; };

// Pilihan segmen
export function Tabs({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.line, borderRadius: R.md, padding: 3 }}>
      {items.map((i) => (
        <Tap key={i.id} onPress={() => onChange(i.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: R.md - 3, backgroundColor: value === i.id ? C.white : 'transparent' }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 13, color: value === i.id ? C.blue : C.mut }}>{i.nama}</Text>
        </Tap>
      ))}
    </View>
  );
}

export function Chips({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
      {items.map((i) => {
        const on = value === i.id;
        return (
          <Tap key={i.id} onPress={() => onChange(i.id)} style={{ borderRadius: R.pill, paddingHorizontal: 15, paddingVertical: 8, backgroundColor: on ? C.blue : C.white, borderWidth: 1, borderColor: on ? C.blue : C.line }}>
            <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: on ? '#fff' : C.mut }}>{i.nama}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

// Menu: satu kartu, 3 kolom, ikon 54px dalam lingkaran (.grid)
export function MenuGrid({ items }) {
  return (
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 0, paddingVertical: 20, paddingHorizontal: 8, rowGap: 20 }}>
      {items.map((i) => (
        <Tap key={i.label} onPress={i.onPress} style={{ width: '33.333%', alignItems: 'center', gap: 8 }}>
          <IconTile icon={i.icon} size={54} iconSize={24} />
          <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.ink, textAlign: 'center' }}>{i.label}</Text>
        </Tap>
      ))}
    </Card>
  );
}

export const SectionHead = ({ title, right, onRight, style }) => (
  <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, style]}>
    <Text style={{ fontFamily: F.sansB, fontSize: 15, color: C.ink }}>{title}</Text>
    {right ? <Tap onPress={onRight}><Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.blue }}>{right}</Text></Tap> : null}
  </View>
);

// Ringkasan angka dalam satu kartu, dipisah garis tipis
export function StatRow({ items, onPress }) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 4 }}>
      {items.map((x, i) => (
        <View key={x.l} style={{ flex: 1, alignItems: 'center', gap: 3, borderRightWidth: i === items.length - 1 ? 0 : 1, borderRightColor: C.line }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 17, color: x.c || C.ink }}>{x.v}</Text>
          <Mut>{x.l}</Mut>
        </View>
      ))}
    </Card>
  );
}

// Dua kolom jam masuk / jam pulang, dipisah garis (.times di HTML)
export function Times({ masuk, pulang }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
      {[['Jam masuk', masuk], ['Jam pulang', pulang]].map(([l, v], i) => (
        <View key={l} style={[{ flex: 1 }, i === 1 && { borderLeftWidth: 1, borderLeftColor: C.line, paddingLeft: 16 }]}>
          <Mut>{l}</Mut>
          <Text style={{ fontFamily: F.sansB, fontSize: 20, color: C.ink }}>{v || '--:--'}</Text>
        </View>
      ))}
    </View>
  );
}

export const Bar = ({ pct, color = C.blue, style }) => (
  <View style={[{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }, style]}>
    <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
  </View>
);

export function Empty({ icon = 'inbox', title, sub }) {
  return (
    <View style={{ alignItems: 'center', gap: 6, paddingVertical: 36 }}>
      <IconTile icon={icon} size={52} />
      <T b style={{ marginTop: 6 }}>{title}</T>
      {sub ? <Mut style={{ textAlign: 'center' }}>{sub}</Mut> : null}
    </View>
  );
}

export function BellBtn({ count, onPress }) {
  return (
    <Tap onPress={onPress} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name="bell" size={22} color="#fff" />
      {count > 0 && (
        <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.clay, borderWidth: 1.5, borderColor: C.blue, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 10, color: '#fff', includeFontPadding: false }}>{count > 9 ? '9+' : count}</Text>
        </View>
      )}
    </Tap>
  );
}

// Garis waktu alur persetujuan (vertikal)
export function Alur({ steps }) {
  return (
    <View>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const [col, ic] = s.status === 'approved' ? [C.ok, 'check'] : s.status === 'rejected' ? [C.bad, 'x'] : s.status === 'pending' ? [C.blue, 'clock'] : [C.mut, 'circle'];
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tint(col, '1F'), alignItems: 'center', justifyContent: 'center' }}>
                <Feather name={ic} size={13} color={col} />
              </View>
              {!last && <View style={{ width: 1.5, flex: 1, minHeight: 16, backgroundColor: C.line }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 14, paddingTop: 2 }}>
              <T b style={{ fontSize: 13.5 }}>{s.title}</T>
              {s.sub ? <Mut>{s.sub}</Mut> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/* ---------- Baris label–nilai (.pr), saklar (.sw), kartu pengajuan ---------- */
// reg = nilai berat font reguler (mis. nama atasan di "Alur persetujuan")
export const Pr = ({ l, v, total, c, vc, reg, style }) => (
  <View style={[{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 7 }, total && { borderTopWidth: 1, borderTopColor: C.line, marginTop: 4, paddingTop: 10 }, style]}>
    <Text style={{ fontFamily: total ? F.sansB : F.sans, fontSize: 13, color: c || (total ? C.ink : C.mut) }}>{l}</Text>
    <Text style={{ fontFamily: reg ? F.sans : F.sansB, fontSize: 13, color: vc || c || C.ink, textAlign: 'right', flexShrink: 1, maxWidth: '60%' }}>{v}</Text>
  </View>
);

// Saklar 46x28 (sama dengan .sw di HTML)
export function Sw({ value, onValueChange }) {
  return (
    <Pressable onPress={() => onValueChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}
      style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: value ? C.blue : C.line, justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: 3, left: value ? 21 : 3, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' }} />
    </Pressable>
  );
}

export const Lbl = ({ children, style }) => (
  <Text style={[{ fontFamily: F.sansS, fontSize: 12.5, color: C.mut, marginBottom: 6 }, style]}>{children}</Text>
);

// Lampiran diambil saat diketuk, karena daftar pengajuan tidak memuat URL file
function LampiranReq({ r }) {
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function toggle() {
    if (list) return setList(null);
    setBusy(true); setErr(null);
    try {
      const { api } = require('./api'); // dibuka saat dipakai, menghindari impor melingkar
      const d = await api.requestDetail(r.id);
      setList(d.data.lampiranList || []);
    } catch (e) { setErr(e.message || 'Lampiran tidak dapat dimuat.'); }
    finally { setBusy(false); }
  }

  return (
    <View>
      <Tap onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Feather name="paperclip" size={14} color={C.blue} />
        <Text style={{ fontFamily: F.sansS, fontSize: 12.5, color: C.blue }}>
          {busy ? 'Memuat…' : list ? 'Sembunyikan lampiran' : `Lihat lampiran (${r.jumlahLampiran})`}
        </Text>
      </Tap>
      {err ? <Mut style={{ color: C.bad }}>{err}</Mut> : null}
      {list ? <Lampiran items={list} requestId={r.id} /> : null}
    </View>
  );
}

// Kartu satu pengajuan: judul, status, bilah tahap, keterangan (reqCard di HTML)
export function ReqCard({ r, onCancel, onOpen }) {
  const aktif = r.steps.find((s) => s.status === 'pending');
  const tgl = ringkasTanggal(r);
  return (
    <Card onPress={onOpen} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.sansB, fontSize: 14, color: C.ink }}>{r.jenisNama}</Text>
          <Mut>{tgl}{r.data.hari ? ` · ${r.data.hari} hari` : ''}</Mut>
        </View>
        <Status s={r.status} />
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {r.steps.map((s) => <View key={s.level} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: s.status === 'approved' ? C.ok : s.status === 'rejected' ? C.bad : s.status === 'pending' ? C.clay : C.line }} />)}
      </View>
      <Mut>{r.status === 'pending' && aktif ? `Menunggu ${aktif.level === 'HRD' ? 'HR' : aktif.level}` : r.status === 'approved' ? 'Disetujui oleh semua tingkat' : r.status === 'cancelled' ? 'Dibatalkan oleh Anda' : `Ditolak oleh ${(r.steps.find((s) => s.status === 'rejected') || {}).level || 'HR'}`}</Mut>
      {r.note ? <Mut style={{ color: C.bad }}>Catatan: {r.note}</Mut> : null}
      {r.jumlahLampiran > 0 ? <LampiranReq r={r} /> : null}
      {r.status === 'pending' && onCancel ? <Btn variant="danger" title="Batalkan pengajuan" sm style={{ alignSelf: 'flex-start' }} onPress={onCancel} /> : null}
    </Card>
  );
}

// Daftar jenis (cuti / izin / pengajuan / absen): ikon, nama, keterangan + tanda "Cukup persetujuan HR"
export function JenisList({ items, kuota, onPick, awal }) {
  if (!items.length && !awal) return <Empty icon="file-text" title="Belum ada jenis tersedia" sub="Daftar ini akan muncul setelah HR mengaturnya." />;
  return (
    <Card style={{ paddingVertical: 2 }}>
      {awal}
      {items.map((j, i) => (
        <ListItem key={j.id} last={i === items.length - 1} icon={j.ikon} title={j.nama}
          sub={<>{(j.desk || '').replace('{sisa}', kuota ? kuota.sisa : '').replace('{total}', kuota ? kuota.total : '')}{j.hrOnly ? <Text style={{ color: C.ok, fontFamily: F.sansS }}></Text> : null}</>}
          onPress={() => onPick(j)} />
      ))}
    </Card>
  );
}

// Banner saat data gagal dimuat dari backend (ketuk untuk mencoba lagi).
// Ikon wifi-off hanya untuk error jaringan/timeout; error lain memakai alert-circle.
// Teks bisa disalin (selectable) supaya detail teknisnya mudah dikirim.
export function GalatMuat({ pesan, onUlang }) {
  if (!pesan) return null;
  const jaringan = /terhubung|timeout/i.test(pesan);
  return (
    <Tap onPress={onUlang} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.md, backgroundColor: '#FBE9E5' }}>
      <Feather name={jaringan ? 'wifi-off' : 'alert-circle'} size={16} color={C.bad} />
      <Text selectable style={{ flex: 1, fontFamily: F.sansS, fontSize: 11.5, color: C.bad }}>{pesan}</Text>
      <Text style={{ fontFamily: F.sansB, fontSize: 12.5, color: C.bad }}>Coba lagi</Text>
    </Tap>
  );
}

/* ---------- Toast (#toast di HTML) ----------
   Pakai: const toast = useToast(); toast('Pengajuan terkirim'); */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const { bottom } = useSafeAreaInsets();
  const [msg, setMsg] = useState('');
  const a = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  const show = useCallback((m) => {
    setMsg(m);
    clearTimeout(timer.current);
    Animated.timing(a, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 2200);
  }, [a]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: 20, right: 20, bottom: 76 + Math.max(bottom, 8), zIndex: 30,
        backgroundColor: C.ink, borderRadius: R.md, paddingHorizontal: 16, paddingVertical: 12,
        opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
      }}>
        <Text style={{ fontFamily: F.sansS, fontSize: 13, color: C.paper }}>{msg}</Text>
      </Animated.View>
    </ToastCtx.Provider>
  );
}

/* ---------- Bottom sheet (#sheet di HTML) ----------
   Pakai: <Sheet visible={x} onClose={() => setX(false)} title="Foto profil"> ...ListItem... </Sheet> */
export function Sheet({ visible, onClose, title, children }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end' }}>
        <Pressable style={{ backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 + bottom }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginTop: 4, marginBottom: 12 }} />
          {title ? <Text style={{ fontFamily: F.sansB, fontSize: 16, color: C.ink, marginBottom: 4 }}>{title}</Text> : null}
          {children}
          <Btn variant="outline" title="Batal" onPress={onClose} style={{ marginTop: 12 }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Lencana bulat (chip), mis. status lokasi
export const Pill = ({ label, color = C.blue, icon }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: tint(color, '1F'), borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
    {icon ? <Feather name={icon} size={12} color={color} /> : null}
    <Text style={{ fontFamily: F.sansB, fontSize: 11.5, color }}>{label}</Text>
  </View>
);