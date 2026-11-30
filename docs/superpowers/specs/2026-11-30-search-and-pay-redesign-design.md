# Search Results and Specialist Payment Wizard Redesign, from Figma (2026-11-30)

The owner's approval (2026-11-30): implement the two remaining Figma desktop
redesigns on page «🌐 Landing page» (`4424:341`, `REDOCTOR APP`
`LkaXTHTzCOso6gAkGpV3Zh`):

1. **`/search` visual redesign** (frame `4701:4379`, `1440×974`).
2. **`/pay` step-by-step payment wizard** (frames `4799:509`, `4801:809`,
   `4801:1146`, `4801:1660`, `4801:2020`, `4801:2321`, `1280×832`).

---

## 1. Search Results `/search` (`4701:4379`)

- **Scene and bar:** Full brand-blue (`bg-primary`) background with the
  landing's decorative `Swirl` (`app/ui/decor.tsx`) and a floating white pill
  bar (`rounded-2xl bg-pure-white shadow-md` inside `max-w-landing`), aligned
  visually with `SiteBar` (`/` and `/s/{id}`) while keeping `sticky top-0`,
  `vt-search-header`, `SearchProgress` and the dim `SearchShade` below the bar
  while typing. Suggestion popups remain unclipped vertically.
- **Filters and heading on blue:**
  - White pill chips (`bg-pure-white`, active state `bg-blue-50 text-primary`)
    for `Disponibilidad`, `Distancia` (when searching from a point), plus a
    unified `Filtros` button (`filter_alt` icon, opening a combined `Sheet`
    with availability, distance and reset) and `Restablecer` (`text-pure-white`
    on `bg-primary`, `10.33:1` contrast).
  - Result count (`h1`) in `text-pure-white` (`10.33:1`) and criterion/sort
    lines in `text-blue-50` (`8.40:1`).
  - `SearchStart`, `SearchEmpty` and `SearchFailed` sit on crisp `rounded-2xl
bg-pure-white shadow-md` surfaces so every state of `/search` holds WCAG
    2.2 AA contrast on the blue canvas.
- **Specialist card and availability strip (`app/ui/specialists/`):**
  Shared between `/search` and `FeaturedSpecialists` (`/` and `/search` empty
  query):
  - `80px` circular `Avatar` (`64px` on phones) + `SharedTransition` to `/s`.
  - Name + `VerifiedFill` badge (`text-verified`).
  - Inline specialty + nearest office (`text-blue-300 underline`, `5.51:1` AA)
    - additional office count + distance when applicable.
  - Mint-green price pill (`bg-green-50 text-green-700`, `4.66:1` AA; neutral
    pill when `A consultar`) alongside `StarsRating` (`warning-500`), average
    and review count.
  - 7-day `AvailabilityStrip` (`rounded-md`, `bg-green-50 text-pure-black` for
    available days, `bg-white-500 text-grey-700` for full days, plus `Más
fechas`).
  - Figma's static `"Patrocinado"` badge is omitted (no sponsored concept in
    the API).
- **Circular specialist photo pins on Google Maps (`map-markers.ts`):**
  - `44px` (`size-11`, meeting `min-h-touch`) circular avatar markers with
    initials fallback (`initialsOf(name)`) and `unoptimized` `<img>`
    (`sizedPhotoUrl(photoUrl, 132)`, `referrerPolicy="no-referrer"`, never
    spending Vercel's image quota, `AGENTS.md §8.12`).
  - `ring-3 ring-blue-300` at rest; `ring-primary scale-115 shadow-lg` on
    hover or selection (`data-active`).
  - Mobile floating `Mapa` button uses `variant="white"` so it stands out over
    the `bg-primary` page canvas.

---

## 2. Specialist Payment Wizard `/pay` (`4799:509` & `4801:*`)

- **Route and surface:** `/pay` stays outside `/panel/*` (`AGENTS.md §6`)
  inside `PanelFrame`. `PanelSurface` moves from `(billing)/layout.tsx` to
  `(billing)/panel/subscription/layout.tsx` so `/panel/subscription/*` keeps
  its white reading sheet while `/pay` renders centered `rounded-2xl
bg-pure-white shadow-lg` cards directly over the blue `PanelFrame` canvas.
- **Wizard chrome (`WizardCard`):**
  - Header with `credit_card` icon (`text-primary`), `"Pagar"`, `StateChip`
    `"Plan {plan}"`, close `×` button (`onBack`), and a **7-segment progress
    bar** (`bg-primary` completed/active, `bg-grey-200` remaining).
  - Step transitions run on the shared horizontal axis (`StepTransition` +
    `moveStep('forward' | 'back', ...)`).
- **7-step reconciliation (Figma + mobile app `es.json` + API `REDOC-363`):**
  1. **`method` (`1/7` — `¿Cómo vas a pagar?`):** Elevated cards only for API-
     offered methods (`MOBILE_PAYMENT`, `BANK_TRANSFER`; never hardcoded
     _Depósito_ / _Depósito USD_), instant activation card when a coupon or
     balance covers 100 %, divider, and `PaymentTotals` (`Subtotal`, `Cupones`,
     `Saldo a favor`, `Total` in USD + Bs). Footer `Volver`.
  2. **`instructions` (`2/7` — `Realiza el pago`):** Destination rows (_Banco_,
     _RIF o cédula_, _Teléfono_ or _Cuenta / Titular / Tipo_, _Monto_ in Bs +
     USD equivalent + BCV rate + optional `validUntil`), individual `Copiar`
     buttons, pill `Copiar todos los datos`, footer `Volver` + `Ya pagué`.
  3. **`origin` (`3/7` — `¿Desde qué número pagaste?` / `¿Desde qué cuenta transferiste?`):**
     Emitter `+58` phone for Pago móvil or emitter account digits (`4–30`) for
     Transferencia, validated before advancing.
  4. **`reference` (`4/7` — `Ingresa el número de referencia`):** `6–22`
     digits (`digitsOf`), validated before advancing.
  5. **`bank` (`5/7` — `¿Qué banco usaste?`):** Inline search field (`Busca tu
banco aquí`) + scrollable selectable list of Venezuelan banks
     (`app/lib/billing/banks.ts`).
  6. **`date` (`6/7` — `¿Qué día hiciste el pago?`):** Quick radio options
     (`Hoy, <fecha>`, `Ayer, <fecha>`, `<Día>, <fecha>`, `Otra fecha` revealing
     the bounded date input `[earliest, today]`).
  7. **`confirm` (`7/7` — `Confirma los datos del pago`):** Summary of chosen
     method, origin, reference, bank and date with 1-click `Editar` buttons to
     jump back to any step, plus the prefilled `Monto en bolívares` field
     (preserving `DifferentAmountSheet`, `QuoteChangedSheet` on `ERR_5125`,
     attempt refresh on `ERR_5083`, `Idempotency-Key`, and `payment-draft.ts`
     resume landing directly on the first incomplete step or `confirm` when all
     prior fields are already present).
- **Outcome (`PaymentDone`, `4801:2321`):**
  - Arrives under `wipeScreen({ tone: 'success' })` inside `WizardCard` (`7/7`
    segments filled for a reported payment), with centered heading,
    illustration, **2×2 summary grid** (`Monto`, `Banco usado`, `Método de
pago`, `Fecha`), primary block button `Ir al inicio` (`/panel`), and
    secondary white button `Ese no es el pago` opening a help `Sheet` with
    official support channels (`SupportLinks`) and a link to `/panel/subscription`
    (since `IN_REVIEW` intents cannot be cancelled via API).
