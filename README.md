# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Teach what you know. Learn what you love.**

- **Academic Roll Number:** `2601030084`
- **Repository Name:** `skillswap-2601030084`
- **Live Deployed Website:** `https://skillswap-2601030084.vercel.app?_vercel_share=MOar3R191RmhDGYQpBZHdValQhfK7hVS`

---

## Problem Statement

Students and self-learners often possess valuable practical skills in one domain while needing mentorship in another, yet commercial tutoring platforms rely on monetary paywalls that discourage peer collaboration. Traditional barter systems fail when two people do not have an exact mutual skill match at the same time. **SkillSwap** solves this by introducing a fair, verifiable **time-credit economy** where members teach skills to earn time credits and spend those credits to book 1-on-1 sessions with any peer mentor in the community—backed by strict scheduling, anti-overlap, refund, and ledger-integrity rules.

---

## Project Objectives

1. **Zero-Friction Peer Learning:** Enable instant exploration, booking, mentoring, and profile switching across demo members without requiring sign-up, authentication, or backend servers.
2. **Deterministic Time-Credit Accounting:** Compute every member's credit balance dynamically from an immutable ledger (`Balance = 10 + Sum of signed transactions`) so balances can never drift out of sync with bookings, refunds, or mentor earnings.
3. **Strict Domain & Schedule Integrity:** Enforce real-world invariants—preventing self-booking, insufficient credit overdrafts, >3 concurrent active bookings, past/already-booked slot selection, learner/mentor cross-offer time overlaps, premature session completion, and duplicate refunds/earnings/ratings.
4. **Full Client-Side Persistence:** Store and validate all state cleanly inside browser `localStorage` with schema validation, atomic state updates, cross-tab synchronization, and a confirmed **Reset Demo Data** workflow.
5. **Production SaaS Experience:** Deliver a responsive desktop sidebar and mobile bottom-navigation UI styled with an indigo, lavender, white, and slate palette and accessible dialogs/toasts.

---

## Implemented Features

- **Landing Page (`Home`)**:
  - SkillSwap branding, hero showcase, and clearly displayed **Roll Number: 2601030084**.
  - Quick navigation CTAs (**Explore Skills**, **Get Started as Mentor**).
  - Live platform statistics calculated directly from persisted `localStorage` state.
  - Time-credit accounting breakdown and 3-step **How It Works** guide.
  - Top-rated **Featured Skill Offers** with mentor initials avatars and direct booking.
- **Persistent Header & Navigation**:
  - Navigation across **Home**, **Skill Marketplace**, **Credit Wallet**, **My Sessions**, and **Mentor Desk** (desktop sidebar + mobile bottom navigation + URL hash/path routing).
  - Persistent **Member Switcher** across 5 seeded demo members (**Aryan**, **Riya**, **Rahul**, **Priya**, **Ananya**) showing initials and live credit balance.
  - **Reset Demo Data** button with confirmation modal restoring all 5 members, 12 offers, relative future slots, seeded bookings, and ledger transactions.
- **Skill Marketplace**:
  - 12+ realistic skill offers across 5 categories (`Programming`, `Design`, `Music & Arts`, `Data & Business`, `Communication`) and 3 difficulty levels (`Beginner`, `Intermediate`, `Advanced`).
  - Quick category filter tabs synced with dropdown filters, live search (title, mentor, description), level filter, sorting (highest rating, lowest/highest credit cost), dynamic result counter, and clear-all-filters reset.
  - Clear `"Your Offer"` self-booking lock, `"Fully Booked"` state (with `Photography` seeded as fully booked), and interactive **Booking Modal** displaying active booking quota (`X / 3 used`), `< 2h` vs `>= 2h` cancellation policy preview, and live post-booking balance calculation.
- **Credit Wallet**:
  - High-contrast **Current Balance** card alongside **Starting Credits**, **Total Spent**, **Total Earned**, and **Total Refunds** metrics.
  - Chronological **Transaction Ledger** (`Booking`, `Refund`, `Earning`) with directional badges, booking IDs, transaction IDs, desktop table, and responsive mobile cards.
- **My Sessions**:
  - Learner session tracking with status tabs (`All Sessions`, `Booked`, `Completed`, `Cancelled`).
  - **Cancel Booking** confirmation modal showing exact refund policy and `Math.floor()` preview before committing.
  - Interactive 1–5 star rating with hover preview and optional review comment for completed sessions (restricted to one rating per completed booking).
- **Mentor Desk**:
  - Mentor KPIs (**Total Skill Offers**, **Upcoming Bookings**, **Completed Sessions**, **Total Credits Earned**).
  - Chronological **Incoming Bookings** table/mobile cards with start-time readiness indicators and **Mark as Completed** enforcement.
  - **Create New Offer** modal with non-empty field validation, integer credit cost (`1–5`), `30`/`60` minute duration, and dynamic non-overlapping future slot creation.

