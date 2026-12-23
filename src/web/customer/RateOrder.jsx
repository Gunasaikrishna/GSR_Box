/** Rate an order (app: src/screens/customer/RateOrder.tsx): store + rider stars, quick tags, comment. */
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SubmitRatingAction } from '../../core/store/actions';
import { useNav, useRouteParams } from '../nav';
import { Avatar, Button, Card, Chip, EmojiTile, EmptyState, Header, Input, StarInput, Text } from '../ui/kit';
import { colors } from '../ui/theme';

const STORE_TAGS = {
  good: ['Great taste', 'Hot & fresh', 'Good packaging', 'Value for money', 'Fresh produce', 'Good quality'],
  bad: ['Items missing', 'Poor quality', 'Bad packaging', 'Not fresh', 'Wrong item'],
};
const RIDER_TAGS = {
  good: ['Polite rider', 'On time', 'Followed instructions', 'Careful handling'],
  bad: ['Late delivery', 'Rude behaviour', 'Did not call', 'Spilled items'],
};
const LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Loved it!'];

export default function RateOrder() {
  const nav = useNav();
  const { orderId } = useRouteParams();
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.list.find((o) => o.id === orderId));
  const rider = useAppSelector((s) => s.partners.riders.find((r) => r.id === order?.riderId));
  const [storeStars, setStoreStars] = useState(0);
  const [riderStars, setRiderStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => nav.goBack(), 1800);
    return () => clearTimeout(t);
  }, [done, nav]);

  if (!order) {
    return (
      <div className="cu-wrap cu-page">
        <Header title="Rate order" onBack={nav.goBack} />
        <EmptyState emoji="⭐" title="Order not found" action="Go back" onAction={nav.goBack} />
      </div>
    );
  }

  if (done) {
    return (
      <div className="cu-pay-status" role="status">
        <span className="cu-pop"><EmojiTile emoji="💚" size={110} rounded={55} bg={colors.accent} /></span>
        <Text variant="h2" color="#fff" style={{ marginTop: 20 }}>Thanks for the feedback!</Text>
        <Text variant="body" color="rgba(255,255,255,.8)" align="center" style={{ marginTop: 6 }}>
          It helps {order.storeName} and our delivery partners serve you better.
        </Text>
      </div>
    );
  }

  const toggle = (t) => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const storeTags = storeStars ? (storeStars >= 4 ? STORE_TAGS.good : STORE_TAGS.bad) : [];
  const riderTags = riderStars ? (riderStars >= 4 ? RIDER_TAGS.good : RIDER_TAGS.bad) : [];
  const canSubmit = storeStars > 0 && (!order.riderId || riderStars > 0);

  const submit = () => {
    const note = [tags.join(', '), comment.trim()].filter(Boolean).join(' — ');
    if (sending) return;
    setSending(true);
    dispatch(SubmitRatingAction(order.id, storeStars, riderStars || storeStars, note || undefined)).then((ok) => {
      setSending(false);
      if (ok) setDone(true);
    });
  };

  return (
    <div className="cu-wrap cu-page cu-narrow">
      <Header title="Rate your order" subtitle={`#${order.id}`} onBack={nav.goBack} />
      <Card style={{ marginBottom: 14 }}>
        <div className="cu-rate-block">
          <EmojiTile emoji={order.storeEmoji} size={64} />
          <Text variant="h3" align="center" style={{ marginTop: 10 }}>{order.storeName}</Text>
          <Text variant="caption" color={colors.textSecondary} style={{ marginBottom: 12 }}>How was the {order.category === 'food' ? 'food' : 'order'}?</Text>
          <StarInput value={storeStars} onChange={setStoreStars} size={40} />
          <Text variant="title" color={colors.accentDark} className="cu-rate-label">{LABELS[storeStars]}</Text>
        </div>
        {storeTags.length ? (
          <div className="cu-chip-row wrap center">
            {storeTags.map((t) => <Chip key={t} label={t} active={tags.includes(t)} onPress={() => toggle(t)} />)}
          </div>
        ) : null}
      </Card>

      {rider ? (
        <Card style={{ marginBottom: 14 }}>
          <div className="cu-rate-block">
            <Avatar name={rider.name} color={rider.avatarColor} size={60} />
            <Text variant="h3" align="center" style={{ marginTop: 10 }}>{rider.name}</Text>
            <Text variant="caption" color={colors.textSecondary} style={{ marginBottom: 12 }}>How was your delivery experience?</Text>
            <StarInput value={riderStars} onChange={setRiderStars} size={40} />
            <Text variant="title" color={colors.accentDark} className="cu-rate-label">{LABELS[riderStars]}</Text>
          </div>
          {riderTags.length ? (
            <div className="cu-chip-row wrap center">
              {riderTags.map((t) => <Chip key={t} label={t} active={tags.includes(t)} onPress={() => toggle(t)} />)}
            </div>
          ) : null}
        </Card>
      ) : null}

      <Input label="Anything else? (optional)" placeholder="Tell us more about your experience" multiline value={comment} onChangeText={setComment} maxLength={300} />
      <Button title="Submit rating" icon="send" onPress={submit} disabled={!canSubmit} loading={sending} size="lg" />
    </div>
  );
}
