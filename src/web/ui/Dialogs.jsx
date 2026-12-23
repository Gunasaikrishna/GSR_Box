/**
 * Shows the shared code's Alert.alert(...) calls (src/core/store/actions/helpers.ts etc.) as web dialogs,
 * and small toasts:  import { toast } from '../ui/Dialogs';  toast('Saved')
 */
import { useEffect, useState } from 'react';
import { Alert } from '../shims/react-native';
import { Button, Icon, Sheet, Text } from './kit';
import { colors } from './theme';

let pushToast = null;
export function toast(text, icon = 'check-circle-outline') {
  if (pushToast) pushToast({ text, icon });
}

/** promise-based confirm using the same dialog */
export function confirmDialog(title, message, { ok = 'OK', cancel = 'Cancel', destructive = false } = {}) {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancel, style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]);
  });
}

export default function Dialogs() {
  const [queue, setQueue] = useState([]);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    Alert._setListener((req) => setQueue((q) => [...q, req]));
    pushToast = (t) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((list) => [...list, { ...t, id }]);
      setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 3500);
    };
    return () => {
      Alert._setListener(null);
      pushToast = null;
    };
  }, []);

  const cur = queue[0];
  const close = (btn) => {
    setQueue((q) => q.slice(1));
    btn?.onPress?.();
  };
  const buttons = cur?.buttons?.length ? cur.buttons : [{ text: 'OK' }];
  const cancelBtn = buttons.find((b) => b.style === 'cancel');

  return (
    <>
      {/* .ag-dialogs lifts alerts above any open screen sheet, so a confirm opened from a sheet is on top */}
      <div className="ag-dialogs">
      <Sheet visible={!!cur} onClose={() => close(cancelBtn)}>
        {cur ? (
          <div className="ag-dialog" role="alertdialog" aria-label={cur.title}>
            <Text variant="h3" as="h2">{cur.title}</Text>
            {cur.message ? <Text variant="body" color={colors.textSecondary} style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{cur.message}</Text> : null}
            <div className="ag-dialog-btns">
              {buttons.map((b, i) => (
                <Button key={i} full={false} size="sm" title={b.text ?? 'OK'}
                  variant={b.style === 'cancel' ? 'light' : b.style === 'destructive' ? 'danger' : 'primary'}
                  onPress={() => close(b)} />
              ))}
            </div>
          </div>
        ) : null}
      </Sheet>
      </div>
      <div className="ag-toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="ag-toast"><Icon name={t.icon} size={18} /><span>{t.text}</span></div>)}
      </div>
    </>
  );
}
