<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Redoctor Web

This file is the contract for every agent and every person who touches this
repository. Read it fully before changing anything. `CLAUDE.md` imports it.
When a rule here collides with a tool's default, this file wins.

> **Next.js writes its own block at the top of this file.** `next dev` adds
> (and re-adds) a `<!-- BEGIN:nextjs-agent-rules -->` section warning that
> Next 16's APIs, conventions and file structure differ from older
> versions, and pointing to the guides in `node_modules/next/dist/docs/`.
> Keep that block, commit it, and read those guides before writing any
> Next-specific code. Our rules start below it.

---

## 0. How we work with Josbert (the owner)

- **Reply in Spanish, always** — including progress notes between tool calls.
  Code, identifiers, comments, commit messages and this file are in English.
- **Analysis and proposal first; change second.** Before touching anything
  that was not explicitly requested, explain what you found and what you
  propose, and wait for the go. A general "adelante" covers only what was
  asked. Open decisions are listed in §13: never resolve them by assumption.
- **Commit only when asked.** One line, no body, no trailers:
  `vX.Y.Z, description` — bump `version` in `package.json` first (minor for a
  feature, patch for a fix). **The work happens on `develop`** (the owner,
  2026-11-20): "Haz el push" means commit + `git push origin develop` after
  `git fetch` and a review of the diff, which deploys `dev.redoctorapp.com`
  (§6 «Environments»). `master` — `redoctorapp.com` — moves only on the
  owner's word («súbelo a producción»): merge `develop` into `master` and
  push it.
- **Never print secrets** (`.env*`, tokens, private keys). The Firebase web
  config and the public deep-link data are not secrets; everything else is.
- **The owner's email never goes to a third party** (analytics, Sentry,
  logs, URLs). Users are identified by id and role, nothing else.
- Reuse before you replicate (§8). Nothing appears or disappears abruptly
  (§8). Never ship a greyed-out control to mean "busy" (§8).
- Keep this file, `README.md` and `.env.example` current when a convention,
  a route or a variable changes. A rule that only lives in someone's head
  does not exist.

---

## 1. What Redoctor is, and what this web is for

Redoctor is a ZocDoc-style platform for Latin America (starting in
Venezuela). Specialists manage their profile, offices, schedule, prices and
appointments from the **mobile app** (Flutter, repo `redoctor-mobile-app`).
The backend (Express, `api-dev.redoctorapp.com`) is owned by Heyscar; the app
and this web are owned by Josbert.

### The pilot (6 weeks) and the two hypotheses

- **H1:** specialists book their patients from the app (≥70 % of specialists
  with ≥3 appointments/week for 4 consecutive weeks).
- **H2:** patients confirm their appointment from a digital product — this
  web (≥50 % of appointments whose link was sent end up confirmed).

Patients have **no app** during the pilot. Everything a patient does happens
here, arriving from a link the specialist sends by WhatsApp or from the
transactional emails the API sends.

### Scope of the web MVP (modules M1–M15)

