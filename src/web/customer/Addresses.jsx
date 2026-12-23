/**
 * Delivery addresses (app: src/screens/customer/Addresses.tsx): choose the delivery address, add a new one.
 * The area field suggests the app's known localities (their map position is used for nearby stores and fees).
 */
import { useState } from 'react';
import { AREA_COORDS } from '../../core/services/location';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SaveAddressAction } from '../../core/store/actions';
import { selectAddress } from '../../core/store/slices/authSlice';
import { useNav } from '../nav';
import { Button, Chip, EmptyState, Header, Icon, Input, Sheet, Text } from '../ui/kit';
import { colors } from '../ui/theme';

const LABELS = [
  { key: 'Home', icon: 'home-outline' },
  { key: 'Work', icon: 'briefcase-outline' },
  { key: 'Other', icon: 'map-marker-outline' },
];
const ICON = { Home: 'home', Work: 'briefcase' };
const AREAS = Object.keys(AREA_COORDS);
const EMPTY = { label: 'Home', line: '', area: '', city: 'Hyderabad', pincode: '' };
const EMPTY_LIST = [];

export default function Addresses() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const addresses = useAppSelector((s) => s.auth.user?.addresses ?? EMPTY_LIST);
  const selectedId = useAppSelector((s) => s.auth.selectedAddressId ?? s.auth.user?.addresses?.[0]?.id);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    const e = {};
    if (form.line.trim().length < 5) e.line = 'Enter house / flat no. and street';
    if (form.area.trim().length < 3) e.area = 'Enter area / locality';
    if (form.city.trim().length < 2) e.city = 'Enter city';
    if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
    setErrors(e);
    if (Object.keys(e).length || saving) return;
    setSaving(true);
    dispatch(SaveAddressAction({ label: form.label, line: form.line.trim(), area: form.area.trim(), city: form.city.trim(), pincode: form.pincode })).then((ok) => {
      setSaving(false);
      if (!ok) return;
      setAdding(false);
      setForm(EMPTY);
    });
  };

  const choose = (id) => {
    dispatch(selectAddress(id));
    nav.goBack();
  };

  return (
    <div className="cu-wrap cu-page cu-narrow">
      <Header title="Delivery address" subtitle="Choose where we should deliver" onBack={nav.goBack} />
      <button type="button" className="cu-addnew" onClick={() => setAdding(true)}>
        <Icon name="plus" size={22} /> Add new address
      </button>
      {addresses.length ? (
        <div className="cu-addr-grid">
          {addresses.map((a) => {
            const active = a.id === selectedId;
            return (
              <button key={a.id} type="button" className={`cu-addr-item card${active ? ' on' : ''}`} onClick={() => choose(a.id)}>
                <span className="cu-addr-ico"><Icon name={ICON[a.label] ?? 'map-marker'} size={20} /></span>
                <span className="cu-grow">
                  <Text variant="title">{a.label}</Text>
                  <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{a.line}, {a.area}, {a.city} - {a.pincode}</Text>
                </span>
                <Icon name={active ? 'check-circle' : 'circle-outline'} size={24} color={active ? colors.primary : colors.border} />
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState emoji="📍" title="No saved addresses" message="Add your first delivery address." />
      )}

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add address">
        <div className="cu-chip-row" style={{ marginBottom: 14 }}>
          {LABELS.map((l) => <Chip key={l.key} label={l.key} icon={l.icon} active={form.label === l.key} onPress={() => set('label')(l.key)} />)}
        </div>
        <Input label="House / Flat / Street" icon="home-city-outline" value={form.line} onChangeText={set('line')} error={errors.line} />
        <Input label="Area / Locality" icon="map-marker-outline" value={form.area} onChangeText={set('area')} error={errors.area} />
        {/* area picker: the localities the app knows */}
        <div className="cu-chip-row wrap cu-areas" aria-label="Choose an area">
          {AREAS.map((a) => (
            <button key={a} type="button" className={form.area === a ? 'on' : ''} onClick={() => set('area')(a)}>{a}</button>
          ))}
        </div>
        <div className="cu-form-two">
          <Input label="City" value={form.city} onChangeText={set('city')} error={errors.city} />
          <Input label="Pincode" value={form.pincode} onChangeText={(t) => set('pincode')(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" error={errors.pincode} />
        </div>
        <Button title="Save address" icon="content-save-outline" onPress={save} loading={saving} />
      </Sheet>
    </div>
  );
}
