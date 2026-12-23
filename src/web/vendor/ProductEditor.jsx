/**
 * Add / edit an item (port of ProductEditor.tsx). The customer price comes from the server
 * (GET /vendor/price-preview via PricePreviewAction); nothing is priced on the web side.
 */
import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { DeleteProductAction, PricePreviewAction, SaveProductAction } from '../../core/store/actions';
import { selectProductsByStore } from '../../core/store/selectors';
import { formatINR } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Alert } from '../shims/react-native';
import { Button, Card, Chip, Header, Icon, Input, Text, Toggle } from '../ui/kit';
import { colors } from '../ui/theme';
import { useVendorStore } from './shared';

const EMOJIS = {
  food: ['🍛', '🍗', '🍖', '🥗', '🧀', '🍤', '🐟', '🍮', '🍋', '🥞', '🍕', '🍔', '🍟', '🥤', '🍜', '🍝', '🥟', '🫖', '☕', '🍪', '🍩', '🍚', '🥖', '🍫'],
  grocery: ['🍅', '🧅', '🍌', '🍎', '🥛', '🥚', '🧀', '🍚', '🫘', '🫙', '🥔', '🧴', '🥬', '🥕', '🥑', '🌾', '🧂', '🧺', '🥨', '🍵', '🍞', '🧈', '🥣', '🍇'],
  fashion: ['👔', '👖', '👗', '👚', '👕', '🥻', '👘', '🧥', '🩳', '👟', '👞', '🩴', '👠', '👜', '🎒', '🧢', '🕶️', '⌚', '🪢', '🧣', '🧤', '🧦', '🧸', '💍'],
};

const num = (s) => {
  const n = parseFloat(String(s).replace(/[^0-9.]/g, ''));
  return Number.isNaN(n) ? 0 : n;
};

export default function ProductEditor() {
  const { productId } = useRouteParams();
  const store = useVendorStore();
  const existing = useAppSelector((s) => (productId ? s.partners.products.find((p) => p.id === String(productId)) : undefined));
  // wait for the catalogue before opening an existing item, so the form starts with its values
  if (productId && !existing) {
    return (
      <div className="ve-page">
        <Header title="Edit item" subtitle={store?.name} />
        <Card><Text variant="body" color={colors.textSecondary}>Loading item… If this stays, the item may have been deleted.</Text></Card>
      </div>
    );
  }
  return <Editor key={existing?.id ?? 'new'} existing={existing} store={store} />;
}

