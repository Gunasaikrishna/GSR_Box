/**
 * Deposit COD cash (port of screens/delivery/PayDues).
 *  - UPI: the server creates the remittance and returns the company UPI QR (base64 PNG) + upi:// link;
 *    the rider pays, then submits the 12-digit UTR; admin verifies, then cash in hand drops.
 *  - From earnings: the server cuts the amount from the wallet balance at once (wallet_deduction).
 * The app draws its QR on the phone and sends both calls together (DepositCodAction); the web shows the server's QR,
 * so it makes the two calls itself (./api.js), then refreshes with SyncDeliveryAction.
 */
import { useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '../../core/store';
import { SyncDeliveryAction } from '../../core/store/actions';
import { act } from '../../core/store/actions/helpers';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { confirmDialog } from '../ui/Dialogs';
import { Button, Card, Header, Icon, InfoBanner, Input, KV, Segmented, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { confirmRemit, remitCod } from './api';
import { useMyWallet } from './shared';

export default function PayDues() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const wallet = useMyWallet();
  const [method, setMethod] = useState('upi');
  const [amountText, setAmountText] = useState(String(Math.round(wallet.codHeld)));
  const [qr, setQr] = useState(null); // server response of POST /wallet/remit (upi_qr)
  const [utr, setUtr] = useState('');
  const [step, setStep] = useState('pay'); // pay | confirm | done
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // { amount, text }

  // fill in the cash in hand once the wallet has loaded, unless the rider already typed an amount
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current) setAmountText(String(Math.round(wallet.codHeld)));
  }, [wallet.codHeld]);

  const amount = Math.min(Math.max(0, parseInt(amountText.replace(/\D/g, ''), 10) || 0), Math.round(wallet.codHeld));

  const changeAmount = (t) => {
    touched.current = true;
    setAmountText(t.replace(/\D/g, ''));
    // a new amount needs a new QR
    setQr(null);
    setStep('pay');
  };

  const getQr = async () => {
    if (busy || amount <= 0) return;
    setBusy(true);
    const r = await act(() => remitCod(amount, 'upi_qr'), 'Could not create the QR');
    setBusy(false);
    if (r) setQr(r);
  };

  const confirmUtr = async () => {
    if (!/^\d{12}$/.test(utr)) return setError('Enter the 12-digit UPI reference (UTR) from your payment app');
    if (busy || !qr) return;
    setBusy(true);
    const ok = await act(() => confirmRemit(qr.remittance_id, utr), 'Could not record deposit');
    setBusy(false);
    if (!ok) return;
    dispatch(SyncDeliveryAction());
    setDone({ amount: qr.amount ?? amount, text: `UPI ref ${utr}`, note: 'AnniGo will verify the payment with the bank. Your cash in hand updates once it is verified.' });
    setStep('done');
  };

  const deduct = async () => {
    if (busy || amount <= 0) return;
    if (!(await confirmDialog('Adjust from earnings?', `${formatINR(amount)} will be cut from your wallet earnings and your cash in hand reduces by the same amount.`, { ok: `Adjust ${formatINR(amount)}` }))) return;
    setBusy(true);
    const r = await act(() => remitCod(amount, 'wallet_deduction'), 'Could not adjust');
    setBusy(false);
    if (!r) return;
    dispatch(SyncDeliveryAction());
    setDone({ amount: r.amount ?? amount, text: 'Adjusted from your earnings', note: 'Your cash in hand and wallet balance are updated.' });
    setStep('done');
  };

  if (step === 'done' && done) {
    return (
      <div className="ri-done">
        <span className="ri-done-icon"><Icon name="check-bold" size={52} /></span>
        <Text variant="h2" color="#fff" align="center">Deposit recorded</Text>
        <Text variant="body" color="rgba(255,255,255,.8)" align="center">{formatINR(done.amount)} · {done.text}</Text>
        <Text variant="caption" color="rgba(255,255,255,.7)" align="center">{done.note}</Text>
        <Button title="Done" variant="accent" size="lg" onPress={() => nav.navigate('RiderWallet')} />
      </div>
    );
  }

  return (
    <div className="ri-page ri-narrow">
      <Header title="Deposit COD cash" subtitle="Pay AnniGo via UPI" onBack={() => nav.goBack()} />

      {wallet.codHeld <= 0 ? (
        <InfoBanner icon="check-circle-outline" color={colors.success} bg={colors.successLight} text="You have no COD cash to deposit. Great job!" />
      ) : (
        <div className="ri-two">
          <div className="stack">
            <Card>
              <Text variant="caption" color={colors.textSecondary}>Cash in hand</Text>
              <Text variant="h2" color={colors.accentDark}>{formatINR(wallet.codHeld)}</Text>
              <Input label="Amount to deposit" prefix="₹" keyboardType="number-pad" value={amountText} onChangeText={changeAmount}
                hint="You can deposit part of the amount now" containerStyle={{ marginTop: 12 }} />
            </Card>
            <Segmented value={method} onChange={(m) => { setMethod(m); setStep('pay'); setError(''); }}
              options={[{ key: 'upi', label: 'UPI QR', icon: 'qrcode-scan' }, { key: 'wallet', label: 'From earnings', icon: 'wallet-outline' }]} />
            {method === 'wallet' ? (
              <Card>
                <Text variant="title">Adjust from your earnings</Text>
                <KV k="Earnings in wallet" v={formatINR(wallet.earnings)} style={{ marginTop: 8 }} />
                <KV k="Cash in hand" v={formatINR(wallet.codHeld)} />
                <Text variant="small" color={colors.muted} className="ri-mt8">No UPI payment needed: the amount is settled against your next payout.</Text>
                <Button title={`Adjust ${formatINR(amount)}`} icon="swap-horizontal" onPress={deduct} loading={busy} disabled={amount <= 0} className="ri-mt12" />
              </Card>
            ) : null}
          </div>

          {method === 'upi' ? (
            <div className="stack">
              <Card className="ri-qr-card">
                <Text variant="title" align="center">Scan &amp; pay {formatINR(qr?.amount ?? amount)}</Text>
                <Text variant="caption" color={colors.textSecondary} align="center">Any UPI app{qr?.upi_id ? ` · ${qr.upi_id}` : ''}</Text>
                <div className="ri-qr">
                  {qr?.qr_code_base64 ? <img src={qr.qr_code_base64} alt={`UPI QR to pay ${formatINR(qr.amount)} to AnniGo`} />
                    : qr ? <Text variant="caption" color={colors.muted} align="center">QR image not available. Use the UPI link below.</Text>
                    : <Text variant="caption" color={colors.muted} align="center">{amount > 0 ? 'Get the AnniGo QR for this amount' : 'Enter an amount'}</Text>}
                </div>
                {qr ? (
                  <>
                    <Text variant="small" color={colors.muted} align="center">{qr.payee_name}{qr.reference ? ` · Ref ${qr.reference}` : ''}</Text>
                    <a className="ag-btn ag-btn-light ag-btn-md ag-btn-full ri-mt12" href={qr.upi_link}>
                      <Icon name="cellphone-arrow-down" size={19} /><span>Pay with UPI app</span>
                    </a>
                    <Text variant="small" color={colors.muted} align="center" className="ri-mt8 ri-break">{qr.upi_link}</Text>
                  </>
                ) : (
                  <Button title="Show payment QR" icon="qrcode" onPress={getQr} loading={busy} disabled={amount <= 0} className="ri-mt12" />
                )}
              </Card>

              {qr && step === 'pay' ? <Button title="I have paid" icon="check" size="lg" onPress={() => setStep('confirm')} /> : null}
              {qr && step === 'confirm' ? (
                <Card>
                  <Input label="UPI reference / UTR" placeholder="12-digit number from your payment app" keyboardType="number-pad" maxLength={12}
                    icon="pound" value={utr} onChangeText={(t) => { setUtr(t.replace(/\D/g, '')); setError(''); }} error={error} autoFocus />
                  <Text variant="small" color={colors.muted}>AnniGo matches this with the bank statement before closing the deposit.</Text>
                  <div className="ri-btn-row">
                    <Button title="Back" variant="outline" onPress={() => setStep('pay')} className="ri-grow" />
                    <Button title={`Confirm ${formatINR(qr.amount ?? amount)}`} icon="check-decagram" onPress={confirmUtr} loading={busy} className="ri-grow2" />
                  </div>
                </Card>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
