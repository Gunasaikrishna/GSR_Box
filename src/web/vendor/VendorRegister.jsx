/**
 * "Register your store" (port of VendorRegister.tsx + partner/RegisterWizard.tsx + RegisterSuccess.tsx):
 * 3 steps (business, owner & documents, bank & login) with the same checks, then RegisterVendorAction.
 * The new store waits for admin approval; the success screen shows the new Vendor ID.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../../core/hooks/useCategories';
import { useAppDispatch } from '../../core/store';
import { RegisterVendorAction } from '../../core/store/actions';
import { isValidPhone } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Button, Chip, EmojiTile, Icon, InfoBanner, Input, Text } from '../ui/kit';
import Logo from '../ui/Logo';
import { colors } from '../ui/theme';
import './vendor.css';

const AREAS = ['Madhapur', 'Kondapur', 'Hitech City', 'Gachibowli', 'Ameerpet', 'Kukatpally', 'Banjara Hills', 'Jubilee Hills'];
const CAT_EMOJI = { food: '🍽️', grocery: '🛒', fashion: '🛍️' };
const CAT_BG = { food: '#FDE8D7', grocery: '#DFF3E6', fashion: '#FBE4EF' };

export default function VendorRegister() {
  const { meta: CATEGORY_META, list: CATEGORY_LIST } = useCategories();
  const nav = useNav();
  const dispatch = useAppDispatch();
  const [f, setF] = useState({
    business: '', category: 'food', area: '', address: '', owner: '', phone: '',
    gstin: '', fssai: '', pan: '', account: '', ifsc: '', password: '', confirm: '',
  });
  const [done, setDone] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  if (done) {
    return <RegisterSuccess idLabel="Your Vendor ID" id={done} password={f.password} onLogin={() => nav.replace('PartnerLogin', { role: 'vendor' })} />;
  }

  const submit = () => {
    setSubmitting(true);
    dispatch(RegisterVendorAction({
      business: f.business.trim(), category: f.category, area: f.area, address: f.address.trim(),
      owner: f.owner.trim(), phone: f.phone, gstin: f.gstin, fssai: f.fssai, pan: f.pan, account: f.account,
      ifsc: f.ifsc, password: f.password, emoji: CAT_EMOJI[f.category], color: CAT_BG[f.category],
    })).then((vendorId) => {
      setSubmitting(false);
      if (vendorId) setDone(vendorId);
    });
  };

  return (
    <RegisterWizard
      title="Register your store"
      submitting={submitting}
      onSubmit={submit}
      steps={[
        {
          title: 'Business details',
          subtitle: 'Tell customers who you are and where to find you.',
          validate: () =>
            f.business.trim().length < 3 ? 'Enter your business name'
              : !f.area ? 'Select your area'
                : f.address.trim().length < 8 ? 'Enter the full store address' : null,
          render: () => (
            <>
              <Input label="Store / restaurant name" icon="storefront-outline" placeholder="e.g. Spice Route Biryani" value={f.business} onChangeText={set('business')} autoFocus />
              <FieldLabel>What do you sell?</FieldLabel>
              <div className="ve-chips ve-mb16">
                {CATEGORY_LIST.map(({ key: c }) => (
                  <Chip key={c} label={CATEGORY_META[c].label} emoji={CATEGORY_META[c].emoji} active={f.category === c} onPress={() => set('category')(c)} />
                ))}
              </div>
              <FieldLabel>Area</FieldLabel>
              <div className="ve-chips ve-mb16">
                {AREAS.map((a) => <Chip key={a} label={a} active={f.area === a} onPress={() => set('area')(a)} />)}
              </div>
              <Input label="Full address" icon="map-marker-outline" placeholder="Shop no, street, landmark" value={f.address} onChangeText={set('address')} multiline />
            </>
          ),
        },
        {
          title: 'Owner & documents',
          subtitle: 'Needed for verification and tax invoices.',
          validate: () =>
            f.owner.trim().length < 3 ? 'Enter owner name'
              : !isValidPhone(f.phone) ? 'Enter a valid 10-digit mobile number'
                : f.category === 'food' && f.fssai.length !== 14 ? 'FSSAI licence must be 14 digits'
                  : f.pan.length !== 10 ? 'PAN must be 10 characters' : null,
          render: () => (
            <>
              <div className="ve-two">
                <Input label="Owner name" icon="account-outline" value={f.owner} onChangeText={set('owner')} autoFocus />
                <Input label="Mobile number" prefix="+91" keyboardType="number-pad" maxLength={10} value={f.phone} onChangeText={(t) => set('phone')(t.replace(/\D/g, ''))} hint="Kept private — customers and riders never see it" />
              </div>
              <div className="ve-two">
                <Input label="PAN" icon="card-account-details-outline" autoCapitalize="characters" maxLength={10} value={f.pan} onChangeText={(t) => set('pan')(t.toUpperCase())} />
                <Input label="GSTIN (optional)" icon="file-document-outline" autoCapitalize="characters" maxLength={15} value={f.gstin} onChangeText={(t) => set('gstin')(t.toUpperCase())} />
              </div>
              {f.category === 'food' ? (
                <Input label="FSSAI licence number" icon="food-outline" keyboardType="number-pad" maxLength={14} value={f.fssai} onChangeText={(t) => set('fssai')(t.replace(/\D/g, ''))} />
              ) : null}
              <InfoBanner text="Document photo uploads (licence, shop photo) will be enabled with the backend." />
            </>
          ),
        },
        {
          title: 'Bank & login',
          subtitle: 'Weekly payouts go to this account.',
          validate: () =>
            f.account.length < 9 ? 'Enter a valid account number'
              : !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc) ? 'Enter a valid IFSC (e.g. HDFC0001234)'
                : f.password.length < 6 ? 'Password must be at least 6 characters'
                  : f.password !== f.confirm ? 'Passwords do not match' : null,
          render: () => (
            <>
              <div className="ve-two">
                <Input label="Bank account number" icon="bank-outline" keyboardType="number-pad" maxLength={18} value={f.account} onChangeText={(t) => set('account')(t.replace(/\D/g, ''))} autoFocus />
                <Input label="IFSC code" icon="bank-transfer" autoCapitalize="characters" maxLength={11} value={f.ifsc} onChangeText={(t) => set('ifsc')(t.toUpperCase())} />
              </div>
              <div className="ve-two">
                <Input label="Create password" icon="lock-outline" secureTextEntry secureToggle value={f.password} onChangeText={set('password')} autoComplete="new-password" />
                <Input label="Confirm password" icon="lock-check-outline" secureTextEntry secureToggle value={f.confirm} onChangeText={set('confirm')} autoComplete="new-password" />
              </div>
            </>
          ),
        },
      ]}
    />
  );
}

const FieldLabel = ({ children }) => (
  <Text variant="caption" weight="semibold" color={colors.textSecondary} className="ve-label">{children}</Text>
);

/** page frame for the public registration pages: logo, centred card, link back to sign in */
function RegPage({ children }) {
  return (
    <div className="ve-reg">
      <header className="ve-reg-top">
        <Link to="/login" aria-label="AnniGo home"><Logo size={36} tagline={false} /></Link>
        <Link to="/login?role=vendor" className="ve-reg-link"><span>Already a partner? </span><b>Log in</b></Link>
      </header>
      <main className="ve-reg-main">{children}</main>
      <footer className="ve-reg-foot">AnniGo is owned and operated by GSR Technocraft LLP</footer>
    </div>
  );
}

