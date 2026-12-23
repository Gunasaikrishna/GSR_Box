/**
 * Become a delivery partner (port of screens/delivery/RiderRegister + partner/RegisterWizard + RegisterSuccess):
 * same three steps, fields and checks, RegisterRiderAction. Public page (guests only).
 */
import { useState } from 'react';
import { useAppDispatch } from '../../core/store';
import { RegisterRiderAction } from '../../core/store/actions';
import { isValidPhone } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Button, Card, Chip, EmojiTile, Icon, InfoBanner, Input, Text } from '../ui/kit';
import Logo from '../ui/Logo';
import { colors } from '../ui/theme';
import './rider.css';

const AREAS = ['Madhapur', 'Kondapur', 'Hitech City', 'Gachibowli', 'Ameerpet', 'Kukatpally'];
const VEHICLES = [
  { key: 'Bike', emoji: '🏍️' },
  { key: 'Scooter', emoji: '🛵' },
  { key: 'EV', emoji: '⚡' },
  { key: 'Cycle', emoji: '🚲' },
];
const PERKS = [
  ['cash-multiple', 'Weekly payouts to bank / UPI'],
  ['clock-outline', 'Go online whenever you want'],
  ['shield-check-outline', 'Accident insurance cover'],
];

const FieldLabel = ({ children }) => <Text variant="caption" weight="medium" color={colors.textSecondary} className="ri-field-label">{children}</Text>;

/** page frame: logo, card, link back to sign in, legal line */
function Shell({ children }) {
  return (
    <div className="ri-reg">
      <header className="ri-reg-top">
        <a href="#/login" aria-label="AnniGo sign in"><Logo size={32} tagline={false} /></a>
        <a href="#/login" className="ag-link">Already a partner? Log in</a>
      </header>
      <main className="ri-reg-card">{children}</main>
      <p className="ri-reg-legal">AnniGo is owned and operated by GSR Technocraft LLP</p>
    </div>
  );
}