function Editor({ existing, store }) {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const category = store?.category ?? 'food';
  const storeProducts = useAppSelector((s) => selectProductsByStore(s, store?.id ?? ''));
  const stats = useAppSelector((s) => s.remote.vendorStats);
  const sections = useMemo(() => [...new Set(storeProducts.map((p) => p.section))], [storeProducts]);
  const close = () => nav.navigate('VendorCatalog');

  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [section, setSection] = useState(existing?.section ?? sections[0] ?? '');
  const [newSection, setNewSection] = useState('');
  const [addingSection, setAddingSection] = useState(sections.length === 0);
  const [price, setPrice] = useState(existing ? String(existing.vendorPrice) : '');
  const [mrp, setMrp] = useState(existing?.mrp ? String(existing.mrp) : '');
  const [unit, setUnit] = useState(existing?.unit ?? '');
  const [sizes, setSizes] = useState(existing?.sizes?.join(', ') ?? '');
  const [veg, setVeg] = useState(existing?.veg ?? true);
  const [emoji, setEmoji] = useState(existing?.emoji ?? EMOJIS[category][0]);
  const [bestseller, setBestseller] = useState(existing?.bestseller ?? false);
  const [inStock, setInStock] = useState(existing?.inStock ?? true);
  const [errors, setErrors] = useState({});

  const vp = num(price);
  // GET /vendor/price-preview: customer price + what the vendor receives, worked out by the server
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (vp <= 0) return undefined;
    let alive = true;
    const t = setTimeout(() => {
      dispatch(PricePreviewAction(vp)).then((r) => alive && r && setPreview(r));
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [vp, dispatch]);
  const fresh = vp > 0 && preview && preview.vendor_price === vp ? preview : null;

  const save = () => {
    const finalSection = (addingSection ? newSection : section).trim();
    const e = {};
    if (name.trim().length < 2) e.name = 'Enter item name';
    if (vp <= 0) e.price = 'Enter a valid price';
    if (!finalSection) e.section = 'Choose or add a section';
    if (mrp && num(mrp) < vp) e.mrp = 'MRP should be ≥ your price';
    setErrors(e);
    if (Object.keys(e).length) return;
    const product = {
      id: existing?.id ?? 'p' + Date.now(),
      storeId: store?.id ?? '',
      name: name.trim(),
      description: description.trim() || undefined,
      price: fresh?.customer_price ?? existing?.price ?? vp,
      vendorPrice: vp,
      mrp: mrp ? num(mrp) : undefined,
      section: finalSection,
      emoji,
      veg: category === 'food' ? veg : undefined,
      unit: category === 'grocery' && unit.trim() ? unit.trim() : undefined,
      sizes: category === 'fashion' && sizes.trim() ? sizes.split(',').map((x) => x.trim()).filter(Boolean) : undefined,
      bestseller,
      inStock,
      color: existing?.color,
    };
    if (saving) return;
    setSaving(true);
    dispatch(SaveProductAction(product, !existing)).then((ok) => {
      setSaving(false);
      if (ok) close();
    });
  };

  const remove = () =>
    Alert.alert('Delete item?', `${existing?.name} will be removed from your store.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => { if (existing) dispatch(DeleteProductAction(existing.id)).then((ok) => ok && close()); },
      },
    ]);

  return (
    <div className="ve-page">
      <Header
        title={existing ? 'Edit item' : 'Add item'}
        subtitle={store?.name}
        onBack={close}
        right={existing ? (
          <button type="button" className="ve-del" onClick={remove} aria-label="Delete item" title="Delete item">
            <Icon name="trash-can-outline" size={22} />
          </button>
        ) : undefined}
      />

      <form className="ve-editor" onSubmit={(ev) => { ev.preventDefault(); save(); }} noValidate>
        <div className="stack">
          <Card>
            <Input label="Item name" placeholder="e.g. Chicken Dum Biryani" value={name} onChangeText={setName} error={errors.name} />
            <Input label="Description (optional)" placeholder="Short description customers will see" value={description} onChangeText={setDescription} multiline />
            <Text variant="caption" weight="semibold" color={colors.textSecondary} className="ve-label">Section</Text>
            <div className="ve-chips">
              {sections.map((s) => (
                <Chip key={s} label={s} active={!addingSection && section === s} onPress={() => { setSection(s); setAddingSection(false); }} />
              ))}
              <Chip label="New section" icon="plus" active={addingSection} onPress={() => setAddingSection(true)} />
            </div>
            {addingSection ? <Input placeholder="Section name" value={newSection} onChangeText={setNewSection} containerStyle={{ marginTop: 8 }} /> : null}
            {errors.section ? <Text variant="small" color={colors.danger}>{errors.section}</Text> : null}
          </Card>

          <Card>
            <div className="ve-two">
              <Input label="Your price (₹)" prefix="₹" keyboardType="decimal-pad" value={price} onChangeText={setPrice} error={errors.price} />
              {category !== 'food' ? <Input label="MRP (₹)" prefix="₹" keyboardType="decimal-pad" value={mrp} onChangeText={setMrp} error={errors.mrp} /> : null}
            </div>
            {category === 'grocery' ? <Input label="Unit / pack size" placeholder="e.g. 1 kg, 500 ml, 12 pcs" value={unit} onChangeText={setUnit} /> : null}
            {category === 'fashion' ? (
              <Input label="Sizes (comma separated)" placeholder="S, M, L, XL" value={sizes} onChangeText={(t) => setSizes(t.toUpperCase())} autoCapitalize="characters" />
            ) : null}

            <div className="ve-preview">
              <Text variant="caption" weight="semibold" color={colors.primary}>PRICE PREVIEW</Text>
              <div className="ve-preview-row">
                <PreviewCell label="You receive" value={fresh ? formatINR(fresh.you_receive) : '—'} strong />
                <PreviewCell label="AnniGo margin" value={fresh ? formatINR(Math.max(0, fresh.customer_price - fresh.you_receive)) : '—'} />
                <PreviewCell label="Customer pays" value={fresh ? formatINR(fresh.customer_price) : '—'} />
              </div>
              {stats ? (
                <Text variant="small" color={colors.textSecondary}>
                  Margin {stats.markupPct}% added on top{stats.commissionPct ? ` + ${stats.commissionPct}% commission` : ' · 0% commission'}. Delivery fee and {stats.gstPct}% GST are charged separately to the customer.
                </Text>
              ) : null}
            </div>
          </Card>
        </div>

        <div className="stack ve-detail-side">
          <Card>
            <Text variant="caption" weight="semibold" color={colors.textSecondary} className="ve-label">Icon</Text>
            <div className="ve-emoji-grid">
              {EMOJIS[category].map((e) => (
                <button key={e} type="button" className={emoji === e ? 've-emoji on' : 've-emoji'} onClick={() => setEmoji(e)} aria-pressed={emoji === e}>{e}</button>
              ))}
            </div>
            <Text variant="small" color={colors.muted}>Product photos can be uploaded once the backend is connected.</Text>
          </Card>

          <Card>
            {category === 'food' ? <SwitchRow label="Vegetarian" icon="leaf" value={veg} onChange={setVeg} /> : null}
            <SwitchRow label="Mark as bestseller" icon="star-outline" value={bestseller} onChange={setBestseller} />
            <SwitchRow label="In stock" icon="package-variant" value={inStock} onChange={setInStock} last />
          </Card>

          <Button type="submit" title={existing ? 'Save changes' : 'Add to catalog'} icon="check" size="lg" loading={saving} />
        </div>
      </form>
    </div>
  );
}

function PreviewCell({ label, value, strong }) {
  return (
    <div className="ve-flex">
      <Text variant={strong ? 'h3' : 'title'} weight="bold" color={strong ? colors.primary : colors.text} numberOfLines={1}>{value}</Text>
      <Text variant="small" color={colors.textSecondary} numberOfLines={1}>{label}</Text>
    </div>
  );
}

function SwitchRow({ label, icon, value, onChange, last }) {
  return (
    <div className={last ? 've-switch' : 've-switch ve-switch-border'}>
      <Icon name={icon} size={20} color={colors.primary} />
      <Text variant="body" weight="medium" className="ve-flex">{label}</Text>
      <Toggle value={value} onChange={onChange} label={label} />
    </div>
  );
}
