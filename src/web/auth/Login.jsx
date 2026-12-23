/**
 * One sign-in page for every role (same backend calls as the mobile apps):
 *   Customer          mobile number -> 4-digit OTP (POST /auth/customer/send-otp, /verify-otp) -> name on first login
 *   Store partner     Vendor ID or phone + password (POST /auth/vendor/login)
 *   Delivery partner  Rider ID or phone + password (POST /auth/delivery/login)
 *   Admin             username/email + password (POST /auth/admin/login)
 * After login App.jsx sends each role to its own screens.
 */
import { useEffect, useRef, useState } from 'react';
import { Alert } from '../shims/react-native';
import { DEMO } from '../../core/constants/AppData';
import { useAppDispatch } from '../../core/store';
import { CompleteSignupAction, PartnerLoginAction, SendOtpAction, SignOutAction, VerifyOtpAction } from '../../core/store/actions';
import { STATIC_DATA } from '../../core/constants/Config';
import { isValidPhone } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Button, Icon, InfoBanner, Input, Text } from '../ui/kit';
import Logo from '../ui/Logo';
import { colors } from '../ui/theme';
import './auth.css';

const TABS = [
  { key: 'customer', label: 'Customer', icon: 'cart-outline' },
  { key: 'vendor', label: 'Store partner', icon: 'storefront-outline' },
  { key: 'rider', label: 'Delivery partner', icon: 'moped-outline' },
  { key: 'admin', label: 'Admin', icon: 'shield-account-outline' },
];

const META = {
  vendor: { title: 'Store partner login', sub: 'Manage orders, menu and earnings', idLabel: 'Vendor ID or phone', idPh: 'e.g. VEN1001', register: 'VendorRegister', registerLabel: 'Register your store' },
  rider: { title: 'Delivery partner login', sub: 'Go online, accept orders, get paid weekly', idLabel: 'Rider ID or phone', idPh: 'e.g. RID2001', register: 'RiderRegister', registerLabel: 'Become a delivery partner' },
  admin: { title: 'Admin login', sub: 'AnniGo business console', idLabel: 'Username or email', idPh: 'admin' },
};

const DEMO_CARDS = [
  { role: 'customer', icon: '🛒', title: 'Customer', id: '9876543210', pw: `OTP ${DEMO.otp}`, note: 'Any 10-digit mobile works' },
  { role: 'vendor', icon: '🏪', title: 'Store partner', id: 'VEN1002', pw: DEMO.vendorPassword, note: 'FreshMart (grocery)' },
  { role: 'rider', icon: '🛵', title: 'Delivery partner', id: DEMO.riderId, pw: DEMO.riderPassword, note: 'Online riders get offers' },
  { role: 'admin', icon: '🛡️', title: 'Admin', id: DEMO.admin.username, pw: DEMO.admin.password, note: 'Business console' },
];

