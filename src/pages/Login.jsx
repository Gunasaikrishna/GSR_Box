import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/api.js';
import { useAuth, HOME, ROLE_LABEL } from '../auth.jsx';
import Logo from '../components/Logo.jsx';

const DEMO = [
  { role: 'customer', icon: '🛒', title: 'Customer', login: '9876543210', password: 'user123', note: 'Shop, cart, checkout, my orders' },
  { role: 'vendor', icon: '🏪', title: 'Store partner', login: '9866123450', password: '1234', note: 'Sri Lakshmi Kirana · PIN 1234' },
  { role: 'rider', icon: '🛵', title: 'Delivery partner', login: '9000011111', password: 'rider123', note: 'Suresh Kumar · auto-assigned jobs' },
  { role: 'admin', icon: '🛡️', title: 'Admin', login: 'admin@annigo.in', password: 'admin123', note: 'Shops, riders, pricing, payouts' },
];

export default function Login() {
  const { session, login, registerCustomer } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login'); // login | customer | rider
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [areas, setAreas] = useState([]);
  const [c, setC] = useState({ name: '', phone: '', password: '', area: 'Benz Circle', address: '' });
  const [r, setR] = useState({ name: '', phone: '', password: '', vehicle: 'Bike', vehicleNo: '', licence: '', area: 'Benz Circle', upi: '' });
  useEffect(() => { api('/api/config').then((x) => setAreas(x.areas.filter((a) => a.active))); }, []);

  if (session) return <Navigate to={HOME[session.role]} replace />;

  const go = (s) => nav(HOME[s.role], { replace: true });
  async function submit(e) {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try {
      if (mode === 'login') go(await login(id.trim(), pw));
      else if (mode === 'customer') go(await registerCustomer(c));
      else {
        await api('/api/rider/register', { method: 'POST', body: r });
        setOk('Registration received! AnniGo will verify your licence and documents and approve you — usually within 24 hours. Then log in here with your mobile number and password.');
        setId(r.phone); setPw(''); setMode('login');
      }
    } catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  }
  const setCv = (k) => (e) => setC({ ...c, [k]: e.target.value });
  const setRv = (k) => (e) => setR({ ...r, [k]: e.target.value });

  return (
    <div className="login-page">
      <div className="login-art">
        <Logo size={64} light />
        <div>
          <h2>One login for everyone</h2>
          <p>Customers, partner shops, delivery partners and the AnniGo team all sign in here. We open the right screen for your account automatically.</p>
        </div>
        <div className="role-grid">
          {DEMO.map((d) => (
            <button type="button" key={d.role} className="role-card" onClick={() => { setMode('login'); setId(d.login); setPw(d.password); setErr(''); }}>
              <span aria-hidden="true">{d.icon}</span>
              <b>{d.title}</b>
              <small>{d.login}</small>
              <em>{d.note}</em>
            </button>
          ))}
        </div>
        <small className="art-note">Demo accounts — click one to fill the form.</small>
      </div>

      <form className="login-card" onSubmit={submit}>
        {mode === 'login' && (
          <>
            <h1>Sign in</h1>
            <p className="muted">Use your mobile number (admin: email) and password or shop PIN.</p>
            {ok && <div className="ok-box">{ok}</div>}
            <label className="fld">Mobile number or email<input value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" placeholder="10-digit mobile" /></label>
            <label className="fld">Password / PIN<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
          </>
        )}
        {mode === 'customer' && (
          <>
            <h1>Create customer account</h1>
            <p className="muted">Order groceries from shops near you. Takes 30 seconds.</p>
            <div className="form-grid">
              <label className="fld span2">Full name<input value={c.name} onChange={setCv('name')} autoComplete="name" /></label>
              <label className="fld">Mobile<input value={c.phone} onChange={setCv('phone')} inputMode="numeric" maxLength={10} /></label>
              <label className="fld">Password<input type="password" value={c.password} onChange={setCv('password')} placeholder="Min 6 characters" /></label>
              <label className="fld span2">Neighbourhood<select value={c.area} onChange={setCv('area')}>{areas.map((a) => <option key={a.id}>{a.name}</option>)}</select></label>
              <label className="fld span2">House no., street, landmark<input value={c.address} onChange={setCv('address')} placeholder="Flat 302, Sai Residency, near Ramesh Hospital" /></label>
            </div>
          </>
        )}
        {mode === 'rider' && (
          <>
            <h1>Become a delivery partner</h1>
            <p className="muted">AnniGo approves new partners after checking documents.</p>
            <div className="form-grid">
              <label className="fld span2">Full name<input value={r.name} onChange={setRv('name')} /></label>
              <label className="fld">Mobile<input value={r.phone} onChange={setRv('phone')} inputMode="numeric" maxLength={10} /></label>
              <label className="fld">Password<input type="password" value={r.password} onChange={setRv('password')} placeholder="Min 6 characters" /></label>
              <label className="fld">Vehicle<select value={r.vehicle} onChange={setRv('vehicle')}><option>Bike</option><option>EV scooter</option><option>Bicycle</option></select></label>
              <label className="fld">Vehicle number<input value={r.vehicleNo} onChange={setRv('vehicleNo')} placeholder="AP16 AB 1234" /></label>
              <label className="fld">Driving licence no.<input value={r.licence} onChange={setRv('licence')} placeholder={r.vehicle === 'Bicycle' ? 'Not needed' : 'AP16XXXXXXXXXXX'} /></label>
              <label className="fld">Home area<select value={r.area} onChange={setRv('area')}>{areas.map((a) => <option key={a.id}>{a.name}</option>)}</select></label>
              <label className="fld span2">UPI ID for payouts<input value={r.upi} onChange={setRv('upi')} placeholder="yourname@ybl" /></label>
            </div>
          </>
        )}

        <div className="err" role="alert">{err}</div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in →' : mode === 'customer' ? 'Create account & start shopping' : 'Submit registration'}
        </button>

        <div className="login-links">
          {mode !== 'login' && <button type="button" className="link" onClick={() => { setMode('login'); setErr(''); }}>← Back to sign in</button>}
          {mode !== 'customer' && <button type="button" className="link" onClick={() => { setMode('customer'); setErr(''); setOk(''); }}>New customer? Create account</button>}
          {mode !== 'rider' && <button type="button" className="link" onClick={() => { setMode('rider'); setErr(''); setOk(''); }}>Deliver with AnniGo — register</button>}
        </div>
        <p className="note">Shop owners: your shop is registered by the AnniGo team. Sign in with your shop’s mobile number and 4-digit PIN.</p>
        <p className="muted small center">Roles: {Object.values(ROLE_LABEL).join(' · ')}</p>
        <p className="legal-line">AnniGo is owned and operated by GSR Technocraft LLP</p>
      </form>
    </div>
  );
}
