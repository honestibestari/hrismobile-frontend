import React from 'react';
import { Screen, Header, Card, ListItem, Badge, Empty } from '../ui';
import { C } from '../theme';
import { useApp } from '../store';

const IKON = { ok: 'check-circle', warn: 'shield', bad: 'x-circle', info: 'bell' };

export default function NotifScreen({ navigation }) {
  const { notifs, readNotif } = useApp();
  function buka(n) {
    if (!n.read) readNotif(n.id).catch(() => {});
    if (n.aksi) navigation.navigate(n.aksi.nama, n.aksi.params);
  }
  return (
    <Screen>
      <Header title="Notifikasi" onBack={() => navigation.goBack()} />
      {notifs.length === 0 ? <Empty icon="bell-off" title="Belum ada notifikasi" sub="Pemberitahuan baru akan muncul di sini." /> : (
        <Card style={{ paddingVertical: 2 }}>
          {notifs.map((n, i) => (
            <ListItem key={n.id} last={i === notifs.length - 1} icon={IKON[n.tipe] || 'bell'} title={n.judul} sub={n.isi}
              right={!n.read ? <Badge label="Baru" color={C.clay} /> : null} onPress={() => buka(n)} />
          ))}
        </Card>
      )}
    </Screen>
  );
}