export default function Login() {
  const params = useRouteParams();
  const [role, setRole] = useState(['customer', 'vendor', 'rider', 'admin'].includes(params.role) ? params.role : 'customer');
  const [prefill, setPrefill] = useState(null);

  const pickDemo = (d) => {
    setRole(d.role);
    setPrefill({ role: d.role, id: d.id, pw: d.role === 'customer' ? '' : d.pw, at: Date.now() });
  };

  return (
    <div className="auth-page">
      <aside className="auth-art">
        <Logo size={60} light />
        <div>
          {STATIC_DATA ? (
            <>
              <h2>Everything you need, delivered</h2>
              <p>Food, groceries and fashion from stores near you. Sign in with any 10-digit mobile number: we fill in the code for you.</p>
            </>
          ) : (
            <>
              <h2>One login for everyone</h2>
              <p>Customers, store partners, delivery partners and the AnniGo team all sign in here. We open the right screen for your account automatically.</p>
            </>
          )}
        </div>
        {import.meta.env.DEV && !STATIC_DATA ? (
          <div>
            <div className="auth-demo">
              {DEMO_CARDS.map((d) => (
                <button type="button" key={d.role} className="auth-demo-card" onClick={() => pickDemo(d)}>
                  <span aria-hidden="true">{d.icon}</span>
                  <b>{d.title}</b>
                  <code>{d.id}</code>
                  <small>{d.pw} · {d.note}</small>
                </button>
              ))}
            </div>
            <p className="auth-demo-hint">Demo accounts from the AnniGo backend: click one to fill the form.</p>
          </div>
        ) : <span />}
      </aside>

      <main className="auth-main">
        <div className="auth-box">
          {/* static data mode: customer sign-in only (partner logins need the real backend) */}
          {STATIC_DATA ? null : (
          <div className="auth-tabs" role="tablist" aria-label="I am a">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={role === t.key} className={role === t.key ? 'on' : ''} onClick={() => setRole(t.key)}>
                <Icon name={t.icon} size={18} /> <span>{t.label}</span>
              </button>
            ))}
          </div>
          )}
          {role === 'customer' || STATIC_DATA
            ? <CustomerLogin key={`c-${prefill?.at ?? 0}`} initialPhone={prefill?.role === 'customer' ? prefill.id : ''} />
            : <PartnerLogin key={`${role}-${prefill?.at ?? 0}`} role={role} initial={prefill?.role === role ? prefill : null} />}
          <p className="legal-line">AnniGo is owned and operated by GSR Technocraft LLP</p>
        </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------- customer: phone -> OTP -> name
function CustomerLogin({ initialPhone = '' }) {
  const dispatch = useAppDispatch();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState(initialPhone);
  const [devOtp, setDevOtp] = useState();
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const session = useRef(null);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const t = setTimeout(() => setTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const sendOtp = (e) => {
    e?.preventDefault();
    setError('');
    if (!isValidPhone(phone)) return setError('Enter a valid 10-digit mobile number');
    setLoading(true);
    dispatch(SendOtpAction(phone)).then((r) => {
      setLoading(false);
      if (r) {
        setDevOtp(r.devOtp);
        setOtp('');
        setTimer(30);
        setStep('otp');
        // static data mode: fill in the code like an SMS autofill, then verify it
        if (STATIC_DATA && r.devOtp) setTimeout(() => { setOtp(r.devOtp); verify(r.devOtp); }, 700);
      }
    });
  };

  const verify = (code = otp) => {
    if (code.length !== 4 || loading) return;
    setLoading(true);
    dispatch(VerifyOtpAction(phone, code)).then((r) => {
      setLoading(false);
      if (!r) {
        setOtp('');
        setError('Incorrect or expired code, please try again');
        return;
      }
      if (r.status === 'new') {
        session.current = r.session;
        setStep('name');
      }
    });
  };

  const finish = (e) => {
    e?.preventDefault();
    if (loading || !session.current) return;
    setLoading(true);
    dispatch(CompleteSignupAction(session.current, name.trim() || 'AnniGo Customer'));
  };

  if (step === 'name') {
    return (
      <form onSubmit={finish} className="auth-form">
        <Text variant="h1" as="h1">👋 Welcome to AnniGo!</Text>
        <Text color={colors.textSecondary} className="auth-sub">What should we call you?</Text>
        <Input icon="account-outline" label="Your name" placeholder="Your name" value={name} onChangeText={setName} autoFocus maxLength={40} />
        <Button type="submit" title="Let's go" iconRight="arrow-right" size="lg" disabled={name.trim().length < 2} loading={loading} />
      </form>
    );
  }

  if (step === 'otp') {
    return (
      <form onSubmit={(e) => { e.preventDefault(); verify(); }} className="auth-form">
        <button type="button" className="ag-link auth-back" onClick={() => setStep('phone')}><Icon name="arrow-left" size={16} /> Change number</button>
        <Text variant="h1" as="h1">Verify your number</Text>
        <Text color={colors.textSecondary} className="auth-sub">Code sent to <b>+91 {phone}</b></Text>
        <label className="auth-otp">
          <span className="sr-only">4-digit code</span>
          <input
            value={otp}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 4);
              setOtp(v);
              setError('');
              if (v.length === 4) verify(v);
            }}
            inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={4} aria-invalid={!!error}
          />
          {Array.from({ length: 4 }).map((_, i) => <span key={i} className={`auth-otp-box ${i === otp.length ? 'active' : ''} ${otp[i] ? 'filled' : ''} ${error ? 'err' : ''}`}>{otp[i] ?? ''}</span>)}
        </label>
        {error ? <Text variant="caption" color={colors.danger}>{error}</Text> : null}
        {devOtp ? <InfoBanner icon="key-outline" text={`Test mode: your OTP is ${devOtp}`} color={colors.primary} bg={colors.primaryLight} style={{ marginTop: 12 }} /> : null}
        <div className="auth-resend">
          {timer > 0 ? <Text variant="caption" color={colors.textSecondary}>Resend code in {timer}s</Text>
            : <button type="button" className="ag-link" onClick={() => sendOtp()}>Resend code</button>}
        </div>
        <Button type="submit" title="Verify" size="lg" loading={loading} disabled={otp.length !== 4} />
      </form>
    );
  }

  return (
    <form onSubmit={sendOtp} className="auth-form">
      <Text variant="h1" as="h1">Sign in</Text>
      <Text color={colors.textSecondary} className="auth-sub">Enter your mobile number. We will send a 4-digit code. New here? Your account is created automatically.</Text>
      <Input label="Mobile number" prefix="+91" placeholder="98765 43210" value={phone} onChangeText={(t) => { setPhone(t.replace(/\D/g, '').slice(0, 10)); setError(''); }}
        keyboardType="phone-pad" maxLength={10} autoFocus error={error} autoComplete="tel-national" />
      <Button type="submit" title="Get OTP" size="lg" loading={loading} disabled={phone.length !== 10} />
    </form>
  );
}

