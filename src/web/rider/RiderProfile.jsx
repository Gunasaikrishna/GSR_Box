/** Rider profile (port of screens/delivery/RiderProfile): details, vehicle, documents, payout, reviews, log out. */
import { useEffect, useState } from 'react';
import { useAppDispatch } from '../../core/store';
import { SignOutAction } from '../../core/store/actions';
import { formatDate } from '../../core/utilities/format';
import { Alert } from '../shims/react-native';
import { confirmDialog } from '../ui/Dialogs';
import { Avatar, Badge, Button, Card, Icon, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { fetchReviews } from './api';
import { Line } from './parts';
import { useMeRider, vehicleIcon } from './shared';

const DOCS = [
  { key: 'dl', label: 'Driving licence', icon: 'card-account-details-outline' },
  { key: 'rc', label: 'Vehicle RC', icon: 'file-document-outline' },
  { key: 'aadhaar', label: 'Aadhaar', icon: 'shield-account-outline' },
  { key: 'pan', label: 'PAN card', icon: 'card-text-outline' },
];

/** show only the first and last characters of the UPI ID */
const maskUpi = (upi) => {
  if (!upi) return '—';
  const [name, bank] = upi.split('@');
  return `${name.slice(0, 3)}•••@${bank ?? ''}`;
};

function Action({ icon, label, sub, onPress }) {
  return (
    <button type="button" className="ri-action" onClick={onPress}>
      <span className="ri-action-icon"><Icon name={icon} size={20} color={colors.primary} /></span>
      <span className="ri-grow">
        <Text variant="title">{label}</Text>
        <Text variant="small" color={colors.muted}>{sub}</Text>
      </span>
      <Icon name="chevron-right" size={22} color={colors.muted} />
    </button>
  );
}

/** GET /delivery/reviews: what customers said (shown only when there are any) */
function Reviews() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchReviews().then((r) => alive && setData(r)).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!data?.items?.length) return null;
  return (
    <Card>
      <div className="ri-between">
        <Text variant="title">Customer reviews</Text>
        <Badge label={`${Number(data.rating_avg).toFixed(1)} ★ · ${data.rating_count}`} color={colors.accentDark} bg={colors.accentLight} />
      </div>
      {data.items.slice(0, 8).map((r, i) => (
        <div key={i} className="ri-review">
          <div className="ri-row">
            {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={14} color={colors.accent} />)}
            <Text variant="small" color={colors.muted} className="ri-grow" align="right">{formatDate(new Date(r.created_at).getTime())}</Text>
          </div>
          {r.review ? <Text variant="caption" color={colors.textSecondary}>{r.review}</Text> : null}
          {Array.isArray(r.tags) && r.tags.length ? <Text variant="small" color={colors.muted}>{r.tags.join(' · ')}</Text> : null}
        </div>
      ))}
    </Card>
  );
}

export default function RiderProfile() {
  const dispatch = useAppDispatch();
  const rider = useMeRider();

  const logout = async () => {
    if (await confirmDialog('Log out?', 'You will go offline and stop receiving delivery requests.', { ok: 'Log out', destructive: true })) dispatch(SignOutAction());
  };

  if (!rider) {
    return (
      <div className="ri-narrow">
        <div className="page-head"><div><h1>Profile</h1></div></div>
        <Button title="Log out" variant="outline" icon="logout" onPress={logout} />
      </div>
    );
  }

  const verified = rider.status === 'approved';
  const noVehicle = rider.vehicle === 'Cycle';

  return (
    <div>
      <div className="page-head"><div><h1>Profile</h1><p>Your delivery partner account</p></div></div>
      <div className="ri-two">
        <div className="stack">
          <section className="ri-profile-hero">
            <Avatar name={rider.name} size={72} color={colors.accent} />
            <Text variant="h2" color="#fff">{rider.name}</Text>
            <Text variant="caption" color="rgba(255,255,255,.75)">{rider.id} · {rider.phoneMasked}</Text>
            <div className="ri-summary ri-summary-flat">
              <div><b>{rider.rating.toFixed(1)} ★</b><small>Rating</small></div>
              <div><b>{rider.totalDeliveries.toLocaleString('en-IN')}</b><small>Deliveries</small></div>
              <div><b>{formatDate(rider.joinedAt)}</b><small>Joined</small></div>
            </div>
          </section>

          <Card>
            <Text variant="title" className="ri-mb10">Vehicle</Text>
            <div className="ri-row">
              <span className="ri-action-icon ri-big"><Icon name={vehicleIcon(rider.vehicle)} size={28} color={colors.primary} /></span>
              <div className="ri-grow">
                <Text variant="title">{rider.vehicle}</Text>
                <Text variant="caption" color={colors.textSecondary}>{rider.vehicleNo}</Text>
              </div>
              {rider.area ? <Badge label={rider.area} icon="map-marker-outline" /> : null}
            </div>
          </Card>

          <Card>
            <div className="ri-between ri-mb10">
              <Text variant="title">Documents</Text>
              <Badge label={verified ? 'Verified' : 'Under review'} icon={verified ? 'check-decagram' : 'clock-outline'}
                color={verified ? colors.success : colors.warning} bg={verified ? colors.successLight : colors.warningLight} />
            </div>
            <div className="ri-docs">
              {DOCS.filter((d) => !(noVehicle && (d.key === 'dl' || d.key === 'rc'))).map((d) => (
                <div key={d.key} className="ri-doc">
                  <Icon name={d.icon} size={20} color={colors.primary} />
                  <Text variant="caption" weight="medium" numberOfLines={1} className="ri-grow">{d.label}</Text>
                  <Icon name={verified ? 'check-circle' : 'clock-outline'} size={16} color={verified ? colors.success : colors.warning} />
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <Text variant="title" className="ri-mb10">Payout account</Text>
            <Line icon="at" label="UPI" value={maskUpi(rider.upi)} />
            {rider.dlNumber ? <Line icon="card-account-details-outline" label="Licence" value={rider.dlNumber} /> : null}
            <Line icon="calendar-sync-outline" label="Payout" value="Weekly · Monday" />
          </Card>

          <Reviews />

          <Card padded={false}>
            <Action icon="headset" label="Rider support" sub="support@annigo.in · 24×7"
              onPress={() => Alert.alert('Rider support', 'Write to support@annigo.in or call from the AnniGo Partner app (free in-app call, 24×7).')} />
            <Action icon="shield-check-outline" label="Safety & insurance" sub="Accident cover up to ₹2,00,000"
              onPress={() => Alert.alert('Safety & insurance', 'All active delivery partners are covered by accident insurance while online.')} />
            <Action icon="school-outline" label="Training" sub="Delivery guidelines & tips"
              onPress={() => Alert.alert('Training', 'Training videos will be available soon.')} />
          </Card>

          <Button title="Log out" variant="outline" icon="logout" onPress={logout} />
          <Text variant="small" color={colors.muted} align="center">AnniGo Delivery Partner · v1.0.0</Text>
        </div>
      </div>
    </div>
  );
}