/** shared multi-step shell (progress bar, back / next) */
function RegisterWizard({ title, steps, onSubmit, submitting }) {
  const [i, setI] = useState(0);
  const [error, setError] = useState(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  const next = (e) => {
    e?.preventDefault();
    const err = step.validate();
    setError(err);
    if (err) return;
    if (last) onSubmit();
    else setI(i + 1);
  };
  const back = () => { setError(null); setI(i - 1); };

  return (
    <Shell>
      <div className="ri-reg-head">
        {i > 0 ? <button type="button" className="ag-header-back" onClick={back} aria-label="Back"><Icon name="arrow-left" size={22} /></button> : null}
        <div>
          <Text variant="h3" as="h1">{title}</Text>
          <Text variant="caption" color={colors.textSecondary}>Step {i + 1} of {steps.length}</Text>
        </div>
      </div>
      <div className="ri-progress">{steps.map((s, idx) => <span key={s.title} className={idx <= i ? 'on' : ''} />)}</div>
      <form onSubmit={next} noValidate>
        <Text variant="h2" as="h2">{step.title}</Text>
        <Text color={colors.textSecondary} className="ri-reg-sub">{step.subtitle}</Text>
        {step.render()}
        {error ? (
          <div className="ri-err" role="alert"><Icon name="alert-circle-outline" size={18} /><span>{error}</span></div>
        ) : null}
        <Button type="submit" title={last ? 'Submit for verification' : 'Continue'} iconRight={last ? 'check' : 'arrow-right'} size="lg" loading={submitting} className="ri-mt16" />
      </form>
    </Shell>
  );
}

function RegisterSuccess({ idLabel, id, password, onLogin }) {
  return (
    <Shell>
      <div className="ri-success">
        <EmojiTile emoji="🎉" size={110} rounded={55} bg={colors.accentLight} />
        <Text variant="h1" align="center" as="h1">Registration submitted!</Text>
        <Text color={colors.textSecondary} align="center">Our team will verify your documents within 24 hours. Save your login details:</Text>
        <div className="ri-id-card">
          <Text variant="caption" color={colors.textSecondary}>{idLabel}</Text>
          <Text variant="h1" color={colors.primary} style={{ userSelect: 'all' }}>{id}</Text>
          <Text variant="caption" color={colors.textSecondary}>Password: <b>{'•'.repeat(password.length)}</b></Text>
        </div>
        <InfoBanner text="Your account is under review. Once AnniGo approves it you can log in with this Rider ID and your password, go online and start receiving orders." />
        <Button title="Go to login" size="lg" onPress={onLogin} />
        <Text variant="caption" color={colors.muted} align="center">Need help? support@annigo.in</Text>
      </div>
    </Shell>
  );
}

export default function RiderRegister() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const [f, setF] = useState({
    name: '', phone: '', area: '', vehicle: 'Bike', vehicleNo: '', dl: '', aadhaar: '', upi: '', password: '', confirm: '',
  });
  const [done, setDone] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  if (done) {
    return <RegisterSuccess idLabel="Your Rider ID" id={done} password={f.password} onLogin={() => nav.replace('PartnerLogin', { role: 'rider' })} />;
  }

  const submit = () => {
    setSubmitting(true);
    dispatch(RegisterRiderAction({
      name: f.name.trim(), phone: f.phone, area: f.area, vehicle: f.vehicle, vehicleNo: f.vehicleNo, dl: f.dl,
      aadhaar: f.aadhaar, upi: f.upi, password: f.password,
    })).then((riderId) => {
      setSubmitting(false);
      if (riderId) setDone(riderId);
    });
  };

  return (
    <RegisterWizard
      title="Become a delivery partner"
      submitting={submitting}
      onSubmit={submit}
      steps={[
        {
          title: 'Personal details',
          subtitle: 'Earn up to ₹30,000/month with flexible hours.',
          validate: () =>
            f.name.trim().length < 3 ? 'Enter your full name'
            : !isValidPhone(f.phone) ? 'Enter a valid 10-digit mobile number'
            : !f.area ? 'Choose your preferred delivery area' : null,
          render: () => (
            <>
              <Card className="ri-perks">
                {PERKS.map(([i, t]) => (
                  <div key={t} className="ri-row"><Icon name={i} size={18} color={colors.primary} /><Text variant="caption">{t}</Text></div>
                ))}
              </Card>
              <Input label="Full name (as on Aadhaar)" icon="account-outline" value={f.name} onChangeText={set('name')} autoComplete="name" />
              <Input label="Mobile number" prefix="+91" keyboardType="number-pad" maxLength={10} value={f.phone} autoComplete="tel-national"
                onChangeText={(t) => set('phone')(t.replace(/\D/g, ''))} hint="Customers never see your number — calls are in-app" />
              <FieldLabel>Preferred area</FieldLabel>
              <div className="ri-chips-wrap">
                {AREAS.map((a) => <Chip key={a} label={a} active={f.area === a} onPress={() => set('area')(a)} />)}
              </div>
            </>
          ),
        },
        {
          title: 'Vehicle & licence',
          subtitle: 'We verify these documents before your first delivery.',
          validate: () =>
            f.vehicle !== 'Cycle' && f.vehicleNo.trim().length < 6 ? 'Enter your vehicle number'
            : f.vehicle !== 'Cycle' && f.dl.trim().length < 10 ? 'Enter a valid driving licence number' : null,
          render: () => (
            <>
              <FieldLabel>Vehicle type</FieldLabel>
              <div className="ri-chips-wrap">
                {VEHICLES.map((v) => <Chip key={v.key} label={v.key} emoji={v.emoji} active={f.vehicle === v.key} onPress={() => set('vehicle')(v.key)} />)}
              </div>
              {f.vehicle !== 'Cycle' ? (
                <>
                  <Input label="Vehicle number" icon="card-text-outline" placeholder="TS09 AB 1234" autoCapitalize="characters" value={f.vehicleNo} onChangeText={(t) => set('vehicleNo')(t.toUpperCase())} />
                  <Input label="Driving licence number" icon="card-account-details-outline" autoCapitalize="characters" value={f.dl} onChangeText={(t) => set('dl')(t.toUpperCase())} />
                </>
              ) : (
                <InfoBanner text="No licence needed for cycle deliveries. You'll get short-distance orders." />
              )}
            </>
          ),
        },
        {
          title: 'KYC, payouts & login',
          subtitle: 'Earnings are paid weekly to this UPI ID.',
          validate: () =>
            f.aadhaar.length !== 4 ? 'Enter the last 4 digits of Aadhaar'
            : !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.upi) ? 'Enter a valid UPI ID (e.g. name@okaxis)'
            : f.password.length < 6 ? 'Password must be at least 6 characters'
            : f.password !== f.confirm ? 'Passwords do not match' : null,
          render: () => (
            <>
              <Input label="Aadhaar (last 4 digits)" icon="fingerprint" keyboardType="number-pad" maxLength={4} value={f.aadhaar} onChangeText={(t) => set('aadhaar')(t.replace(/\D/g, ''))} />
              <Input label="UPI ID for payouts" icon="at" autoCapitalize="none" placeholder="yourname@okaxis" value={f.upi} onChangeText={set('upi')} />
              <Input label="Create password" icon="lock-outline" secureTextEntry secureToggle value={f.password} onChangeText={set('password')} autoComplete="new-password" />
              <Input label="Confirm password" icon="lock-check-outline" secureTextEntry secureToggle value={f.confirm} onChangeText={set('confirm')} autoComplete="new-password" />
            </>
          ),
        },
      ]}
    />
  );
}
