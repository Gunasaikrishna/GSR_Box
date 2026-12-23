# AnniGo — Project Overview, Logins & History

*Last updated: 23 December 2026*

AnniGo is an online grocery website for selected Vijayawada neighbourhoods. **AnniGo is owned and operated by GSR Technocraft LLP.** Customers order rice, vegetables, fruits, groceries and household essentials. Orders are fulfilled by AnniGo's own dark store and by local partner shops (kirana, vegetable, fruit and rice shops). AnniGo delivery partners bring the order to the customer's door.

**Everything is one web application.** Customers, shop owners, delivery partners and the admin all use a browser, on a phone or a computer. There is no mobile app to install.

---

## 1. Quick start

```bash
npm install
npm run dev        # open the URL it prints, e.g. http://localhost:5173
npm run build      # production build into dist/
```

**Every screen needs a login.** Opening the site shows the **sign-in page** (`#/login`) first. After signing in, AnniGo checks the account and opens that person's screen. Each role can only open its own screens; any other URL sends them back to their home screen.

| Role | Home screen after login | Can also open | Cannot open |
|---|---|---|---|
| Customer | `#/` store (cart, checkout, My orders) | — | vendor, delivery, admin, business plan |
| Store partner | `#/vendor` shop portal | — | store, delivery, admin, business plan |
| Delivery partner | `#/delivery` rider portal | — | store, vendor, admin, business plan |
| Admin | `#/admin` admin console | `#/concept` business plan | customer, shop and rider screens (they belong to those accounts) |

The session is remembered in the browser until **Sign out** (⏻ in the header or sidebar).

---

## 2. Logins (one sign-in page for everyone)