---

## Technology Stack

- **Frontend Framework:** React 19 + TypeScript
- **Build Tooling:** Vite 8 (`vite.config.ts`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (100% client-side, zero external APIs or databases)
- **Automated Logic Tests:** Node.js built-in test runner (`node:test`) via `tsx`

---

## Project Folder Structure

```text
skillswap-2601030084/
├── .env.example                    # Documents zero required environment variables
├── .gitignore                      # Excludes node_modules, dist, logs, env, and caches
├── index.html                      # Entry HTML, Google Fonts, SEO & OpenGraph metadata
├── metadata.json                   # Application metadata
├── package.json                    # Scripts (dev, build, preview, lint, test) & deps
├── package-lock.json               # Deterministic npm lockfile for Vercel builds
├── README.md                       # Project documentation
├── tsconfig.json                   # TypeScript compiler configuration
├── vercel.json                     # Vercel Vite preset & SPA rewrites
├── vite.config.ts                  # Vite React + Tailwind + asset copy configuration
└── src/
    ├── App.tsx                     # Root page router shell
    ├── index.css                   # Tailwind CSS import, theme tokens, animations
    ├── main.tsx                    # React DOM entry point
    ├── assets/
    │   └── images/                 # Hero studio artwork
    ├── components/
    │   ├── AppShell.tsx            # Sidebar, top bar, member switcher, reset dialog, mobile nav
    │   ├── BookingModal.tsx        # Slot picker, policy preview & wallet impact modal
    │   ├── ConfirmDialog.tsx       # Accessible reusable confirmation dialog
    │   ├── CreditWalletPage.tsx    # Ledger summary cards & transaction history
    │   ├── LandingPage.tsx         # Hero, roll number, live stats, how it works, featured offers
    │   ├── MarketplacePage.tsx     # Search, category tabs, filters, sort, & skill offer grid
    │   ├── MentorDeskPage.tsx      # Mentor metrics, incoming bookings, create offer modal
    │   ├── MySessionsPage.tsx      # Learner bookings, cancellation modal, star ratings
    │   └── ToastContainer.tsx      # Success/error/info notification stack
    ├── context/
    │   └── SkillSwapContext.tsx    # React Context, hash/path sync, storage sync, atomic commits
    ├── data/
    │   └── demoData.ts             # 5 seeded members, 12 offers, relative slots, seeded ledger
    ├── types/
    │   └── skillswap.ts            # TypeScript interfaces for domain entities
    └── utils/
        ├── skillSwapEngine.ts      # Pure validation, booking, refund, completion & ledger engine
        └── skillSwapEngine.test.ts # Automated unit test suite (node:test)
```

---

## Credit Wallet Logic

Every member starts with an initial allocation of **10 time credits** (`STARTING_CREDITS = 10`). Credit balances are **never** stored as mutable numbers that can drift from history—instead, every balance is computed deterministically from the signed ledger:

```text
Current Balance = 10 + Sum(tx.amount for all transactions belonging to memberId)
```

- **Booking (`-cost`)**: Deducts the offer's `creditCost` immediately when a learner reserves a slot.
- **Refund (`+refundAmount`)**: Credits back either 100% or 50% (floored) upon learner cancellation.
- **Earning (`+cost`)**: Credits the mentor once a booked session's start time has arrived and the mentor marks it **Completed**.
- Seeded demo balances stay consistent with initial transactions (`Aryan`: 10, `Riya`: 10, `Ananya`: 10, `Rahul`: `10 - 2 - 2 + 2 = 8`, `Priya`: `10 - 2 - 2 = 6`).

---

## Booking Validation Rules

All booking attempts pass through `bookSession()` in `src/utils/skillSwapEngine.ts`:

1. **Self-Booking Prevention:** A member cannot book their own skill offer (`offer.mentorId === learnerId`).
2. **Sufficient Credits:** Member balance must cover `offer.creditCost` and can never go negative.
3. **Future Slot Only:** `slot.startTime` must be strictly greater than the current timestamp (`newStart > nowMs`).
4. **Single Learner Per Slot:** Booked slots (`slot.isBooked` or an active `Booked` record for `slotId`) cannot be double-booked.
5. **Active Booking Cap:** Learners can have at most **3 active (`Booked`) sessions** at any time (`MAX_ACTIVE_BOOKINGS = 3`).
6. **Learner Overlap Prevention:** A new booking `[newStart, newEnd)` cannot overlap any existing `Booked` session where the member is either learner or mentor (`newStart < existingEnd && newEnd > existingStart`). Adjacent sessions (e.g., `10:00–11:00` and `11:00–12:00`) are allowed.
7. **Mentor Cross-Offer Overlap Prevention:** A learner cannot book a slot if the offer's mentor already has another `Booked` session overlapping that interval across any of their offers.
8. **Immutable Snapshots:** Bookings snapshot `creditCost` and `durationMinutes` at booking time so later changes do not affect existing bookings or refunds.

---

## Cancellation and Refund Policy

Handled atomically by `cancelBooking()` and `calculateCancellationRefund()`:

- Only bookings in **`Booked`** status can be cancelled by their `learnerId` (duplicate cancellations are rejected).
- **At least 2 hours before start (`startMs - nowMs >= 7,200,000 ms`):** **100% refund** (`refundAmount = booking.creditCost`).
- **Less than 2 hours before start (`startMs - nowMs < 7,200,000 ms`):** **50% partial refund rounded down** (`refundAmount = Math.floor(booking.creditCost * 0.5)`).
- **Slot Reopening:** The associated `TimeSlot` is unlocked (`isBooked = false`) and immediately becomes available in the marketplace again **only if its start time is still in the future**.
- **Duplicate Protection:** Marks `booking.status = 'Cancelled'`, records `cancelledAt` and `refundAmount`, and prevents duplicate `Refund` ledger entries for the same `bookingId`.

---

## `localStorage` Architecture

- **Storage Key:** `skillswap_platform_state_v1`
- **Schema Versioning & Validation:** Every read validates `schemaVersion`, member arrays, offer bounds, timestamps, booking statuses, transaction types, and rating bounds via `isValidAppState()`. Corrupted or malformed data gracefully falls back to `createInitialDemoState()`.
- **Relative Demo Seeding:** Initial time slots are generated relative to `Date.now()` so `< 2h`, `>= 2h`, adjacent, overlapping, started-for-completion, and fully booked demo scenarios remain testable regardless of when the app is opened.
- **Atomic Re-Read & Cross-Tab Sync:** Mutations reload the latest `localStorage` snapshot before executing pure domain transitions, persist atomically, and listen to browser `storage` events to keep multiple tabs synchronized.

---

## Local Installation Instructions

### Prerequisites

- **Node.js** `>= 18.0.0` (recommended `20.x` or `22.x`)
- **npm** `>= 9.0.0`

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/skillswap-2601030084.git
cd skillswap-2601030084

# 2. Install dependencies
npm install

# 3. Start local development server (http://localhost:3000)
npm run dev

# 4. Run automated domain logic tests
npm test

# 5. Type-check and build production bundle into dist/
npm run lint
npm run build

# 6. Preview the production build locally (http://localhost:4173)
npm run preview
```

No `.env` file, API key, database, or backend server is required.

---

## Vercel Deployment Instructions

1. Push the complete repository to a public GitHub repository named **`skillswap-2601030084`**.
2. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
3. Import the **`skillswap-2601030084`** GitHub repository.
4. Confirm the following Project Settings (auto-detected from `vercel.json`):
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` (project root)
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:** None
5. Click **Deploy** and copy the generated `https://...vercel.app` URL into the top of this `README.md`.

---

## Testing Checklist

- [ ] Landing page loads with **SkillSwap**, tagline *"Teach what you know. Learn what you love."*, and **Roll Number: 2601030084**.
- [ ] All 5 navigation routes (**Home**, **Skill Marketplace**, **Credit Wallet**, **My Sessions**, **Mentor Desk**) work cleanly and survive browser refresh.
- [ ] Header member switcher switches between **Aryan**, **Riya**, **Rahul**, **Priya**, and **Ananya** with live credit balances.
- [ ] Marketplace renders **12+** skill offers including at least one **Fully Booked** offer (`Photography`), filters by search/category/level, and sorts by rating/cost.
- [ ] Self-booking is blocked (`"Your Offer"`), insufficient credit bookings fail cleanly, maximum **3 active bookings** limit is enforced, and overlapping slots are rejected while adjacent slots succeed.
- [ ] Cancelling `>= 2 hours` before start gives a **100% refund**; cancelling `< 2 hours` before start gives **`Math.floor(cost * 0.5)`**; cancelled future slots reopen.
- [ ] Wallet balance always equals **`10 + Sum of signed ledger transactions`**.
- [ ] Mentor Desk blocks premature completion before start time and credits the mentor once when completed after start time.
- [ ] Completed sessions accept a **1–5 star rating** exactly once and recalculate the offer's `averageRating` and `ratingCount`.
- [ ] Refreshing the browser preserves all created offers, bookings, cancellations, ratings, and selected member in `localStorage`.
- [ ] **Reset Demo Data** confirmation restores the initial dataset cleanly.
- [ ] Layout works cleanly on desktop and mobile (`390px`) with zero horizontal overflow.