/** multi-step form (progress bar, back / continue), like RegisterWizard in the app */
function RegisterWizard({ title, steps, onSubmit, submitting }) {
  const [i, setI] = useState(0);
  const [error, setError] = useState(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  const next = (e) => {
    e.preventDefault();
    const err = step.validate();
    setError(err);
    if (err) return;
    if (last) onSubmit();
    else setI(i + 1);
  };
  const back = () => { setError(null); setI(i - 1); };

  return (
    <RegPage>
      <form className="ve-reg-card" onSubmit={next} noValidate>
        <div className="ve-reg-head">
          {i > 0 ? (
            <button type="button" className="ve-reg-back" onClick={back} aria-label="Previous step"><Icon name="arrow-left" size={22} /></button>
          ) : null}
          <div>
            <Text variant="caption" weight="semibold" color={colors.accentDark}>{title.toUpperCase()}</Text>
            <Text variant="small" color={colors.muted}>Step {i + 1} of {steps.length}</Text>
          </div>
        </div>
        <div className="ve-progress" aria-hidden="true">
          {steps.map((s, idx) => <span key={s.title} className={idx <= i ? 'on' : ''} />)}
        </div>
        <Text variant="h2" as="h1">{step.title}</Text>
        <Text color={colors.textSecondary} className="ve-reg-sub">{step.subtitle}</Text>
        {step.render()}
        {error ? (
          <div className="ve-reg-err" role="alert">
            <Icon name="alert-circle-outline" size={18} />
            <Text variant="caption">{error}</Text>
          </div>
        ) : null}
        <Button type="submit" title={last ? 'Submit for verification' : 'Continue'} iconRight={last ? 'check' : 'arrow-right'} size="lg" loading={submitting} style={{ marginTop: 20 }} />
      </form>
    </RegPage>
  );
}

/** shown after a successful registration: the new ID + what happens next */
function RegisterSuccess({ idLabel, id, password, onLogin }) {
  return (
    <RegPage>
      <div className="ve-reg-card ve-reg-done">
        <EmojiTile emoji="🎉" size={110} rounded={55} bg={colors.accentLight} style={{ alignSelf: 'center' }} />
        <Text variant="h1" align="center" as="h1">Registration submitted!</Text>
        <Text color={colors.textSecondary} align="center">Our team will verify your documents within 24 hours. Save your login details:</Text>
        <div className="ve-reg-id">
          <Text variant="caption" color={colors.textSecondary}>{idLabel}</Text>
          <Text variant="h1" color={colors.primary}>{id}</Text>
          <Text variant="caption" color={colors.textSecondary}>Password: <b>{'•'.repeat(password.length)}</b></Text>
        </div>
        <InfoBanner text="Your store goes live once AnniGo approves it. You can log in with this Vendor ID after approval." />
        <Button title="Go to login" size="lg" onPress={onLogin} style={{ marginTop: 24 }} />
        <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 16 }}>
          Need help? <a href="mailto:support@annigo.in">support@annigo.in</a>
        </Text>
      </div>
    </RegPage>
  );
}