// ---------------------------------------------------------------- vendor / rider / admin
function PartnerLogin({ role, initial }) {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const m = META[role];
  const [id, setId] = useState(initial?.id ?? '');
  const [password, setPassword] = useState(initial?.pw ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = (e) => {
    e.preventDefault();
    setError('');
    if (!id.trim() || !password) return setError('Enter your ID and password');
    setLoading(true);
    dispatch(PartnerLoginAction(role, id, password)).then((status) => {
      setLoading(false);
      if (status === 'pending') {
        // registered but not approved yet: show the message, stay on the login page
        dispatch(SignOutAction());
        Alert.alert(
          role === 'vendor' ? 'Under review' : 'Verification pending',
          role === 'vendor'
            ? 'Your store is being verified by AnniGo. You can log in once it is approved (usually within 24 hours).'
            : 'Your documents are being verified. We will notify you once you are approved.',
        );
      }
    });
  };

  return (
    <form onSubmit={login} className="auth-form">
      <Text variant="h1" as="h1">{m.title}</Text>
      <Text color={colors.textSecondary} className="auth-sub">{m.sub}</Text>
      <Input label={m.idLabel} icon="account-outline" placeholder={m.idPh} value={id} onChangeText={setId} autoCapitalize={role === 'admin' ? 'none' : 'characters'} autoComplete="username" />
      <Input label="Password" icon="lock-outline" placeholder="••••••" value={password} onChangeText={setPassword} secureTextEntry secureToggle autoComplete="current-password" error={error} />
      <Button type="submit" title="Login" size="lg" loading={loading} disabled={!id.trim() || !password} />
      {m.register ? (
        <p className="auth-register">New partner? <button type="button" className="ag-link" onClick={() => nav.navigate(m.register)}>{m.registerLabel}</button></p>
      ) : null}
    </form>
  );
}
