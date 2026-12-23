/** Account (app: src/screens/customer/CustomerProfile.tsx): profile, stats from the server, menu, log out. */
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SaveCustomerProfileAction, SignOutAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Alert } from '../shims/react-native';
import { Avatar, Button, Card, Icon, Input, Sheet, Text } from '../ui/kit';
import Logo from '../ui/Logo';
import { colors } from '../ui/theme';

export default function Profile() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  // GET /customer/me/stats (refreshed with the orders sync)
  const stats = useAppSelector((s) => s.remote.customerStats);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  if (!user) return null;

  const saveProfile = () => {
    if (name.trim().length < 2) {
      Alert.alert('Name required', 'Please enter your name.');
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    setSaving(true);
    dispatch(SaveCustomerProfileAction(name.trim(), email.trim() || undefined)).then((ok) => {
      setSaving(false);
      if (ok) setEditing(false);
    });
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You will need to verify your mobile number again to log in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => dispatch(SignOutAction()) },
    ]);

  const STATS = [
    { label: 'Orders', value: stats ? String(stats.ordersDelivered) : '—', icon: 'shopping-outline' },
    { label: 'Spent', value: stats ? formatINR(stats.totalSpent) : '—', icon: 'wallet-outline' },
    { label: 'Saved', value: stats ? formatINR(stats.totalSaved) : '—', icon: 'piggy-bank-outline' },
  ];

  return (
    <div className="cu-wrap cu-page cu-narrow">
      <div className="cu-prof-hero">
        <Avatar name={user.name || 'AnniGo User'} size={64} color={colors.accentDark} />
        <div className="cu-grow">
          <Text variant="h2" as="h1" color="#fff" numberOfLines={1}>{user.name || 'AnniGo User'}</Text>
          <Text variant="caption" color="rgba(255,255,255,.8)">+91 {user.phone}</Text>
          {user.email ? <Text variant="small" color="rgba(255,255,255,.7)" numberOfLines={1}>{user.email}</Text> : null}
        </div>
        <button type="button" className="cu-prof-edit" aria-label="Edit profile"
          onClick={() => { setName(user.name); setEmail(user.email ?? ''); setEditing(true); }}>
          <Icon name="pencil" size={18} />
        </button>
      </div>

      <div className="cu-prof-stats">
        {STATS.map((s) => (
          <div key={s.label}>
            <Icon name={s.icon} size={20} color={colors.primary} />
            <Text variant="title" numberOfLines={1}>{s.value}</Text>
            <Text variant="small" color={colors.muted}>{s.label}</Text>
          </div>
        ))}
      </div>

      <Card padded={false} style={{ marginBottom: 14 }}>
        <MenuRow icon="map-marker-outline" title="Saved addresses" sub={`${user.addresses?.length ?? 0} saved`} onPress={() => nav.navigate('Addresses')} />
        <MenuRow icon="receipt-text-outline" title="Your orders" sub="Track, reorder & rate" onPress={() => nav.navigate('CustomerOrders')} />
        <MenuRow icon="ticket-percent-outline" title="Offers & coupons" sub="Coming soon" onPress={() => Alert.alert('Offers', 'Coupons will appear here once the backend is connected.')} />
        <MenuRow icon="headset" title="Help & support" sub="Chat or call us — 24×7" onPress={() => nav.navigate('Call', { orderId: 'support', peerRole: 'support', peerName: 'AnniGo Support' })} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <div className="cu-about">
          <Logo size={40} />
          <Text variant="caption" color={colors.textSecondary} align="center">Food, groceries &amp; fashion from stores near you. Version 1.0.0</Text>
        </div>
      </Card>

      <Card padded={false}>
        <MenuRow icon="logout" title="Log out" danger onPress={confirmLogout} />
      </Card>

      <Sheet visible={editing} onClose={() => setEditing(false)} title="Edit profile">
        <Input label="Full name" icon="account-outline" value={name} onChangeText={setName} autoCapitalize="words" maxLength={40} />
        <Input label="Email (optional)" icon="email-outline" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Input label="Mobile number" icon="phone-outline" value={`+91 ${user.phone ?? ''}`} editable={false} hint="Mobile number is verified and cannot be changed" />
        <Button title="Save changes" onPress={saveProfile} loading={saving} />
      </Sheet>
    </div>
  );
}

function MenuRow({ icon, title, sub, onPress, danger }) {
  return (
    <button type="button" className={`cu-menu${danger ? ' danger' : ''}`} onClick={onPress}>
      <span className="cu-menu-ico"><Icon name={icon} size={20} /></span>
      <span className="cu-grow">
        <Text variant="title" color={danger ? colors.danger : colors.text}>{title}</Text>
        {sub ? <Text variant="small" color={colors.muted}>{sub}</Text> : null}
      </span>
      {!danger ? <Icon name="chevron-right" size={22} color={colors.muted} /> : null}
    </button>
  );
}