**Where:** `http://localhost:5173/#/login` (any URL redirects here when you're signed out)
**Login field:** mobile number (admin uses email) · **Password field:** password, or the 4-digit PIN for shops.
On the sign-in page, clicking one of the four demo cards fills in the form.

### 1) Customer (user) → opens the store `#/`
| Name | Mobile (login) | Password | Area | Notes |
|---|---|---|---|---|
| Ravi Kumar | **9876543210** | **user123** | Benz Circle | Has past orders + 1 live order in "My orders" |
| Anusha Reddy | 9876500001 | user123 | Labbipet | No orders yet |

New customers click **"New customer? Create account"** (name, mobile, password, neighbourhood, address) and go straight to the store.
Signed-in customers get: name in the header, saved address at checkout, **My orders** with live tracking, and their own cart per account.

### 2) Vendor / store partner → opens `#/vendor`
Login = **shop's mobile number** + **PIN 1234**
| Shop | Mobile (login) | PIN | Area | Can log in? |
|---|---|---|---|---|
| AnniGo Dark Store (own stock) | **9848012345** | 1234 | Benz Circle | ✅ |
| Sri Lakshmi Kirana | **9866123450** | 1234 | Labbipet | ✅ |
| Nunna Fresh Vegetables | **9701234567** | 1234 | Patamata | ✅ |
| Annapurna Rice Traders | **9440987654** | 1234 | Governorpet | ✅ |
| Durga Fruit Mart | 9989001122 | 1234 | Moghalrajpuram | ❌ "waiting for AnniGo approval" until admin approves |
| Krishna Home Needs | 9123456780 | 1234 | Benz Circle | ❌ "suspended" |

Shops can't sign themselves up. The admin registers them (Admin → Shops → Register shop) and sets the shop's mobile and PIN; the shop can sign in after approval.

### 3) Delivery partner → opens `#/delivery`
Login = **rider's mobile number** + **password rider123**
| Rider | Mobile (login) | Password | Area | Can log in? |
|---|---|---|---|---|
| Suresh Kumar | **9000011111** | rider123 | Benz Circle | ✅ (online) |
| Mahesh Babu P. | **9000022222** | rider123 | Labbipet | ✅ (online) |
| Ravi Teja | **9000033333** | rider123 | Patamata | ✅ (offline) |
| Anil Kumar | 9000044444 | rider123 | Governorpet | ❌ "under review" until admin approves |

New riders click **"Deliver with AnniGo — register"** on the sign-in page and can sign in after Admin → Delivery partners → Approve.

### 4) Admin → opens `#/admin` (plus `#/concept` business plan)
| Login | Password |
|---|---|
| **admin@annigo.in** | **admin123** |

### Error messages you may see
| Case | Message |
|---|---|
| Wrong password / PIN | "Wrong password / PIN." |
| Unknown mobile | "No account with this mobile number…" |
| Shop not yet approved / suspended | "Your shop is waiting for AnniGo approval." / "…suspended" |
| Rider not yet approved | "Your registration is under review…" |

> ⚠️ Demo credentials only. Replace them before any real launch (see §10). **Reset demo data** (Admin → Pricing & payouts) restores all accounts above.

---|---|
| URL | `#/admin` |
| Email | admin@annigo.in (display only) |
| Password | **admin123** |

### Store partners (`#/vendor`) — PIN for every seeded shop: **1234**
| ID | Shop | Area | Type | Commission | Status | Can log in? |
|---|---|---|---|---|---|---|
| V001 | AnniGo Dark Store | Benz Circle | Own inventory | — (margin) | Active | ✅ |
| V002 | Sri Lakshmi Kirana | Labbipet | Grocery | 10% | Active | ✅ |
| V003 | Nunna Fresh Vegetables | Patamata | Vegetables & fruits | 12% | Active | ✅ |
| V004 | Annapurna Rice Traders | Governorpet | Rice / pulses | 8% | Active | ✅ |
| V005 | Durga Fruit Mart | Moghalrajpuram | Fruits | 12% | Pending | ❌ until admin approves |
| V006 | Krishna Home Needs | Benz Circle | Household | 10% | Suspended | ❌ |

Shops registered by the admin get the 4-digit PIN entered during registration. They can log in once approved.

### Delivery partners (`#/delivery`) — password for every seeded rider: **rider123**
| ID | Name | Mobile (login) | Area | Status |
|---|---|---|---|---|
| R01 | Suresh Kumar | **9000011111** | Benz Circle | Approved, online |
| R02 | Mahesh Babu P. | **9000022222** | Labbipet | Approved, online |
| R03 | Ravi Teja | **9000033333** | Patamata | Approved, offline |
| R04 | Anil Kumar | 9000044444 | Governorpet | Pending (cannot log in) |

New riders register themselves on the **Register** tab. They can log in after the admin approves them.

### Customers
No login. A customer enters name, mobile and address at checkout. They track an order with the **order code + mobile number**.

> ⚠️ These are demo credentials only. Replace them before any real launch (see §10).

---

## 3. Business model (summary)

- **Four participants:** Customer → AnniGo platform → Suppliers & shops + Delivery partners.
- **Model A — own inventory:** buy wholesale (Gollapudi provisions, Nunna vegetables, fruit wholesalers, FMCG distributors, rice mills), stock a small dark store near Benz Circle, earn the buy–sell margin.
- **Model B — marketplace:** partner kirana/vegetable/fruit shops list their stock, pack AnniGo orders and pay a commission.
- **Chosen approach: hybrid.** Start with A for fast-moving products and add B partners for range.
- **Catalog:** start with 300–500 SKUs across Rice & pulses, Vegetables, Fruits, Daily groceries and Household. Extra categories (Clothing, Electronics, General goods) exist in the catalog.
- **Pilot budget:** ₹1,50,000 (inventory ₹50k, working capital ₹30k, storage ₹20k, delivery ₹15k, marketing ₹15k, packaging & scales ₹10k, website ₹10k).
- **Plan's unit economics:** ₹600 order → ₹75 contribution. At 20 orders/day that is ₹45,000/month before fixed costs.
- **Launch areas:** Benz Circle, Labbipet, Patamata, Moghalrajpuram, Governorpet (Gunadala and Gollapudi switched off as "coming soon").

The full plan, with a profit calculator, is at `#/concept`.

---

## 4. How an order works (end to end)

1. **Customer** picks their neighbourhood and sees one catalog. Stock is the total from every active shop within 5 km.
2. **Cart** shows which shop(s) will supply each item, the fees, and an estimated delivery time.
3. **Order placed.** Stock is reserved at each chosen shop, and every shop involved plus the admin gets a notification.
4. **Each shop** sees only its own items. It clicks **Accept**, then **Mark packed**, or **Can't fulfil**.
5. When **every** shop has packed, the system **automatically assigns the nearest free online rider** and notifies them and the shops.
6. **Rider** confirms the pickup at each shop (farthest first), then **Mark delivered**. Cash orders show the amount to collect.
7. **Money is recorded:** the shop's payout balance, the rider's pay and cash held, and AnniGo profit.
8. **Customer tracking** shows: Placed → Store accepted → Packed → Rider assigned (name and phone) → On the way → Delivered.

### Which shop supplies what (multi-shop rule)
Example: a customer in Benz Circle orders **soap + toothpaste**. The dark store has soap but no toothpaste; Sri Lakshmi Kirana has toothpaste.

1. Use the **own dark store** if it has everything.
2. Otherwise use the **nearest single shop** that has everything.
3. Otherwise **split across the fewest shops** (max 3, within 5 km). The shop covering the most items goes first; the dark store wins ties, then the nearer shop.
4. **One rider collects from every shop**, and the customer pays **one** delivery fee.
5. Items no nearby shop has are shown as "Not available near you" and must be removed before checkout.

### When something goes wrong
| Situation | What happens |
|---|---|
| A shop clicks "Can't fulfil" | Its items move to the next nearest shop that has them. If none has them, those items are removed and the customer pays less. |
| No rider online when packing finishes | The order waits as "packed". Admin gets an alert. It is assigned the moment a rider goes online, or admin clicks **Assign rider**. |
| Admin cancels an order | Stock goes back to each shop, the rider is freed, and shops and rider are notified. |
| A shop pauses (Open → Paused) | It stops receiving new orders and its stock is hidden from customers. |

---

## 5. Money: who earns what

Defaults (editable in **Admin → Pricing & payouts**):

| Rule | Default |
|---|---|
| Free delivery at/above | ₹399 |
| Delivery fee below that | ₹25 |
| Minimum order | ₹99 |
| Shop commission | 10% default (8–12% per shop) |
| Rider pay | ₹25 for first 2 km + ₹6/km after + ₹10 per extra shop pickup |
| Packaging & ops cost | ₹5 per order |
| Minimum AnniGo profit per order | ₹10 |
| Max small-order / multi-shop fee | ₹25 |
| Shop service radius | 5 km |
| Max shops per order | 3 |

**Formula per order**
- Customer pays = items + delivery fee + small-order/multi-shop fee (if any)
- Partner shop gets = its items − commission (the shop pays nothing for delivery)
- Dark store = AnniGo earns selling price − buying cost
- Rider gets = base + distance pay + extra-pickup pay (paid by AnniGo)
- **AnniGo profit** = commission + dark-store margin + delivery fee + small-order fee − rider pay − ops cost

**Profit guard (everyone profitable)**
1. If AnniGo profit would be below ₹10, a "small order / multi-shop fee" (max ₹25) is added for the customer.
2. If even that is not enough (for example, a tiny order from far-apart shops), checkout is blocked with **"Add ₹X more to get them delivered together."**
3. Tested across 210 combinations of size, distance and shop count: no order that goes through leaves the shop, the rider or AnniGo short.

**Example:** a ₹450 order from a partner kirana, 2.6 km away → customer pays ₹450 (free delivery), shop gets ₹405, rider gets ₹29, AnniGo keeps ₹11.

**Payouts**
- Shops: their balance grows after each delivered order; admin clicks **Pay** (UPI/bank). Shops see per-order earnings and payout history.
- Riders: pay builds up per delivery; admin pays it to the rider's UPI. Cash collected on delivery is tracked and marked received by the admin.
- Customers pay cash on delivery or UPI on delivery (to the AnniGo business UPI).

---

## 6. What each portal does

### Sign-in page (`#/login`)
- One form for all roles (mobile/email + password/PIN), demo account cards, customer sign-up, rider registration

### Customer website (`#/`)
- Requires a customer login; header shows the customer's name, **My orders** and Sign out
- Neighbourhood selector, search, categories, deals, product grid with availability by area ("2 shops nearby", "Not available nearby")
- Cart grouped by shop package, free-delivery progress bar, fees, minimum order and top-up messages
- Checkout uses the signed-in account (name, mobile) and the saved address; time slot; COD or UPI on delivery
- **My orders:** every order of this customer with live tracking (timeline, shop status, rider name and phone) and the items from each shop

### Store partner portal (`#/vendor`)
- **Orders board:** New → Packing → Packed (waiting rider) → With rider → Delivered; Accept / Can't fulfil / Mark packed
- **Overview:** today's orders, sales, next payout, rating, 7-day sales chart
- **My stock:** set quantities for any catalog item, mark out of stock, add items from the full catalog (AnniGo sets one price for all shops)
- **Earnings & payouts:** per-order "you get" after commission, payout history
- **Shop profile**, **Open/Paused** switch, notification bell

### Delivery partner portal (`#/delivery`)
- **Register:** name, mobile, password, vehicle, vehicle number, licence, home area, UPI (needs admin approval)
- **Log in** with mobile and password; **Online/Offline** switch
- **Current delivery:** pickup stops with items and shop phone, drop address, cash to collect, Confirm pickup / Mark delivered, Google Maps link
- **Earnings:** total, unpaid, cash to deposit, pay formula, payout history; **History**; **Profile**

### Admin console (`#/admin`)
- **Dashboard:** sales today, AnniGo profit, active shops, riders online, 7-day chart, where customers' money went, live orders, alerts, orders by area
- **Orders:** filter by status; each order shows its shop packages, rider, route km and full **money split**; Assign rider / Cancel
- **Dark store stock:** add/edit catalog products (cost, price, MRP, stock), margin, network-wide stock
- **Shops:** 3-step registration (details → GST/FSSAI/documents → commission, payout UPI/bank, login PIN), approve, suspend, payout due
- **Delivery partners:** approve registrations, see online/busy, record cash received, pay riders, suspend
- **Pricing & payouts:** all money rules, live "Is everyone profitable?" table, payouts due, payout history, reset demo data
- **Suppliers:** wholesale supplier directory (Gollapudi, Nunna, fruit, FMCG, rice mill)
- **Service areas:** switch neighbourhoods live/off

### Notifications
Each portal has a 🔔 bell with an unread count. New notifications also pop up on screen, plus browser notifications if allowed. Shops are notified of new, reassigned, cancelled and delivered orders and payouts. Riders are notified of new jobs, cancellations, approval and payouts. Admin is notified of new orders, rejections, orders with no rider, and new rider registrations.

---

## 7. Brand & design

- **Brand:** **AnniGo** — "Anni" means "everything" in Telugu, "Go" means fast delivery. **AnniGo is owned and operated by GSR Technocraft LLP** (shown in the website footer, sign-in page, portal sidebars and business plan page).
- **Logo (official files):** the gold **"a"** icon on AnniGo green, and the lowercase **anni go** wordmark with the gold "a" and gold dot on the i. Tagline: **"Everything you need. Just go Anni Go."**
  - `public/brand/icon-512.png`, `icon-1024.png`: app icon; also used for the favicon (`public/favicon-64.png`) and phone home-screen icon (`public/apple-touch-icon.png`)
  - `public/brand/annigo-logo.png`: green wordmark, transparent background, for light backgrounds (site header, business plan page)
  - `public/brand/annigo-logo-white.png`: white and gold wordmark, transparent background, for dark backgrounds (footer, sign-in page, portal sidebars). Made from the official green wordmark.
  - `annigo-logo-on-green.png`, `annigo-logo-black.png`, `annigo-tagline.png`, `annigo-tagline-on-green.png`: other official versions, kept for print and marketing
  - Shown on screen by `src/components/Logo.jsx`
- **Theme:** AnniGo green `#0B4F3A` (main colour: header strip, buttons, sidebar, footer) + AnniGo gold `#FFB01F` (offers, highlights, active menu) on a soft off-white `#F5F8F6`. Gold buttons and badges use dark green text so they stay readable. Font: **Poppins** (same as the tagline artwork).
- All colours are CSS variables at the top of `src/styles.css`, so the theme can be changed in one place.
- Responsive: works on phones and desktops.

---

## 8. Code map

| File | Purpose |
|---|---|
| `src/api/api.js` | **The engine** (demo backend in the browser): catalog, shops and stock, shop selection and splitting, order lifecycle, rider auto-assignment, money split and profit guard, payouts, notifications, seed data. Same URL shapes as a future real API. |
| `src/auth.jsx` | One session for all roles, `RequireRole` route guard, home screen per role |
| `src/pages/Login.jsx` | Single sign-in page, customer sign-up, rider registration, demo account cards |
| `src/StoreContext.jsx` | Customer state: account and orders, area, products by area, cart (per customer), live quote |
| `src/components/Drawer.jsx` | Cart (packages per shop), checkout, confirmation, tracking |
| `src/components/Portal.jsx` | Shared portal layout, login screen, stats, badges, modal, bar chart, notification bell, polling |
| `src/components/Header.jsx`, `ProductCard.jsx`, `QtyControl.jsx` | Storefront pieces |
| `src/components/Logo.jsx`, `public/brand/` | AnniGo logo, icon and wordmark files |
| `src/pages/Store.jsx` | Customer website |
| `src/pages/Vendor.jsx` | Store partner portal |
| `src/pages/Delivery.jsx` | Delivery partner portal |
| `src/pages/Admin.jsx` | Admin console |
| `src/pages/Concept.jsx` | Business plan presentation |
| `src/data/demo.js` | Supplier list (static) and helpers |
| `src/styles.css` | Whole design system and theme |

**Data storage (demo):** everything is saved in the browser's localStorage under the key `annigo_db_v1`; the signed-in session is `annigo_session`. Data stays in sync across tabs. One sign-in per browser, so use separate browsers or an incognito window to run several roles side by side. **Reset:** Admin → Pricing & payouts → "Reset demo data".

---

## 9. Demo script (5 minutes)

The login is remembered per browser, so use **different browsers or a private/incognito window** for each role you want open at the same time (e.g. Chrome = customer, Chrome incognito = shop, Safari = rider). One person at a time per browser.

1. Sign in as **9876543210 / user123** (customer) → choose **Benz Circle** → add **Bath Soap + Toothpaste** → cart shows "From 2 nearby shops · one delivery" → check out (COD).
2. Sign in as **9866123450 / 1234** (Sri Lakshmi Kirana) → Accept → Mark packed.
3. Sign in as **9848012345 / 1234** (AnniGo Dark Store) → Accept → Mark packed. A rider is auto-assigned.
4. Sign in as **9000011111 / rider123** (rider) → the job is waiting → Confirm pickup at both shops → Mark delivered.
5. Back as the customer → **My orders** → Delivered, with the full timeline.
6. Sign in as **admin@annigo.in / admin123** → Orders → "Show money split"; Pricing & payouts → pay Sri Lakshmi Kirana and the rider.

---

## 10. Limitations & next steps before real launch

- **Real backend:** move `src/api/api.js` logic to a Node/Express (or similar) server with a database (PostgreSQL/MySQL). Keep the same URLs.
- **Real authentication:** the single sign-in and role guards are in place; for launch add hashed passwords, OTP by SMS, server-side sessions/JWT, password reset, and remove the demo credentials.
- **Payments:** a payment gateway for online payments, payout API for shop and rider settlements, GST invoices.
- **Real distances:** use shop and customer GPS/map routing instead of neighbourhood centre points.
- **Notifications:** SMS/WhatsApp and web push, in addition to in-portal alerts.
- **Live rider tracking** on the map and proof of delivery (OTP/photo).
- **Stock sync:** daily stock updates or barcode-based updates from partner shops.

---

## 11. Change history

| Date | Version | Changes |
|---|---|---|
| Before Dec 2026 | v0 | Initial React + Vite storefront, cart drawer, basic admin, categories (commits `f9e6ceb`, `b4f34ea`, `fb72934`). |
| 21 Dec 2026 | v1 | Full UI concept with static data (then named GSRBox): logo and green theme, redesigned storefront, vendor portal, delivery partner screen, admin console (vendors, suppliers, riders, payments, areas), business-plan page, view switcher. |
| 21 Dec 2026 | v2 | Web-only (no app). New **teal + tangerine** theme. New engine: per-shop stock, **multi-shop splitting**, shop accept/pack/reject with reassignment, **rider self-registration + approval + login**, **automatic rider assignment** after packing, notifications, **money split per order**, **profit guard** and "add ₹X more" rule, shop and rider payouts, cash tracking, admin pricing rules with a live profitability table. |
| 22 Dec 2026 | v3 | **Login first for every screen.** One sign-in page detects the role (customer / store partner / delivery partner / admin) and opens that person's screen; route guards block other roles' screens. **Customer accounts** (sign-up, saved address, My orders with live tracking, cart per account). Shops sign in with their mobile + PIN, riders with mobile + password, admin with email. Demo view switcher removed. |
| 23 Dec 2026 | v4 | **Rebrand GSRBox → AnniGo.** New name in all screen text, page title and emails (@annigo.in). Order codes now start with **AG**; offer code **ANNINEW**. **"AnniGo is owned and operated by GSR Technocraft LLP"** is shown in the website footer, sign-in page, portal sidebars and business plan page. Demo data storage key renamed, so the demo starts fresh. |
| 23 Dec 2026 | v5 | **Official AnniGo brand applied.** The official logo files replace the temporary logo. Theme is now AnniGo green `#0B4F3A` + gold `#FFB01F` with the **Poppins** font, and the tagline "Everything you need. Just go Anni Go." is in the header and footer. Phone header made compact. |



It's cheapest for a startup.
Logins, OTP, live notifications to shops and delivery partners, and backups are already included.
Supabase itself runs on AWS, so you get AWS-level reliability without the complexity.
Your data is a standard PostgreSQL database, so you can move it anywhere later without rebuilding.