| Module | What it is |
| --- | --- |
| M1 Foundations | Project, brand, environments, typed API client, error translation, `.well-known`, observability |
| M2 Session | Google and Apple sign-in, `/me`, role guards (patient and specialist), return to the link after login, re-entry in 1–2 taps from another browser |
| M3 Sign-up | «¿Quién eres?», the account (Google or Apple, made in place), then the form: a patient's (one screen, prefilled with the invitation data) or, since 2026-11-03, a specialist's — the web creates the account and the app registers the specialties and the licence |
| M4 Invitation `/i/{token}` | All states, claim for yourself or for a third party, ID-document warnings, confirm in the same step when < 24 h |
| M5 Appointment `/a/{id}` | Confirm (from 24 h before), cancel, reschedule, directions, add to calendar |
| M6 My appointments `/appointments` | Upcoming, past, pending reviews |
| M7 Review | Stars, comment, "your review is public / anonymous by default" notice |
| M8 Public profile `/s/{id}` | As the designer drew it (2026-11-16): the header card (photo, name, verified specialty, the offices' sheet with directions and each one's prices — REDOC-367 —, rating, the favourites' heart, «Agendar cita», «Compartir»), its tabs (Descripción, Opiniones, Sobre este especialista) and the content card; beside it, from laptops up, the booking (M15) — the specialist's public agenda, the office, the day and the hour —, whose «Agendar» opens the modal with the rest. Found by search engines (2026-10-14): the sitemap lists every profile, each page carries its schema.org data and a title and description built from the profile, and an unknown id is a real 404 |
| M9 Landing | Designed by the designer; copy in the doc «Landing de Redoctor» |
| M10 Legal and account | `/terms`, `/privacy` and `/delete-account` (2026-10-14): the terms of use, the privacy policy and how to have an account deleted, drafted from what the web and the app do, as the base the lawyer reviews (the owner's word); the company's identification is a placeholder until he fills it (§13). Since 2026-11-02 `/delete-account` deletes the account right there, signed in (REDOC-352, self-service on the owner's word) |
| M11 Bridges | `/home/*` (pages that only open the app) and `/daily-summary/unsubscribe` (daily-summary email opt-out); `/panel/subscription`, `/panel/agenda`, `/panel/specialties` and `/panel/profile` were bridges until M14 made them pages |
| M13 Specialist payment | `/panel/subscription` («Mi suscripción»: the plan, its state and its notice) and `/pay` (the payment, out of the paths the app opens, since no app may charge; the owner's split of 2026-10-13): choose a plan with a coupon — quoted as it opens and taken, with its payment reported, at «Confirmar» (REDOC-363, 2026-11-02; a payment left halfway is taken up again) —, Pago Móvil and transfer data in Bs from the API, report the payment, see it in review; changing plan — from «Mi suscripción» (`?view=plans`) or from a missing feature's invitation (`?plan=`) — and undoing a scheduled change (2026-10-13); and the rest of the app's «Mi suscripción» the same day (§13, Decided): cancelling and resuming, dropping an unpaid subscription, a coupon on the plan in force, the billing data, the receipts (`/panel/subscription/invoices[/{id}]`, each one payable from its page), the balance (`/panel/subscription/balance`) and «Mis cupones» (`/panel/subscription/coupons`) |
| M14 Specialist panel | `/panel` and its sections (2026-10-13): the home (the plan and its notice, today's patients, the statistics, what stays in the app), «Citas» `/panel/agenda[/{date}]` (the week or the day, and «Ver cita» over it with what the app lets a specialist do: finish the consultation, mark a no-show, reschedule, cancel, share the invitation; and «Nueva cita», a registered patient or someone new booked with the app's rules, the invitation shared after; 2026-11-03) and the history `/panel/appointments` (read only, each appointment opening `/a/{id}`), the statistics `/panel/reports` (the app's summary and four reports, PDF and CSV when the plan allows), «Mi perfil» `/panel/profile` (whether patients find the profile and, if not, why; the profile as the app shows it to its owner) and «Mis especialidades» `/panel/specialties` (each specialty and its review), both read only, the subscription (M13); a specialist stays in it until signing out |
| M15 Booking | `/book/{specialistId}` (the owner's «vamos con el agendar desde /s», 2026-10-13; built 2026-10-14): a patient books with the specialist of a public profile in the app's four steps — the office, the day and hour, the reason and for whom (oneself, someone in one's care, someone new), the summary — and «¡Todo listo!»; the appointment is born pending and is confirmed on `/a/{id}` from 24 h before. The web's own page, out of `/s/*` (§6); the search's cards lead there. Since 2026-11-16 the public profile books in place too — its panel and its modal, the same steps (`app/ui/booking`) |
| M16 Search | `/search` (the owner's word, 2026-10-14: «darle vida a esa barra de búsqueda», with ZocDoc, Doctoralia and Webel as the references): the landing's search box live — a specialty of the catalog or a specialist's name offered as one types, the place («Usar mi ubicación», a Google place or one of the built-in cities, or the whole country) — and the results as patients know them: the cards (photo, name with the verified mark, specialties, rating, nearest office and how far, lowest price, the next days, each one a way into the booking), the app's filters (availability, distance), a Google map of the offices with «Buscar en esta zona», ten at a time. With nothing asked, and on the landing, the patient's highlights (REDOC-177, 2026-11-16): the most booked specialties and the best rated specialists. The web's own page, listed by no app (§6); public, the session asked for where the booking starts |
| M17 Notifications | The bell on every page with a session (the owner's word, 2026-10-14, «sumamente importante»): the unread count, the inbox as a menu that unfolds from it (the app's: read, read all, delete, empty), the API's live channel (Socket.IO) that brings each notice as it is born — a banner, the count, and what the notice leaves stale read again, as the app's `NotificationEffects` — and the signals of data changed elsewhere (`data:changed`, REDOC-358), and the web push through a service worker of ours for when no tab is in view, offered from the menu and only with the VAPID key. No sound on the web |
| M12 Release | PostHog funnel by origin, tests on real phones from WhatsApp and Gmail, domain cutover |

Booking from a profile (M15), searching from the web (M16), the
notifications (M17, the inbox included), acting on appointments from the
specialist's panel (the designer's screens) and the favourites' heart on
the public profile came on the owner's word (2026-10-13, 2026-10-14,
2026-11-03 and 2026-11-16). A page listing one's favourites is not built.

### Non-negotiable product rules (decided with Josbert)

- The web is **the mirror of the app** in what matters: same quality bar,
  same domain language (entities, names, rules), foundations built for every
  role — even though today it only serves the patient flows and the
  specialist's panel. It is **not** a copy of the app's folder tree: the
  web follows Next.js conventions (§3). No "pilot-only" shortcuts in anything
  that will be base; something temporary lives inside its route segment or
  module and can be removed without touching the rest.
- **Every link, three ways (owner, 2026-10-13).** On a phone with the app,
  a Redoctor link opens the app. On a phone without it, this web is not only
  the bridge but the mirror: it shows what the app would show there and lets
  the person do what the app lets them do (confirm, reschedule, cancel,
  rate, pay…). On a computer, the web is where it gets done. That is the
  target for every link of §6; a page that only says «open the app» falls
  short of it.
- **A feature the plan lacks invites to a plan that has it (owner,
  2026-10-13).** The web may sell — charging on the web is allowed and
  wanted —; neither app may (the stores forbid it, on Android as on iOS).
  So wherever the web meets a limit of the plan (downloading the
  statistics; the offices at the plan's cap on «Mi perfil»), it names
  the plan that includes it, with its price, and leads to it: the change
  to it, the plans with it chosen, or the receipt owed first. Never
  support instead.
- **Spanish only** for now, but every user-facing string goes through i18n
  from day one (§9).
- **A link never signs anyone in.** Sign-in is always a deliberate Google or
  Apple action — the same accounts as the app. There is no email/password.
- Before claiming an invitation, the page says **which email the appointment
  will be saved under**, so nobody saves it into a relative's account by
  mistake.
- **Soft review wall:** `/appointments` is blocked until a pending review is given;
  pages reached through a link (`/i`, `/a`, `/s`) are never blocked.
- **Where signing in leads (2026-10-12):** a **patient** stays on the
  landing — the search lives there — or returns to the link they came from.
  A **specialist** lands on `/panel`, their panel (M14). An **admin** gets
  the same page with a note that their tools are in the app.
- **A specialist stays in the panel until signing out (owner,
  2026-10-13).** The landing reads as an offer to book, which a specialist
  cannot: a browser whose session is a specialist's (or an admin's) carries
  the panel hint (§9), so the server sends `/` to `/panel` before painting
  it; the patients' «Mis citas» sends a specialist there too, unless the
  account is also a patient's, and conversely `/panel` (and `/pay`) sends a
  patient-only account straight home to `/` (owner, 2026-11-25). Links still open, since a link never breaks
  (`/a` read only, `/i`, `/s`, the panel's paths, the opt-out, the legal
  pages), and none of them offers booking: on their own profile a
  specialist reads «Así ven tu perfil tus pacientes». Signing in from a
  link goes back to it; from anywhere else, to the panel. Only «Cerrar
  sesión» leaves.
- Public profile `/s/{id}` offers «Agendar cita» (M15, the owner's word
  of 2026-10-13): the booking happens on `/book/{id}`, the web's own
  page, with the patient's session; a specialist is never offered it.
- **Searching needs no account (owner, 2026-10-14).** The box and
  `/search` answer anyone, as ZocDoc and Doctoralia do; the session is
  asked for where the booking starts. The address carries what is looked
  for — a text, or a specialty of the catalog —, the point searched from,
  rounded to about a kilometre, and the filters; never who is searching
  (§11). A search is not indexed (its address says what someone looked
  for and from where).
- **Another browser, another session.** Gmail, Instagram and Facebook open
  links in their own browsers. The web handles it: sign-in in one or two
  taps, a clear message instead of an error, straight back to the
  appointment, and — in Instagram/Facebook, where Google blocks OAuth inside
  web views — step-by-step instructions to open the link in Chrome or Safari.
- **Every link that needs a session lets the person in, then shows what
  it holds (owner, 2026-10-17).** A patient's link (`/i`, `/a`,
  `/appointments`, `/book`, `/sign-up`) asks for the session right there,
  or through `/sign-in?redirect=`, and once in shows what the link holds,
  at the same address: an account with no sign-up finishes it first and
  comes back; another account is told so, with «Entrar con otra cuenta»;
  a session the API no longer takes says it expired and asks again;
  inside Instagram or Facebook, the steps to open it in the browser. The
  specialist's links from the emails come back to their page the same
  way. The e2e `session-links` spec keeps it (§10).

---

## 2. Stack (majors pinned; record the exact versions in `package.json`)

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | **Next.js 16** (App Router, React 19, Turbopack) | No `src/` folder, `typedRoutes`, `reactStrictMode`; APIs differ from older Next — the guides in `node_modules/next/dist/docs/` are the reference |
| Language | **TypeScript 5.9**, `strict` | `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`. TypeScript 7 (the native compiler) waits until typescript-eslint supports it (peer range `<6.1` today) |
| Styling | **Tailwind CSS 4** (CSS-first, `@theme`) | All design tokens live in `app/ui/tokens.css` (§7) |
| Primitives | **shadcn/ui** (Radix-based) | Installed into `app/ui`, restyled to our tokens; never used raw |
| Data | **TanStack Query 5** | Client-side server state; server components use `fetch` with cache tags |
| Validation | **Zod 4** | Every API boundary and every env variable |
| Env | `@t3-oss/env-nextjs` | `app/lib/env.ts`; build fails on a missing variable. Client components read public values from `app/lib/public-env.ts` (validated at build, keeps zod out of the browser) |
| i18n | **next-intl 4** | Single locale `es`, no URL prefix, messages mirror the app's keys |
| Forms | react-hook-form + `@hookform/resolvers/zod` | Field-level errors, same patterns as the app's inputs |
| Auth | **Firebase Web SDK 13** (Auth and Cloud Messaging) | Google + Apple providers; project `redoctor-3acf8` (shared with the app). Auth loads only where it has something to say: with the session hint, or where a page offers to sign in (§9). Cloud Messaging only for the notifications' web push (M17), loaded on demand with a signed-in page and the VAPID key |
| Realtime | **socket.io-client 4** | The API's notifications channel is Socket.IO (`/ws/notifications`, M17). Loaded on demand with a signed-in page (≈13 KB gzip, never on the landing); the reconnection is ours, with a fresh ID token per attempt (`app/lib/notifications/socket.ts`) |
| Analytics | **PostHog** (`posthog-js`, slim build without external scripts) | Funnel by `origin`; no personal data (§11); off while the key is empty |
| Errors | **Sentry** (`@sentry/nextjs` 11) | `dataCollection` all off (v11's successor of `sendDefaultPii: false`); same privacy rules as the app; off while the DSN is empty |
| Icons | **Material Symbols Rounded** as inline SVG per icon (`@material-symbols/svg-400`) | Same family as the app; only the icons in use ship — never the variable icon font (several MB) |
| Font | **Urbanist** via `next/font/google` | Weights 300–700, `display: swap`, exposed as `--font-urbanist` |
| Animation | **Motion** (`framer-motion` 14, the library behind the `motion` wrapper) | One door, `app/ui/motion` (§8.11): `MotionProvider` loads the features after the first render, `m`, the hooks, timings read from `tokens.css`, `StaggeredText`. Nothing imports `framer-motion` elsewhere (lint). `framer-motion` and not `motion`: the wrapper's `export *` barrel defeats Turbopack's tree shaking (40 KB in the initial JS instead of 10, measured). CSS keeps hover, accordion and menu; the marquee rolls by CSS until JavaScript takes it over to be dragged. Changing page: React's `<ViewTransition>` (19.3, in Next 16.4) and CSS, no library (§8.13) |
| Splash | **Rive** (`@rive-app/react-canvas-lite`) | The app's own `splash_logo.riv` (`public/animations`), landing only, a session's first visit (§13). Its runtime compiles WebAssembly: `'wasm-unsafe-eval'` in the CSP |
| Unit/component tests | **Vitest 5** + Testing Library + **MSW 3** | jsdom; `jest-axe` for accessibility; MSW handlers built from the OpenAPI shapes |
| E2E | **Playwright** + `@axe-core/playwright` | Mobile viewports first (iPhone 13 / Pixel 7 profiles) |
| Lint/format | **ESLint 10** (flat) + typescript-eslint `strictTypeChecked` + `eslint-plugin-import-x` + `jsx-a11y` + `react-hooks`; **Prettier** + `prettier-plugin-tailwindcss` | Layer boundaries enforced with `import-x/no-restricted-paths` (`eslint-plugin-import` crashes under ESLint 10). Unused code is ESLint's job: `next dev` generates a route validator with unused imports, so `noUnusedLocals` stays off in tsconfig |
| Git hooks | Husky + lint-staged | `--no-verify` is forbidden |
| Package manager | **pnpm 12** | `packageManager` field pinned; `.nvmrc` = Node 24 LTS |
| Hosting | **Vercel** | One project (`redoctor`, Hobby): `develop` → Preview at `dev.redoctorapp.com`, `master` → production on `redoctorapp.com` (§6 «Environments») |

Do not add a dependency without saying why in the PR/commit description and
checking that nothing in `app/lib` or `app/ui` already does it.

---

## 3. Repository layout: `app/` is the application, one folder per module

Simple on purpose, and the shape of Vercel's own Next.js course: `app/`
holds the routes, the UI and the logic; the root holds configuration, tests
and `public/`. Two conventions make it ours:

- **A module is a route group in `app/`, named after the module.** The group
  folder (`(appointments)`, `(billing)`, …) holds the module's routes — whose
  folder names are the URL segments, which the app's shared links fix for
  us (`/s`, `/i`, `/a`) — plus the module's private `_components/` and,
  when needed, its own `layout`, `loading` and `error`. The parentheses mean
  "organize, don't change the URL": `app/(appointments)/appointments/page.tsx`
  is still `/appointments`.
- **Everything UI lives in `app/ui`; everything that is not React lives in
  `app/lib`.** A component is promoted from a module's `_components/` to
  `app/ui/<domain>/` the day a second module needs it.

Nothing here mirrors the mobile app's layers on purpose: the two codebases
share the **domain language** (entities, names, rules), not the folder tree.

```
app/                                  # The application: routes, UI and logic
  layout.tsx                          #   <html lang="es">, fonts, providers, base metadata
  error.tsx · not-found.tsx · global-error.tsx   # no root loading.tsx, on purpose (§4)
  robots.ts · sitemap.ts · manifest.ts · opengraph-image.tsx · icon.png
  providers.tsx                       #   'use client': QueryClient, next-intl, PostHog, Sentry wiring
  (marketing)/                        # module: landing (M9)
    page.tsx                          #   /
    _components/                      #   hero, sections, faq, featured-specialists (+ -motion: «Especialistas destacados», REDOC-177), splash/ (the Rive veil) — this module only
  (auth)/                             # module: session (M2) and sign-up (M3)
    layout.tsx                        #   the blue scene both pages share (the designer's frames, 2026-11-03)
    sign-in/page.tsx                  #   /sign-in?redirect= — Google and Apple, the same accounts as the app
    sign-up/page.tsx                  #   /sign-up?as=patient|specialist&redirect= — who the person is, the account in place, the form (M3)
    _components/                      #   auth-scene, auth-card, sign-in-card, sign-up-flow, role-choice, create-account-step, patient-sign-up-form, specialist-sign-up-form, sign-up-consents, sign-up-done, sign-up-skeleton
  (invitations)/                      # module: the invitation link (M4)
    layout.tsx · error.tsx            #   the bar with the account; the error under it
    i/[token]/page.tsx                #   /i/{token} — read in the browser, claimed right there
    _components/                      #   invitation-flow, claim-form, invitation-details
  (appointments)/                     # module: appointments (M5, M6, M7) and booking (M15)
    layout.tsx · error.tsx            #   the bar with the account; the error under it
    a/[appointmentId]/page.tsx        #   /a/{id} — read in the browser with the patient's session
    appointments/layout.tsx · page.tsx · loading.tsx      # /appointments (M6, M7) — layout = <RequireSession facet="patient">
    book/[specialistId]/page.tsx · not-found.tsx   # /book/{id} (M15) — the profile and the catalog read on the server, the steps in the browser; an unknown profile is a real 404
    _components/                      #   appointment-flow, -view (the patient's page, or the specialist's with their actions), -actions; cancel-sheet, calendar-menu; appointments-flow, -list, -skeleton; review-wall, review-form; booking/ (the flow and its notices, the four steps, the summary, «¡Todo listo!»)
  (specialists)/                      # module: public profile (M8) and the specialist's panel (M2, M14)
    s/[specialistId]/page.tsx · not-found.tsx · opengraph-image.tsx   # /s/{id} — the profile read before anything goes out (no loading.tsx), so an unknown id is a real 404; its schema.org data and its words for search engines (_components/profile-metadata.ts)
    panel/layout.tsx · page.tsx · error.tsx   # /panel — layout = <PanelFrame> (the bar, the sections, <RequireSession facet="specialist">); no loading.tsx, so a notFound() is a real 404
    panel/agenda/page.tsx · [date]/page.tsx   # /panel/agenda (today), /panel/agenda/{YYYY-MM-DD} (email 10); deeper paths match nothing: 404
    panel/appointments/page.tsx       #   the history, its filters in the address
    panel/reports/page.tsx            #   the statistics
    panel/profile/page.tsx · specialties/page.tsx   # «Mi perfil» and «Mis especialidades», read only (emails 18 and 16)
  (search)/                           # module: the search for specialists (M16)
    search/page.tsx · error.tsx       #   /search — the search in the address, the first page read on the server, the rest in the browser
    _components/                      #   search-header (+ -header-bar), search-navigation (the address as the one state, the pending line), search-results (+ hover-sync-item: a card's pin on the map), search-filters, map-panel, results-map, map-markers, results-states (the start: the most booked specialties and the best rated)
    _components/                      #   profile pieces; panel-* (panel-home: the home's rules; panel-greeting, panel-activation-card with use-profile-activation, panel-plan-card, panel-week-agenda, panel-week-chart), agenda/ («Citas»: agenda-view, agenda-address — the address as the one state —, agenda-toolbar, agenda-week with week-layout, agenda-day-list, agenda-side — the month and «Próxima cita» —, appointment-dialog — «Ver cita» —, new-appointment/ — «Nueva cita»: the dialog, who-step, use-patient-search —), agenda-header and agenda-skeleton, appointments-history, public-profile/ (the public profile as drawn: profile-header, profile-tabs — the sections, marked as they are read, sticky —, profile-content, offices-link — the offices' sheet —), profile-booking/ (its booking: profile-booking — the one state the panel and the modal share, `useBookingOffer` —, booking-picker, booking-panel, booking-dialog, book-button), favorite-button, share-link-button, edit-in-app-card, plan-offer-card; reports/ (the statistics' views, charts, filters, export and the plan that downloads); my-profile/ (the view, its state, identity, offices, prices, schedules and training blocks); my-specialties/ (the view, the specialty card, support)
  (account)/                          # module: legal and account (M10)
    layout.tsx                        #   the bar with the account over the legal pages
    terms/page.tsx · privacy/page.tsx · delete-account/page.tsx   # /terms, /privacy, /delete-account — public, indexed; every word in the catalog (`legal.*`)
    _components/legal-document.tsx    #   a document: title and date, intro, contents, sections (rich messages: paragraphs, lists, links to the other pages, the email, the support WhatsApp)
    _components/delete-account-flow.tsx   # deleting one's account right there (REDOC-352): by role, signing in again, Apple's permission, DELETE /identity/me
    _data/legal-sections.ts           #   each document's sections, in order
    (account/page.tsx, /account, is not built: the deletion lives on /delete-account, the page the stores ask for)
  (billing)/                          # module: specialist payment (M13)
    layout.tsx · error.tsx            #   <PanelFrame> on the blue scene around every page below; `panel/subscription/layout.tsx` wraps subscription pages in <PanelSurface width="narrow">
    panel/subscription/layout.tsx · page.tsx   # /panel/subscription — «Mi suscripción»
    panel/subscription/invoices/page.tsx · [invoiceId]/page.tsx   # the receipts (`?status=`) and a receipt
    panel/subscription/balance/page.tsx · coupons/page.tsx        # the balance; «Mis cupones»
    pay/page.tsx                      #   /pay[?plan=|?view=plans|?invoice=] — the payment wizard, the plans and the change of plan; out of `/panel/`, listed by no app (§6)
    _components/                      #   use-quoted-payment (the quote, the draft, «Confirmar», ERR_5125), quote-changed-sheet, invoice-payment-step; subscription-flow, subscription-view (+ entitlements-card, subscription-sections, subscription-action-sheet, apply-coupon-sheet, billing-account-sheet, collapse), subscription-load-error, invoices-flow, invoice-flow, invoice-card, balance-flow, balance-pieces, coupons-flow, coupon-pieces, paged-list-foot, list-notice, section-header, pay-flow, plans-view, plan-benefits, change-plan-view, pay-view, wizard-card, method-step, payment-step, report-steps, payment-totals, coupon-sheet, different-amount-sheet, payment-done, copy-button, detail-list, pay-skeleton
  (bridges)/                          # module: pages that only open the app, noindex (M11)
    layout.tsx
    home/[[...rest]]/                 #   the app's internal paths; every page under /panel/ is the panel's own (M13, M14)
    daily-summary/unsubscribe/page.tsx   # daily-summary opt-out — a Server Action
  api/                                # route handlers only when the browser must not call the API
    search/route.ts · suggestions/route.ts   # the web's own search (M16): the API's public search through the web's server, cached (§4)
    places/suggestions/route.ts · details/route.ts   # Google Places through the web's server (M16): the places a text names, Venezuela only, and the point of the one chosen; the key stays here (§11)
  ui/                                 # ALL shared UI
    button.tsx · back-link.tsx · text-field.tsx · identity-document-field.tsx · select-field.tsx · text-area.tsx · checkbox.tsx · choice-cards.tsx · stars-input.tsx · tabs.tsx · filter-chips.tsx · field-error.tsx · sheet.tsx · skeleton.tsx · toast.tsx · empty-state.tsx · status-card.tsx · link-card.tsx · avatar.tsx · count-badge.tsx · fading-edges.ts (the faded sides of a row that scrolls) · fading-row.tsx (that row: the one piece of a strip that needs the browser) …
    messages-scope.tsx                #   a page's own client messages (§9)
    layout/                           #   site-header, site-bar (the bar on the blue for the public profile: the logo, the specialist search box with the active search, the bell and the session), site-menu (the landing's phone menu), page-frame (a page's column and its main, in the guarded layouts), panel-frame (the specialist's panel on the blue: the sidebar from laptops up, panel-bar with the controls at the top right, panel-nav vertical or as tabs, panel-surface for the pages with no design of their own), bottom-actions
    booking/                          #   the booking's steps (M15), `/book` and the public profile's modal: booking-types, patient-step, summary-step, booking-done, booking-notices, use-book-appointment (the write, its caches, the green wipe)
    decor.tsx                         #   the shapes behind the landing and the public profile (swirls, plus signs)
    auth/                             #   session-provider, session-button (+ account-menu, loaded for a signed-in person only, and account-item), session-controls (the bell and the account, for a bar), require-session, sign-in-buttons, use-sign-in-arrival (an in-place sign-in under the blue wipe), sign-in-legal-note, account-error-state, in-app-browser-help, provider-logos
    notifications/                    #   the notifications (M17): notifications-provider (the inbox, the live channel, the effects, the push), notifications-bell (nothing for a stranger; bell-popover, the count and the menu from it, loads for a signed-in person), notifications-menu (+ -menu-skeleton), notification-banner (a live notice over the page, on the Toaster), notification-tone (icon and colour by family), use-push (the web push in this browser)
    app-bridge/                       #   open-in-app-button, store-badges, app-access (a specialist's way to the app), store-qr
    appointments/ · specialists/ · billing/ · reviews/   # domain components used by two or more modules (appointments/: headline, details, appointment-card, appointment-record, status-tones — each status's bar, tint and words —, the slot picking — month-calendar, slot-picker, slot-choices, load-failure —, reschedule-sheet with `useRescheduleStep`, specialist-actions — `useSpecialistActions`, the app's offer as steps —; billing/: notice-panel, plan-emblem; specialists/: profile-state-chip, the profile's state in the panel's bar; specialist-card with availability-strip, the search's card, which the landing's highlights render on the server too)
    support/                          #   support-links: the API's support lines, to write or to call (REDOC-357)
    search/                           #   the search box (M16), on the landing, on /search and in the public profile's bar: search-bar (+ what-field, where-field, suggestion-popup, highlight, use-combobox, use-location-suggestions — Google's places —, use-remembered, search-shade — the page dimmed while it is in use —), its words from the server (search-bar-words)
    analytics/ · og/ · seo/           #   link-origin-tracker; the Open Graph brand card (next/og); the JSON-LD data block a page carries for search engines
    motion/                           #   the one door to Motion: provider, m, tokens, staggered-text (§8.11); the page transitions (§8.13): view-transitions (server-safe), page-transitions.css, directions, skeleton-hold, screen-wipe, navigation-progress (+ navigation-events)
    icons.tsx                         #   the Icon primitive (not icon.tsx: that name is a Next.js metadata file)
    fonts.ts · tokens.css · globals.css
  lib/                                # ALL non-React logic
    api/                              #   client.ts (fetch wrapper), errors.ts (ApiError + codes), retry.ts, write-once.ts
    schemas/                          #   zod schemas + inferred types per domain — THE contract with the API
    data/                             #   server-only fetchers for Server Components (fetch + cache tags → DTOs); places.ts asks Google Places for the search's places (M16); plans.ts reads the landing's plans with no session and remembers a refusal (M9); public-profiles.ts lists every public profile for the sitemap through the public search, a day at a time (M8); search-highlights.ts reads the patient's highlights (REDOC-177) from the Data Cache, null on a failure
    queries/                          #   TanStack queryOptions + mutation functions per domain (client); public-availability.ts reads the public agenda with no session (the profile's booking), favorites.ts the patient's favourites
    actions/                          #   Server Actions — only where no user token is needed
    firebase/                         #   client.ts: Firebase Auth; messaging.ts: Cloud Messaging for the push (the device token through our own worker); both loaded on demand (client-only)
    notifications/                    #   the inbox's logic (M17): socket.ts (the live channel: Socket.IO, our own reconnection with a fresh token; notices and `data:changed`), effects.ts (what a notice or a signal leaves stale, the keys to read again, one refresh per target), destination.ts (where a notice leads, by its ids before its kind, the billing by family), local-writes.ts (whether this tab wrote just now: its own echoes), inbox.ts (the inbox after each action), time.ts («Hace 5 min»), push.ts (what this browser remembers of the push: device id, registration, heartbeat, «Ahora no»)
    auth/                             #   account (the account's model and rules, no zod), session-hint (the session and panel cookies), last-provider, token (the bearer's source), destination, sign-up (the plan)
    format/                           #   names, phone (+58), identity-document, date-of-birth — the forms' rules; money, appointment-time, dates — prices and billing amounts, days and hours; figures — the statistics' numbers, periods, weekdays and hours; distance — «3,2 km»
    search/                           #   the search's logic (M16): query.ts (the address ↔ the search ↔ the API's request), location.ts (the point, the app's radii), text.ts (matching case and accents aside), suggestions.ts, active-search.ts, recent.ts and last-location.ts (what the browser remembers)
    maps/                             #   google-maps.ts: the Maps JavaScript API for the results' map, loaded on demand with the page's nonce (client-only)
    security/                         #   csp.ts (the nonce policy proxy.ts sends), rate-limit.ts (so many a minute per address, for the endpoints that spend Google's quota)
    billing/                          #   banks.ts: the app's list of Venezuelan banks (the API publishes none); plan-benefits.ts: what a plan includes, from its limits (the landing's plans and the payment's); payment-draft.ts: the payment left halfway (localStorage, seven days, no zod)
    seo/                              #   json-ld.ts (a schema.org document, serialized so a person's text cannot close its tag), specialist.ts (a public profile as a Physician or a Dentist: name, photos, specialties, offices, rating)
    reports/                          #   period.ts (the presets, the buckets, the calendar days and weeks), figures.ts (trends, the main currency, rankings), csv.ts (the spreadsheet)
    profile/                          #   activation.ts: the profile's way to the search (the app's ProfileActivation, PublicationReadiness and setup tasks)
    analytics/ · i18n/
    observability/                    #   report.ts (the seam), scrub.ts (what never leaves), sentry.ts
    env.ts · public-env.ts · routes.ts · deep-links.ts · site.ts · support.ts (the API's support lines as channels; read by data/support.ts and queries/support.ts) · clipboard.ts · utils.ts · calendar.ts (.ics, Google Calendar)
  hooks/                              # shared client hooks: use-session, use-notifications (the inbox, its count and the push, as the provider keeps them), use-sign-in-tracking, use-focus-heading, use-infinite-scroll, use-link-origin, use-device, use-in-app-browser, use-person-checks (a person's data as the API checks it), use-price-words, use-debounced-value, use-device-location (the position, asked for on a tap), use-fading-edges (which sides of a scrolling row have more beyond them), use-wide-screen (laptops and up: the agenda's week)
tests/                                # env.ts · dom.ts (what jsdom lacks, before React loads) · setup.ts · msw/ (server + handlers per domain) · factories/ · e2e/ (Playwright; signed-in.ts signs in as a person does, §10)
public/                               # .well-known/ (§6) · brand/ (logo.svg, logo-white.svg, icons) · illustrations/ (landing/, auth/ — the way in's room and the sign-up's figures) · animations/ (the app's splash_logo.riv) · notifications-sw.js (the push's service worker, plain JavaScript)
proxy.ts                              # Next 16's name for middleware: the CSP nonce per request, /.well-known excluded — nothing else
instrumentation.ts · instrumentation-client.ts   # Sentry and PostHog, each only when its variable is set
next.config.ts · eslint.config.mjs · postcss.config.mjs · tsconfig.json · vitest.config.mts · playwright.config.ts
lighthouserc.cjs · renovate.json · .github/workflows/   # budgets on the preview, weekly updates, CI (§10)
```

No `src/` folder (the alias `@/*` points at the root, as in the scaffold), no
`tailwind.config` (Tailwind 4 is CSS-first: the tokens are the config), unit
tests colocated next to what they test (`button.test.tsx`), `tests/` only
for what is shared (setup, MSW, factories) and for Playwright.

### The rules that keep it this shape

1. **One module, one group.** Every feature of §1 is exactly one
   `app/(module)/` folder. A route lives in the module it belongs to; a
   module never reaches into another module's `_components/`.
2. **Pages are thin.** A `page.tsx` reads `params`/`searchParams`, calls
   `app/lib/data/*` when it renders on the server, and composes components.
   No business logic, no JSX walls: when a page grows, split it into
   `_components`.
3. **Colocate first, promote on the second use.** Module-only UI stays in
   the module's `_components/` (a private folder: never routable). The moment
   a second module needs it, it moves to `app/ui/<domain>/` — primitives
   (button, input, sheet…) go straight to `app/ui/`.
4. **Special files do the UX plumbing.** `loading.tsx` is the segment's
   skeleton with final dimensions; `error.tsx` its recoverable error with a
   retry; `not-found.tsx` its 404; `opengraph-image.tsx` its preview;
   `generateMetadata` its title and robots. Don't hand-roll what a
   convention file already gives you.
5. **Server first; session where it is needed.** Components are Server
   Components unless they need state, effects or browser APIs — then
   `'use client'` at the smallest leaf. `app/lib/data/*` imports
   `server-only`; Firebase Auth and PostHog code imports `client-only`.
   Segments that need a session (`appointments`, `account`, `panel`) wrap their
   `layout.tsx` in `<RequireSession>`, which shows a skeleton until `/me`
   resolves; `/i` and `/a` load without a session and ask for it inside.
   Authenticated mutations run in the browser through `app/lib/queries`
   (the Firebase token lives there); Server Actions only where no user token
   is needed (the opt-out POST of `/daily-summary/unsubscribe`).
6. **One contract, three consumers.** `app/lib/schemas` holds the zod
   schemas; `app/lib/data` (server), `app/lib/queries` (client) and
   `tests/msw` all parse with them. No duplicated types.
7. **Domain names are shared with the app** — `appointments`,
   `invitations`, `specialists`, `billing`, `reviews`, `account`, `auth` —
   in module folders, `app/ui/<domain>`, schemas, query keys, i18n keys and
   PostHog events.
8. **Naming.** Folders and files kebab-case (`appointment-card.tsx` exports
   `AppointmentCard`); module groups in English; user-facing URL segments in
   English too, the paths shared with the app included (`/appointments`,
   `/account`, `/sign-in`, `/privacy`; the owner's call of 2026-10-12), and
   the path says who it is for: the specialist's pages that the app opens
   live under `/panel/` (§6); dynamic params in English camelCase
   (`[specialistId]`).
9. **Lint-enforced boundaries** (`import/no-restricted-paths`): nothing
   imports from a module group except that module; `app/ui` imports only
   `app/lib` and `app/hooks`; `app/lib` imports no React; `app/lib/data` is
   never imported from client files (also guaranteed by `server-only`).
10. **Advanced routing when it improves the experience, never for show:**
    intercepting + parallel routes for a URL-addressable sheet (for example
    `a/[appointmentId]/(.)cancel`), `template.tsx` for per-navigation
    transitions. `generateStaticParams` does not apply: the data lives in
    the API.

Every route path is built from one place, `app/lib/routes.ts` (the app has
`AppRoutes` for the same reason); the paths shared with the app and the
`origin` values live in `app/lib/deep-links.ts`.

---

## 4. Server and client: who renders what

- **Public pages** (`/`, `/s/[id]`, `/search`, legal, bridges): **Server
  Components**, `fetch` on the server with `next: { revalidate, tags }`.
  Server-side calls are not subject to CORS: they never depended on the
  API's allow-list (§5).
- **Authenticated flows** (`/i`, `/a`, `/appointments`, `/account`, the
  booking, payment):
  **Client Components** + TanStack Query, calling the API from the browser
  with the Firebase ID token. These need the API's CORS allow-list
  (REDOC-362): a closed list that answers `redoctorapp.com` and `www.`
  (checked 2026-11-02), not `localhost` nor the Vercel previews. In
  development they go through MSW or the dev-only proxy in `next.config.ts`
  (`/api-proxy/* → NEXT_PUBLIC_API_URL`), which **must not exist in
  production builds**.
- **The notifications** (M17) live in the browser with the session: the
  inbox through TanStack Query (`GET /notifications/`, the one read that
  feeds the bell and the menu), the live channel over WebSocket (Socket.IO
  on the API's host; a WebSocket handshake is not subject to CORS, so it
  works today), and the push through a service worker of ours
  (`public/notifications-sw.js`), which shows a notice only while no tab is
  in view. Nothing of this touches the server or the landing's JavaScript:
  the inbox's reader, socket.io-client and Firebase Messaging load with the
  first signed-in page.
- **Route handlers** only for things the browser must not do itself. Two
  cases, both the search's (M16): `/api/search` and `/api/search/suggestions`
  hand the browser the API's public search — the pages after the first, the
  names the box suggests — born when the browser could not call the API
  (its CORS, REDOC-362), and kept because the web's server caches each
  search for every visitor (the endpoint takes 30 requests a minute from
  one address, and from Vercel every visitor is one): no session, no
  token, the same query the page's address carries, and the API's own
  answer back, parsed
  with the same contract on both sides; so many a minute per address, each
  endpoint counted apart (one address must not spend the API's minute for
  everyone). And `/api/places/suggestions` and
  `/api/places/details` ask Google Places for the places the box offers
  and the point of the one chosen, so the key stays on the server (§11);
  never cached (each answer belongs to its billing session), so many a
  minute per address (`app/lib/security/rate-limit.ts`). **Server Actions** only for writes that
  carry no user token — the daily-summary opt-out, whose credential is the
  signed token in the link. Every authenticated write runs in the browser:
  the API is the backend and the Firebase token lives there.
- **Metadata** per route with `generateMetadata`. Private pages (`/i`, `/a`,
  `/appointments`, `/account`, `/book`, payment) and a search (`/search`)
  are `noindex, nofollow`. **The sitemap** (`app/sitemap.ts`) lists the
  landing, the legal pages and every public profile the API lists
  (`app/lib/data/public-profiles.ts`), built per request from the Data
  Cache (a day) and never at build time; a public profile carries its
  schema.org data as JSON-LD (`app/lib/seo`, `app/ui/seo`) and a title and
  description built from the profile (§13, Decided 2026-10-14).
- Loading states are **skeletons with the final dimensions** (`loading.tsx`
  or Suspense boundaries), never spinners in the middle of empty space.
  Consequence to know: a page under a `loading.tsx` streams, so a
  `notFound()` inside it answers **200 + `noindex`** with the not-found UI
  (Next.js docs, not-found.md); only bots that cannot run JavaScript get a
  real 404 (their metadata blocks). A real 404 needs the check before the
  first byte: no loading state above the page (the data awaited before
  anything streams), the route not matching, or a check in `proxy.ts`.
  There is **no root `loading.tsx`** (decided 2026-10-08): every page is
  dynamic because of the CSP nonce, and a root skeleton made each one
  flash grey bars for a few hundred ms before React revealed the streamed
  content — on `/` too, with nothing to wait for. A page without a loading
  state of its own renders whole before its HTML goes out. Since
  2026-10-14 `/s/[specialistId]` has none either: the profile is read
  before anything goes out (cached five minutes, the stale copy served
  while it refreshes, so only a profile's first visit waits for the API),
  an unknown id is a real 404, as on `/book/[specialistId]`, and only the
  reviews stream in, under their own Suspense. What still answers 200 for
  an unknown thing cannot do otherwise, and is noindex: `/a`, `/i` and a
  receipt read with the browser's session or token, the agenda's malformed
  date (today, as in the app) and the bridges (`/home/*`).
- `error.tsx` and `not-found.tsx` at the root and in each route group, using
  the design system's empty/error state.

---

## 5. The API (facts you must respect)

- Base URL: `https://api-dev.redoctorapp.com/api/v1`. OpenAPI:
  `https://api-dev.redoctorapp.com/api/v1/docs.json` — read it before
  writing a datasource; it is the contract. **Two APIs since 2026-11-20**
  (Heyscar's): production at `https://api.redoctorapp.com/api/v1` (its own
  host, the `redoctor-3acf8` Firebase project, the real data) and
  development at `https://api-dev.redoctorapp.com/api/v1` (Render, the
  `redoctor-dev` project), which `develop` and local work use (§6
  «Environments»). **The order matters:** on 2026-11-20 Render switched to
  `redoctor-dev` while production still called `api-dev`, and production's
  sessions were rejected (401 `ERR_2005`) until the production web moved
  to `api.`; the installed app recovers with its next build.
- **Any doubt about the contract: the OpenAPI and the API's code together,
  read only** — the sibling clone `../redoctor-api`, branch `dev` (what
  api-dev runs): `git -C ../redoctor-api show dev:<file>`, `grep`, `cat`;
  never a checkout, pull, commit or new file. The OpenAPI says what an
  endpoint takes and returns; the code says what it does (each error's
  `details`, validations, side effects, rate limits). Routes and headers in
  `src/shared/contracts/`, schemas in `src/shared/schemas/`, codes in
  `src/shared/errors/error-codes.ts`, billing's errors per route in
  `src/shared/contracts/billing.docs.ts`. Its `z.object`s are not strict:
  a field it does not know is dropped in silence, never refused.
- Auth: `Authorization: Bearer <Firebase ID token>`. Roles the API knows:
  `SUPER_ADMIN | ADMIN | SPECIALIST | PATIENT`. `GET /identity/me` returns
  `profiles.patient` and `profiles.specialist` (`exists`, `id`, `status`,
  `nextStep`): one account can be both, and `role` describes the specialist
  facet when both exist. Guard by facet, not only by `role` — but the
  facet as `toAccount` derives it: `profiles` where it marks the facet, and
  `role` + `registrationStatus` otherwise, as the app reads them (its
  screens gate by role). The API does not mark a PATIENT account's patient
  facet (2026-10-12); trusting `profiles.*.exists` alone locked patients
  out of `/appointments`.
- Public endpoints used by SSR: `GET /specialists/{id}/public-profile`,
  `GET /specialties/tree`, and `GET /search/specialists` (M16: the
  specialists visible around a point, the first free day first and then
  the nearest, with the nearest office and its next twelve days; it wants
  `lat` and `lng` and one of `search`, `specialtyId`, `name`,
  `specialistId`; `radiusMeters` 100–300 000 or none for the whole country;
  `search` matches specialists' and specialties' names by substring, case
  aside but accents not — «medico» finds no «Médico» —; it takes 30
  requests a minute from one address, measured 2026-10-14). The
  highlights (REDOC-177, `dev` `fe9b343`, 2026-11-15), under the same
  limit: `GET /search/specialists/featured?lat=&lng=&limit=` (the search's
  visible specialists, those with three reviews or more ahead, then by
  rating, consultations finished in 90 days and distance; with a point,
  by rings first — 10, 50, 300 km, then the country —, `meta.radiusMeters`
  the ring the list needed, null without a point or past 300 km; the
  search's own item, `nearestOffice.distanceMeters` null without a point;
  `lat` and `lng` together; `limit` 10, at most 20) and
  `GET /search/specialties/popular?limit=` (`{ id, name, path }`, the
  most booked in 90 days, cancellations aside, each booking for its exact
  specialty; only specialties some visible specialist practises; filled
  from the catalog by name; no figures). Everything about an appointment
  or an invitation needs a session, except reading an invitation by its
  token (the token is the credential).
- **The public agenda and the favourites (2026-11-16, read in the API's
  code):** with no session, `GET /search/specialists/{id}/availability?
  fromDate=` — each office's next twelve days with hours from that day
  (blocked and empty days left out; the full ones should come `available:
  false`, but the API's own TODO still counts every day with hours free,
  so today stays «free» after its last hour) — and `GET /search/offices/
  {id}/slots?date=` — every hour of the day, the booked and the past ones
  `available: false`; both under the search's 30 a minute, read from the
  visitor's own browser. A patient's favourites: `GET /patients/
  favorites/?page=&limit≤100`, `POST /patients/favorites/` `{specialistId}`
  and `DELETE /patients/favorites/{specialistId}` (`removed: false` when it
  was not there).
- **Notifications (M17), as the app reads them:** the inbox
  `GET /notifications/?limit≤100` (no pagination: `{ notifications,
  unreadCount }`, the count the person's and not the list's),
  `PATCH /notifications/{id}/read` (a 404 for one already gone: the list
  is old), `PATCH /notifications/read-all`, `DELETE /notifications/{id}`
  and `DELETE /notifications/` (both idempotent). The live channel is
  Socket.IO at `${API origin}/ws/notifications` — the API's host, not
  `/api/v1` —, websocket transport, `auth: { token: <ID token> }`, events
  `notification:created` `{ notification, unreadCount? }` and
  `notification:unread` `{ unreadCount }`. Measured on api-dev
  (2026-10-14): the server accepts the connection and only then checks the
  token — a bad or missing one gets an `error` event («Unauthorized…»)
  about 70 ms later and a disconnect by the server, which Socket.IO never
  retries by itself —, so the reconnection is the web's own, with a fresh
  token per attempt (2 s doubling to 60 s). The push registers this
  browser with `POST /notifications/device-tokens` (`platform: WEB`, a
  stable `deviceId`, the browser's name, the web's version), says it is in
  use with `POST /notifications/device-tokens/heartbeat` every 12 h
  (`registered: false` = a sign-out from afar) and leaves with
  `DELETE /notifications/device-tokens` before the session ends. A notice's
  `data` carries `kind` and the ids (`appointmentId`, `billingEventType`);
  the web decides by the ids first, as the app does, so a kind born
  tomorrow still works. `POST /notifications/test` fires a real notice to
  the caller when the API has `NOTIFICATIONS_TEST_ENDPOINT_ENABLED`.
- Error envelope: `{ code: 'ERR_xxxx', message, details? }`. Map to a typed
  `ApiError`; translate known codes to our copy (e.g. `ERR_2010` registration
  incomplete, `ERR_5052` subscription required, billing `ERR_50xx/51xx`);
  unknown codes get a generic message **and** a Sentry event with method,
  path, status and code — never the body. An answer a flow handles as part
  of its course (a 404 on a wrong link, another account's appointment, a
  409 explained in place) is declared `expected` in its `apiFetch` call and
  never reported. In place, a failed write says what `failureMessageKey`
  (`app/lib/api/errors.ts`) finds: nothing for a connectivity problem (the
  global notice says it), the code's copy, or the flow's plain «No pudimos…».
- **Retry policy** (mirror of the app): GET/PUT/PATCH retry twice with
  backoff on timeouts, network errors, 408, 429 and 5xx; POST/DELETE retry
  only when the request never reached the server (offline *before*
  sending, or a connection that failed to open — going offline after the
  request left proves nothing). The body is read inside the time budget. A
  POST/DELETE that went out and got no answer is an **uncertain outcome**:
  writes that must not land twice (claim, confirm, cancel, reschedule,
  review, report payment, subscribe) go through a write-once guard that
  looks for what the write would have left before re-sending — after a lost
  answer, a 2xx whose body breaks the contract, or a 5xx alike — and shares
  one run between two taps at the same time.
- **Network failures** are reported once, globally and throttled (one
  neutral notice), never once per widget. Business errors are shown where
  they happen, by code.
- Rate limit: **100 requests/min per IP**. Cache public data on the server;
  request a patient's data from their own device; never poll.
- Times arrive in **UTC**: show them in `America/Caracas`, in Spanish:
  «jueves 1 de octubre de 2026», «3:00 p. m.». Calendar dates
  (`YYYY-MM-DD`) are not instants — never shift them through a timezone.
- Prices are USD with a type (`fixed`, `from`, `range`): «$ 45», «Desde
  $ 25», «$ 25 – $ 50» (compact) and «Desde $ 25 hasta $ 50 (USD)»
  (detailed). Bolívar amounts and bank accounts come from the API's payment
  attempt, never from our configuration.
- **Sprint 14 and REDOC-363 (checked in the API's code, `dev` `56bb6fd`,
  2026-11-02):**
  - Taking a plan is quoted, then confirmed: `POST /billing/me/checkout/quote`
    creates nothing (no subscription, receipt, attempt or use of a coupon)
    and is good for 72 h; `POST /billing/me/checkout` takes the plan and
    reports its payment in one transaction, with an `Idempotency-Key` it
    requires (400 ERR_1009; the same key with another body 422 ERR_1010, a
    key still being answered 409 ERR_1011; a failed run frees the key). A
    quote that no longer holds answers 409 ERR_5125 with `details.reason`
    (`RATE`, `PRICE`, `COUPON`, `BALANCE`, `EXPIRED`) and the new quote in
    `details.quote`, creating nothing; the quoted rate holds while `paidOn`
    falls on a day it was the day's. An upgrade's preview carries its quote
    (`quote`, `payableUsd`, `totalVes`, `destination`) and
    `change-plan` takes `quoteId`, `method` and `payment`; a downgrade with
    offices over the plan answers ERR_5076 unless `acceptOfficeDeactivation`
    (the preview names them, `officesToDeactivate`). Plans carry `priceVes`
    (`{amount, rate, rateValueDate}`); the subscription its plan's limits,
    `openInvoice` and `lastPayment`. A method with no account is `null` in
    `destination` (starting a payment with it: ERR_5129). Do not use
    `POST /billing/me/subscription/checkout` (REDOC-368).
  - `GET /config/support` is public (30 a minute per address), never 404s
    and may come empty. `DELETE /identity/me` answers 204, twice too (an
    admin: 403 ERR_2019). `POST /reviews/appointments/{id}` takes
    `isAnonymous`; `GET /reviews/pending` says `isSensitive`. A booking's
    `specialtyId` is optional. The public profile carries each office's
    `services` and each specialty's `specialtyId`. `GET`/`PATCH
    /notifications/preferences` (`dailySummaryEmail`, specialists).
  - Every request from a browser names it (`X-Device-Id`, ≤128 of
    `[\w.:-]`; the push's device id): the device that acted gets no push of
    its own and its socket events carry `originDeviceId`; the channel also
    emits `data:changed` `{scope, id, originDeviceId}`, much of what reaches
    a specialist since 2026-10-26 comes only that way. Notices of billing
    carry `{kind, billingEventType (dotted), aggregateId}`, kinds with
    variants after them; the push's data adds `notificationId`.
  - The API's CORS (`src/core/http/cors.options.ts`, REDOC-362) is open
    to the origins in `CORS_ORIGINS`, a closed list: `redoctorapp.com` and
    `www.` answer, `localhost` and the Vercel previews do not (checked
    2026-11-02). It allows `Authorization`, `Content-Type` and
    `X-Device-Id` only: `Idempotency-Key` is blocked from redoctorapp.com
    until REDOC-371 ships. The web sends it only where it is required.
- Pending on the API side (do not work around silently; keep the hook
  isolated): `Idempotency-Key` in the CORS (REDOC-371, Sprint 15), the
  Vercel previews in `CORS_ORIGINS` (REDOC-362), invitation
  hardening (REDOC-314/315/316), and a public listing of the visible
  specialists for the sitemap (ids and `updatedAt`; until then the web
  derives it from the public search, `app/lib/data/public-profiles.ts`,
  §13 Decided 2026-10-14), devices addressed by Firebase Installation ID
  besides the registration token (Firebase 13 deprecates the token on the
  web; the API takes tokens, so the web keeps `getToken`, §13 Decided
  2026-10-14 «Notifications»), and the notifications channel checking the
  token before accepting the connection (today it accepts, then refuses).
  The daily-summary opt-out endpoints
  exist (`POST /notifications/daily-summary/unsubscribe|subscribe`) and
  the web's action calls them.

---

## 6. Routes shared with the mobile app: deep links, bridges and `.well-known`

The app and the web share one public URL space on `redoctorapp.com`. The
app declares these paths as App Links (Android) and Universal Links (iOS);
when the app is installed, tapping them opens the app; when it is not, they
open **this web**, which must render something useful.

Every public link is a contract among three: this web serves the page and
the AASA, the app claims the path and maps it to a screen, and the API
writes it into its emails. This section is the one list of them; the app's
docs point here instead of copying it.

### Paths the app opens when installed

| Path | For | On the web | Who sends it |
| --- | --- | --- | --- |
| `/s/{specialistId}` | public | The full profile (M8), its «Agendar cita» toward `/book/{id}` (M15, the web's own) and "Abrir en la app" | the app («Compartir perfil»); emails 14 and 17 |
| `/i/{token}` | patient | Full invitation experience (M4); "Abrir en la app" once the app is published (patients have none in the pilot, §13) | the app (the specialist's WhatsApp); the API's `invitationUrl` |
| `/a/{appointmentId}` | patient (and specialist in the app) | Full appointment experience (M5); its specialist acts on it as the app lets them (finish, no-show, reschedule, cancel, share the invitation), with the patient in full and the way back to the agenda | the app (reminders, confirmation); emails 11–13 and 15 |
| `/panel/subscription` | specialist | «Mi suscripción» (M13): the plan, its state, its notice and the way to pay | billing emails 01–05 and 07–09 (REDOC-356) |
| `/panel/agenda`, `/panel/agenda/{YYYY-MM-DD}` | specialist | «Citas» (M14): the week from laptops up, the day on phones (or `?view=`), «Ver cita» over it by `?appointment=`, «Nueva cita» by `?new=1`; a malformed date is today, as in the app | the daily summary, email 10 (REDOC-359) |
| `/panel/appointments` | specialist | The appointments history (M14); the app opens its «Citas» (since its v0.169.1; an older build, its home) | the panel |
| `/panel/reports` | specialist | The statistics (M14); the app opens its «Estadísticas» (since its v0.169.1; an older build, its home) | the panel |
| `/panel/specialties` | specialist | «Mis especialidades» (M14), read only: each specialty and where its review stands | email 16 (REDOC-360) |
| `/panel/profile` | specialist | «Mi perfil» (M14), read only: whether patients find the profile and, if not, why; the profile as the app shows it to its owner | email 18 (REDOC-360) |
| `/home/*` | app internals | Bridge to the home / store; not a web route | the app's own paths |

The specialist's pages live under `/panel/`, but the app opens only the
ones it shows, **one by one** (the owner, 2026-10-13): the same list in
`universalLinkComponents`, the AASA, `assetlinks.json`'s dynamic rules
(Android 15 and later) and the app's Android manifest (all that Android 14
and older read). The rule:

- **A page of the web's alone is not listed**, under `/panel/` too: it
  opens in the browser, with the app or without it, and needs nothing on
  the app's side. So do `/panel` itself (the web's home of the panel,
  M14) and the receipts, a receipt, the balance and «Mis cupones»
  (`/panel/subscription/invoices[/{id}]`, `/panel/subscription/balance`,
  `/panel/subscription/coupons`, M13), the booking (`/book/{id}`,
  M15: out of `/s/*`, where the app has no booking path, so a shared
  booking link would open the app on a «not found») and the search
  (`/search`, M16; the app claims `/s/*` with the slash, so `/search` is
  not its): no link leaves the web with them, and moving between the
  web's pages never opens the app.
- **A page both have** goes into the app's manifest in the build that
  brings it, and into this list once that build is published: listed
  before, it would open an older build at its home on an iPhone. Then
  Apple's CDN must pick the AASA up (below).
- **The payment (`/pay`) is never listed** (below).

In the app these links need a specialist's session (without one it asks to
sign in; another role stays on its home). "Abrir en la app" uses the same
path: `redoctor://redoctorapp.com/panel/agenda/2026-10-08`.

Paths only the web serves that others write: the daily-summary opt-out
`/daily-summary/unsubscribe?token=…` (the API's `url_baja`, REDOC-359), the
payment `/pay` (the admin's `webPaymentUrl`, REDOC-357) and the home page
(`/?origin=email-14`). Push notifications carry ids, not links.

**A renamed path never dies.** Until 2026-10-12 the specialist's paths were
Spanish (`/suscripcion`, `/agenda[/…]`, `/especialidades`, `/perfil`), the
opt-out was `/resumen/baja`, and the API's `invitationUrl` still points at
`/citas/invitacion/{token}` (REDOC-255), a path nobody served. The web
redirects every old name for good (`next.config.ts`, 308, query kept); the
AASA lists none of them. One exception, on the owner's word (2026-10-13):
`/panel/subscription/pay`, the payment's address for a few hours
(v0.19.0–v0.22.0) before it went back to `/pay`, answers 404 — no link
that leaves the web ever named it (the emails, REDOC-354, 356 and 357 and
the app say `/pay`; REDOC-357's `webPaymentUrl` refuses any `/panel/`
path; without CORS nobody could pay there).

Reserved for the app's internal paths: `/home`. Patient web routes
therefore live under `/appointments` and `/account`, never under those
segments.

#### Adding or renaming a public link

1. **Web:** the page or bridge and its builder in `app/lib/routes.ts`; a
   renamed path gets its redirect in `next.config.ts`; `robots.ts`; the
   e2e. A page of the web's alone ends here.
2. **App** (`redoctor-mobile-app`), for a page it shows too:
   `AppDeepLinks.resolve` and its test, and the path's line in the Android
   manifest (it lists each page).
3. **Web, once that build of the app is published:** the path in
   `universalLinkComponents`, the AASA and `assetlinks.json`'s dynamic
   rules (a test keeps the three equal), and Apple's CDN checked (below).
4. **API:** the email templates (the app repo's `emails/`, zipped to
   REDOC-354) and any link it builds in code (`invitationUrl`, `url_baja`).
5. **The table above.**
6. **In that order:** a copy of the app from before does not know a new
   path, so the list waits for the build that knows it, and the emails
   switch last.

### The payment page is NOT an app path

The specialist pays on the web (M13) at `/pay`, out of `/panel/` on
purpose (the owner, 2026-10-13, after reviewing the panel with the app's
agent): what is the web's alone, and above all paying, must not hang on
exceptions inside the paths the app claims. Charging on the web is allowed
and wanted; what the stores forbid is an **app** charging, or pointing to
a charge — neither the iOS app nor the Android one may (owner,
2026-10-13). So a link to pay must reach this web even on a phone where
the app is installed, and it does on every system with no exception
anywhere: no AASA, no dynamic rule and no app manifest lists `/pay`, and
unit tests keep it out of `isAppOwnedPath`. (For a few hours the page was
`/panel/subscription/pay`, excluded before a `/panel/*`; Apple's CDN still
served the AASA without that exclusion that evening, so an iPhone with the
app would have opened the app there.)

- **Pending in the app (2026-10-13):** every flavor (dev, staging, prod)
  still sells on Android (`InAppPurchases.android`, set on 2026-10-08 to
  try real payments).

The app never links to the page. The billing emails offer it only when
the API's `webPaymentUrl` has a value (REDOC-357: `https://redoctorapp.com/pay`
once CORS is in production; it refuses any path the app could open).

### The `.well-known` files (served from `public/`, byte-exact)

`/.well-known/apple-app-site-association` — **no extension**, `200`,
`Content-Type: application/json`, never behind a redirect, auth or the
`proxy.ts` matcher (exclude `/.well-known`):

```json
{
  "applinks": {
    "details": [
      {
        "appIDs": ["SLAQ84BD94.com.redoctor.mobileapp"],
        "components": [
          { "/": "/s/*" },
          { "/": "/i/*" },
          { "/": "/a/*" },
          { "/": "/panel/subscription" },
          { "/": "/panel/agenda" },
          { "/": "/panel/agenda/*" },
          { "/": "/panel/appointments" },
          { "/": "/panel/reports" },
          { "/": "/panel/specialties" },
          { "/": "/panel/profile" },
          { "/": "/home/*" }
        ]
      }
    ]
  }
}
```

`app/lib/deep-links.ts` (`universalLinkComponents`) lists the same
components in the same order, and a unit test fails if the AASA or
`assetlinks.json`'s dynamic rules drift from it. The specialist's lines are
the `/panel/` lines of the app's Android manifest, one each.

`/.well-known/assetlinks.json` — package `com.redoctor.mobileapp`, relation
`delegate_permission/common.handle_all_urls`, and the SHA-256 fingerprints
of every signing certificate (debug, upload key and Play App Signing). Copy
the current file from the previous repo (`redoctor-connect-care/public/
.well-known/`); the source of truth for fingerprints is Play Console → App
signing plus the upload and debug keystores. Since 2026-10-13 its one
statement also carries the dynamic rules of Android 15+ (Google's
"Dynamic App Links"): `relation_extensions` →
`delegate_permission/common.handle_all_urls` →
`dynamic_app_link_components`, the AASA's components in the AASA's order
(`{ "/": "/s/*" }` … `{ "/": "/panel/subscription" }` …), with only the
keys Google documents (`/`, and `exclude` should one ever be needed: no
comments), and one list per site and app. They narrow what the manifest claims and
never widen it; a malformed one makes Android fall back to the manifest.

Rules: Android verifies the domain from `assetlinks.json`; its routes live
in the app's manifest, narrowed on Android 15+ by the dynamic rules; iOS
reads the **routes from the AASA**, so every new path the app opens needs
the AASA updated **and** Apple's CDN to pick it up
(`https://app-site-association.cdn-apple.com/a/v1/redoctorapp.com`) —
verify with `curl` after deploying, and expect a reinstall of the app on the
test iPhone. Both files are versioned here and have an e2e test that fetches
them and checks status, content type and content.

### The app bridge ("Abrir en la app")

Every shared path renders, besides its content, a way to open the app:

- The scheme link is **the same URL with the scheme swapped and nothing
  else**: `redoctor://redoctorapp.com/a/{id}`. The app only reads the path.
  A domain-less `redoctor://a/{id}` is not valid.
- Always a **button**, never an automatic redirect: iOS asks for
  confirmation and Chrome blocks schemes without a user gesture. On Android
  Chrome use `intent://redoctorapp.com/a/{id}#Intent;scheme=https;package=
  com.redoctor.mobileapp;end` so a missing app falls back cleanly. **As
  built:** the port of the prototype's `app-bridge.js` uses
  `scheme=redoctor` plus `S.browser_fallback_url` (this same page, or the
  Play listing once it exists). Which scheme stays is open (§13).
- Store buttons, the iOS Smart App Banner and any store redirect stay **off**
  while `NEXT_PUBLIC_APP_STORE_ID` / `NEXT_PUBLIC_PLAY_STORE_ID` are empty
  (the pilot runs on TestFlight and Play internal testing).
- On desktop there is no app to open: show the note, not the button.
- The bridge reads nothing from the API and uses no session. Port the logic
  of `app-bridge.js` from the previous repo into a typed React component.

### `?origin=` (measurement) and privacy of links

- Links handed to patients carry `?origin=` with one of:
  `whatsapp-invitation`, `whatsapp-reminder`, `whatsapp-confirm`,
  `whatsapp-admin`, `share-invitation`, `share-admin`, `share-profile`
  (from the app) and `email-11` … `email-15` (from the API's emails, N = the
  email number). The web reads it **only** to tag the PostHog funnel (link
  opened → signed in → claimed → confirmed), then strips it from canonical
  URLs and from anything it shares. The app ignores it.
- `/i/{token}`: the token is a credential. Never log it, never send it to
  analytics or Sentry (Firebase's sign-in window sees it, accepted: §11),
  `noindex`, and the `<meta og:*>` preview is generic
  (brand image, "Tienes una cita en Redoctor") — no names, no dates. Same
  for `/a/{id}`. `/s/{id}` may have a rich preview (name, specialty, photo):
  that is public information.

### Domain cutover (done 2026-10-12)

`redoctorapp.com` serves this web since 2026-10-12 (the Vite prototype
before: the `.well-known` files and static bridges for `/s`, `/i`, `/a` and
`/suscripcion`). The apex is the primary domain and answers directly;
`www.redoctorapp.com` answers 308 to it, path and query kept. Keep it that
way round: the app claims only the apex (`applinks:redoctorapp.com`, the
Android host `redoctorapp.com`), and neither Apple's CDN nor Android's
verifier follow a redirect to a `.well-known` file. Publishing is a push to
`master` (Vercel's Git integration), on the owner's word; `develop`
publishes `dev.redoctorapp.com` (below, «Environments»).

After a deploy that touches a public link or `.well-known`, test production
itself: the e2e `well-known` and `bridges` specs with
`PLAYWRIGHT_BASE_URL=https://redoctorapp.com` (Vercel and `next start` do
not always redirect alike), Google's verdict at
`https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://redoctorapp.com&relation=delegate_permission/common.handle_all_urls`,
and Apple's copy (above; each layer of its CDN keeps it 6 h).

### Environments: `develop` → `dev.redoctorapp.com`, `master` → `redoctorapp.com` (2026-11-20)

One Vercel project, `redoctor` (team `josbert-guedezs-projects`, Hobby;
it was `redoctor-prod`, the name `.vercel/repo.json` still carries), two
branches:

| Branch | Vercel environment | Address | Search engines |
| --- | --- | --- | --- |
| `develop` | Preview | `https://dev.redoctorapp.com` (a domain assigned to the branch) and each deployment's own URL | Kept out: `noindex, nofollow`, `robots.txt` `Disallow: /` |
| `master` | Production | `https://redoctorapp.com` | Indexed |

- **The work goes to `develop`** (§0); `master` moves only on the owner's
  word, by merging `develop`.
- **Variables.** Production and Preview share every value but these.
  `develop` alone overrides (Preview, branch `develop`):
  `NEXT_PUBLIC_APP_ENV=preview` (`isIndexable` false: robots and metadata
  say noindex, which matters because Vercel adds no `X-Robots-Tag` on a
  branch's own domain), `NEXT_PUBLIC_SITE_URL=https://dev.redoctorapp.com`,
  `NEXT_PUBLIC_API_URL` (the development API) and the eight
  `NEXT_PUBLIC_FIREBASE_*` of the `redoctor-dev` project (its web app and
  its VAPID key). Production has its own `NEXT_PUBLIC_API_URL` (the
  production API). Vercel no longer accepts a `NEXT_PUBLIC_` variable as
  a Secret: they are Config. A change applies to the next deployment
  (or a `vercel redeploy` of the latest one); Vercel refuses a
  branch-scoped variable until the branch exists on GitHub. With the CLI,
  feed `vercel env add` `< /dev/null` inside a loop, or it swallows the
  loop's input.
- **Why a domain of its own:** Vercel never created the Git branch URL
  (`redoctor-git-develop-…` answers `DEPLOYMENT_NOT_FOUND`). The domain goes
  through Cloudflare like the apex (the same proxied zone, so Cloudflare's
  settings, such as its email obfuscation, apply to both).
- **Previews are public** (Vercel Authentication off, the owner's call of
  2026-11-20): testers need no Vercel account (Hobby allows one Shareable
  Link per account, for one deployment). `preview.yml` runs on every
  `develop` deployment; `VERCEL_AUTOMATION_BYPASS_SECRET` is set in GitHub.
- **What `dev` reaches today:** its own Firebase project, `redoctor-dev`
  (created 2026-11-20: Google and Apple — the same Services ID,
  `com.redoctor.mobileapp.signin`, with that project's return URL —,
  `dev.redoctorapp.com` among its authorized domains; checked through the
  CSP each environment sends), and the development API (§5). Production
  reaches `api.redoctorapp.com` and `redoctor-3acf8`. Checked 2026-11-20:
  each environment's CSP names its own API, socket and Firebase project,
  and the public e2e specs pass on both. Signing in on `dev` waits for the
  development API's CORS to list `dev.redoctorapp.com` (it listed neither
  it nor `localhost:3000` that day); local development goes through the
  dev proxy and needs none. Local development (`.env.local`) uses the
  development API and `redoctor-dev` too.
- **The Vercel CLI from this machine:** never `vercel link` in the repo (it
  pulls `.env.local`); `vercel link --project <name> --yes` creates a new,
  empty project when the name is not found (it did with `redoctor-prod`,
  removed at once): link a scratch folder to a name `vercel project ls`
  shows and check its `projectId` against `.vercel/repo.json` first.

### Auth return URL

Firebase Auth's `authDomain` should be `redoctorapp.com`, with
`/__/auth/*` proxied to `redoctor-3acf8.firebaseapp.com` in
`next.config.ts` (Firebase's recommended setup for `signInWithRedirect`
under Safari's tracking protection). Register
`https://redoctorapp.com/__/auth/handler` in the Google OAuth client and in
the Apple Services ID. Inside in-app browsers that block OAuth, show the
"open in Chrome/Safari" steps (§1) instead of attempting the redirect.
When the proxy is built, exclude `/__/auth/` from `X-Frame-Options: DENY`
(next.config.ts) and from the `proxy.ts` matcher (`frame-ancestors 'none'`):
Firebase frames `/__/auth/iframe`, and sign-in would break.

---

## 7. Design tokens (the app's theme, verbatim)

All tokens live in `app/ui/tokens.css` as Tailwind 4 `@theme` variables
(the kickoff ships this file). **No raw hex, px or ms outside that file.**
Figma is the source for layout and composition; these tokens are the source
for values. If Figma and the tokens disagree, say so — don't invent a third
value.

### Color scales (50 → 900; `500` is the base)

| Scale | 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| blue (primary) | #E6E6FC | #B0B0F4 | #8A8AEF | #5454E8 | #3333E3 | **#0000DC** | #0000C8 | #00009C | #000079 | #00005C |
| green (secondary) | #EAF7F2 | #BFE0D7 | #9FDAC4 | #74C9A9 | #59BF98 | **#2FAF7E** | #2B9F73 | #217C59 | #1A6045 | #144A35 |
| grey (neutral) | #F2F2F2 | #D8D8D8 | #C5C5C5 | #AAAAAA | #999999 | **#808080** | #747474 | #5B5B5B | #464646 | #363636 |
| white (surfaces) | #FDFDFD | #F8F8F8 | #F4F4F4 | #F0F0F0 | #EDEDED | **#E8E8E8** | #D3D3D3 | #A5A5A5 | #808080 | #616161 |
| error | #FDEDED | #F8C8C8 | #F5AEAE | #F18989 | #EE7272 | **#EA4F4F** | #D54848 | #A63838 | #812B2B | #622121 |
| verified | #ECF2FE | #C3D8FC | #A6C5FA | #7EABF8 | #659AF7 | **#3E81F5** | #3875DF | #2C5CAE | #224787 | #1A3667 |
| warning | #FCF8EA | #F6E9BE | #F2DE9E | #ECCF72 | #E8C556 | **#E2B72C** | #CEA728 | #A0821F | #7C6518 | #5F4D12 |
| orange (accent) | #FFF1E6 | #FFD8B0 | #FFC08A | #FFA454 | #FF9233 | **#FF7700** | #E86C00 | #B55400 | #8C4100 | #6B3200 |
| silver (accent, blue-tinted) | #F2F4F7 | #E0E4EB | #CBD1DC | #B7BECD | #A8B1C2 | **#9AA3B7** | #818CA2 | #626D84 | #4B5468 | #373F4E |

Pure white `#FFFFFF`, pure black `#000000`.

### Semantic aliases — light theme (the one that ships)

| Token | Value | Token | Value |
| --- | --- | --- | --- |
| primary / on-primary | blue-500 / white-50 | secondary / on-secondary | green-500 / white-50 |
| background | white-50 `#FDFDFD` | surface / surface-variant | white-100 / white-300 |
| on-background / on-surface | grey-900 / grey-800 | text-primary / text-secondary / text-disabled | grey-900 / grey-600 / grey-400 |
| text-on-primary / text-contrast | white-50 / #FFFFFF | border / divider | grey-300 / grey-200 |
| success / success-light | green-500 / green-100 | error / error-light | error-500 / error-100 |
| warning / warning-light | warning-500 / warning-100 | verified / verified-light | verified-500 / verified-100 |
| info / info-light | blue-400 / blue-50 | shadow | `rgb(0 0 0 / 0.10)` |

Known open point: the app's screens actually paint Material's scaffold
background `#FBF8FF` (a lilac-tinted white) while its token says `#FDFDFD`;
the app has not decided which one is right. Follow Figma for the page
background and keep the token in one place so the decision costs one line.

A dark theme is **defined in the app but not wired**. Mirror that: define
the dark aliases in `tokens.css` under `@media (prefers-color-scheme: dark)`
guarded by `:root:not([data-theme="light"])`, keep them updated, do not
expose a toggle until asked.

### Typography — Urbanist

Role scale (size / weight / line-height / letter-spacing):

| Role | Size | Weight | Line-height | Tracking |
| --- | --- | --- | --- | --- |
| display-lg / md / sm | 57 / 45 / 36 | 700 / 600 / 600 | 1.12 / 1.16 / 1.22 | −0.25 / 0 / 0 |
| headline-lg / md / sm | 32 / 28 / 24 | 700 / 600 / 600 | 1.25 / 1.29 / 1.33 | 0 |
| title-lg / md / sm | 22 / 18 / 14 | 700 / 600 / 600 | 1.27 / 1.33 / 1.43 | 0 / 0.15 / 0.1 |
| body-lg / md / sm | 16 / 14 / 12 | 400 | 1.5 / 1.43 / 1.33 | 0.5 / 0.25 / 0.4 |
| label-lg / md / sm | 14 / 12 / 11 | 600 | 1.43 / 1.33 / 1.45 | 0.1 / 0.5 / 0.5 |

Compact names the app's screens use everywhere (keep them as aliases so the
two codebases speak the same language): `title-xxxl` 60, `title-xxl` 42,
`title-xl` 36, `subtitle-l` 30, `subtitle-m` 22, `subtitle-s` 18,
`body-xs` 16, `body-xxs` 14, `body-xxxs` 12. Weights: light 300, regular
400, medium 500, semibold 600, bold 700.

### Radii, shadows, motion

- Radii: `xs` 2 (checkboxes, as the app's Material checkbox), `sm` 8
  (alerts), `md` 10 (inputs, 40 px tall), `lg` 12 (compact
  cards), `xl` 20 (cards, inked containers), `2xl` 30 (sheet top corners),
  `full` (pills, chips).
- Shadows (black at the given alpha):
  `xs` = `0 1px 3px 0 / .10`;
  `sm` = `0 1px 3px 1px / .15, 0 2px 2px 0 / .12`;
  `md` (default) = `0 2px 3px 1px / .15, 0 3px 7px 0 / .12`;
  `lg` = `0 4px 6px -1px / .10, 0 10px 15px -3px / .15`;
  `shrink` (small pills) = `0 1px 1px 1px / .15, 0 1px 0.5px 0 / .30`.
- Motion: **200–300 ms, `ease-in-out`** for anything that enters, leaves or
  changes size; 250 ms is the house default. Respect
  `prefers-reduced-motion` (reduce to opacity-only or none).

### Icons

Material Symbols **Rounded**, `FILL 0` by default (`FILL 1` for a selected
or emphasized state), sizes 16 / 18 / 20 / 24. One icon family only. Each
icon is an inline SVG imported from `@material-symbols/svg-400/rounded`
(the `-fill` files for the filled state), rendered through one `Icon`
primitive in `app/ui` that takes size and color from the tokens.

---

## 8. UI rules (the ones that get broken most often)

1. **Search before you build.** `grep` `app/ui` and the module's
   `_components` for the kind of piece you need (Button, Sheet, Card,
   Chip, Input, EmptyState). If one fits, use it; if one almost fits,
   **extend it with an optional prop whose default reproduces the current
   look exactly**; only if nothing comes close, write a new one — in
   `app/ui/<domain>` (or as a primitive in `app/ui`) if two modules could
   use it, in the module's `_components` otherwise.
2. **Nothing appears or disappears abruptly.** Every element that enters or
   leaves (badge, banner, empty state, error, a section that fills in) fades,
   scales or slides in 200–300 ms. Keep the last valid value while an element
   animates out (a counter that goes to 0, a message that is cleared) and
   keep the element mounted across rebuilds so it does not re-enter on every
   render. Skeleton → content with the **same dimensions**: zero layout
   shift.
3. **Never disable a control to mean "busy".** Keep it clickable, show the
   loading state inside it, and guard inside the handler
   (`if (isPending) return`). A greyed-out button reads as broken. Whatever
   can be pressed shows the hand: Tailwind 4's preflight leaves buttons
   with the arrow, so `globals.css` restores `cursor: pointer` on enabled
   buttons; a card or row that only answers the pointer (the landing's
   hover cards) declares `cursor-pointer` itself.
4. **Design tokens only** (§7). No `#hex`, no magic `px`, no inline
   `style={{}}` for things a token or a utility covers.
5. **Mobile first.** Patients arrive from WhatsApp on phones: design at
   360–390 px, then widen. Touch targets ≥ 44 px, 16 px side gutters, no
   horizontal scroll, safe-area aware bottom actions.
6. **Accessibility is part of done:** semantic HTML, labels on every input,
   visible focus, color never the only signal, `aria-live` for toasts,
   WCAG 2.2 AA contrast. New pages run `axe` in their tests.
7. **Copy is design material.** Spanish, warm and direct, from the user's
   side («Tu cita», «Confirmar mi cita»). Buttons say what happens. Errors
   say what went wrong and how to fix it. No developer vocabulary on screen.
   Urbanist draws the ordinal «º» as «o»: write «N.°». An hour takes its
   article: «a la 1:30», «a las 3:30» (`hourAgreement`, through a select in
   the message). The button that tries a failed read again says
   «Reintentar», everywhere (owner, 2026-10-13). Dollars are written the
   locale's way on every page: «$ 36,99», «$ 1.234,50», «$ 30» when whole
   (owner, 2026-10-13).
8. **Sheets and dialogs** go through one `Sheet` primitive
   (`app/ui/sheet.tsx`, since M5: Radix's dialog, dragged down from its
   handle through Motion): bottom sheet on mobile, centered dialog on
   desktop, drag-to-close, keyboard-safe height, primary action always
   visible. One sheet at a time; a sheet that opens another pushes inside
   the same sheet instead of stacking: a flow hands its steps as
   `SheetStep`s (title, body, footer) to whichever sheet hosts it, and the
   host shows `onBack`'s arrow while a step is on screen (the agenda's
   «Ver cita» and the specialist's actions, 2026-11-03).
9. **Empty, error and loading states** are first-class components
   (`EmptyState`, `ErrorState`, `Skeleton`), never ad-hoc text.
10. **Performance budgets** (checked in CI with Lighthouse on the preview):
    LCP ≤ 2.5 s and INP ≤ 200 ms on a mid-range phone over 4G, CLS ≤ 0.05,
    ≤ 150 KB gzipped JS on public pages, images through `next/image`,
    fonts preloaded, no client-side data fetching on public pages.
    Measured on 2026-10-07 (module scripts, gzip, analytics off): `/` 198 KB,
    `/s/{id}` 225 KB, bridges 208 KB, of which React 19 + Next.js 16 are
    ≈140 KB. Sentry adds ≈54 KB and PostHog ≈52 KB where they are on. On
    2026-10-08 the landing weighs 261 KB (242 before Motion and the
    splash; the splash's Rive runtime, ≈56 KB plus ≈360 KB of WebAssembly,
    loads apart and only on a session's first visit). The JS budget is a
    warning in `lighthouserc.cjs` until it is decided (§13).
11. **Animation beyond CSS goes through Motion, through one door.**
    `app/ui/motion` exports `m`, the hooks, `MotionProvider` (mounted where
    the `m` components live; the features load after the first render) and
    helpers that read every timing from `tokens.css`, so CSS and JavaScript
    share one clock and reduced motion collapses both. Entrances (the
    landing's choreography, `(marketing)/_components/choreography.ts`) take
    `--duration-entrance` (500 ms) with `--ease-entrance`, a stronger
    ease-in-out, so pieces settle instead of snapping; UI feedback keeps
    §7's 200–300 ms. A section with several pieces entering on scroll uses
    `Choreographed`: a Motion sequence by selector over server-rendered
    pieces (`data-piece`); the HTML arrives visible, and what is still out
    of view hides after hydration until it enters, as `Reveal` does.
    Nothing imports `framer-motion` elsewhere (lint). CSS keeps what CSS does well: hover,
    the accordion, the menu; the marquee rolls by CSS until JavaScript takes
    it over where it stands, to make it draggable (`RoadmapBelt`, whose
    frame loop runs only while it drives the ribbon on screen). Above the
    fold the hero's pieces enter after the splash; their first frame is
    written into the HTML (`Entrance`, `StaggeredText`), so each carries
    `data-entrance`, and a rule in globals.css shows them settled under
    reduced motion from the first paint — the server cannot know the
    setting — and the landing repeats it in a `<noscript>`. Under reduced
    motion everything is plain content, no entrance. A box taller than the
    screen enters at the share of it the screen can show (`Choreographed`).
    Animated text goes through `StaggeredText`: assistive technology reads
    the sentence, the letters are hidden from it; a price that counts up is
    read whole, never mid-count. Changing page is not Motion's: rule 13.

Composites to mirror from the app (names first, then build when a module
needs them): `Button` (primary / secondary / white / error; small / large;
block; loading), `TextField` (40 px, radius 10, shadow sm, animated error
line), `Sheet`, `Card`, `Skeleton`, `Toast` (floating, top, 5 s,
dismissible), `EmptyState`, `Chip` / `FilterChip`, `StateChip` (positive /
accent / neutral / warning / error tones), `Avatar`, `StarsRating`,
`CountBadge`, `TintedNote`, `DetailRow`, `ScrollFadingEdges` (as built:
`useFadingEdges` + `fadingEdgesClass`, on the tabs that scroll and the
search's strip of days).

12. **Images and Vercel's quota (owner, 2026-10-15).** Vercel bills each
    image its optimizer transforms: only our own static images that are
    shown very often (the landing's) go through `next/image`'s optimizer,
    as static imports (hashed, cached for good). A person's photo or any
    uploaded image is always `unoptimized` (`Avatar`, `Gallery`; a Google
    account photo is asked of Google at the size drawn, `sizedPhotoUrl`),
    and SVGs never are (Next skips them). `next.config.ts` holds the line:
    the optimizer takes `/_next/static/media/**` alone (`localPatterns`),
    nothing remote (`remotePatterns: []`) and few widths, so a request for
    any other image answers 400 instead of spending the quota. Before
    adding an image, ask: static and shown very often? Only then optimized.

13. **Page transitions (owner, 2026-10-16): one animation per kind of
    change, and the colour wipe for the big moments.** The browser's View
    Transitions through React's `<ViewTransition>` (React 19.3, in Next
    16.4: Next navigates inside transitions and hands a `<Link
    transitionTypes>` to React); no JavaScript of ours runs them, Motion
    takes no part, and a browser without them changes the page at once.
    All of it lives in `app/ui/motion`: `view-transitions.tsx` (server-safe:
    pages import it), `page-transitions.css` (every rule and every name),
    `directions.ts`, `skeleton-hold.ts`, `screen-wipe.tsx`,
    `navigation-progress.tsx` (+ `navigation-events.ts`); client code
    imports these files directly, never through the Motion barrel. What
    each change gets:
    - **Any page:** `PageTransition` around what the page shows under its
      bars, never the bar: the old page leaves in 150 ms, the new one rises
      14 px into place (400 ms, the entrance curve); the same page with new
      content (a search answered, data arrived) crossfades. The landing
      only fades (`entrance="fade"`): its pieces bring their own entrance.
      **Every new page wraps its content in it** (a `not-found` too).
    - **A layout that wraps its pages in an element** wraps that element
      in `FrameTransition` (as `PageFrame` does with its `<main>`). React
      runs a <ViewTransition>'s enter or exit only when no element of what
      is inserted or removed contains it: a page inside a layout's `<main>`
      cannot leave when the whole layout goes (the panel's and the
      subscription's frames, «Mis citas»), so the frame leaves and arrives
      in its place; between pages of the same frame it stays still. Name
      nothing inside an element that may leave with it expecting an exit.
    - **A step forward or back:** `StepTransition step={…}` around the
      step's title and its content (not its count or progress bar), and
      every change of step through `moveStep('forward' | 'back', change)` —
      a state, or a `pushState` (Next syncs it inside a transition): the
      shared axis, 40 px sideways (the booking, the payment, the sign-up).
      A link that walks a sequence says its way with `transitionTypes=
      {[navForward]}` or `{[navBack]}` (the agenda's days). The browser's
      own back and forward rise, as any page.
    - **One thing on two pages:** `SharedTransition` with the same
      `sharedNames.…` on both, and it travels (a search result's photo and
      name to its profile, and back). A name exists once per page.
    - **The bars hold still:** each kind has its name (`vt-site-header`,
      `vt-site-header-inverse`, `vt-landing-header`, `vt-search-header`,
      the panel's three layers — its surface, the mark that slides to the
      section on screen, the names above it); a bar only one page has
      fades. A new bar takes its own `vt-*` name in page-transitions.css.
    - **Data read in the browser:** `useSkeletonHold(pending)` beside the
      pending check (`if (query.isPending || holding)`), and the skeleton
      crossfades into the content (React waits for a running transition
      first). Whatever watches an element that mounts with the content
      follows the element's mount (a state ref, as `useInfiniteScroll`),
      never only the data. A view that scrolls to its top or focuses its
      heading does it in a layout effect (`useFocusHeading`), before the
      transition captures it.
    - **While the server answers:** a thin line along the top after
      150 ms (`NavigationProgress`, mounted once in app/providers.tsx).
    - **The big moments:** `wipeScreen({ tone, whileCovered })`, the app's
      ScreenWipe — a circle of colour from the control pressed covers the
      screen, the change happens under it (`nextNavigation(ms)` to open
      once a new page lands), and it opens through the same point. Blue
      (`primary`) to sign in or out; green (`success`) for what went well:
      an appointment booked, the sign-up finished, an invitation claimed, a
      payment reported or a plan activated. Once or twice a visit, never
      for an ordinary change, and always after the API said yes: an error
      is said where it happened, never under the colour. **Nothing the
      moment changes reaches the screen before the colour does:** the
      circle starts as a dot on the control pressed, and whatever moves
      there in its first frames reads as a flicker. The control stays busy
      until the page moves on (`loading={mutation.isPending ||
      mutation.isSuccess}` when the success always leads to the wipe); data
      the moment changes is read again inside `whileCovered` (the account
      after a sign-up, the billing after a payment); a session that arrives
      in place is held (`useSignInArrival` returns the session the page
      renders from); the sign-in buttons keep the order and the chip they
      appeared with; the account menu stays open for the colour to cover
      it. The colour is whole while it covers: its mask exists only while
      it opens, the hole's soft edge inside the hole.
    - **Less motion:** the tokens drop every distance and movement and keep
      the fades; no wipe. Safari's own swipe back runs alone (the page's
      transition steps aside, `data-native-transition`), and `<html>`'s
      smooth scroll is off while Next moves to a new page's top
      (`data-scroll-behavior`).
    Timings are tokens (`--duration-page-*`, `--duration-axis`,
    `--duration-morph`, `--duration-wipe-*`, `--ease-exit`, `--ease-enter`,
    `--ease-wipe-*`); the live demo of the ten options the owner chose from
    is in the memory notes.

---

## 9. Data, state, i18n and forms

- **TanStack Query**: keys by domain and id (`['appointment', id]`,
  `['invitation', token]`), `queryOptions` and mutations in
  `app/lib/queries/<domain>.ts`, explicit `staleTime`, invalidate
  after every write, optimistic updates only where the app does them. No
  global stores for server state.
- **Session** (`SessionProvider` in `app/ui/auth`, mounted by
  `app/providers.tsx`; `app/hooks/use-session.ts`; `<RequireSession>` from
  `app/ui/auth` in the layout of each segment that needs it): Firebase
  Auth loaded on demand (`app/lib/firebase/client.ts`, `import()` so the
  landing's JS stays without it) and only where it has something to say
  (2026-10-15): at once when the session hint says this browser has a
  session; otherwise the page starts signed out and Firebase loads when a
  page offers to sign in — the sign-in buttons call `prepareSignIn` as they
  appear and wait for `firebaseReady`, so the provider's window still opens
  inside the tap on Safari — or when the hint appears while the page was
  away (a sign-in in another tab). A visitor who never signed in loads none
  of it (on phones and Safari, Firebase's getAuth also opens its sign-in
  frame at start: some 130 KB more). `onIdTokenChanged`, the token never
  stored by the web (`app/lib/auth/token.ts` asks Firebase for a fresh one),
  `/identity/me` through TanStack Query keyed by uid, resolved **before**
  the first paint of any authenticated route (the segment's skeleton; never
  a flash of the wrong UI), facet guards (the facets `toAccount` derives
  from `profiles`, or from `role` and `registrationStatus` when `profiles`
  does not mark one, §5; an admin passes the specialist gate), "return to
  where you were" through a same-origin `redirect` query only — the whole
  address, its query too (the plan a link asks for, a list's filters), but
  never a search box's text nor `?origin=` (`returnPath`, 2026-10-13):
  Firebase's sign-in window receives the sign-in page's address whole (its
  `redirectUrl`), so nothing a person typed rides in it. Signing in
  opens the provider's window (`signInWithPopup`: Safari and iOS are fine
  with it; the redirect flow waits for the `/__/auth/*` proxy of §6).
  Inside Instagram's or Facebook's browser the buttons give way to the
  steps to open the link in Chrome or Safari. A cookie `redoctor-session=1`
  (nothing else in it) tells the server a session is likely, so the bar
  renders a placeholder instead of «Entrar» until Firebase answers. A
  second one, `redoctor-panel=1`, says the session is a specialist's (or an
  admin's), written once `/me` answers and forgotten with the session: the
  landing sends that browser to `/panel` on the server (§1), and the public
  profile holds its booking line until the session is known. The
  last provider used wears «Última vez» and goes first (localStorage).
- **Notifications** (`NotificationsProvider` in `app/ui/notifications`,
  inside the session; `app/hooks/use-notifications.ts`): one query keyed by
  the Firebase uid (`['notifications', 'inbox', uid]`) feeds the bell and
  the menu; the live channel puts each new notice on top of the cached
  inbox and moves the count, the writes move the inbox at once and tell
  the API after (a refusal reads it again, or puts the row back; emptying
  waits for the API). A notice names what it leaves stale
  (`app/lib/notifications/effects.ts`): the appointments (and a
  specialist's statistics), the subscription and the session for a billing
  notice, the session for a profile notice, a patient's pending reviews
  when a consultation ends — invalidated by key prefix, once per target,
  600 ms after the last notice; also for what arrived while the tab was
  hidden, found by reading the inbox again on the way back. The signals
  (`data:changed`, REDOC-358) name what to read again by their scope
  (`signalTargets`); after 15 s without the channel everything is read
  again. A notice or a signal this browser caused (`originDeviceId`, the
  `X-Device-Id` every request carries) shows no banner, and the tab that
  wrote reads nothing again — another tab of the same browser does
  (`app/lib/notifications/local-writes.ts`). A push tapped is read by its
  `notificationId`. The first inbox
  is the past and refreshes nothing. Opening a notice reads it and goes
  where its ids lead (`destination.ts`); the inbox is a menu, never a page,
  and shows no banner while open.
  Sign-out runs first what registered to run before it (`addSignOutTask`,
  four seconds at most, with the reason: the person's, the API's refusal,
  a device revoked from afar) — the push drops its device while the token
  is still valid —, then clears the Query cache, the hint, the PostHog
  identity and Sentry's user — also when Firebase ends the session by
  itself (another tab, a revoked account) or another person signs in. The
  `/me` reader
  (zod and the contract) loads on demand, with the first signed-in page;
  the account's rules live apart, without zod (`app/lib/auth/account.ts`).
  «Entrar» in a page's bar brings the person back to that page.
- **i18n**: next-intl, locale `es`, messages in
  `app/lib/i18n/messages/es.json` with **dot keys that mirror the app's
  `assets/translations/es.json`** (e.g. `appointments.confirm.title`) so
  copy can be shared with the app. Dates and numbers through `Intl` with
  `es-VE` and `America/Caracas`. No string literal reaches the user.
  Client components only see the namespaces sent to the browser: the
  ones every page needs (`clientNamespaces` in
  `app/lib/i18n/client-messages.ts`, sent by the root layout) and, for a
  page whose client components read more, its own (`pageNamespaces`,
  wrapped in `MessagesScope` from `app/ui`). A client component reading a
  namespace that was not sent shows the raw key in production while a test
  that loads the whole catalog passes: a page's flow is tested with
  `renderWithPageMessages` (`tests/render.tsx`), which sends only what the
  page sends and fails on any key it lacks. Server components may read any.
- **Forms**: react-hook-form + zod schemas from `app/lib/schemas`;
  validate on blur, show the error under the field, disable nothing;
  Venezuelan ID (`V/E/P/J/G` + 6–8 digits) and phone (`+58`) validators live
  in `app/lib/format`.
- **Analytics (PostHog)**: events named `web_<area>_<action>`
  (`web_link_opened`, `web_signin_completed`, `web_invitation_claimed`,
  `web_appointment_confirmed`, `web_search_performed`), with `origin` and
  `role` as properties. **Never** names, emails, phones, IDs, tokens,
  appointment reasons, nor what a search looked for or from where (a
  search says only its kind — a text or a specialty —, the kind of point
  and how many it found). The final event list is closed in M12 before
  building funnels.

---

## 10. Quality gates and tooling

Scripts (all must pass before anything is called done):

```
pnpm dev            # next dev (Turbopack is the default bundler in Next 16)
pnpm build          # production build (fails on type or lint errors)
pnpm start
pnpm typecheck      # next typegen + tsc --noEmit
pnpm lint           # next typegen + eslint . (route types must exist first)
pnpm format         # prettier --write .   (format:check in CI)
pnpm test           # vitest run
pnpm test:e2e       # playwright test
pnpm check          # typecheck + lint + format:check + test + build
```

- **Husky**: pre-commit → lint-staged (`eslint --fix`, `prettier`);
  pre-push → `pnpm typecheck && pnpm test`. Never `--no-verify`.
- **CI (GitHub Actions)**: `pnpm check` on every PR and push to master
  (`ci.yml`, building with `.env.test`); Playwright and Lighthouse against
  each Vercel preview, every `develop` deployment since 2026-11-20
  (`preview.yml`, on `deployment_status`; Lighthouse
  blocks third parties so CI traffic never reaches analytics or Sentry);
  `pnpm audit` every Monday (`audit.yml`); Renovate weekly (`renovate.json`,
  majors wait for approval). Locally Playwright builds and serves the app
  on :3300, never on :3000 (`pnpm dev`'s, which it would otherwise reuse);
  a server started by hand on :3300 must be stopped.
- **Tests**: domain logic, mappers and zod schemas (unit); `app/ui`
  primitives (component + axe); every API call behind MSW; e2e for the
  `.well-known` files, the public pages and, signed in, the critical
  patient path (open `/i/{token}` → sign in → claim → confirm,
  `critical-path.spec.ts`) and every link that needs a session
  (`session-links.spec.ts`, §1). A signed-in spec imports `test` from
  `tests/e2e/signed-in.ts`: Firebase's SDK runs whole through its popup
  flow while Google's and Apple's window and Firebase's endpoints answer
  in the browser (`fake-provider.ts`); the API answers from a store over
  the unit tests' MSW handlers, so what one page does is there on the
  next (`fake-api.ts`); the live channel connects and stays quiet; a CSP
  violation or an uncaught error fails the test. Pages read on the server
  (`/s`, `/book`) still read api-dev's test profile.
- **Definition of done**: `pnpm check` green · a11y checked · i18n keys
  added · tokens only · budgets respected · no `console.*` left · README /
  `.env.example` / this file updated if something changed · the change was
  requested or approved.

---

## 11. Security and privacy

- This is a **health** product. Collect the minimum, show the minimum,
  retain the minimum. Appointment reasons never appear in previews, emails
  the web triggers, analytics or logs.
- Sentry: `sendDefaultPii: false` (in v11: every `dataCollection` category
  off, local variables included), no tracing, screenshots or replays,
  user = id + role, `beforeSend`/`beforeBreadcrumb` scrub `/i/{token}`, the
  API's `/scheduling/invitations/{token}` and every query string
  (`app/lib/observability/scrub.ts`); console breadcrumbs are dropped.
  Unknown API codes are reported with method, route template, status and
  code only.
- PostHog: no autocapture of text, `person_profiles: 'identified_only'`,
  identify by user id only, mask inputs in any session recording (off by
  default). As built: no pageviews either (URLs can carry tokens), no
  surveys, flags or external scripts, `localStorage` persistence and URLs
  scrubbed in `before_send`. Turn on "Discard client IP data" in the
  PostHog project.
- HTTP headers: a strict CSP with a per-request nonce set in `proxy.ts`
  (allow Firebase Auth, PostHog, Sentry, Google Fonts, the API over HTTPS
  and over WebSocket — `wss://` of its origin, for the notifications'
  channel — and, only with the VAPID key, Cloud Messaging's registration
  origins; `'wasm-unsafe-eval'`
  so the splash's Rive runtime can compile WebAssembly, never eval — zod
  runs `jitless`, set in `instrumentation-client.ts`, so its own check for
  eval leaves no violation, and an e2e test keeps the public pages at
  zero), and in
  `next.config.ts` HSTS, `frame-ancestors 'none'`,
  `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive
  `Permissions-Policy`.
- No secret ever reaches the browser: only `NEXT_PUBLIC_*` variables are
  public, and the only ones that exist are public by design (Firebase web
  config, PostHog key, Sentry DSN, store ids). Server-only variables are
  validated in `env.ts` and never imported from client code.
- Firebase web API key: restricted by HTTP referrer (2026-11-20) to
  `redoctorapp.com`, `redoctor-3acf8.firebaseapp.com` (the sign-in handler
  runs there and calls Firebase with the key), `api-dev.redoctorapp.com`
  (the API's docs sign in with it) and `localhost:3000`; its APIs are the
  list Firebase put on it. Checked from outside: any other site, or none,
  gets 403. The keys of every platform are in §13, Decided 2026-11-20.
  The search's Google
  keys (M16) are two: **Places is asked by the web's server alone**
  (`GOOGLE_PLACES_API_KEY`, never `NEXT_PUBLIC_`: the Place Autocomplete
  and Place Details web services the app calls, Venezuela only; the app's
  key serves for now, on the owner's word of 2026-10-13, to be restricted
  by IP or replaced by one of the web's own before launch), and **the map
  needs a browser key** (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`), a **new** key
  restricted by referrer the same way with the Maps JavaScript API — the
  app's key cannot serve: it is restricted to the APIs the app uses, and
  Google refuses it for this one (`ApiTargetBlockedMapError`, measured
  2026-10-14; the map then says «No pudimos cargar el mapa», through
  Google's `gm_authFailure`). Without the Places key the box offers no
  places; without the map key the map stays off; with the map key, and
  only then, the policy lets Google's origins in
  (`app/lib/security/csp.ts`), and the API's script carries the page's
  nonce.
- **A notice's words may name a patient** (its title and body): they go
  to the inbox, the banner and the browser's notification, never to
  analytics, Sentry or a URL; what leaves the page about a notice is its
  id. The push's device token and the push subscription are credentials
  like the ID token: the token travels to the API alone, and the browser
  drops it when the person signs out. The device id is this browser's,
  made once and never sent anywhere but the API.
- **This browser's device id** (the push's, a UUID made once) travels in
  every request to our API (`X-Device-Id`, REDOC-358) and nowhere else.
- **A payment left halfway** (`app/lib/billing/payment-draft.ts`, the
  owner's call of 2026-11-02) holds the reference and where the payment
  came from: in this browser's localStorage for seven days at most, one
  account's at a time, forgotten when the payment ends, on sign-out and
  when another account signs in; never sent anywhere.
- **The device's position** is asked for only on a tap («Usar mi
  ubicación»; `Permissions-Policy: geolocation=(self)`), rounded to two
  decimals — about a kilometre — before anything keeps it, and travels
  only in the search's own address and to the API as the search's point.
  What this browser remembers (the last place, the last searches) stays in
  its localStorage.
- **Firebase's sign-in window sees the page's address (accepted, owner,
  2026-10-13).** `signInWithPopup` hands the address of the page it opens
  from, whole, to the auth handler as `redirectUrl`
  (`redoctor-3acf8.firebaseapp.com/__/auth/handler`: Google, for our own
  project, over HTTPS; read in `@firebase/auth`). On `/i/{token}` the
  sign-in buttons are on the invitation's page, so the token goes with it
  (and inside `redirect` on the hop through `/sign-in` or `/sign-up`).
  Nothing of ours records it, and what a person typed never rides along
  (`returnPath`, §9). Keeping it out would mean opening the window from an
  address without the token, inside the tap (Safari blocks a window
  opened later): only if the threat model changes.
- Dependencies: `pnpm audit` in CI, Renovate weekly, lockfile committed.

---

## 12. Environment variables (validated in `app/lib/env.ts`)

Environments: `development` (local), `preview` (the `develop` branch at
`dev.redoctorapp.com`, §6 «Environments»), `production` (`redoctorapp.com`).
Production uses the production API and `redoctor-3acf8`; preview and
development use the development API and `redoctor-dev`. The
`NEXT_PUBLIC_FIREBASE_*` rows below give production's values; `develop`
(Vercel) and local development (`.env.local`) carry `redoctor-dev`'s.

| Variable | Scope | Value / notes |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_ENV` | all | `development` · `preview` · `production`; `develop` overrides it to `preview` (noindex) |
| `NEXT_PUBLIC_SITE_URL` | all | `https://redoctorapp.com` (canonical, OG, deep links); `develop` overrides it to `https://dev.redoctorapp.com` |
| `NEXT_PUBLIC_API_URL` | all | Production `https://api.redoctorapp.com/api/v1`; preview (`develop`) and development `https://api-dev.redoctorapp.com/api/v1` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | all | `AIzaSyCt6Rzgu06_atWspSTVq2jZxPWSk9shxqI` (web app of project `redoctor-3acf8`; restrict by referrer) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | all | `redoctorapp.com` once the `/__/auth/*` proxy exists; `redoctor-3acf8.firebaseapp.com` meanwhile |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | all | `redoctor-3acf8` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | all | `1:640755008477:web:3a195209f27154b9e56c34` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | all | `640755008477` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | all | `redoctor-3acf8.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | all | `G-3ZB1NQ7NHG` (Analytics stays off unless asked) |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | all | From the PostHog project Josbert creates; empty disables analytics |
| `NEXT_PUBLIC_SENTRY_DSN` | preview, production | Empty in development disables Sentry |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | CI only | Source-map upload; never in `NEXT_PUBLIC_*` |
| `NEXT_PUBLIC_APP_STORE_ID` / `NEXT_PUBLIC_PLAY_STORE_ID` | all | **Empty during the pilot** (TestFlight / internal testing). Play id will be `com.redoctor.mobileapp` |
| `NEXT_PUBLIC_IOS_BUNDLE_ID` | all | `com.redoctor.mobileapp` |
| `NEXT_PUBLIC_APPLE_TEAM_ID` | all | `SLAQ84BD94` |
| `NEXT_PUBLIC_ANDROID_PACKAGE` | all | `com.redoctor.mobileapp` |
| `GOOGLE_PLACES_API_KEY` | all (server only) | Google Places for the search's places (M16), asked by the web's server; never `NEXT_PUBLIC_`. The app's key for now (§11). **Empty** = the box offers no places |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | all | The search's map (M16): a browser key of the web's own, restricted by referrer, with the Maps JavaScript API. **Empty** = no map |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | all | Optional: a Cloud map style for the search's map; without one, Google's `DEMO_MAP_ID` (Advanced Markers need one) |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | all | The web push of the notifications (M17): the project's public VAPID key (Firebase Console → Project settings → Cloud Messaging → Web Push certificates). Public by design. **Empty** = no push; the bell, the inbox and the live channel work all the same |
| `API_PROXY_TARGET` | development only | Dev-only proxy for authenticated calls (the API's CORS answers the production origins only, REDOC-362); must be absent in preview/production. Without it, `next dev` proxies to `NEXT_PUBLIC_API_URL` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | GitHub Actions secret | Only if previews have Deployment Protection: Playwright and Lighthouse use it for one request and browse with Vercel's cookie. Set since 2026-11-20 (previews are public meanwhile) |
| `PLAYWRIGHT_BASE_URL` · `E2E_SPECIALIST_ID` | testing | Run the e2e suite against a deployed URL; the public profile the e2e and Lighthouse runs use (api-dev's test profile by default) |

`.env.example` lists every variable with a comment; `.env*.local` are
git-ignored. Vercel holds the preview/production values. Client components
read public values from `app/lib/public-env.ts` (each `process.env.NEXT_PUBLIC_*`
written out in full, or Next.js does not inline it).

---

## 13. Open decisions — ask, don't assume

1. The page background: `#FDFDFD` (token) vs `#FBF8FF` (what the app paints).
2. PostHog event list and funnel definition (M12).
3. Patient screens design (Figma) — the designer is working on them; the
   landing design and copy are hers too («Landing de Redoctor» doc).
4. The API's CORS for the previews, now `dev.redoctorapp.com` with the
   development API (REDOC-362; `redoctorapp.com`
   and `www.` are allowed, checked 2026-11-02) and for `Idempotency-Key`
   (REDOC-371); until then the dev-only proxy stays for development.
   REDOC-357 (the configuration endpoint) shipped: the web reads its
   support lines (§13, Decided 2026-11-02).
5. Legal texts (privacy, terms, account deletion) — the lawyer's review of
   the drafts of 2026-10-14 (Decided, «The legal pages (M10) as drafted»):
   the company's identification (`legal.entity`), the citations, the
   figures chosen as defaults and the fiscal-invoice line. The pages show
   the drafts meanwhile; the identification stays a bracketed placeholder
   until the owner fills it.
6. Store ids — empty until the apps are published.
7. The JS budget of §8.10: 150 KB gzip is below what React 19 + Next.js 16
   weigh on their own (≈140 KB); today's public pages ship 198–225 KB.
   Decide the budget (and whether Sentry and PostHog count) before M12.
8. The Android `intent://` scheme: `https` (§6 text) or `redoctor` (what the
   prototype shipped and the port does).
9. The daily-summary opt-out link: the web serves
    `/daily-summary/unsubscribe?token=…` (the API's own words) and redirects
    the first name, `/resumen/baja`. REDOC-359 must be updated so the API's
    email builds the new one (`url_baja`), confirmed by Heyscar; the
    endpoints (`POST /notifications/daily-summary/unsubscribe|subscribe`)
    are in the OpenAPI already.
10. Figma vs this file: the Snackbar is filled with color (blue, green, red,
    yellow, dark grey with white text) while our Toast is a light card; the
    «secondary» button is blue outline in Figma and green in §8.
11. A chosen card's description (`ChoiceCards`: «Soy Ana Pérez.» under
    «Para mí»): grey-600 on the chosen blue-50 measures 3.8:1, below AA's
    4.5:1 (found by the signed-in e2e, 2026-10-17; unchosen, on white, it
    passes). grey-700 would measure 5.5:1, the card's own blue 8.4:1. The
    e2e lists it apart (`pendingContrast`, tests/e2e/helpers.ts) until
    decided.

### Decided (2026-10-08)

- **Stars color:** `warning-500`. The app's `#F9BF24` stays out of
  `tokens.css`.
- **iOS and the specialist bridges:** no change to the prototype. The
  domain moves to this web as soon as possible, and this web must be ready
  for it (§6 "Domain cutover"). It moved on 2026-10-12.
- **Unknown ids under a valid route answer 200 + `noindex`:** accepted
  then. Since 2026-10-14 an unknown profile is a real 404 (§4; Decided,
  2026-10-14, «The profiles' SEO and the real 404»).
- **First steps are development:** Vercel, Sentry, PostHog, the GitHub
  secret and Renovate wait until the web works in development. Vercel went
  first, with the domain, on 2026-10-12 (§6 "Domain cutover").
- **The landing (M9) follows the middle mockup of Figma «LANDING PAGE»**
  (`4464:341`), copy included, over the landing doc's copy; the bar stays
  as designed for now. No mobile design exists: the phone layout is ours.
  Where the mockup and the tokens disagree, the tokens won and the gap is
  listed here for the owner: radius 80 → `2xl` (30), 25 → `xl` (20),
  15 → `lg` (12), except the hero's search bar, a pill as the owner's
  screenshot of the mockup shows it (2026-10-08; the node says 15); the
  80 px hero line got its own token (`display-xl`);
  brand green on white is text only as `green-700` (the 500 fails AA, as
  the doc warns), and the green card of «Del mensaje a la consulta» is
  `green-600` so its white text reaches 3:1; the landing's buttons use the
  new `shape="soft"`. Sample data
  on that day: specialties, plans and prices (the mockup's; the doc keeps
  prices off the landing while the app links here, §6), the footer
  channels (REDOC-357), the plans' one-line descriptions (not in the
  mockup); and «Entrar», «Comenzar», «Seleccionar plan», the search and
  the chips visual until their modules existed. Since 2026-10-14 the
  search and the chips (M16), the plans and «Comenzar» (Decided,
  2026-10-14) are live; the footer channels still wait for REDOC-357.
  Two sections are deliberately smaller than the mockup
  (owner's request, same day): «Del mensaje a la consulta» (container
  64 rem, title 42 px, words sized by the card through container queries)
  and «Así de simple» (container 56 rem, one type step smaller, 40 px
  badges). The trust cards keep words and picture in separate areas, so a
  longer line grows the card instead of running under the illustration.
  The designer's update of 2026-10-08 (same frame, `4464:341`; `4585:3077`
  is her copy of the previous version) is in: the second trust card is
  brand green (green-500, the owner's decision the same day over a
  green-700 that passed AA: its 16 px white words measure 2.8:1, and the
  e2e audit lists that card as its one accepted contrast exception) and
  the third blue with white words, and the plans show a bigger price
  (42 px), 16 px words and benefits and a visible «Recomendado» tag. Two slips of that update stay out: the second
  and third plans both named «Corporativo» (the second keeps «Profesional»)
  and prices with a decimal point (the locale's comma stays, §5).

- **Animation (2026-10-08): Motion, not GSAP**, through `app/ui/motion`
  (§8.11). GSAP only if a piece ever needs pinned or scrubbed scroll or SVG
  morphing, and then isolated in that piece.
- **The splash (2026-10-08):** the app's `splash_logo.riv` over the landing
  only, on a session's first visit (session cookie `redoctor-splash`): the
  logo's entrance (`Timeline 1`, 1.5 s as measured — the runtime never
  reports a one-shot timeline's end, so the veil counts from `Play`; the
  app's waiting bob, `Timeline 2`, has nothing to wait for here) and a
  200 ms fade; a tap or Escape skips it; no veil under reduced motion, nor
  on 2G or with data saving on; never on `/i`, `/a`, `/s`. The runtime's
  WebAssembly (~360 KB gzip) is served from this origin and preloaded; the
  CSS alone fades the veil at 2.5 s when JavaScript never runs.
  Then the hero's choreography (`(marketing)/_components/choreography.ts`):
  the bar slides down, the slogan's first line enters letter by letter and
  the second word by word, the search bar fades up and the specialist rises
  out of it, the chips enter from the middle of the row outwards, and the
  cursor sweeps in from below right along a curve and clicks every 5 s.
- **The sections' entrances (2026-10-08)**, one `Choreographed` each, on
  scroll, every piece on `--duration-entrance`: «Del mensaje a la consulta»
  fades its box in, the side cards slide out from behind the middle one and
  the photos come in from their card's edges 200 ms apart; on hover each
  card hides its photo a little and grows its words (CSS on `translate`
  and `scale`, which Motion's `transform` never touches). «Así de simple»:
  each role card builds itself (the patients' card 100 ms behind): the
  avatar pops in, the words rise, the four steps are dealt one from under
  the other 100 ms apart — the words block is opaque and above them, so no
  step ever paints over text — with their badge popping 67 ms after its
  row, then the button. Hover: the avatar nods, the steps lean right in a
  67 ms cascade; a step lifts, its badge's tint sweeps across the row from
  the left (a `::before` scaled from the left edge, 300 ms) and its words
  take the tone's lightest shade that keeps 4.5:1 on that tint (blue-500,
  green-700, orange-800, warning-800). «Sí, puedes confiar»: the chip pops,
  the title and paragraph rise, the first card fades up and the other three
  come out from behind the card above them, or else the one before (offsets
  measured from the layout: `Choreographed` takes `hidden` as a function
  of the box; no card crosses over another's words), each
  number popping 67 ms after its card and each picture rising from the
  card's bottom edge 150 ms after; hover lifts the card, its picture peeks
  up and a wave of the opposite surface washes over it (a `::before` whose
  `clip-path` circle or ellipse grows from the wave's origin): green up
  from the bottom on the first, white from the top right on the second,
  white from the bottom left on the third, green out of the specialist's
  circle at the bottom centre on the fourth. «Prepárate para lo que
  viene»: the rocket flies in on one arc
  from below left, the lead line and the title rise, the pin drops, and the
  cards land on the rolling ribbon from the right 100 ms apart with their
  badges popping after. The ribbon can be dragged (`RoadmapBelt`:
  JavaScript takes the CSS marquee over where it stands, four copies so a
  drag of a screen's width either way finds cards, the same pace, paused
  under the pointer or a visible focus; since 2026-11-16 a flick glides on
  and slows into that pace, below; not on touch screens, where it scrolls
  by hand);
  hover lifts a card, grows its badge and fills the card with the badge's
  tint growing out of the badge (a `::before` clipped to a circle centred
  on it), the green words one shade darker to keep AA on the tint (green-500
  since 2026-11-16). «Elige
  el plan ideal»: the box fades in, the chip, title and line follow, the
  recommended plan grows into place and the other two slide out from
  behind it (measured, so in a column they come from above and below it),
  each price counts up from zero as its card lands (a MotionValue in the
  sequence writing the locale's format into the amount's span), the tag
  pops, the benefits step in 70 ms apart and the buttons rise. «Preguntas
  frecuentes»: the chip, title and line, then the questions step in from
  the left 70 ms apart, each chevron turning into place with its row
  (Motion's `transform` on top of the open state's `rotate`), each
  separator — a drawn line, not a border — drawing itself from the left a
  beat after, and the first answer, open on arrival, settling in under its
  question; hover steps a question right and grows its chevron. Nothing
  hides after it has painted: a section already on screen when the page
  loads (a reload keeps the scroll) shows no entrance, by design (§8.2).
- **The bar docks (2026-10-08, owner's request, no mockup):** at rest the
  links sit beside the logo, not centred. Once the hero's search bar slips
  under the bar (`heroSearchId`, watched by an IntersectionObserver
  through `useSyncExternalStore`), the bar rises to the top edge and widens
  to the screen at the same height, the wordmark narrows to the «Re» mark
  (`public/brand/logo-mark.svg`, the app's `logo-short` with blue letters;
  the width is measured and animated by Motion, the two cross-fade), a
  search of its own (`SearchBar variant="bar"`, inert until then) opens
  right beside the mark (since 2026-11-16; it was centred in the free room
  before) and takes the free room, which slides the links over to
  «Entrar». CSS transitions on `data-docked`, 300 ms, house
  curve; scrolling back undoes it. Two search landmarks need two names
  (`landing.hero.search.barLabel`). Its specialty field hints «Especialidad»
  alone (2026-10-13; the hero's whole hint, 238 px, was cut at every width:
  the field is 99 px on a 360 px phone, 104 at 1024, 232 at 1280), and its
  36 px search button answers taps on the pill's full 44 px.
- **No root `loading.tsx` (2026-10-08):** §4.

### Decided (2026-10-12)

- **The session (M2) as built:** `/sign-in` is a page, not a sheet (it has a
  URL, carries `redirect` and serves from the emails); its card mirrors the
  app's login: «Inicia sesión de manera rápida y segura», the two provider
  buttons in their brands' colours (Google white with the «G», Apple black
  with the logo, 48 px, `shape="soft"`), the last-used one first with the
  «Última vez» chip, the legal line as text until M10 links it. A patient
  stays on the landing; a specialist lands on `/panel` (his pick of
  2026-10-12), the page with the app's
  options; an account with no sign-up behind it goes to `/sign-up` (M3),
  with a word about Apple's private email when the address is a relay
  one. The landing's bar shows «Entrar», or the avatar with its
  menu, from tablets up, and the phone menu holds the same.
- **Firebase SDK 13 (2026-10-12):** the major's breaking changes are all in
  AI Logic (`@firebase/ai` 3.0.0); App and Auth moved by a patch, so the
  owner took it. §2 says 13.
- **A brand-new Firebase account on `/identity/me` (read from the app,
  2026-10-12):** a 200 with `registrationStatus: PENDING_REGISTRATION` (a
  missing value counts as that) and no facets; the app sends it to the
  sign-up form, and the web does the same from M3 (`needsSignUp`). The
  API closes a session only with a 401, 403 or 404 on `/me`: the web signs
  out and says «Tu sesión ha caducado» (`auth.sessionExpired`); any other
  failure offers a retry. A status this version does not know is
  `unknown` and never sends anyone to sign up again. The web's sign-up
  (M3) is for patients only: a specialist signs up in the app, so the web
  points them to support (phone, WhatsApp) — or to the store's QR once the
  app is published. (Since 2026-11-03 a specialist creates the account on
  the web and the app finishes it: Decided, 2026-11-03.)
- **The sign-up (M3) as built (2026-10-12):** `/sign-up?redirect=`, in
  `(auth)`, needs a session (a stranger signs in first and comes back,
  query included; since 2026-11-03 the stranger makes the account on the
  page itself: Decided, 2026-11-03). What it asks comes from the account
  (`app/lib/auth/sign-up.ts`): a brand-new account says who it is
  («¿Quién eres?», the app's two cards); a patient fills the app's form —
  names and the three consents (`POST /identity/register`) — and, only
  when the flow needs it (claiming an invitation: `redirect` is `/i/…`),
  the personal data of the app's «Finalizar registro» on the same screen
  (`POST /identity/complete-registration`, allowed once the account is
  `PENDING_COMPLETE_PATIENT`), the document checked against other accounts
  first (`POST /identity/public/check-document`), as the app does. Then a
  fresh ID token (its claims carry the registration status) and a fresh
  `/me`; the names alone end with a toast and the way back, the personal
  data with «¡Todo listo!» and «Reclamar mi cita». Both writes go through
  the write-once guard; a 409 on the registration and a 403 on the
  completion read `/me` and count as done if the account moved past that
  step. A specialist — new, or with an open sign-up (`/panel` shows it
  too) — gets `AppAccess`: while the app is in testing, WhatsApp (a
  written message that says nothing about the person: the link passes
  through wa.me) and the support phones (`NEXT_PUBLIC_SUPPORT_*`,
  provisional until REDOC-357); once the store ids exist, a QR code per
  store on a computer (drawn on the server with `uqr`, 7.6 KB gzip, no
  dependencies: the owner asked for the QR) and the store's button on a
  phone. Where the web differs from the app's form, on purpose and to
  confirm: names follow the API (letters with spaces, hyphens or
  apostrophes, 1–100) where the app wants 3+ letters and no hyphens; the
  document types and length follow the API (V, E, P, J, G; 6–8 digits) —
  the app also offers R and 9 digits, which the API refuses; the phone is a
  Venezuelan mobile (+58, 412/414/416/422/424/426) where the app has a
  country picker; the sex is not preselected (the app preselects
  «Hombre») and offers the app's two options; an adult (18+) only, as the
  app. Errors the API may answer with codes we do not know yet (a phone
  already in use) say «No pudimos guardar tus datos» and reach Sentry.
- **Two M2 slips fixed with M3 (2026-10-12):** the sign-in buttons read
  Firebase's failures from `apiErrors`, which no page sent to the browser
  (a failed sign-in would have shown a raw key): `/sign-in` now sends it
  (`pageNamespaces.signIn`); the admin's note on `/panel` read
  `specialistHome` in the browser: it now gets its text from the server.
- **English URLs (2026-10-12, owner):** every route of the web is English,
  the paths shared with the app included, and the path says who it is for
  (§3.8, §6). `/sign-in` and `/sign-up` were `/entrar` and `/registro`
  (never deployed); the modules to come get `/appointments`, `/account`,
  `/privacy`, `/terms`, `/delete-account` and `/pay` (§13, Decided); the
  specialist's pages the app opens moved under `/panel/` (`/suscripcion`,
  `/agenda`, `/especialidades` and `/perfil` became `/panel/subscription`,
  `/panel/agenda`, `/panel/specialties` and `/panel/profile`); the opt-out
  `/resumen/baja` became `/daily-summary/unsubscribe`. `/s`, `/i` and `/a`
  stay: short for chats and already shared. Old names redirect for good.
  The change ran in order (§6): this web, then the app (the manifest's
  `/panel/` prefix and the email templates, zipped to REDOC-354 the same
  day; the AASA then dropped the old names), and last the API. The API's
  part, pending: the new templates, `url_baja`
  (REDOC-359), `webPaymentUrl` refusing every path the app opens
  (REDOC-357), and the one link it already builds in code: `invitationUrl`,
  `${APP_PUBLIC_URL}/citas/invitacion/{token}` (REDOC-255, finished; the
  appointments and REDOC-228's endpoint return it), which becomes
  `/i/{token}`; the app uses the token instead since v0.120.2, so nothing
  broke. REDOC-349, the
  `link.redoctorapp.com` plan, is superseded. Every other link the API
  must change is still only in tickets: no email has been sent yet
  (REDOC-354).
- **The invitation (M4) as built (2026-10-12):** `/i/{token}` loads with no
  session and reads the invitation in the browser (the public
  `GET /scheduling/invitations/{token}`; a 404 says the link leads nowhere
  and is not reported). Its states follow the app's invitation screen,
  decided by the invitation's status alone (`planInvitationView`): over
  (expired, cancelled), claimed by this account or another, and pending.
  Pending, a stranger signs in right there with the Google and Apple
  buttons (one tap, §1); a patient claims it with the app's form: «¿Para
  quién es esta cita?» (SELF, or DEPENDENT for someone in their care; an
  invitation with no document can only be claimed by a representative),
  the birth date and sex of that person when the invitation lacks them,
  and «Confirmar mi asistencia», on by default when the API says
  `canConfirmNow` (`confirm: true` in the same claim). The claim goes
  through the write-once guard; a refusal because this account already
  holds it counts as done; the API's reasons for refusing a SELF claim
  (409 `ERR_4014`) are explained in place with the app's words. **The
  patient finishes the sign-up first** (owner, 2026-10-12): an account
  whose patient sign-up is not done is sent to
  `/sign-up?redirect=/i/{token}?for=self|dependent`, and with `for=self`
  the form starts from the invitation's birth date, phone, document and
  sex (not the names, as in the app); «Reclamar mi cita» brings the
  answer back. A specialist's or an admin's account is told the
  invitation is their patient's (the app sends them home). Where the web
  differs from the app, on purpose and to confirm: nothing is preselected
  in «¿Para quién es esta cita?» (the app preselects by comparing the
  account's document, which the web's `/me` does not carry), nor the sex
  of the person in one's care (the app: «Hombre»); the page says which
  account the appointment goes to («La cita quedará en tu cuenta …», §1),
  which the app does not; a stranger sees who, when, where, the price and
  the invited name, while the document, birth date, sex and reason wait
  for a signed-in person, and an invitation that is over or someone
  else's shows nothing of the appointment (REDOC-315: the API answers it
  all to anyone with the token); a signed-out viewer of a claimed
  invitation is offered to sign in, in case it was them; and «Abrir en la
  app» is not on `/i` while the app is unpublished, since patients cannot
  have it in the pilot (§6). Once claimed, «Ver mi cita» opens `/a/{id}`
  (M5). Production needs the API's CORS (REDOC-362): the e2e answers the
  API's call in the browser itself (`page.route`). With M4 the avatar's
  initials went to grey-700 (6:1; grey-600 measured 4.1:1 on the
  surface).

- **The appointment (M5) as built (2026-10-12):** `/a/{id}` needs the
  session and asks for it right there (the Google and Apple buttons;
  nothing is read before), then reads `GET /scheduling/appointments/{id}`
  in the browser: a 403 says the appointment is in another account, with
  «Entrar con otra cuenta»; a 404 (or an id the API refuses) says the link
  leads nowhere. The page follows the app's patient detail: the state
  chip, who and when, what can be done — first on the page, as email 12
  promises (REDOC-360) —, the office with «Cómo llegar», the price, the
  patient (someone in one's care in full, the reason, the notes) and the
  record (every reschedule, struck out → new; the cancellation, by whom,
  when and why). «Confirmar cita» while pending and inside its window
  (`canConfirmNow`), and before it the hour it opens; «Reprogramar» (a
  sheet: the same office's month, its days with free hours, that day's
  free hours by morning, afternoon and evening; the API moves an
  appointment inside its office only) and «Cancelar» (a sheet that asks;
  no reason, as in the app). The three writes go through the write-once
  guard and the page then shows the appointment the API answered; a
  closed window (`ERR_4013`) and an hour just taken (`ERR_4002`) are said
  where they happen. A specialist or an admin who is not the patient sees
  it read-only, with «Abrir en la app» (they have the app; patients do
  not, so the patient's page has no bridge, as `/i`). Where the web
  differs from the app, on purpose and to confirm: nothing changes once
  the appointment has started (REDOC-308; the app allows it until it
  ends); the reschedule sheet chooses nothing for the person and lists
  only the free hours (the app preselects the first and shows the taken
  ones); «Agregar al calendario» (Google Calendar, or an .ics for Apple,
  Outlook and the rest; the event carries who, when, where and this
  page's link, never the reason), which the app does not have; the cancel
  sheet stays open until the API answers, so a failure shows there; the
  dates carry the year. Production needs the API's CORS (REDOC-362): the
  e2e covers the page without a session, the component tests (MSW) the
  rest. With M5: `Sheet` (§8.8) and `StatusCard` in `app/ui`, the
  invitation's headline and details promoted to `app/ui/appointments`, an
  hour never broken across lines (no-break spaces), the calendar's days
  44 px tall, and `renderWithPageMessages` (§9), which found the five
  namespaces `/a` was not sending.

- **My appointments (M6) and the review (M7) as built (2026-10-12):**
  `/appointments` needs the patient facet (`RequireSession facet="patient"`:
  an account with no sign-up behind it goes to `/sign-up` and comes back; a
  specialist without the facet gets the way out) and reads two things in
  the browser: `GET /reviews/pending` and `GET /scheduling/appointments`
  (no filters; the API paginates nothing here). While a finished
  consultation waits for its rating, the page is the review wall, as the
  app's `/pending-review`: the oldest first, «Califica tu consulta» with
  «1 de N», the consultation (the headline of M4/M5, then the reason, the
  office and «Asistió {name}» when it was for someone in one's care),
  «¿Cómo calificarías la cita?» with five stars, «Comentario (opcional)»
  with its count out of 1000, the two notices (final; published with the
  name) and «Enviar calificación», never disabled: without a star it says
  «Toca una estrella para poder continuar.» and sends nothing.
  `POST /reviews/appointments/{id}` goes through the write-once guard: a
  409, or a lost answer, counts as done once the consultation has left the
  pending list — what the app does too (it reloads pending and moves on).
  If the pending list cannot be read, the list shows (the app lets the
  person in as well). Then «Mis citas»: two tabs with their counts,
  «Próximas» (not over by status and not ended by the clock, the soonest
  first; one under way stays here until it ends) and «Pasadas» (the latest
  first); a patient with nothing ahead lands on «Pasadas»; with nothing at
  all, the page says how appointments reach them in the pilot. Each card
  (the app's: when, the state's bar and chip, who, why, where) opens
  `/a/{id}`, whose patient view gained «Ver mis citas»; the account menu
  gained «Mis citas» for anyone with the patient facet. Where the web
  differs from the app, on purpose and to confirm: the two tabs instead of
  the app's «Más recientes» (one list, the furthest ahead first) with
  «Calendario» and filters (status, Hoy/Mañana, dates) — a pilot patient
  has one or two appointments and the web books nothing (owner's pick,
  2026-10-12); the wall does not lock the bar (the app's only exit is
  signing out) and has no «Más tarde», as the app; a failed list shows an
  error state with «Refrescar» (the app shows an alert over an empty
  list); «1 estrella» in the singular (the app says «1 estrellas»); the
  cards' dates carry the year. The notice keeps the app's words, «junto a
  tu nombre»: the API decides anonymity by specialty (REDOC-251) and offers
  no choice, and M8 publishes «María P.». With M6–M7: `Tabs` (promoted
  from the profile's TrainingTabs), `StarsInput` and `TextArea` in
  `app/ui`; `RequireSession` sends an account with no sign-up to
  `/sign-up` (before, it showed «Esta página es para…», on `/panel` too).
  Production needs the API's CORS (REDOC-362): the e2e covers the page
  without a session, the component tests (MSW) the rest.

- **The payment (M13) as built (2026-10-12; split into `/panel/subscription`
  and the payment on 2026-10-13, M14, the payment at `/pay` again the same
  evening):** `/pay` (the owner's name;
  the provisional `NEXT_PUBLIC_PAYMENT_PATH` is gone, the route is a
  literal) needs the specialist facet (`RequireSession facet="specialist"`;
  an account the billing API refuses with a 403 — an admin's — is told the
  page is for specialists) and reads in the browser
  `GET /billing/me/subscription` and, when a receipt may be owed
  (INCOMPLETE, PAST_DUE or a pending upgrade), the oldest open receipt of
  the subscription with its attempts (`GET /billing/me/invoices?status=OPEN`,
  then its detail), as the app's SubscriptionCubit does. The page is «Mi
  suscripción»: the plan (the crown in its tier's metal by slug, the
  status chip, the price «al mes»), the status message or the notice — in
  the app's precedence: in review > past due > rejected (with the admin's
  reason) > unpaid > upgrade pending — with «Pagar ahora», and the period
  rows (period, next plan, coupon, free months). Without a plan, or once it
  expired unpaid, «Todavía no tienes un plan» → «Ver planes»: the plans on
  offer (active, with a price; the cheapest first), each with its benefits
  derived as the app derives them, the first one chosen; «Seleccionar plan»
  opens the payment. The payment has **two steps** where the app has seven
  pages, one transaction: (1) «¿Cómo vas a pagar?», with the totals (the
  plan, the coupon and the total; or the receipt's lines, what was settled
  and what is left to pay) and the two methods, Pago móvil and
  Transferencia; taking a plan creates the subscription when the method is
  chosen (`POST /billing/me/subscription`, through the write-once guard; a
  409 ERR_5071 for this same plan unpaid continues with it, any other
  returns to the subscription; ERR_5074 returns to the plans) and fixes the
  amount in bolívares (`POST …/payment-intents`; no rate of the day,
  ERR_5085, is said in place with the retry a tap away); the coupon sheet
  («Ver descuento» validates without spending the code, «Aplicar cupón»,
  the saved coupons good for the plan; a refusal is read in the field, by
  the API's `details.reason` before its code) and, when it covers the
  month, «Activar mi plan» instead of a method. (2) «Realiza el pago»: the
  amount in Bs, big, with «Copiar» (it copies `1198,39`, as the bank wants
  it typed), its dollars and the day's rate, until when it holds,
  Redoctor's account for the method with «Copiar» per datum and «Copiar
  todos los datos», and the report on the same page — the reference (6 to
  22 digits), the bank (a sheet with the app's list of 27 banks, searched
  without accents, only the code travels), the phone (+58) for a Pago móvil
  or the account's digits for a transfer, the day (a date field, today by
  default, never the future) and the amount (prefilled with what was
  asked; another one is explained before sending: what is missing stays
  pending on the receipt, what is over becomes balance) — sent with
  `POST …/report` through the write-once guard; an expired amount
  (ERR_5083) is renewed and what was typed kept, a report already in
  review (ERR_5084) sends the person back to the subscription. Then
  «Estamos verificando tu pago» with the summary (amount, bank, method,
  day), or «¡Tu plan ha sido activado!», and «Ir al inicio» to `/panel`,
  whose «Suscripción» card now leads here (the bridge `/panel/subscription`
  stays for the app and the emails). Money as the web writes it
  everywhere (`$ 36,99` — the owner's call of 2026-10-13 over the app's
  `$ 36.99` —, `Bs 1.198,39`, the rate `Bs 39,95`), the dates in words. Where the web
  differs from the app, on purpose and to confirm: two steps instead of
  seven pages; no «Pegar» button for the reference (the keyboard pastes);
  the day is a date field instead of «Hoy / Ayer / Otra fecha»; the phone
  is always asked (the web's `/me` carries none to confirm); the benefits
  unfold inside the plan's card. **Left for later, on the owner's word
  (2026-10-12):** cancelling and resuming, abandoning an unpaid
  subscription, the receipts' history, «Saldo a favor», «Mis cupones»
  (saving and listing) and «Datos de cobro»; no email sends anyone to the
  web for them. Changing plan and undoing a scheduled change came to the
  web on 2026-10-13 (M14), and all the rest the same day («The rest of
  the payment», below). With M13 the billing copy entered `es.json` under
  the app's `billing.*` keys, and `app/lib/format/dates.ts` writes instants
  as days and hours in Caracas for anything that is not an appointment.
  Production needs the API's CORS (REDOC-362): the e2e covers the page
  without a session, the component tests (MSW) the rest.

### Decided (2026-10-13)

- **The deep review (2026-10-13, owner's request: «busca errores… y aplica
  las soluciones»).** Nine reviews over the whole web; what they found was
  fixed where it was a defect and kept the flows, and the product calls
  were left to the owner (memory, «what is pending»). What a person can
  now see or hear differently:
  - **Sign-up:** a brand-new account reached `/sign-up` and was sent there
    again in a loop (since v0.17.0, when the guard began sending accounts
    with no sign-up there): the guard lives in the flow now and lets the
    sign-up page's own account in (`allowUnregistered`).
  - **Email 15 («Dejar mi reseña» → `/a/{id}`):** a finished consultation
    still to rate shows the stars first on its page; it never holds the
    page (pages reached by a link are never blocked, §1).
  - **The appointment page** follows the clock without polling: at the hour
    its confirmation opens it reads the appointment again (the API says
    whether it can be confirmed), at its start the changes go. A failed
    re-read after a write keeps the appointment on screen (the same on
    `/i`, `/appointments` and `/pay`). After cancelling, the sheet closes
    with its animation; «Hemos notificado al especialista» only when the
    patient cancelled.
  - **Rescheduling:** the chosen day is judged by its own month (browsing
    another month never hides the choice that will be sent); tapping it
    again keeps the hour; the days and the hours that fail to load say so
    with «Reintentar»; the calendar reads «…, sin cupos» to screen readers.
  - **The invitation:** while the session answers, nothing of a claimed
    invitation shows (REDOC-315); its heading is there from the first
    frame; «…y tu asistencia está confirmada» and `web_invitation_claimed`
    say what the API did, not what was asked; claiming refreshes «Mis
    citas»; the previews of `/i` and `/a` keep the brand image.
  - **Session:** a sign-in whose `/me` the API refuses leaves the buttons
    ready for another try; the buttons hold their place until the device
    and the session are known (they no longer swap under the finger); a
    sign-out made by Firebase (another tab, a revoked account) forgets the
    person here too; «Entrar» brings back to the page; «Reintentar» shows
    it is busy; names accept accents pasted as separate marks; a document
    with letters is refused with «Escribe solo los números de la cédula,
    sin letras.» instead of losing them.
  - **The payment (M13):** an approved payment no longer leaves «Estamos
    verificando tu pago» beside an active plan; ERR_5071 refreshes and,
    for another plan unpaid, says the app's `acquire.otherUnpaid`; an
    expired amount renewed at the same figure is reported again by itself
    (another figure: the warning, as before), and a renewal that fails
    says why; reference and account take pasted dashes and spaces (only
    the digits travel); the report validates on blur (§9); the amount is
    read strictly (`parseBolivares`: no letters, signs, third decimals or
    two amounts pasted together); «Copiar» falls back to the old way and,
    if refused too, says to copy by hand (`billing.pay.copyFailed`); the
    coupon sheet starts clean each time it opens and refuses a code of an
    impossible length in place; a 404 from a receipt is no coupon refusal;
    the open receipts are read 100 at a time.
  - **`/panel`:** an admin's account without the specialist facet does not
    see «Suscripción» (`/pay` is not for it). Errors on `/pay` and
    `/panel` keep the bar (`PageFrame` and `PageError`).
  - **Public profile:** the name takes up to two lines; the OG card's name
    two at most, a size down when long; one read of the profile per
    request (React `cache`).
  - **Accessibility:** closing a sheet gives the focus back to what opened
    it, and dragging it down moves it on phones (the entrance no longer
    holds its transform); each step a person takes (sign-up, payment,
    review wall, claim, opt-out) takes the focus to its title
    (`useFocusHeading`); an error under a field is never read once fixed
    and is read again when it comes back; hints are tied to their field
    (`TextField`'s `hint`); toast descriptions grey-700 (4.4:1 → AA), empty
    stars grey-500 (non-text 3:1), «Elegir el banco» grey-600; the toast's
    ✕ sits at the end; «Ver perfil» and the coupon links are a touch
    target tall; the menu returns the focus to its button on Escape; a
    counting price is read whole.
  - **The landing:** a section taller than the screen (the plans on a small
    phone, any section in landscape) enters instead of staying hidden;
    without JavaScript, or with reduced motion, the hero is there from the
    first paint (`data-entrance`); a visit asking to save data skips the
    splash and its download; the veil no longer cuts the logo on a slow
    start; the search never reloads the page with what was typed in the
    address (§11); the ribbon's frame loop runs only when it drives the
    ribbon on screen; the dock line no longer moves after the first undock.
  - **Weight and privacy:** the message catalog no longer ships with the
    global error boundary to every page, nor zod and t3-env with the
    session (the landing's entry JavaScript went from 167 to 134 KB gzip,
    measured on the build's entry chunks); Sentry's contexts and extras and
    every URL property PostHog attaches (by name, `$session_entry_*`
    included) are scrubbed; `/i`, `/a`, the opt-out and the auth pages are
    no longer in robots.txt, so crawlers read their noindex, and they
    answer `X-Robots-Tag: noindex, nofollow`.
  - **Tooling:** Playwright serves its build on :3300; Vitest clears mocks
    between tests; MSW listeners never leak between tests.
  - **The owner's calls on the review (same day):** dollars as «$ 36,99» on
    `/pay` too, like the landing and the prices (§8.7); «a la 1:30» and
    «antes de la cita» where the copy said «a las 1:30» and «antes a la
    cita»; «Reintentar» on every retry (it was «Refrescar» on the load
    errors); the «Última vez» chip stays brand green (2.8:1, accepted like
    the green trust card). The landing's inert search and buttons are
    finished bit by bit; the minimum `/panel`, patient search and booking
    wait for his word (memory).

- **The specialist's panel (M14) as built (2026-10-13, the owner's «panel
  completo»):** his old four cards — the appointments with each one's
  detail, the subscription's state, paying it, the reports — in one panel
  that a specialist lands on and stays in until signing out (§1), with the
  app's sections as its navigation: Inicio, Citas, Estadísticas,
  Suscripción (`PanelFrame`, `PanelNav`; an admin's account without the
  specialist facet has the home only). Charging on the web is allowed and
  wanted (owner, same day); only the app may not charge.
  - **Home (`/panel`):** «Hola, {name}»; the subscription's notice first,
    as the app's home puts it, then the plan with «Ver mi suscripción», or
    «¡Llega a más pacientes desde hoy!» with the plans; today's patients
    (the cancelled ones do not count) and the next appointment still
    ahead; the statistics; and «En la app» (specialties and profile, still
    bridges, and what only the app does: booking, offices, hours).
  - **Citas:** the day's agenda (`/panel/agenda[/{date}]`, email 10's «Ver
    mi agenda»): the day in words, the days before and after, «Volver a
    hoy», the tally («4 citas · 1 atendida · 1 cancelada») and the
    appointments by the hour; and the history (`/panel/appointments`, the
    app's «Más recientes»): the latest first, grouped by day, with the
    app's search box (name, document, phone or email, after a pause), its
    status chips, two dates and the office when there are two or more, all
    in the address. Every card names the patient and their document and
    opens `/a/{id}`, which shows the specialist the patient in full and
    «Volver a mi agenda»; acting on an appointment stays in the app. The
    agenda reads every page of `GET /scheduling/specialist/appointments`
    (100 a page, 10 at most), as the app does.
  - **Estadísticas (`/panel/reports`):** the app's tab and its four reports
    as five tabs — Resumen (attended of the total, estimated income in the
    currency with the most appointments, rating or the all-time one, new
    patients; how the appointments ended; the busiest hours; the top
    reasons), Citas (the four counts, their evolution, who cancelled, the
    patients, the week's hours, the offices), Ingresos (one block per
    currency, never added together), Reseñas, Motivos — each figure against
    the period of the same length before, from one `GET /reports/specialist`.
    The app's periods (this month by default; up to 366 days, never past
    today) and the office live in the address. «Descargar» is gated by the
    plan's `canExport`, as in the app: a PDF through the browser's print
    of every section, a CSV built here (semicolons and a byte-order mark,
    for Excel in Spanish). Without it the sheet invites to the plan that
    has it (§1, the owner's rule of the same day) where the app offers
    support: the cheapest plan with downloads above the current one, its
    price and «Mejorar plan»; the plans with it chosen («Ver planes») to
    someone without one; «Pagar ahora» when a receipt is owed first; a
    word when a cancelled plan is running out (`featureOffer`, the app's
    office-limit words). Drawn with boxes, no chart library; each drawing
    carries its table for screen readers.
  - **Suscripción:** «Mi suscripción» at `/panel/subscription` and the
    payment apart (the owner's split; at `/pay`, out of the app's paths,
    since the same evening, below): the payment page starts where the plan
    stands — the plans without one, the receipt owed when there is one,
    «Tu plan está al día» otherwise — and keeps that start while the
    payment changes the subscription underneath. No app lists it (§6).
  - **Changing plan (same day, the owner's «continúa con lo del cambiar de
    plan»), as the app does it, its `billing.*` words:** while the plan can
    change (the app's `canChangePlan`: active, not cancelled, no upgrade
    waiting), «Mi suscripción» offers «Cambiar de plan» (and so does «Tu
    plan está al día»): `/pay?view=plans`, the plans in
    the app's change mode — the plan in force chosen and marked «Tu plan»,
    a scheduled one «Próximo mes», «Cambiar a este plan» only for another
    plan, fading in place. A plan chosen there, or the one a missing
    feature invites to (`?plan={slug}`), opens the change: the app's
    PlanChangeSheet as a page — the API's preview (`GET
    …/change-plan/preview`), what is paid now line by line («A pagar
    ahora»: the new plan for the days left, less what the current one
    leaves unused), the price from the renewal, the coupon kept or lost
    (its loss accepted with the app's checkbox), «Cambiar y pagar» and
    «Mantener mi plan». `POST …/change-plan` goes through the write-once
    guard (a conflict that is this same change counts as done), then the
    receipt of the difference goes through the payment's two steps; the
    plan changes once that payment is approved. A downgrade is scheduled
    for the period's end («Programar el cambio»), refused before it is
    asked when the active offices exceed the new plan's (the app's check;
    only the app turns offices off), and undone from «Mi suscripción»
    («Anular el cambio de plan»: a sheet that says what stays, then
    `DELETE …/scheduled-change` through the write-once guard). Without a
    plan, `?plan=` comes chosen among the plans; a receipt owed comes
    first, as the API changes no plan with debt.
  - **Where the web differs from the app, on purpose and to confirm:** the
    panel reads appointments and never changes them; the history shows
    ten at a time, the next ten as the list's end comes into view
    (infinite scroll, the owner's call of the same day), where the app
    shows all; the
    statistics are one page of tabs where the app has a dashboard and four
    screens; the PDF is the browser's print, not a generated file; the
    heatmap shows only the hours with appointments; the change of plan is
    a page where the app has a sheet over its plans («Mantener mi plan»
    returns to «Mi suscripción»), and a downgrade the offices do not fit
    says to turn them off in the app.
  - **For the app (prompts were handed over):** map `/panel/appointments`
    and `/panel/reports` to its «Citas» and «Estadísticas», list its
    `/panel/` pages in the Android filter instead of `/panel/.*` so the
    payment page stays out on Android 14 and older, sell on no system
    (prod's `InAppPurchases` back to `none`), never link to the payment,
    and the deep-link fixes found reading its router (signed-out `/a`, a
    specialist's own `/s`, the review wall swallowing links). All in its
    v0.169.1 but the selling, still on in every flavor (§6).

- **The rest of the payment (2026-10-13, the owner's «adelante con lo que
  falta del resto del pago»), as the app's «Mi suscripción» does it, its
  `billing.*` words:**
  - **«Mi suscripción»** has what the app's screen has: after the plan
    and its notice, «Cancelación pedida» with «Reanudar mi plan» while a
    cancelled plan is still in time (the app's `canResume`); «¿Qué incluye
    tu plan?» — what the plan includes, from the catalog, each row on
    while the API's access rule (`access.hasAccess`) says so, and said in
    words, not only by its mark —, unless the plan ended; «Cambiar de
    plan», «Aplicar un
    cupón» (an active plan with no coupon discounting), «Mis cupones» and
    «Datos de cobro»; at the foot «Anular el cambio de plan»,
    «Descartar esta suscripción» (unpaid, no payment in review) and
    «Cancelar mi plan» (active, not asked yet), those two in words and in
    the error's color; then the balance — only with a balance or a
    history — and the latest three receipts, each with the way to its
    whole list. What comes and goes as the subscription moves unfolds and
    folds in place (`Collapse`).
  - **Cancelling, resuming, dropping and undoing a change** share the
    app's sheet: what changes point by point and two buttons, the way
    back first when something is lost. Each write goes through the
    write-once guard (`changeSubscription`); a conflict counts as done
    when the subscription already stands where the action leaves it.
    Cancelling keeps the plan until the period's end and charges no next
    month; resuming takes it back; dropping voids the unpaid receipt, and
    the page becomes «no plan» once the sheet has slid away.
  - **A coupon on the plan in force** (`POST …/subscription/discount`):
    the discount seen first — the monthly price it would leave —, then
    applied, which spends it and discounts from the next monthly receipt.
    One at a time: ERR_5106 counts as done when it is this coupon.
  - **«Datos de cobro»:** a sheet with the name, the document and the
    email the receipts are issued to, read only, with WhatsApp (a message
    that says nothing about the person) and the support phones to change
    them.
  - **The receipts** (`/panel/subscription/invoices`, the app's
    InvoicesScreen): the newest first, the app's status chips in the
    address (`?status=open|paid|voided|uncollectible`, the owner's call),
    20 a page, the next one coming by itself as the list's end comes into
    view (infinite scroll, the owner's call: no «Ver más»; a page that
    fails stops there with «Reintentar»). **A receipt** (`…/invoices/{id}`): number, kind, status, period,
    due and paid days; the lines and how the amount owed is reached
    (adjustments, balance applied, paid); the payments applied with their
    bolívares and rate; the payments reported with their status and an
    admin's reason; the adjustments; whom it is issued to; the API's
    notice (an internal receipt, not a fiscal document); and «Pagar
    ahora» while something is owed and no payment waits — the payment
    page with `?invoice={id}` pays that receipt, whatever else is owed,
    and goes back to it.
  - **The balance** (`/panel/subscription/balance`): how much and what it
    is for (only the next monthly receipt uses it), every movement
    signed, one about a receipt opening it, scrolled in as the receipts.
  - **«Mis cupones»** (`/panel/subscription/coupons`): a code saved for
    later (it spends nothing and reserves no use), the coupons still to
    use first, the personal ones marked «Para ti», the used and expired
    ones with their chip. `acquire.otherUnpaid` says the app's words
    again: «…descártala desde Mi suscripción…».
  - **The owner's calls (same day):** the receipts' status stays in the
    address; lists load by themselves as they end, never with «Ver más»;
    the red button of what loses something keeps the app's error-500
    (white words at 3.7:1, accepted like the brand-green chip).
  - **Where the web differs from the app, on purpose and to confirm:**
    the support channels inside «Datos de cobro» (the app opens its
    support sheet); the entries of «Mi suscripción» as separate cards (the
    app groups them in one), as on the panel's home; what the plan lacks
    in the secondary grey, legible (the app's grey-300 measures 2.3:1),
    and «Hasta 1 consultorio activo» in the singular (the app: «Hasta 1
    consultorios activos»); a receipt's address that holds no id says
    «No encontramos este recibo» on the page (a `notFound()` under the
    panel's frame answers 200, §4).
  - **For the app:** nothing. These are the web's own pages and no app
    lists them (§6, the owner's rule of the same evening): no link leaves
    the web with them. The app's «Recibos», «Recibo», «Saldo a favor» and
    «Mis cupones» would claim them only if one ever did.
- **The web's version in the landing's footer (2026-10-13, the owner's
  ask):** «Versión: 0.22.0», as the app writes its own (the catalog's
  `version`), beside the copyright, so the live deploy can be told at a
  glance. It comes from `package.json` (`app/lib/app-version.ts`, server
  only: the whole manifest never travels to the browser); every commit
  bumps it (§0).
- **The payment back at `/pay`, and the app's paths one by one
  (2026-10-13, evening; the owner, after reviewing v0.19.0 with the app's
  agent).** What is the web's alone, and above all paying, must not hang
  on exceptions inside the paths the app claims:
  - **The payment is `/pay` again**, out of `/panel/`, with the panel's
    frame and guard all the same: the `(billing)` group's layout frames
    «Mi suscripción», its pages and the payment, and stays as the person
    moves between them. «Suscripción» stays marked in the panel's
    sections on `/pay`, and `robots.ts` keeps `/pay` out again.
    `/panel/subscription/pay` answers 404, on the owner's word (§6, «A
    renamed path never dies»).
  - **The app claims only the pages it shows** (§6): `/s/*`, `/i/*`,
    `/a/*`, `/panel/subscription`, `/panel/agenda`, `/panel/agenda/*`,
    `/panel/appointments`, `/panel/reports`, `/panel/specialties`,
    `/panel/profile` and `/home/*`, in `universalLinkComponents`, the AASA
    and `assetlinks.json`'s dynamic rules — the `/panel/` lines of the
    app's Android manifest since its v0.169.1, which shows them all — with
    no `/panel/*` and no exclusion. `/panel`, the receipts, the balance and
    «Mis cupones» open in the browser even with the app. The one exception
    to the rule: `/panel/appointments` and `/panel/reports` went in before
    the build that shows them was published, which changes nothing for an
    older build (it already took them through `/panel/*`, to its home).
  - **Nothing changed in Jira, the API or the emails:** they always said
    `https://redoctorapp.com/pay`, and `webPaymentUrl` stays empty until
    CORS (REDOC-362) is in production.
- **«Mi perfil» and «Mis especialidades» on the web (2026-10-13, late
  evening; the owner's «adelante con las versiones web de mis
  especialidades y de mi perfil», editing staying in the app):** the last
  two bridges under `/panel/` became the panel's pages, read only, as the
  app shows them to their owner, its `profile.*`, `specialistProfile.*` and
  `mySpecialties.*` words:
  - **«Mi perfil» (`/panel/profile`, email 18 «Perfil no visible»):**
    first, whether patients find the profile and, if not, the first thing
    missing (`/me`'s `visibilityStatus`, read again on arrival), in the
    words of the app's «Estado de mi perfil» — in review, rejected («Ver
    motivos»), the step still to take («Activa un consultorio» when every
    office is off), the plan («Ver planes»), a payment in review («Mi
    Suscripción»); what only the app does opens it. Then the app's
    «Perfil» tab: the photo and the professional name with the verified
    mark and the specialty badges (and «En verificación», «Verificación
    rechazada» or «Nuevo en Redoctor»); the description; the offices,
    active or not, with «Estás usando N de M consultorios» and, at the
    plan's cap, the plan with more offices, its price and «Mejorar plan»
    (§1, the owner's rule); the prices and reasons per office; the hours
    per office («Lun a Jue», «30 min por cita»); the gallery; the
    experience; «Educación» and «Certificaciones». An empty section says
    what is missing in the app's words («Añade un consultorio»). «Vista
    previa» opens `/s/{id}`, which tells its owner «Así ven tu perfil tus
    pacientes»; «Compartir perfil» shares the bare link, or copies it.
  - **«Mis especialidades» (`/panel/specialties`, email 16):** every
    specialty, the rejected first, then those in review, then the
    verified, each with its branch of the catalog, its chip, institution,
    license and subspecialties and, when rejected, the reason (or the
    app's line when none was given); after a rejection, support by
    WhatsApp.
  - Both close on what stays in the app (registering, correcting, editing:
    «Abrir en la app», or the note to open it from the phone). The
    panel's home leads to them («Tu perfil»), and so does the account
    menu («Mi perfil», as the app's avatar sheet); neither is a section of
    the panel's navigation.
  - **Data:** `GET /specialists/profile` (a 404 is a profile not made
    yet: every section to fill), `GET /specialists/offices`, and per office
    `…/pricing-config` and `…/schedule` (a 404 is nothing set yet).
  - **Where the web differs from the app, on purpose and to confirm:**
    read only; the profile's state as a card at the top where the app has
    a badge in its bar and a sheet; the app's «Aún no hay reseñas
    disponibles», which it shows under the name whatever the reviews, is
    left out («Vista previa» shows the real rating); hours as «8:00 a. m.»,
    as every hour on the web; a reason without a price reads «Sin precio»
    where the app shows «—»; «1 de 1 consultorio» and «1 consultorio
    activo» in the singular; the support message names no one — no
    specialist, specialty or reason, as the app's does — since wa.me is
    outside the chat's encryption; the offices' address in white on the
    active card, where the app's green-200 on green-500 measures 1.8:1.
    The specialty badges and the active offices keep the app's green-500
    with white words (2.8:1, the owner's brand rule), while `/s/{id}`'s
    specialty pill is green-700 since M8: one of the two should change,
    his call.

### Decided (2026-10-14)

- **Booking from a profile (M15) as built (the owner's «vamos con el
  agendar desde /s», 2026-10-13):** the app's booking sheet as the web's
  own page, `/book/{specialistId}`, in `(appointments)` (the bar with the
  account), its `search.*` words:
  - **Where:** `/s/{id}`'s «Agendar cita», and each office's «Agendar en
    este consultorio» with two offices or more (`?office=`, which opens on
    the day and hour). Out of `/s/*` on purpose: the app claims that path
    and has no booking path, so a booking link would open the app on its
    «not found»; `/book/*` is the web's alone (§6) until an app shows it.
    `noindex` and `X-Robots-Tag`; an unknown profile is a real 404.
  - **Before the steps:** what the API needs — an office, and the
    specialty it requires (`specialtyId`, until REDOC-251), found on the
    server as the app finds it (the profile's most specific verified
    specialty, by name in the catalog, `bookingSpecialtyId`); without it,
    «Por ahora no es posible agendar…». Then the session, asked for right
    there (Google, Apple; the app's `search.noAuthDescription`), as on `/a`.
    A specialist's account books nothing (§1): «Agendar es para pacientes»
    with the way to the panel, and on their own profile the app's
    «Es una vista previa». A patient whose sign-up is not finished gets
    the app's «¡Un último paso para agendar tu cita!» → `/sign-up?redirect=
    /book/{id}` (the sign-up asks the personal data for booking as for
    claiming, in the booking's words: «Crea tu cuenta para agendar tu
    cita», «Para agendar tu cita solo falta completar tus datos.», «Agendar
    mi cita») and comes back.
  - **The steps,** the step in the address (`?step=`, by `pushState`, so
    the browser's back goes to the one before; what was chosen survives;
    the reason and the person never travel in the address, §11): (1) «Selecciona un
    consultorio», one chosen (skipped with a single office); (2) «Fecha y
    hora», the reschedule's calendar and hours (`SlotPicker`, shared), the
    first free day of this month or the next chosen, only the free hours;
    (3) «Paciente», the reason with its price (`GET /scheduling/offices/
    {id}/services`: per reason, its own price or the standard one) and «¿Para
    quién es la cita?» — oneself, someone already in one's care (`GET
    /scheduling/terceros`) or someone new (names, birth date, sex and, from
    9 years and a month, the document: the API's rule); (4) «Resumen de tu
    cita», each part with «Editar», the price and the app's notice that the
    consultation is paid to the specialist, and the account it is saved
    under (§1). «Agendar» sends `POST /scheduling/appointments` through the
    write-once guard: a lost answer looks for it in the patient's
    appointments of that day (`from` the day, `to` the next) before sending
    again, and a 409 that is this very booking (a second tab) counts as
    done. Then the app's «¡Todo listo!», «Ver mi cita» (`/a/{id}`, where it
    is confirmed from 24 h before) and «Ver mis citas».
  - **What the API answers is said in place:** an hour just taken
    (ERR_4002) → back to the hours with the app's «Horario no disponible»;
    a specialist who is not active (404 on the reads or the booking) → the
    app's «Este especialista no se encuentra activo por el momento»; a
    sign-up to finish (403 ERR_2010) → the sign-up, and back.
  - **Where the web differs from the app, on purpose and to confirm:** a
    page with the step in the address instead of a full-screen sheet; one
    office skips the first step; neither the hour, nor the reason (unless
    it is the only one), nor «¿Para quién es la cita?» comes chosen (the
    app chooses the first hour, the first reason and «Para mí»; the web
    chooses nothing for the person, as in M4 and M5); someone new has
    two name fields with the API's rules (the app: one «Nombre y apellido»
    split by a guess), the API's documents (no R, no 9 digits, which the
    API refuses), no preselected sex, and a line when the document is not
    needed (the app hides it silently); someone already in one's care is
    chosen as is, never edited into a duplicate; a reason without a price
    reads «A consultar» and «Precio a consultar» (the app shows nothing);
    the dates carry the year and the hours no leading zero; a slot taken
    chooses nothing (the app moves to the nearest free hour); a guest signs
    in on the page and the booking goes on (the app's invitation sheet
    does not resume it). On `/s`, «Abrir en la app» became the secondary
    button, above «Agendar cita», and on a computer nothing (its note,
    «Abre este enlace desde tu teléfono…», contradicted booking here).
  - **Open:** the success keeps the app's «Hemos notificado a {name} de tu
    cita…», while the API notifies no specialist of a patient's booking yet
    (REDOC-165/360, as read on 2026-10-13): to check with Heyscar. A
    specialist who is also a patient cannot book (the app's rule; the API
    would let them).
  - **Production** needs the API's CORS (REDOC-362), like every flow with a
    session: the e2e covers the page without a session and the 404, the
    component tests (MSW) the steps. With M15: `SlotPicker`, `SlotChoices`
    and `LoadFailure` out of the reschedule sheet; `usePersonChecks`,
    `usePriceWords` and `IdentityDocumentField` shared with the sign-up and
    «Mi perfil»; `ChoiceCards` takes a `value` (a group the page holds) and
    an option's `trailing` (a price across from its name); `BottomActions`
    a `width`; `OpenInAppButton` a `variant`.

- **The search (M16) as built (the owner's «darle vida a esa barra de
  búsqueda… al estilo de ZocDoc, Webel y Doctoralia», 2026-10-14):** the
  app's «Buscar» and the search pages patients know, as the web's own
  page `/search` in `(search)`, with the landing's box live.
  - **The box** (`app/ui/search`, the same in the hero, in the docked bar
    and on the search page): what is looked for and where, «Buscar». As
    one types, from two letters and after the app's pause (400 ms): the
    specialties of the catalog that match — found in the browser, case
    and accents aside, the letters that matched in bold — and the
    specialists whose name does (the API's `name=`, five, through
    `/api/search/suggestions`), with «Buscar «lo escrito»» as the first
    option so Enter and a tap do the same; empty, the last five searches
    of this browser and the catalog's first specialties. A specialty
    searches by its id; a text by itself; a specialist opens the profile.
    The place: «Usar mi ubicación» (the browser asks; «Ubicación actual»;
    a crosshair at the field's end asks from the first paint), «Toda
    Venezuela», or a place typed — Google's places, Venezuela only,
    through the web's server (`/api/places`, one session per
    typing-and-pick, the key never in the browser); a place typed and not
    picked is resolved on the search (Google's first), and a search right
    after a pick waits for its point. The owner's word (2026-10-14): only
    the device's position or a place of Google's, no built-in list of
    cities (a first version had one as the fallback without a key; it
    was dropped). The last place comes back on the next visit. Nothing typed and «Buscar»: the
    app's «Debes realizar una búsqueda o seleccionar una especialidad».
    The box's words are translated on the server and handed down
    (`useSearchBarWords`): the landing sends no search copy to the browser.
  - **The page:** the search in the address (`q`, `specialty`, `lat`,
    `lng` rounded, `near`, `by=device`, `radius`, `from`), parsed with
    the defaults for anything malformed; the first page read on the
    server (cached a minute for every visitor) and the rest — ten at a
    time, as the list's end comes into view — through `/api/search`; a
    first page the server could not read is read again in the browser,
    with «Reintentar». Changing the search — the box, the filters, the
    map — changes the address (`router.push` inside a transition: the
    results dim and a line moves under the header while the server
    answers). The app's filters as chips with a sheet each:
    «Disponibilidad» («Lo antes posible», or from a day) and «Distancia»
    (15, 60, 150, 300 km, «Todo el país», the default; only with a point),
    and «Restablecer». The title («N especialistas», what and where) and
    the app's order said in words («Primero quienes tienen cupo más
    pronto, y luego los más cercanos.»).
  - **The card,** as the app's: photo, name with the verified mark (the
    profile), every specialty, the rating with its count when there are
    reviews, the nearest office with how far it is (which the app never
    says) and «y N más», the lowest price («$ 45», «Desde $ 25», «A
    consultar»), and the nearest office's next days — a free one opens the
    booking on that day (`/book/{id}?office=&date=`, M15 reads `date`), a
    full one says so, «Más fechas» opens the booking's calendar; nothing
    in the next days says so too. The whole card opens the profile (the
    owner's ask, 2026-10-14): the name's link stretches over it with a
    pseudo-element, no link inside another, and the days sit above it.
  - **The map** (Google Maps, only with the key): a pin on each
    specialist's nearest office, the point searched from as a blue dot,
    the pin of the card under the pointer standing out and a pin tapped
    showing its specialist on the map with «Ver perfil»; the map moved
    offers «Buscar en esta zona» (the map's middle, as far as the map
    shows, in the app's stops). Beside the list from laptops up, behind a
    «Mapa» button as a sheet on phones. The API loads when the map mounts,
    never before, its script with the page's nonce; Advanced Markers with
    Google's `DEMO_MAP_ID` until a map id is made.
  - **Nothing matched:** the app's «Vaya, no encontramos coincidencias»,
    with «Buscar en toda Venezuela» when the search had a point. Nothing
    asked: «¿Qué especialista buscas?» with the catalog. The landing's
    chips are the catalog's own specialties, each with an icon by its
    name, and only with four of them or more (the owner's rule,
    2026-10-14 evening): with three or fewer the row shows nothing and
    keeps its space, so the hero is never cut short (until then the
    mockup's sample names stood in).
  - **Where the web differs from the app, on purpose and to confirm:**
    searching needs no account (the app's sheet asks to sign in); the
    suggestions are grouped and the letters that matched are in bold (the
    app lists them plain, specialists first); the text itself is an
    option; Enter searches (in the app it does nothing); the recent
    searches are the browser's, not the account's; the distance is shown;
    the results sort is said; the filters apply on «Aplicar» and live in
    the address (the app's reset when leaving); a search over the whole
    country when no place is chosen (the app refuses to search without a
    point); the map, which the app does not have; the rating «4,5» with
    the comma (the app: «4.5»); «Especialidades destacadas» offers eight,
    not the whole catalog.
  - **Open:** the map's browser key (his to create in Google Cloud:
    Maps JavaScript API enabled, the key restricted by referrer to
    redoctorapp.com and the preview domain; the app's key is refused for
    that API, so until then the map's column says it could not load —
    Places works with the app's key on the server); the API's search is
    accent-sensitive
    and takes 30 requests a minute from one address — to raise with
    Heyscar (REDOC: `unaccent`, a higher limit or `X-Forwarded-For`
    trusted); the landing's hint «Especialidad, enfermedad, doctor» became
    the app's «Busca por nombre o especialidad» (the API searches no
    illness); api-dev has one visible specialist, in California, so every
    search near a Venezuelan place finds nobody until there is supply.
    `@types/google.maps` entered as a dev dependency (types alone, no
    runtime): the Maps API is loaded from Google, never bundled.

- **The landing wired to what the API already has (the owner's word,
  2026-10-14, after the review of what was still static):** the plans
  and the two «Comenzar».
  - **The plans** («Elige el plan ideal») are the API's when it answers
    the landing: `GET /billing/plans` read on the server with no session
    (`app/lib/data/plans.ts`, cached five minutes), the plans on offer
    the cheapest first, each with its name, its monthly price, its
    description and what it includes, derived from its limits as the
    payment derives it (`app/lib/billing/plan-benefits.ts`, in the app's
    words); the professional plan wears «Recomendado», since the API ranks
    none; «Seleccionar plan» opens the payment with that plan chosen
    (`/pay?plan={slug}`), which asks for the session and sends a new
    account to the sign-up. **Today the API answers that GET to signed-in
    specialists only** (a 401 without a token, measured 2026-10-14; the
    OpenAPI says «Audiencia: Especialistas»): until Heyscar opens it, the
    mockup's plans stand in (`samplePlans`, their benefits derived the
    same way) and «Seleccionar plan» opens the payment's own list
    (`/pay?view=plans`); the day it answers, the real plans take their
    place with no change on the web, and `samplePlans` goes. An instance
    remembers the refusal ten minutes (the Data Cache keeps only a 200, so
    a refusal would cost the API one call per visit) and asks once, four
    seconds at most, with no retries: the landing never waits long for a
    section it can stand without. Any other failure, or no plan on offer,
    shows «Los planes no están disponibles ahora mismo» in the section.
  - **«Comenzar»** leads where each role starts: a specialist to
    `/sign-in` (a new account goes on to the sign-up, which points
    specialists to the app), a patient to `/search`, since searching needs
    no account (§1).
  - **To raise with Heyscar:** `GET /billing/plans` without a session
    (the plans are public: the landing shows them to anyone). The footer's
    channels wait for the configuration endpoint (REDOC-357), his too.
  - **The copy the web overtook (the owner's calls, 2026-10-14):** the
    roadmap's search and booking cards now say they come in the patients'
    app («Busca especialistas desde la app para pacientes», «Agenda citas
    en segundos desde la app para pacientes»), since the web has both
    since M15 and M16; the patient card of «Así de simple» keeps the
    invitation's four steps, the pilot's path.
  - **The owner's call still open:** prices on the landing while the app
    links here (the landing doc, §6). Nothing changed there, the prices
    were already on the page; «Seleccionar plan» now makes the path from
    the landing to the payment real.

- **The legal pages (M10) as drafted (the owner's «vamos con M10… que
  esto sirva como base para que el abogado lo revise», 2026-10-14):**
  `/terms`, `/privacy` and `/delete-account`, in `(account)`, public and
  indexed (the sitemap lists them), under the bar with the account. Every
  word lives in the catalog under `legal.*`: the company's identification
  once (`legal.entity`: name, RIF, address, email — **placeholders in
  brackets until the owner fills them**; the email becomes a link only
  when it is a real address), and each document as a title, its date of
  update, an introduction and named sections (`legal.<doc>.sections.<id>`,
  ordered by `app/(account)/_data/legal-sections.ts`), written as rich
  messages (`<p>`, `<ul>`, `<ol>`, `<li>`, `<b>`, and the links `<terms>`,
  `<privacy>`, `<delete>`, `<mail>`, `<support>` — the support WhatsApp
  from the environment, its message saying nothing about the person).
  - **What they say, drawn from what the web and the app do:** the terms
    cover what Redoctor is and is not (no medical service, no
    emergencies), who may use it (adults; minors as someone in one's
    care; licensed specialists), the account (Google or Apple, no
    passwords), the patients' services (free; invitations, booking,
    confirming from 24 h before, rescheduling and cancelling before the
    start; the consultation paid to the specialist, never through
    Redoctor), the specialists' services (the verification and what it is
    not; their duties: licences, truthful data, consent to contact
    patients, medical secrecy, no clinical record in Redoctor), the plans
    (USD, paid in bolívares at the BCV rate, Pago Móvil or transfer
    reported and verified, monthly periods with no automatic charge,
    grace then invisibility, upgrades prorated and downgrades at the
    period's end, cancellation at the period's end with no refund,
    coupons and balance, internal receipts vs the fiscal invoice, price
    changes with 30 days' notice), reviews (after a finished consultation,
    public with the first name and the surname's initial), prohibited
    uses, intellectual property, communications (the daily summary's
    opt-out, the newsletter only with consent, WhatsApp sent by the
    specialist), availability, liability (capped at 12 months of a
    specialist's payments), indemnity, termination, changes with 15 days'
    notice, Venezuelan law and Caracas courts, and contact. The policy
    covers who it applies to, every datum the web and the app handle
    (account, patient and dependants, appointments — the reason as health
    data —, reviews, specialists' professional, verification and billing
    data, the device's position rounded to a kilometre, technical data),
    the purposes and their bases (the consents the sign-up asks: terms,
    health and location data, newsletter), who receives what (the
    specialist of the appointment, the public profile, the providers:
    Google, Apple, hosting, email, PostHog and Sentry as configured),
    transfers abroad, retention (30 days after deletion, billing per the
    tax rules, logs 90 days), rights and how to exercise them (15 working
    days), minors, health data and medical secrecy, security, the cookies
    and local storage by name, analytics as built (no IP, no page URLs, no
    recordings), communications, changes and contact; the legal frame is
    named generically (the Constitution, the data-messages and
    cyber-crime laws, the medical-secrecy rules, the TSJ's criteria) **for
    the lawyer to confirm or replace**. The deletion page says how to ask
    (support, from the account's email, no password ever), the 30-day
    term and what goes and what stays (billing records).
  - **Linked from:** the landing's footer, the sign-in's legal line and
    the sign-up's consent (each a link; the sign-up's open apart so
    nothing typed is lost). The app's KYC consent and the store listings
    should point at `https://redoctorapp.com/terms`, `/privacy` and
    `/delete-account` (for the app's agent).
  - **Open for the lawyer and the owner:** the figures chosen as
    reasonable defaults (30 days to delete, 90 days of logs, 15 working
    days to answer, 15 and 30 days' notice, the 12-month liability cap,
    Caracas courts), the legal citations, the fiscal-invoice line, and
    the company's identification. `/account` (the account's own page with
    the deletion button) waits for REDOC-352.

- **The profiles' SEO and the real 404 (the owner's «vamos con el SEO de
  los perfiles, y con el 404 real para perfiles y rutas desconocidas»,
  2026-10-14):**
  - **Found by search engines.** The sitemap (`app/sitemap.ts`) lists every
    public profile the API lists, besides the landing and the legal pages:
    the one way a crawler reaches a profile, since `/search` is not indexed
    and no public page links to one. The API has no listing endpoint:
    `app/lib/data/public-profiles.ts` unites five searches of
    `GET /search/specialists` over the whole country, one per vowel (a, e,
    i, o, u: no name and no specialty in Spanish lacks every one of them;
    the search matches by substring — measured 2026-10-14: «Josbert
    Guedez» has no «a», and `search=a` still finds him through
    «Medicina»), 50 a page and three pages per vowel at most (150
    specialists each; beyond that the API's listing is needed), each page
    a day in the Data Cache, a search that fails leaving the others'
    profiles in. Built per request (`connection()`), never at build time:
    a build calls no API. **To ask of Heyscar:** a public listing of the
    visible specialists (ids and `updatedAt`) for the sitemap.
  - **Structured data.** Each profile carries schema.org as JSON-LD
    (`app/lib/seo`, `app/ui/seo/json-ld.tsx`): a `Physician`, or a
    `Dentist` when the first verified specialty hangs from «Odontología»,
    with the name, the portrait and the gallery, the description, the
    verified specialties (`medicalSpecialty`, the catalog's names), the
    first office as `address` and `geo` (the country only when the
    coordinates fall in Venezuela), every office as a `MedicalClinic`
    under `location` when there are two or more, and `aggregateRating`
    only with reviews. No review, no patient, no phone. A data block the
    browser never runs, so the CSP's script rule does not apply; the
    serializer escapes `<`, `>` and `&` so a person's text cannot close
    the tag.
  - **The words.** The title is «{name}, {first specialty}» (the template
    adds «· Redoctor») and the description is built from the profile
    (`_components/profile-metadata.ts`, `specialists.meta*`): «Ana Pérez:
    Medicina Interna y Cardiología. Especialista verificado. Consultorios:
    Clínica El Ávila, Centro Médico La Trinidad y 1 más. Calificación 4,5
    de 5 (2 reseñas). Agenda tu cita en línea en Redoctor.»; the generic
    sentence stays for a profile with nothing verified. Open Graph takes
    the same words. `robots.txt` disallows `/api/` too (the web's own
    endpoints, which spend Google's quota).
  - **The real 404.** `/s/{id}`'s `loading.tsx` is gone (§4): the profile
    is awaited before anything streams, so an unknown or malformed id
    answers 404 with the segment's not-found page and Next's `noindex`,
    as `/book/{id}` has since M15. The cost is the skeleton, which only a
    profile's first visit would have shown (the profile is cached five
    minutes and served stale while it refreshes). Unknown paths were 404
    already (Next's root not-found), and what still answers 200 for an
    unknown thing cannot do otherwise (§4).
  - **Open:** indexable specialty pages («cardiólogos en Caracas», as
    Doctoralia) when there is supply; a name in the profile's address
    (`/s/{id}/ana-perez`) needs the app's resolver first (`/s/*` is its).
    The owner's: Google Search Console (the domain property) and
    submitting `https://redoctorapp.com/sitemap.xml`.

- **The notifications (M17), as built (the owner's «análisis con respecto
  a las notificaciones y al web socket… sumamente importante», 2026-10-14,
  and his five answers that night: the inbox in the pilot, as a menu that
  unfolds from the bell and never a sheet, no sound on the web, the bell on
  every page with a session, the push right after):**
  - **The bell** (`app/ui/notifications`): on every bar — the landing's
    at every width, the search's from tablets up with the account, and the
    bar with the account of the invitation, the appointments, the sign-up,
    the legal pages and the panel (`SessionControls`) —, only for a
    signed-in account with a sign-up behind it. It wears the unread count
    (the app's `CountBadge`, kept while it fades out at zero) and its label
    says it («Notificaciones, 2 sin leer»). A tap unfolds **the inbox as a
    menu** (Radix Popover; the whole width on a phone): the title, how
    many unread and «Marcar todas», the notices the newest first — unread
    in bold with a blue dot and «Sin leer» for a screen reader, each a
    button that reads it and opens what it is about, with its own
    «Eliminar» — and «Vaciar notificaciones», which asks before it does.
    Rows unfold and fold through Motion. The menu's code loads with the
    first opening (prefetched when the pointer reaches the bell).
  - **The live channel** (`app/lib/notifications/socket.ts`): the API's
    Socket.IO namespace, connected while the tab is in view and resting
    while hidden (back in view, or back online, it reconnects and the inbox
    is read again if older than 15 s). A notice just created goes on top of
    the inbox, counts, shows as **the app's banner** on the page's Toaster
    (four seconds, a tap reads it and goes where it leads) unless the menu
    is open, and refreshes what it leaves stale (§9). The unread count
    moves when another device reads something.
  - **Where a notice leads** (`destination.ts`): by its ids before its
    kind, as the app's `NotificationRouteResolver`: an `appointmentId` to
    `/a/{id}`; a billing notice, for a specialist, to the page where it is
    resolved (the plans for a plan not activated or cancelled, «Mis
    cupones» for coupons and discounts, the receipts for an adjustment, the
    balance for its movements, «Mi suscripción» for the rest; nothing for
    the admins' kinds); a `PROFILE_*` notice to «Mi perfil»; anything else
    is only read.
  - **The web push** (`use-push.ts`, `app/lib/firebase/messaging.ts`,
    `public/notifications-sw.js`): only with `NEXT_PUBLIC_FIREBASE_VAPID_KEY`
    and where the browser can (Safari on iOS only as a web app added to the
    home screen). The permission is asked on a tap, never on arrival: the
    menu offers «Activa las notificaciones» with «Activar» and «Ahora no»;
    the «no» is remembered, and the offer comes back once per visit when a
    notice arrives live with the push off, saying what was just missed (the
    app's `remindIfDisabled`). Allowed, this browser is registered among
    the person's devices on each signed-in visit (`platform: WEB`, a device
    id made once and kept across sign-outs, «Chrome · macOS», the web's
    version), beats every twelve hours — `registered: false` signs the
    person out with «Tu sesión se cerró desde otro dispositivo» — and is
    dropped before the session ends (`addSignOutTask`, §9), the browser
    forgetting the token too. Our own worker, not Firebase's: it shows the
    notice as the browser's notification only while no tab is in view
    (with one, the channel shows it; the worker tells the tab in case the
    channel is down), and a tap opens the page by the notice's ids. The
    permission refused shows one line in the menu.
  - **Where the web differs from the app, on purpose and to confirm:** no
    sound nor vibration (the owner's call); the inbox as a menu, not a
    screen, and «Eliminar» as a button where the app swipes; a `PROFILE_*`
    notice leads to «Mi perfil» (the app only refreshes its session); the
    stale data keeps showing while it refreshes (§8.2) where the app
    switches to a skeleton; the permission is never asked on entry (the
    app asks after the location's); the device's heartbeat also runs when
    the tab comes back in view; «Dispositivos conectados» (the app's list
    of the person's devices) is not built: no page of the web lists them.
  - **Open:** Firebase 13 deprecates the registration token on the web in
    favour of an identity by Installation ID (`register`/`onRegistered`),
    which the backend's send API can target; the API's contract and the app
    use tokens, so the web keeps `getToken` and `deleteToken` (marked, in
    `app/lib/firebase/messaging.ts`) until Heyscar takes FIDs. To raise
    with Heyscar too: the channel accepts a connection before checking its
    token (it refuses 70 ms later; nothing is delivered meanwhile, but the
    check belongs in the handshake). The owner's: the VAPID key in
    `.env.local` and Vercel, and `NOTIFICATIONS_TEST_ENDPOINT_ENABLED` on
    api-dev to try the whole chain from `POST /notifications/test`.

### Decided (2026-10-15)

- **The deep review of 2026-10-15 (the owner's «análisis profundo… que
  todo funcione a la perfección», with his rule on images the same day).**
  Measured on a production build (phone, gzip) and read area by area; what
  it found was fixed and the flows kept:
  - **Weight.** zod had come back to the landing, `/search` and `/sign-in`
    (the search box's address parser, the account rules imported through
    the contract): the parser is plain code now, the search's and places'
    contracts load with the first answer, the rules come from
    `app/lib/auth/account.ts`. Firebase Auth no longer loads for a visitor
    without a session (§9), and the bell's popover and the account's
    dropdown (Radix) come for a signed-in person only. The landing on a
    phone went from 509 to 290 KB of JavaScript, the public profile from
    393 to 231, the legal pages from 413 to 218, the 404 from 367 to 205.
  - **Images (his rule):** §8.12; every person's photo unoptimized, the
    optimizer closed to anything but our static imports.
  - **CSP:** zod's eval check left a violation on every page that parsed;
    `jitless` ends it, and an e2e test keeps the public pages at zero.
  - **Search:** the web's search endpoints count a minute per address (a
    flood from one address no longer spends the API's 30 a minute for
    everyone); the box shows it is busy while it places a typed place with
    Google, and a second tap waits instead of searching twice.
  - **Notifications:** a read of the inbox already on its way no longer
    undoes «Marcar todas», a read or a delete (it is called off and made
    again after the write); the menu's header fades instead of vanishing,
    the focus goes to the next row or the title when what held it leaves,
    and each «Eliminar» says which notice it deletes.
  - **Session:** «Entrar» in a bar brings back the page's query too (a
    search's place and filters, a booking's office and day), never what
    was typed.
  - **Panel and lists:** the panel's home cards keep one rhythm; the
    statistics' tabs and the search's days fade on the side with more
    beyond them (the app's ScrollFadingEdges); the CSV keeps a reason
    named «=…» as text (formula injection), figures keep their sign.
  - **Open for the owner:** the public profile's blue header has no
    account and so no bell for a signed-in patient (as designed in M8);
    the docked bar's empty search moves the focus without a visible word
    (answered 2026-11-16: the bar says it, as the hero).

### Decided (2026-10-16)

- **Page transitions (the owner's «que el cambiar de página no sea
  simplemente parpadeo», 2026-10-16).** Analysed against the web's motion
  and the app's (its push on both systems, 350 ms in and 300 back; its
  colour ScreenWipe), with a live demo of ten options; his pick, «la
  combinación con barrido»: one animation per kind of change for the
  everyday, and the colour wipe for the big moments (§8.13, the how-to).
  As built:
  - **Every page** (the 27 and the three `not-found`) wraps its content in
    `PageTransition`; the bars hold still and the panel's sections slide
    their mark to the section on screen, even between the panel's layout
    and the subscription's.
  - **Steps** go sideways: the booking's (`?step=`), the payment's (the
    plans, the change, the method, the payment), the sign-up's (the role,
    the form); the agenda's days too, by their links.
  - **A search result opens its profile** with its photo and name
    travelling to the profile's, and back.
  - **Data read in the browser** crossfades from its skeleton: the
    appointment, «Mis citas», the invitation, every panel page and the
    home's cards, «Mi suscripción», the receipts, a receipt, the balance,
    «Mis cupones», the payment and the change of plan, and the session's
    guard (the page then enters as on a navigation).
  - **The line along the top** while a page takes more than 150 ms.
  - **The wipe:** blue on signing in (the sign-in page, and in place on the
    appointment, the invitation and the booking: it opens once the API
    says who signed in) and on signing out; green on an appointment
    booked, the sign-up finished, an invitation claimed, a payment
    reported or a plan activated (with a coupon).
  - **A bug of today, fixed with it:** since Next 16, Next no longer turns
    off `<html>`'s smooth scroll on a navigation, so a page opened from a
    scrolled one appeared at that height and then glided up;
    `data-scroll-behavior="smooth"` brings the override back.
  - **Three fixes it needed:** the infinite scroll watches its list's
    foot from when it mounts (`useInfiniteScroll` follows the element, not
    only the data: a held skeleton mounts the foot one render later);
    `useFocusHeading` focuses before the view paints (a layout effect), as
    do the payment's scroll to the top; and `PageFrame`'s `<main>` carries
    its own transition (`FrameTransition`): React animates no
    <ViewTransition> that a removed element contains, so leaving the panel
    for the subscription (two layouts, each with its `<main>`) or «Mis
    citas» for another page showed the new page with no exit of the old
    one — found by watching each navigation in a real browser, and kept in
    §8.13.
  - **The flicker at the wipe's centre (the owner's report the same day:
    «un pequeño parpadeo justo en el centro de donde inicia la animación»,
    signing in with Google or Apple),** found frame by frame in a real
    browser (the provider's window faked, the animations slowed, the
    screen read at its own pixels) and fixed at its two roots. **The colour
    was never whole:** the reveal's mask sat on the overlay while it
    covered too, its soft edge outside the hole, so a hole of 0 left a
    see-through dot exactly at the centre (6 to 11 device pixels on a
    phone, Chromium and WebKit alike) where the busy button's spinner, and
    then the page changing under the colour, flickered — in every wipe.
    The mask exists only while the colour opens now, its edge inside the
    hole. **What the moment changes reached the screen first:** the
    sign-in in place swapped its buttons for a skeleton 1 ms after the
    circle started (now 474 ms later, under the colour), the button
    pressed went back to its words as its request ended (booking, claim,
    payment, sign-up), the sign-up's account read again made the page
    leave before «¡Todo listo!» (a bug of this work's first version: the
    done screen was skipped), the payment's billing read again and a plan
    activated at once changed the step around the circle, the sign-in
    buttons reordered and grew «Última vez» after an Apple sign-in, and
    the account menu shrank where the blue started. Each now waits for the
    colour (§8.13).
  - **Where the web differs from the app, on purpose and to confirm:** the
    app pushes every screen from the side; the web rises, since its page
    arrives after the server answers (a push that waits feels late), a
    computer's width makes a long slide, and Safari's swipe back already
    animates; the sideways axis is kept for steps. The wipe's green is the
    app's walkthrough's; its blue, the web's own for signing in and out.
  - **Not tried here:** Safari on a phone (View Transitions in Safari 18
    and later) and a real Firefox; the e2e and the unit tests run in
    Chromium, WebKit and jsdom.

### Decided (2026-10-17)

- **The signed-in e2e (the owner's «adelante con todas las pruebas que
  puedas hacer de la prueba automática del camino crítico», and his rule
  of the same message, now in §1).** Built without the Firebase Auth
  emulator (§10 says how). On both phones (WebKit and Chromium):
  - **The critical path** (`critical-path.spec.ts`): a new patient opens
    the invitation, signs in with Google, finishes the sign-up from the
    invitation's data, claims it confirming in the same step and finds it
    confirmed, after a reload too; a patient with an account claims with
    Apple and confirms on the appointment's page once its window opens; a
    parent claims for a child with no document.
  - **Every link with a session** (`session-links.spec.ts`): the
    reminder's `/a` (sign in, confirm; reschedule and cancel), another
    account's appointment, the bar's «Entrar», an invitation already
    claimed, «Mis citas» behind its review wall, «Mis citas» and the
    booking for an account with no sign-up, the booking from the profile
    with an hour just taken, the sign-up link in another browser, email
    15's stars, a session the API refuses, a specialist on their
    patient's invitation, the specialist's emailed links, signing out,
    and Instagram's browser.
  - **Found and left for the owner:** a chosen card's contrast (open
    decision 11), and the booking summary's rows, which put their
    «Editar» button with the term in a `<div>` inside the `<dl>` (HTML
    does not allow it: axe's `definition-list` and `dlitem`), listed
    apart in the spec until fixed.

### Decided (2026-11-02)

- **The API's sprint 14 and REDOC-363 in the web (the owner's «integrar
  todas las cosas nuevas del api… adelante», from the mobile agent's prompt
  of the same day; every fact checked in the API's code, §5).** His four
  calls the same day: the payment's draft in localStorage, seven days;
  `/delete-account` as self-service; the daily summary's email switch on the
  panel's home; the checkout built on the API's contract and not published
  until REDOC-371 is on api-dev.
  - **Taking a plan at «Confirmar» (REDOC-363, pedido 11):** quoted as the
    plan opens (nothing is created; whoever only looks is tied to nothing),
    the first step's totals are the quote's — the plan, the coupon, the
    balance it uses, what is left to pay and its bolívares at the day's
    rate —; the method only picks the account, and only those with one are
    offered (none: support); «Confirmar» takes the plan and reports its
    payment in one call, its `Idempotency-Key` kept while the body is the
    same; nothing to pay leaves «Activar mi plan» (a coupon, or the
    balance). A lost answer, or the key still being answered (ERR_1011),
    is looked for in the subscription before anything goes again. ERR_5125
    adopts the quote of today — at once and in silence when it charges the
    same, else with the app's sheet («La tasa del día cambió»…, its bullets,
    support), what the person typed kept; ERR_5124, 5126 and 5127 quote
    again. The plans show their price in bolívares. An upgrade is paid the
    same way on its preview's quote: nothing written until «Confirmar».
    Built in `use-quoted-payment.ts`, `pay-view.tsx` (`QuotedPayView`,
    `InvoicePayView`), `quote-changed-sheet.tsx`.
  - **The draft** (`app/lib/billing/payment-draft.ts`): saved from the
    method's choice, taken up from «Tienes un pago a medias» or by opening
    the same plan: quoted anew, the same rate keeps its quote and its key;
    another rate shows today's price and keeps the quote from then, which
    still confirms what was paid with it (the API honours it by `paidOn`).
  - **A downgrade with more active offices than the new plan** names the
    ones that turn off (the newest; their appointments stay) and asks to
    accept it (`acceptOfficeDeactivation`), the owner's call of
    2026-10-02.
  - **A receipt that exists** is paid as before (attempt, then report); one
    the balance settled meanwhile (ERR_5081) is read again.
  - **Support from the API (REDOC-357):** on the server from the Data Cache
    (five minutes; the endpoint takes 30 a minute per address) for the
    legal pages and `AppAccess`, in the browser for the flows
    (`useSupportChannels`, an hour, `SupportLinks`); every line as the admin
    wrote it, the first WhatsApp the main one; none, and no way to support
    is offered. `NEXT_PUBLIC_SUPPORT_*` are gone.
  - **Notifications (REDOC-358, 164):** `X-Device-Id` on every browser
    request; `data:changed` read by scope; a notice this browser caused
    shows no banner; after 15 s without the channel everything is read
    again; a push tapped is read by its `notificationId` (the worker tells
    the tab, or opens it with `?notification=`, which the page drops);
    notices lead by family (the billing variants, the daily summary to its
    day, a specialty to «Mis especialidades») — the worker keeps the same
    rule, a test keeps them equal. The daily summary's email on `/panel`.
  - **Errors:** the app's map for the codes the web can meet (ERR_1005 by
    `details`, 1011, 2011, 2019, 5050, 5081, 5092, 5125–5129) and 429 by
    its status. A sign-up's phone or document another account has is said
    under its field.
  - **Reviews (REDOC-251):** «Hacer esta reseña de forma anónima», ticked
    by default under a sensitive specialty, the notice following it;
    `isAnonymous` always sent.
  - **A booking's specialty (the app's «option B»):** sent only when the
    profile practises one branch; else none, and the booking goes on (it
    was blocked without one).
  - **Deleting one's account (REDOC-352):** on `/delete-account`, signed
    in: what happens to each thing by role, in the app's words; signing in
    again with the same provider; Apple's permission withdrawn first (if it
    fails, nothing is deleted); `DELETE /identity/me`; the session closed.
    An admin is not offered it. The page's text and the privacy policy's
    retention say the account goes at once; support stays for whoever
    cannot sign in.
  - **Prices on the profile (REDOC-367):** each office's reasons and prices
    come with the public profile: «Por motivo» or «Estándar», «A consultar»;
    the booking reuses them.
  - **Where the web differs from the app, on purpose and to confirm:** the
    draft is in the browser's storage, not encrypted (no keychain in a
    browser); a downgrade with offices to turn off is accepted here while
    the app (v0.177.0) still refuses it; the daily summary's switch exists
    only here; a reason on the profile does not open the booking with it
    chosen (the app's card does); the deletion keeps support for whoever
    cannot sign in.
  - **Open:** REDOC-371 (Sprint 15, Heyscar's): the API's CORS must allow
    `Idempotency-Key`; until then contracting a plan fails on
    redoctorapp.com (development works through the proxy). The key goes
    only where the API requires it (the checkout): an optional one
    elsewhere would break those writes in production today. To ask too:
    the Vercel previews in `CORS_ORIGINS` (`redoctorapp.com` and `www.`
    answer, checked 2026-11-02).

### Decided (2026-11-03)

- **The designer's new web screens (the owner's «revisa el figma… aplícalo
  en la web, en diseño y en lógica», 2026-11-03).** Seventeen frames on the
  Figma page «🌐 Landing page» (`4424:341`), desktop only, all on the blue
  primary: the way in, the sign-up, and the specialist's panel with its
  calendar and appointments. His calls the same day: the blue screens (not
  the white-panel login, `4606:20`); a specialist signs up on the web with
  the usual data, and finishing the sign-up (specialties, licence,
  university) stays in the app; the frames are a reference — what they draw
  that the API or the app does not do is left out —; four phases, each a
  commit: (1) access and sign-up, (2) the panel and its home, (3) the
  appointments and their actions, (4) a new appointment. The design and
  each phase's plan: `docs/superpowers/specs/2026-11-03-web-redesign-design.md`
  and `docs/superpowers/plans/`.
- **Phase 1, the way in, as built:**
  - **The scene** (`app/(auth)/layout.tsx`, `auth-scene.tsx`): the blue
    primary to the edges, the white wordmark and — for someone signed in —
    the bell and the account at the bar's edges (`SessionControls` with
    `tone="inverse"` and `hideSignIn`: never «Entrar» where signing in is
    the page); from laptops up the frames' room drawn around the card (a
    person walking in through a door, a plant, a lamp; `aria-hidden`); on
    phones the card alone. Every step is an `AuthCard`: the arrow back when
    a step is behind, the emblem in its blue-50 circle, the title at 30 px,
    its line, the content, and the line to the other door.
  - **`/sign-in`** as drawn, plus «¿Aún no tienes una cuenta? Regístrate»
    → `/sign-up`, the way back kept. Its logic is M2's.
  - **`/sign-up`, open to strangers**, its role in the address (`?as=`, by
    `pushState`: the browser's back returns to «¿Quién eres?»): «¿Quién
    eres?» (the landing's two avatars) → «Crea tu cuenta como paciente |
    especialista» with its figure and Google and Apple, made in place under
    the blue wipe (`useSignInArrival`) → the form of the role. A flow that
    needs a patient (`/i/…`, `/book/…`) skips the question; an account
    already signed up goes where signing in leads.
  - **The specialist's form**, the app's (`lowCost`) fields in its order:
    names, date of birth (18+), document (checked against other accounts
    first), sex, phone (+58), the three consents → one
    `POST /identity/register` (`role: SPECIALIST`) through the write-once
    guard, a fresh token, then «¡Tu cuenta está creada!» under the green
    wipe: the app registers the specialties (`AppAccess variant="created"`:
    support while the app is in testing, the stores once published) and
    «Ir a mi panel». An open specialist sign-up keeps getting «Termina tu
    registro en la app».
  - **The landing's «Comenzar»** of the specialists' card leads to
    `/sign-up?as=specialist`.
  - **Where the web differs from the frames, on purpose and to confirm:**
    no SMS code (the API has `PHONE_VERIFICATION_ENABLED=false` and the app
    runs `lowCost: true` in every flavor; an account the API ever puts in
    `PENDING_PHONE_VERIFICATION` is sent to the app); the specialist's form
    asks what the API requires (the frame shows the phone alone); Apple
    stays next to Google on «Crea tu cuenta» (the same accounts as the
    app); the specialist's card keeps the app's «Quiero conectar con
    pacientes y automatizar mis citas» (the frame's «historias clínicas»
    promises records Redoctor does not keep, M10); its button says
    «Continuar» (the frame's «Siguiente» led to the SMS step); the bar and
    the card follow the tokens (radius 30, fields 40 px, titles in
    grey-900) where the frames use 36 px fields and pure black; phones are
    ours (no phone frames).

- **Phase 2, the panel and its home, as built (frame `4644:2329`):**
  - **The frame** (`PanelFrame`, every page under `/panel` and `/pay`):
    the blue primary to the edges; from laptops up a white sidebar with the
    wordmark and the sections (Inicio, Citas, Estadísticas, Suscripción;
    the one on screen bold and blue on a blue-50 mark that slides), and at
    the column's top right the profile's state (`ProfileStateChip`: the
    app's badge, «Perfil activo», «En revisión», «Registro incompleto»,
    «Perfil Inactivo», «Acción requerida», its colours and icons, a link to
    «Mi perfil»), the bell and the account in white; on phones and tablets
    the bar with the white wordmark and the controls, the sections as tabs
    under it. Pages with no design of their own sit on a white
    `PanelSurface` (statistics, history, the agenda until phase 3, «Mi
    perfil», «Mis especialidades», the subscription's pages and `/pay`).
  - **The home** (`PanelHome`, the app's home rules in their order): «Hola,»
    and the name on the blue; the billing notice first, or, when nothing is
    owed and the profile is not visible, how far it is from the search (the
    app's `ProfileActivation`, ported to `app/lib/profile/activation.ts`:
    «URGENTE» or «EN REVISIÓN», «Tu cuenta está al N%», its bar from 25 %,
    «Falta un paso: …» or, in review, what can be set meanwhile), a link to
    «Mi perfil»; the green «¡Llega a más pacientes desde hoy!» with its
    figure only when a plan can be taken (none in force, the sign-up done and
    a specialty verified: the app's `canContractPlan`), else the plan in
    force; with a plan giving visibility, «Mis citas» (the current week,
    Monday to Sunday, each day's open appointments, the chosen day's first
    one, «Ver todas» to that day) and «Esta semana» (each day's
    appointments as bars, the cancelled aside, today in green, with its
    table for screen readers); at the foot the daily summary's email and the
    profile's links.
  - **Where the web differs from the frame, on purpose and to confirm:** no
    «Mensajes» (nothing to message with exists); «Suscripción» in the
    sidebar; the chip's colours are the app's (green-500 on green-50 for
    «Perfil activo» is under AA for its 12 px words, the owner's brand
    rule); weeks run Monday to Sunday, as the app's home and the web's month
    grid (the frame's chart starts on a Sunday); «Esta semana» is our metric
    (the frame left «Ver una métrica en esta card»); the home's statistics
    card and today's card are gone (the sidebar leads to the statistics, the
    week replaces today); patients wear their initials; phones keep the
    sections as tabs (a bottom bar would collide with the payment's fixed
    actions).

- **Phase 3, the appointments and their actions, as built (frames
  `4647:2160` week, `4669:2956` day, `4669:2206` «Ver cita»):**
  - **«Citas»** (`/panel/agenda[/{date}]`, on the blue, no surface): the
    address is the one state (`agenda-address.ts`): the day, the view
    (`?view=day|week`; without it a day in the path or a phone means the
    day, else the week), `?status=`, `?office=` (with two offices or more)
    and `?appointment=`. The bar: «Hoy», «Mañana» (they keep the view), the
    status in plural words («Todas», «Pendientes»…, `SelectField`'s new
    `pill`), the office, from laptops up «Día | Semana», and «Historial».
    The filters and «Ver cita» change the address in place
    (`history.pushState/replaceState`, no trip to the server; closing goes
    back when it was opened here); the days are links, never prefetched
    (a week of them would be read at once).
  - **The week:** the days as columns, Monday first (phase 2's ruling;
    the frame starts on Sunday), the hours as rows (8:00 to 18:00 at
    least, the week's earliest and latest, 96 px an hour so half an hour
    shows who and when), each appointment a block in its status's colours
    (`statusTones`: the app's bar 300, tint 50, words 700) by its start and
    length, the ones that overlap side by side (`weekLayout`), today's
    column tinted; a day's name opens that day; the weeks around by arrows.
  - **The day:** «Agenda de hoy» (or «Agenda del {day}») with its count,
    the cards (the hour, the bar, who, why, where, the chip), the days
    around by arrows; beside it from laptops up the month (`MonthCalendar`
    `variant="agenda"`: the months before too, a dot under the days with
    appointments) and «Próxima cita» (the next one still to attend within
    31 days); on phones the week's days in seven columns across the top,
    a dot on those with appointments. One read of the week serves the
    grid, the list and the strip.
  - **«Ver cita»** (`?appointment=`): the status as a band, the patient
    (initials, name, age, sex, document, the reason as a chip), «Detalles»
    (the day, the office, the hours, the notes), the record, and the
    actions. It waits for the week's read: an appointment of it opens from
    that copy at once; a link's other appointment once read, or «No
    encontramos esta cita». The home's week opens it over that day.
  - **The actions** (`useSpecialistActions`, the app's `offerFor` in
    `specialistOffer`): «Finalizar consulta» and «No asistió» on the
    appointment's day or up to a day after it ends; «Reprogramar» (the
    office's free days and hours, the specialist's endpoint) and
    «Cancelar» (the app's warning naming who, the day and the hour; no
    reason asked, as the app) while it has not ended; «Compartir
    invitación» while nobody claimed it: WhatsApp to the invited phone
    with the app's message — the day, the hour, the office and the link,
    never the patient's name (wa.me sees the text) —, the link built from
    the token as the app does (`/i/{token}`; the API's `invitationUrl`
    names the old path, REDOC-255) and tagged by channel (`withOrigin`:
    `whatsapp-invitation`, `share-invitation`), or «Copiar mensaje». Each
    write through the write-once guard; the answer goes into the caches
    (the appointment, the agenda and the history, the statistics) and is
    said as a toast in the app's words; ERR_4002 and the 409s in place.
    `/a/{id}` shows the same actions to its specialist, each step in a
    sheet of its own, and follows the clock (`offerChangesAt`); an admin
    with no specialist side still reads it, with «Abrir en la app».
  - **Where the web differs from the frames and the app, on purpose and to
    confirm:** «Finalizar consulta» where the frame says «Iniciar cita»
    (the API closes a consultation, it does not start one); weeks from
    Monday; no «Mensajes»; «Copiar mensaje» beside WhatsApp (the app's
    share sheet); the week's blocks name the patient «Ana P.» with the
    hour, as the frame; «Hoy» and «Mañana» move the week too. No «+»: a new
    appointment is phase 4.
  - **Contrast, the app's tones kept (the owner's rule):** «Reprogramar»
    orange-500 on orange-50 (2.4:1), «Cancelar» white on error-500 (3.7:1),
    the band's «Pendiente» warning-700 on warning-50 (3.5:1) and
    «Reprogramada» orange-700 on orange-50 (4.48:1): under AA, his call.
  - **For the app's agent:** the app's specialist detail also offers a
    WhatsApp reminder to a claimed patient (`AppointmentReminderSection`)
    and a follow-up after a finished one (`AppointmentRebook`); the web
    has neither yet.

- **Phase 4, a new appointment, as built (frames `4662:370` when,
  `4663:3952` who, `4664:4414` done):**
  - **Where:** the «+» at the end of «Citas»' bar, and «Agendar cita» on
    the home's week (over the day chosen): `?new=1` in the agenda's
    address, so back closes it; «Ver citas» at the end replaces that entry
    with the new appointment's day.
  - **When:** the first active office chosen (a select with two or more),
    the month's free days and the day's free hours side by side from
    tablets up (`SlotPicker`), «Siguiente».
  - **Who:** the document (from 6 digits, exact) or the names (from 3
    letters, partial) look for a registered patient after the app's 400 ms
    (`usePatientSearch`: an older term's answer never shows); one chosen
    becomes its card — «Paciente registrado», what its account lacks
    (`missingData`, never in the way), «Cambiar por otro paciente» —;
    otherwise the same fields register someone new: names, birth date, the
    document from 9 years and a month, sex and the phone the invitation
    goes to (a minor's representative's). The reason with its price, when
    the office has any, optional as the API takes it. «Volver» and
    «Agendar cita».
  - **The write** (`bookAsSpecialist`): `POST
    /scheduling/specialist/appointments` with the account's id or the
    person's data, the specialty only with one branch (the own profile's
    verified ones, their catalog `specialtyId`), through the write-once
    guard (a lost answer is looked for in that day's agenda); ERR_4002
    goes back to the hours with the app's «Ese horario ya no está libre»,
    what was typed kept; ERR_5052 or a subscription without access offers
    the plans («Ver planes», or «Ver mi suscripción» when there is one)
    instead of the form; with no active office, the app is where one turns
    on. The answer goes into the caches (the agenda, the history, the
    statistics).
  - **«¡Todo listo!»** with the app's words for a registered or an invited
    patient; for an invited one «Compartir invitación» opens the actions'
    share step inside the same sheet; «Ver citas».
  - **Where the web differs, on purpose and to confirm:** «Agendar cita»
    where the frame repeats «Siguiente» on the patient's step; the
    registered patient's missing data said on its card (the app does not);
    the reason optional (the app's select, the API's rule); no colour wipe
    after booking (a specialist books often; §8.13 keeps it for the once-
    or-twice moments).

### Decided (2026-11-16)

- **The patient's highlights, REDOC-177 (the owner's «integremos el
  redoc-177… los most rated especialistas y los most rated especialidades»,
  2026-11-16).** The API shipped both endpoints in sprint 15 (§5); the web
  reads them on the server (`app/lib/data/search-highlights.ts`: the
  specialists five minutes, the specialties an hour in the Data Cache, one
  attempt of four seconds; a failure is null and every page stands without
  them) and never reorders them:
  - **The most booked specialties** replace the catalog wherever the web
    offered «Especialidades destacadas»: the landing's chips under the
    search (the four-or-more rule stays), the empty search box and
    `/search` with nothing asked. They only name specialties some visible
    specialist practises, so a chip never leads to an empty search. When
    they cannot be read, the catalog's first as before.
  - **The best rated specialists** («Especialistas destacados», a section
    of the landing right after the search; no mockup yet, built with the
    landing's pieces and its entrance): the national ranking — the landing
    knows no point —, six cards, three on a phone, four on a tablet, and
    «Ver más especialistas» to `/search`. On `/search` with nothing asked,
    under the specialties, the same cards: «Mejor valorados cerca de
    Caracas» (or «cerca de ti», «en la zona del mapa») when the address has
    a point and the list stayed within a ring, «Especialistas mejor
    valorados» otherwise. Without a point no card says a distance.
  - **The card** is the search's own, promoted to
    `app/ui/specialists/specialist-card.tsx` with its strip of days; it
    renders on the server too, so the landing sends no search copy to the
    browser (only the avatar and the row of days hydrate, `FadingRow`).
  - **Where the web differs, on purpose and to confirm:** the landing's
    section and its words are the web's own until the designer draws it;
    the national ranking on the landing (the app's home would show «Cerca
    de ti» with the device's position, which the web asks for only on a
    tap); the list's title says «cerca de» only when the API kept the list
    within a ring.
- **The footer's channels (the owner's, same day):** the management email
  (gerencia@redoctorapp.com), the WhatsApp and call lines an admin keeps in
  the API (REDOC-357, read with the landing; none, and no phone shows) and
  Instagram (@redoctorapp), in place of the mockup's placeholders. The
  WhatsApp message says nothing about the person: «Hola, les escribo desde
  la web de Redoctor.»
- **The highlights' words (the owner's, same day, after v0.38.0):** the
  section's line is «Especialistas destacados y verificados en los cuales
  confían nuestros pacientes.»
- **The flicker over the landing's cards (the owner's report, same day):**
  a card that lifted itself on hover left the pointer behind near its
  bottom edge, dropped back under it and lifted again (measured: with the
  pointer 2 px inside the edge, every nudge toggled `:hover`), and in «Sí,
  puedes confiar» each toggle started and turned back the colour wave.
  What the pointer is over now keeps still and a layer inside it lifts:
  the trust cards, the steps of «Así de simple», the plans, the roadmap's
  cards and the specialties under the search. Elsewhere (the panel, the
  billing pages, the day pills) the same 2 px lift remains, its wobble
  smaller and with no colour fill: to fix the same way if he asks.
- **The ribbon's glide (the owner's ask, same day):** a flick of
  «Prepárate para lo que viene» glides on at the speed it was let go at,
  losing it exponentially as a native scroll does (`glide.ts`, the time
  constant `--duration-glide`, 400 ms; at most 4000 px a second), under
  the pointer too, where it then rests; elsewhere it eases back into the
  ribbon's pace. Mouse and pen only: touch screens scroll natively.
- **The app's greens, everywhere (the owner's rule, same day, over the AA
  shades chosen before):** wherever the app paints `secondary`, the web
  paints green-500 too — the accent words on white (`accentOnWhite`), the
  green card of «Del mensaje a la consulta», the steps' and the roadmap's
  green words and the roadmap's «Pacientes» chip, the specialty's pill on
  `/s/{id}` and the certifications' pill (so «Mi perfil» and `/s/{id}`
  agree), «Mi perfil»'s price badge and status circle, the statistics'
  icons, the coupon and «nothing to pay» notices (on green-50, as the
  app), a receipt's settled amount, the discounts and the success circles
  of «¡Todo listo!». Where the app chooses another shade, the web follows
  it: the positive StateChip (green-700 words on green-50), the balance's
  credits (green-600), a free day (black words on green-50); the status
  tones' words stay 700, as the app's; the secondary button keeps its
  hover and pressed shades, as the primary. The e2e audit accepts
  contrast below AA only where one of the two colours is the app's green
  (`tests/e2e/helpers.ts`).
- **The docked bar's search, working as the hero's (the owner's report,
  same day: «no está funcionando… debe estar pegada a la izquierda, al
  logo resumido»).** The box that opens it in the bar clipped all round
  to animate its opening, so everything under the 44 px pill was cut: the
  suggestions and the places opened where nobody could see or tap them (a
  click there reached the page beneath: a highlighted specialist's card,
  which opened that profile), and only Enter searched. Now:
  - It clips sideways only (`overflow-x: clip`, with 4 px for the focus
    ring): the opening is the same, and the lists and the notice hang
    under the bar.
  - The pill sits right beside the «Re» mark at every width (it floated
    in the middle of the free room from 1440 px up).
  - A list hangs from its field from 1280 px, as in the hero; where the
    fields are narrow, from the whole pill (tablets and small laptops: a
    field is 138 px at 1024) or from the whole bar (phones).
  - The hero's notices («Debes realizar una búsqueda…», the position
    refused or unavailable) float under the pill as a card, put away by a
    tap elsewhere or Escape until the next try, since they lie over the
    page.
  - A list closes once the focus leaves its box (WAI-ARIA's combobox):
    the bar turning inert as the page scrolls back up took the focus and
    left the list open, to reappear with the next docking.
  - In the hero too: asking for the position answers with what the
    browser said, no longer with the empty search's line, which used to
    hide it.
  - On phones the bar still asks only what is looked for (no room for the
    place); it searches in the place in hand: the last searched from, or
    the whole country.

- **The search's lists, as the designer drew them (the owner's «Barra de
  búsqueda: implementar», same day; frames `4698:3379`, `4701:4179`).** A
  field in use dims the page — black at 52 %, the hero's search and the
  specialist behind it above it; under the bar in the docked bar and on
  `/search` (`search-shade.tsx`, in the page's own stacking context:
  `data-search-shade-host` on the landing's `isolate` wrapper) —, and a tap
  on the shade leaves the box. The lists hang 16 px under the pill, from
  its left edge to the divider («¿Qué?») or from the divider to its right
  edge («¿Dónde?»): white cards of radius `md`, rows of a 16 px icon and
  14 px words with a 12 px second line (a specialist's specialty), the row
  in hand on blue-50, the letters that matched in the primary blue, no
  group titles on screen (the icons tell the kinds apart; screen readers
  still hear each group's name), compact with a mouse and 44 px on touch
  screens. Kept on purpose: «Buscar «…»» first, the empty box's recent and
  featured specialties, «Usar mi ubicación» and «Toda Venezuela», the
  hints, the hero's pill (2026-10-08).
- **The public profile, as the designer drew it (the owner's «Perfil
  público del especialista: implementar», same day; frames `4757:1002`,
  `4757:2672`, `4757:4027`; the design doc
  `docs/superpowers/specs/2026-11-16-search-popup-and-public-profile-design.md`).**
  The site's bar (`SiteBar`, with the specialist search carrying the active
  search in place of the landing's section links and phone menu) on the blue
  with its swirl; the
  header card — the photo (178 px from laptops up), the name with the
  verified mark, the first specialty as the green pill, the first office
  opening the offices' sheet (directions, prices, «Agendar en este
  consultorio»), the stars, the heart, «Agendar cita» and «Compartir» —
  whose foot are the tabs, which take the page to their section, mark the
  one being read and stay at the top while it scrolls; the content card
  (Descripción; Opiniones with the bars in the primary blue; Sobre este
  especialista: the photos as a strip, the experience, «Educación» with an
  icon by depth, «Certificaciones» as a list). Beside it from laptops up,
  sticky, the booking panel: the office, the month, the hours by Mañana,
  Tarde and Noche — the specialist's public agenda, no session needed (§5),
  the first free day in hand (today skipped once its hours are gone) — and
  «Agendar», the owner's addition to the frames, which opens the modal at
  the patient; «Agendar cita» opens it at the first step not done (on a
  phone, always at the day and hour: no panel there). The modal (`Sheet`)
  asks for the session in place, sends an unfinished sign-up away and back
  with the choice in the address (`routes.specialistBooking`), and ends in
  «¡Todo listo!» under the green wipe; the steps are `/book`'s, moved to
  `app/ui/booking`, the write one hook (`useBookAppointment`). The heart
  keeps the specialist among the patient's favourites (§5), at once, a
  refusal putting it back; a visitor signs in from its sheet and the
  specialist is kept. A specialist is never offered booking nor a heart.
  - **Where the web differs from the frames, on purpose:** weeks from
    Monday; stars `warning-500`; the offices link in blue-300 (Figma's
    blue-100 reads 2:1 on white); a day without hours and a taken hour in
    grey-700 (Figma's greys read under AA); radii and shadows to the
    nearest token; the modal's «Paso N de 3»; no frames for phones: one
    column, the booking in the modal, «Agendar cita» in the bar at the
    bottom with «Abrir en la app».
  - **Left for the owner:** a page of one's favourites (the heart keeps
    them; the app lists them); the search's cards still lead to `/book`
    (they could open the profile's modal on that day); the API's public
    agenda counts a finished today as free (its TODO; the web skips it).

### Decided (2026-11-20)

- **Production readiness (the owner's «vamos a desplegar ya en
  producción»), checked from here the same day.** The web was already live;
  what changed is the rest of the stack. `redoctor-3acf8`, the Firebase
  project used since the start, is production; development gets its own
  (`redoctor dev`, created the same day; a Firebase project only works with
  an API that validates its tokens, hence the split goes with Heyscar's).
  - **Authentication:** only Google and Apple sign in, the only providers
    the app and the web use (the Phone provider disabled: the API's SMS
    verification is off; turning it on means enabling it again, with an SMS
    region policy). Authorized domains: `redoctorapp.com`, `localhost` and
    Firebase's own. Public name, support email, environment type
    «Production», members reviewed, test accounts deleted (their rows in
    the API's database are Heyscar's to clean), the APNs key uploaded.
  - **Android:** the app `com.redoctor.mobileapp` carries the SHA-1 and
    SHA-256 of Play's app signing certificates (three), the upload key and
    the debug keys; the old `com.redoctor.mobile_app` was removed. The
    web's `assetlinks.json` already lists Play's three SHA-256.
  - **API keys** (Google Cloud → Credentials): the browser key as in §11;
    «Android key (auto created by Firebase)» and «Maps API Android» limited
    to `com.redoctor.mobileapp` with its seven SHA-1, «iOS key» and «Maps
    API iOS» to the bundle `com.redoctor.mobileapp` (checked from outside:
    without the app's identity, 403); «Web App Google Maps» by referrer to
    the Maps JavaScript API; «Places API + Geocoding API Mobile» limited to
    those two APIs and to no application: the app calls the legacy web
    services from the phone, which accept no app restriction (Google's
    advice for mobile is a proxy), and the web's server uses the same key
    (`GOOGLE_PLACES_API_KEY`). Pending: its daily caps, a Places key of the
    web's own, and the app's places through the API.
  - **Still open for the launch:** Cloudflare's Email Address Obfuscation
    (React's hydration error #418 on `/`, `/privacy`, `/terms` and
    `/delete-account`, on `dev.` too), Sentry and PostHog, `legal.entity`,
    a Map ID of the web's own, a real Apple sign-in on the web, a test of
    the real app (map, Google sign-in, push), Vercel Pro before charging.
- **`develop` and `master` (the owner's word):** the work and every push go
  to `develop`, which deploys `dev.redoctorapp.com`; `master` and
  `redoctorapp.com` move only when he says so (§0). As built: §6
  «Environments».

### Decided (2026-11-30)

- **The search results and payment wizard redesigns, from Figma (the owner's
  «quiero que implementemos el rediseño visual del search y el nuevo
  wizard/rediseño del flujo de pagos», spec
  `docs/superpowers/specs/2026-11-30-search-and-pay-redesign-design.md`):**
  - **`/search` (`4701:4379`):** brand-blue scene with `Swirl` and floating
    white pill header (`SearchHeader`), white filter pills (`Disponibilidad`,
    `Distancia`, unified `Filtros` sheet and `Restablecer`) and white result
    count over blue, `SpecialistCard` with 80 px portrait, inline specialty +
    `blue-300` office link, `bg-green-50 text-green-700` price pill, 7-day
    `AvailabilityStrip` (no static «Patrocinado» badge), and 44 px circular
    specialist photo pins on Google Maps (`map-markers.ts`) with initials
    fallback and `unoptimized` `<img>`.
  - **`/pay` (`4799:509`, `4801:*`):** centered white `WizardCard` over the
    blue `PanelFrame` scene (`PanelSurface` moved to
    `panel/subscription/layout.tsx`), 7-segment progress bar reconciling
    Figma with the app's and API's seven steps (`method` → `instructions` →
    `origin` → `reference` → `bank` → `date` → `confirm` + `done` under the
    green wipe), 2×2 summary grid on `PaymentDone`, and «Ese no es el pago»
    opening a support help `Sheet` (`SupportLinks` + link to `/panel/subscription`).

### Improvements noted (not scheduled)

- The FAQ's closed answers are not in the HTML (Radix renders them on
  opening): search engines and Ctrl+F miss five of six. `forceMount` would
  break the closing animation as Radix measures it; worth a proper look
  when the landing's SEO is worked on.

---

## 14. Working with Claude Code in this repo

- `CLAUDE.md` imports this file. Project memory for Claude lives outside the
  repo; nothing personal goes into these files.
- `.claude/settings.json` allow-lists the `pnpm` scripts and read-only git;
  destructive git operations and `--no-verify` are denied.
- Skills in `.claude/skills/`: `new-module` (route group with its first
  route, `_components`, `loading`, `error`, metadata, i18n keys and an e2e
  stub), `new-ui-primitive` (component in `app/ui` + fixture + axe test),
  `promote-component` (move a piece from a module's `_components` to
  `app/ui/<domain>` and rewrite imports), `api-schema` (zod schema +
  `lib/data` fetcher + `lib/queries` entry + MSW handler from an OpenAPI
  path).
- Before saying "done": `pnpm check`, then a short Spanish summary of what
  changed and what was verified (and what was not).
