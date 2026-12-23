/**
 * Free in-app call (app: src/screens/common/CallScreen.tsx). The app runs a mock connection
 * (connecting -> ringing -> connected); real phone numbers are never shown. Same mock here.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNav, useRouteParams } from '../nav';
import { Avatar, Icon, Text } from '../ui/kit';
import { colors } from '../ui/theme';

const ROLE_LABEL = { rider: 'Delivery partner', customer: 'Customer', vendor: 'Store', support: 'AnniGo Support' };
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function Call() {
  const nav = useNav();
  const { orderId, peerRole, peerName } = useRouteParams();
  const [state, setState] = useState('connecting');
  const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const endedRef = useRef(false);

  // mock signalling: connecting -> ringing -> connected
  useEffect(() => {
    const t1 = setTimeout(() => setState((s) => (s === 'connecting' ? 'ringing' : s)), 1500);
    const t2 = setTimeout(() => setState((s) => (s === 'ringing' ? 'connected' : s)), 4500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (state !== 'connected') return undefined;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);

  const endCall = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    setState('ended');
    setTimeout(() => nav.goBack(), 900);
  }, [nav]);

  const statusText = state === 'connecting' ? 'Connecting…' : state === 'ringing' ? 'Ringing…' : state === 'connected' ? mmss(secs) : `Call ended · ${mmss(secs)}`;
  const role = ROLE_LABEL[peerRole] ?? 'AnniGo';
  const name = peerName || role;
  const ringing = state === 'connecting' || state === 'ringing';

  return (
    <div className="cu-call">
      <div className="cu-call-top">
        <span className="cu-call-privacy">🔒 Free internet call · numbers are hidden</span>
        {orderId && orderId !== 'support' ? <Text variant="caption" color="rgba(255,255,255,.6)">Order #{orderId}</Text> : null}
      </div>
      <div className="cu-call-center">
        <div className={`cu-call-avatar${ringing ? ' ringing' : ''}`}>
          <Avatar name={name} size={112} color={colors.primaryMid} />
        </div>
        <Text variant="h2" color="#fff" align="center">{name}</Text>
        <Text variant="body" color={colors.accent} align="center">{role}</Text>
        <Text variant="h3" color={state === 'ended' ? '#FF9B9B' : 'rgba(255,255,255,.85)'} align="center" style={{ marginTop: 10 }} aria-live="polite">{statusText}</Text>
      </div>
      <div className="cu-call-ctrls">
        <CallButton icon={muted ? 'microphone-off' : 'microphone'} label={muted ? 'Unmute' : 'Mute'} active={muted} onPress={() => setMuted((m) => !m)} disabled={state === 'ended'} />
        <CallButton icon={speaker ? 'volume-high' : 'volume-medium'} label="Speaker" active={speaker} onPress={() => setSpeaker((s) => !s)} disabled={state === 'ended'} />
        <CallButton icon="dialpad" label="Keypad" disabled />
      </div>
      <button type="button" className="cu-call-end" onClick={endCall} disabled={state === 'ended'} aria-label="End call">
        <Icon name="phone-hangup" size={34} color="#fff" />
      </button>
      <Text variant="small" color="rgba(255,255,255,.55)" align="center">{state === 'ended' ? 'Call ended' : 'End call'}</Text>
    </div>
  );
}

function CallButton({ icon, label, active, disabled, onPress }) {
  return (
    <div className={`cu-call-ctrl${disabled ? ' off' : ''}`}>
      <button type="button" onClick={onPress} disabled={disabled} className={active ? 'on' : ''} aria-pressed={!!active} aria-label={label}>
        <Icon name={icon} size={26} />
      </button>
      <Text variant="caption" color="rgba(255,255,255,.8)">{label}</Text>
    </div>
  );
}
