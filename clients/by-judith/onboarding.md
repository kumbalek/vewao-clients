# By Judith — MVP onboarding

Agreed facts and decisions for this client. Open tasks and their status live on
the [project board](https://github.com/users/kumbalek/projects/1), not here.

## Storefront baseline — 2026-09-08

Copied `bbc-ng/bbc-ng-storefront` from the read-only legacy repo at revision
`1fd900f6cfe19a3b32fe651957afa85ab14057d6`. The requested name `bbc-new` was not
present in the workspace; this was the matching By Judith Next.js application.
Source/copy/assets retained, with no backend code, env files, database exports,
legacy deployment workflows or repository metadata copied.

Keep the design. Extract existing components into the kit later if useful.
New common components (including cookie consent) belong in the kit. Use
Playwright for E2E testing. Capture price history in the new backend only;
no legacy price observations or fabricated historical coverage.

## Known scope

- Comgate is the card-payment integration. Stripe is obsolete and removed.
- The inherited UI supports manual payment on zero-price shipping. Confirm the
  actual pickup/shipping mapping before launch; free delivery is not proof of pickup.
- Gift packaging and quantity discounts: native Medusa promotions, decided by
  the owner on 2026-10-14 (vewao-platform#14). Tiers are automatic promotions
  on the platform's `discountable_item_count` rule; the cart's progress bar
  appears while one is active, with texts edited on the promotion in admin.
  Gift packaging is the `darkove-baleni` product with _Discountable_ off. Tier
  values and activation await the merchant (vewao-workspace#11); a 10 % tier on
  a single item discounts every order, so check it against discount-claim rules.
- Czech copy, legal pages, imagery and styles were retained. Legal text needs
  merchant approval/current review before launch.
- Money S3 and invoices are merchant requirements from the audit
  (vewao-platform#15).
- Analytics: Google Analytics 4 behind the kit's cookie banner (owner decision
  2026-10-14, vewao-clients#22). It switches on, with the banner, when the
  GitHub environment variable `GA_MEASUREMENT_ID` is set; until then the shop
  sets only necessary cookies. The inherited Vercel Analytics is removed (it
  records nothing off Vercel). Measurement ID and banner/cookies-page wording
  await the merchant. The production image is built by hand, so its
  `NEXT_PUBLIC_GA_MEASUREMENT_ID` build argument carries the ID there.
  The cookies page and privacy policy promise these GA4 property settings
  (2026-12-06), so set them when creating the property:
  - web stream for `https://www.by-judith.com`;
  - Enhanced measurement → Page views → advanced settings: **off** "Page
    changes based on browser history events". The shop sends one page view
    per page itself, without private query parameters; otherwise page
    changes count twice;
  - Data retention: 14 months (or 2), never more;
  - Google signals off, no Google Ads link, no advertising features;
  - Data redaction: e-mail on, and query parameters `jmeno`, `email`, `token`
    as a second line of defence.

## Launch methods — decided 2026-09-24

The owner confirmed the old instance's setup for launch:

- Shipping: clinic pickup at Beauty Body Clinic (free) and PPL courier
  (150 Kč, free from 5 000 Kč), both fulfilled manually; PPL labels in the PPL
  portal. Packeta stays off.
- PPL routine (decided 2026-11-22, vewao-platform#42): "Export pro PPL" on the
  admin order list → import the CSV in klient.ppl.cz → print labels → "Odeslat
  e-mail zákazníkům" → order collection → create the PPL fulfillment in Medusa.
  PPL e-mails the recipient the tracking; our "Objednávka odeslána" says so.
  Open: the merchant sets up the portal's import template and checks PPL's
  e-mail with a test parcel.
- Payment: Comgate for every order; pay on site only with clinic pickup. Free
  PPL delivery is still paid online. No cash on delivery.
- Catalogue (owner, 2026-11-22; #64, #67): categories Herbs (subcategories Gold
  Edition and Acute, replacing the former collections), TCM, Estetika,
  Ultherapy® and DP Dermaceuticals (ten subcategories from the clinic's old
  shop). TCM, Estetika and Ultherapy® are sold as vouchers; only herbs and DP
  are shipped. EUR prices: herbs 75 € / 24 €, everything else Kč ÷ 25 rounded
  up; VAT 21 % in CZ and SK. The shop's menus, front-page rails and breadcrumbs
  follow the categories. `seed/setup-catalogue.ts` holds the structure.
- The Shop menu shows each category as a box with an image, its name and a
  short subtitle (#70). Fill both in admin → Products → Categories → the
  category:
  - the subtitle is the **Description**;
  - the image is a URL under **Metadata**, key `image` (https://… or a path
    such as /static/…). Admin shows the URL, not the picture. Subcategories
    show their image and name in the menu; the category page lists them as
    boxes with their subtitles;
  - the category page's button is **Metadata** `cta_label` (its text) and
    `cta_url` (https://… or a shop path such as /shipping-and-payment,
    without /cz). Without both there is no button.
  The logo leads to the e-shop's front page; the menu lists only the categories.
- **Christmas sale 2026** (set up 2026-11-22 on localhost, no end dates yet):
  - the sale price list "Vánoční ceny" covers five vouchers;
  - `VANOCE-ULTHERAPY-10`/`-20` give −10 %/−20 % on Ultherapy's areas (vewao-platform#45);
  - `VANOCE-HERBS-2PLUS1` makes every third herb free.
  The struck-through price is the price ledger's 30-day lowest. The ledger
  first saw the vouchers' prices on 2026-11-22, so the owner's statement that
  they were sold at the regular prices before the sale is recorded in the
  ledger as `source: manual` periods from 2026-10-01. This covers the five
  sale vouchers and Ultherapy's six areas, whose −10 % box strikes the
  regular price only when the ledger confirms it.
  The same was done later for both online phytotherapy consultations:
  - Judita's is 2 000 Kč, on sale for 1 000 Kč.
  - Lucie's is 1 000 Kč, on sale for 500 Kč.
  The owner states Judita's 1 500 Kč was a mistake in the new catalogue, never
  offered publicly. Its two ledger rows (CZK, EUR) were soft-deleted on
  2026-11-22, so they remain in the table with `deleted_at` set. Keep that statement on
  file; correct the start date in the ledger if it is wrong.
- Admin changes to products, prices, stock, categories, regions and payment or
  shipping options appear in the shop within about a minute (#65). The shop
  keeps that data for 60 s (`CATALOGUE_REVALIDATE_SECONDS`), then refreshes it
  on the next visit. Payload texts appear on publish.
- Comgate connections, one per currency (owner, 2026-11-22; vewao-platform#39):
  CZK merchant 525121 for region CZ (`pp_comgate_comgate`), EUR merchant 525122
  for region Slovensko (`pp_comgate_eur`). Each connection's return URLs are
  `https://<shop>/<cz|sk>/checkout/payment-return?id=${id}&refId=${refId}` (paid,
  cancelled and pending alike) and its PUSH URL is
  `https://<api>/hooks/payment/comgate_comgate` or `…/comgate_eur`. Passwords
  live only in the server's `platform.env`. The portal's Checkout IDs belong to
  Comgate's embedded Checkout SDK, which the redirect integration does not use.
- Enforced in the storefront and at cart completion
  (`FEATURE_PAY_ON_SITE_PICKUP_ONLY`). `seed/` sets this up on local/dev.

## Wireframe v1 — 2026-09-28

`wireframe.jpg` covers 11 screens of a combined clinic and shop site. These are
beyond the launch baseline in `docs/REQUIREMENTS.md`: procedures, booking,
pricing, offers, magazine, team and account. The existing e-shop (screen 04) is
kept. The owner chose to build in steps:

- Built: global header, mobile menu and footer (screen 00), on the storefront
  design system. Product search posts to `/store?q=`.
- Built (2026-09-28): Magazín (screen 08), `/magazin` and `/magazin/<slug>`,
  served by the Content plugin. The 36 bbclinic.cz articles are imported with
  `seed/import-magazin.ts` (see `seed/README.md`): local backend, then the dev
  server on 2026-09-28 (54 records; a re-run created nothing). Its images are in
  the dev `uploads` volume. The source has no dates, authors or product links,
  so articles show none, and "Související produkty" is not built. Only 8
  articles carry categories, which become the topic filter.
- Built (2026-09-28): O nás with the team (screen 10), a procedure category
  page (02) and procedure detail (03), and the header's Procedury menu, all
  from the Content plugin. The content was copied from bbclinic.cz with
  `seed/import-clinic.ts` (see `seed/README.md`): O nás, 7 team members, and the
  Akupunktura service as the first category with 5 procedures and 5 FAQ.
  Added 2026-09-30: a Beauty category with Modelace rtů, Plastická chirurgie
  and Ultherapy® Prime, and FAQs that can belong to one procedure.
  Imported on local and dev. Missing procedure content is marked `[doplnit]`.
  Procedure prices (incl. "Akce … místo …") and the Ultherapy manufacturer
  claims were copied as-is and await merchant review (vewao-workspace#21).
- Built (2026-11-05, vewao-clients#43): procedures moved to the Payload CMS
  in the structure the owner agreed: Východní and Západní medicína, their
  procedures, and one level of sub-procedures for western medicine. Every
  category, procedure and sub-procedure is at `/cz/<slug>`, reusing the
  bbclinic.cz slug where a page matches (owner decision 2026-11-05: flat
  addresses for SEO and stable links). Pages have drafts, Live Preview and
  share links; the Procedury menu shows sub-procedures; Ceník reads the
  procedures' price rows. The copywriter's texts are structured in
  `content/procedury.md`; the Content plugin's procedure categories, procedures
  and FAQ are no longer shown (FAQ to follow in the CMS, #32).
- "Rezervovat" links to `/contact` until a booking provider is chosen
  (vewao-workspace#30).
- Missing site content is marked `[doplnit]` in `storefront/src/content/site.ts`
  (vewao-clients#11).
- Built (2026-10-15, vewao-clients#20): Ceník (`/cenik`) lists every procedure's
  "Ceník" rows by category, straight from the procedures, so it needs no edits
  of its own. Prices repeat the procedures' "Akce … místo …" wording, which
  still needs the merchant's review. Novinky a slevy (`/novinky`) was removed
  on 2026-12-05 (owner, vewao-clients#129): the menu's "Akce" leads to the home
  page's action cards instead. Any `novinky` collection left in admin → Obsah
  is no longer shown anywhere.
- Slovakia in EUR (owner decision 2026-11-06, vewao-clients#45): customers
  shipping to Slovakia pay in EUR in a region of their own; the site stays
  Czech and Czech customers keep CZK. Every country is at `/<country>/…`
  (`/cz`, `/sk`); the header and the mobile menu switch the delivery country
  and move the cart with it. EUR prices, Slovak shipping and the EUR
  free-delivery threshold are dev placeholders until the merchant sets them;
  VAT for Slovak consumers and EUR invoices wait on the accountant
  (vewao-workspace#13, vewao-platform#30).
- Values follow agreed facts, not the wireframe: free delivery from 5 000 Kč
  (wireframe: 1 500), hours from the current contact page (Po–Pá 10–18; the
  wireframe shows Po–Pá 9–19 · So 9–14).
- Built (2026-10-15): customer account at `/account` on Medusa's native
  customer account (vewao-clients#28): sign-in, registration, password reset
  by e-mailed link (vewao-platform `plugin-notifications`), profile,
  addresses, orders and order detail. An order's "Vrátit zboží" opens the
  withdrawal form filled in from that order; the merchant then creates the
  return in admin. Gift cards for the account follow vewao-platform#25.
- Content editing (D22): Payload CMS runs inside the storefront, admin at
  `/admin`, with drafts, versions, signed share-preview links and Live Preview
  (vewao-clients#31). Its pages render at `/cz/cms/<slug>` until the existing
  content moves over from the Content plugin (vewao-clients#32).
- Not built: EN switch, floating contact dialog, newsletter
  (vewao-clients#21); reviews need C4 authenticity handling.

## Landing page — 2026-09-30

**Replaced 2026-12-02 (vewao-clients#106).** The home page now opens with the
diamond hero. The frame sequence below is gone, with its frames and its module.
At the foot of the home page, Východní and Západní medicína list their
procedures from the CMS beside two new square clips of the doctor
(`content/vychod_n.m4v`, `content/zapad_n.m4v`, in
`storefront/public/assets/home/medicine/`). Each clip fades in and plays once
at mid-screen. The rest of this section is the record of the original hero.

The home page was the new landing hero: a scroll-driven frame sequence of the
lead doctor, imported from the legacy repo's `new-hp` branch (staged work on
`df902c9`). Details and frame regeneration are in
`storefront/src/modules/landing/README.md`.

- The former home page (hero, product rails, reviews, about) is now `/shop`,
  linked as "Úvod e-shopu" from the header's Shop menu.
- The logo is the new gold diamond (`logo_gold.svg`) in the site header, mobile
  menu and checkout header. Only the footer keeps the JuditH wordmark.
- The frames are from the second take (`Movie.mov`, the demo's
  `/landing-demo2`), which the owner chose as the smoother one: 11.5 MB of
  WebP. The clips stay in the legacy repo.
- Over the hero the header, service bar and mobile booking bar are
  transparent with light text, and the Procedury and Shop panels are dark and
  see-through. Past the hero they are the usual white header. The cart
  dropdown and the mobile menu stay white.
- Adapted to this site: the real header replaces the demo's mock one. The two
  category links go to `/zapadni-medicina` and `/vychodni-medicina` (until
  2026-11-05 `/procedury/beauty` and `/procedury/akupunktura`). The closing CTA uses the
  header's "Rezervovat" and contact page. The demo used "Objednat konzultaci"
  and a `/rezervace` page that does not exist here.
- Landing copy, incl. "Lasery" in the Beauty link (no imported laser
  procedure) and the composed meta description, awaits merchant review
  (vewao-workspace#21).
- The hero releases straight into the footer; the rest of screen 01 is
  vewao-clients#19.

## Access, merchant confirmations and open decisions

Tracked on the board: account ownership (vewao-workspace#12), merchant identity,
tax and Money S3 (#13), scope questions (#11), merchant review of imported
content and claims (#21), S3 media (vewao-platform#18), cookie consent
(vewao-platform#17), migration trial (vewao-platform#6) and redirects (#25).
The storefront `.env.example` contains placeholders only.

## Docker development backend

Run `bash scripts/dev-setup.sh` from this client directory, then
`cd storefront && pnpm install --frozen-lockfile && pnpm dev` using Node 22.
The setup uses the sibling `vewao-platform` repository (override with
`VEWAO_PLATFORM_DIR`), seeds local Czech/CZK settings and writes the real local
publishable key to `storefront/.env.local`. See
`vewao-platform/DEVELOPMENT.md` from the workspace root for ports,
admin creation, plugin rebuilds and provider limitations. A running Docker
engine is required.

## Product texts in Payload (2026-11-12)

Owner direction: all product texts are edited in the CMS (vewao-clients#50).
Medusa keeps the product itself: name, handle, price, stock, photos, variants,
shipping properties and status. The shop's product page reads from the CMS:
- the subtitle and description;
- the *Doporučené dávkování*, *Složení* and *Důležité informace* tabs.

An empty tab is not shown.

- **Moving the texts:** Medusa's sync (vewao-platform#33, `FEATURE_PAYLOAD_SYNC`)
  creates each product's CMS document. It fills the document once from the
  legacy Medusa fields (`subtitle`, `description`, metadata `dose`,
  `ingredients`, `informations`, `weight`) and publishes it. On 2026-11-12 the
  conversion matched all 8 products word for word, run on a copy of the local
  catalogue.
- **Editing after the first sync:** the Medusa description and metadata are no
  longer read. They stay in Medusa only as a rollback copy; edit texts in the
  CMS under *Produkty*. Drafts, preview, share links and version history work
  as for articles.
- **Allergens:** in *Složení*, mark allergens in **bold** (EU 1169/2011, Art. 21).
  None of the 8 current products marks any. The merchant should confirm
  whether that is correct.
- **What Medusa changes:** a rename in Medusa updates the document's title and
  handle. It waits while an editor has an unpublished draft. Deleting a
  product in Medusa deletes its texts.
- **Fallback:** until a product has a document, or while the CMS cannot be read,
  the page shows the legacy Medusa texts.

Activation per environment:
1. Deploy the storefront (Payload migration `product_texts`) and the platform.
2. In the CMS, create a user with only the *Medusa (integrace)* role and enable its API key.
3. Set `FEATURE_PAYLOAD_SYNC=true`, `PAYLOAD_SYNC_URL` and `PAYLOAD_SYNC_API_KEY`
   in `platform.env`, then recreate the platform.
4. Run the full sync once (`plugin-cms-sync` README) and compare the product pages.

## Order emails — Resend (2026-10-01)

The platform now implements these Czech customer notifications:

- **Objednávka přijata**: order created.
- **Objednávka zaplacena**: full payment captured, including Comgate pre-capture.
- **Objednávka odeslána**: merchant creates the PPL fulfillment, matching the
  pickup readiness action (owner decision 2026-10-01). Add tracking at this step
  if it should appear in the email; later shipment creation sends no second email.
- **Objednávka připravena k vyzvednutí**: merchant creates the clinic pickup
  fulfillment when its items are ready. Treat this as the readiness action;
  pickup shipment does not send a second email. Merchant workflow acceptance
  remains open.
- **Objednávka zrušena**: the order is canceled; the email does not claim a
  completed refund.
- **Nová objednávka ke zpracování**: staff receive one alert per created order,
  with customer details, contents, delivery method and current payment status.
  This subscriber is independent of customer email delivery.

Shipping and pickup emails list the specific fulfillment's items, so partial
fulfillment does not claim the entire order is ready. Admin notification
suppression is honored. Collecting payment on site requires recording its capture
in Medusa before the paid email is sent.

`deploy/platform.env.template` contains the client brand and seeded clinic address.
Confirm the pickup wording/opening hours before activation. Set `FEATURE_SES=false`,
`FEATURE_RESEND=true`, `RESEND_API_KEY`, a verified `RESEND_FROM` and optional
`RESEND_REPLY_TO`; set `NOTIFICATION_STAFF_EMAIL` to the staff mailbox and
`RESEND_TEST_RECIPIENT` to an owned inbox on dev. Keep the
API key outside git. The template leaves Resend off until these values are ready.

Live acceptance is tracked in vewao-workspace#19. A provider acceptance is not
proof of inbox delivery. The platform plugin README documents notification
inspection and guarded operator retries.

## Cancellation, refunds, returns and withdrawal (2026-10-06)

Draft merchant procedure for vewao-platform#16; the merchant has not accepted it yet.
Use the admin for every step, so that orders, stock and payments stay consistent.

- **Cancel before fulfilment**: *Cancel order*. Reservations are released. A
  Comgate payment is refunded in full automatically through Comgate. For pay on
  site, the order is cancelled and an already recorded payment is marked refunded:
  hand the money back at the clinic. If Comgate rejects the refund, the order stays
  open and the admin shows the error; retry later rather than refunding in the portal.
- **After fulfilment (pickup or PPL)**: an order cannot be cancelled. Create a
  return for the returned items, then *receive* it when the goods arrive; receiving
  puts them back in stock. Then refund the amount on the order's payment; for
  Comgate this sends the money back through Comgate. Shipping and partial amounts
  are entered by hand.
- **Do not refund in the Comgate portal.** Medusa cannot record that refund and
  would later try to refund again. Use the portal only to check a refund's status.
- **Withdrawal (§ 1830a)**: the footer's and order confirmation's "Odstoupit od
  smlouvy" link opens the online form. The customer gets an acknowledgment by
  e-mail and staff get an alert; statements whose order number or e-mail did not
  match are marked in the alert and must be checked. The order page in the admin
  lists the statements received for that order. Then process the return and refund
  as above.

Open before launch: merchant-approved return terms in the terms page, including
any statutory exception that applies to the goods (e.g. sealed goods unsealed after delivery for health reasons), who pays return shipping and the return
address; the acknowledgment and form copy; merchant acceptance of this procedure;
a real Comgate test-mode refund on dev.
