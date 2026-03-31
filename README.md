# TON Testnet Self-Custodial Wallet

A fully client-side, self-custodial TON wallet for the testnet. No backend — all crypto operations and storage happen in the browser.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5.9 (strict) |
| UI | Tailwind CSS 4 + shadcn/ui (base-nova) |
| State | Zustand 5 (persisted to localStorage) |
| Server State | TanStack React Query 5 |
| Blockchain | @ton/ton 16, @ton/core, @ton/crypto |
| Encryption | Web Crypto API (AES-256-GCM, PBKDF2) |
| i18n | next-intl (English) |
| Testing | Vitest + React Testing Library |
| Package Manager | pnpm |

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Setup

```bash
# Install dependencies
pnpm install

# (Optional) Create .env.local with TonCenter API key for higher rate limits
# Get a free key at https://toncenter.com/api/
echo "NEXT_PUBLIC_TONCENTER_API_KEY=your-key-here" > .env.local

# Start dev server
pnpm dev
```

App runs at **http://localhost:3000**.

### Scripts

| Command | Description |
|---------|------------|
| `pnpm dev` | Dev server with Turbopack |
| `pnpm build` | Production build |
| `pnpm start` | Run production server |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm test` | Vitest (single run) |
| `pnpm test:watch` | Vitest (watch mode) |

## Architecture

### Project Structure

```
src/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # Unprotected routes
│   │   ├── create/             #   Create new wallet
│   │   └── import/             #   Import existing wallet
│   └── (wallet)/               # Protected routes (session guard)
│       └── dashboard/          #   Main wallet screen
│
├── features/                   # Feature modules
│   ├── wallet/                 #   Create, import, unlock, welcome
│   ├── dashboard/              #   Balance, transactions, refresh
│   ├── send/                   #   Send flow (form → confirm → result)
│   └── receive/                #   QR code, address display, copy/share
│
├── shared/                     # Cross-feature code
│   ├── stores/                 #   Zustand wallet store
│   ├── lib/
│   │   ├── ton/                #   TonClient, balance, transactions, address utils
│   │   └── crypto-storage.ts   #   AES-256-GCM encrypt/decrypt, session keys
│   ├── hooks/                  #   useIsDesktop, useDebounce, useCopyToClipboard
│   └── components/             #   ResponsiveModal, AddressDisplay, SecurityWarnings
│
├── components/ui/              # shadcn/ui primitives
└── i18n/                       # next-intl config
```

### Key Architectural Decisions

**1. Fully Client-Side, No Backend**

All operations — key generation, encryption, signing, broadcasting — happen in the browser. The only external call is to the TonCenter JSON-RPC endpoint for reading chain state and submitting transactions. This means:
- No server to maintain or secure
- User's mnemonic never leaves the device
- Deployable as a static site or serverless function

**2. AES-256-GCM Mnemonic Encryption**

The wallet mnemonic is encrypted before storage:
- Password → PBKDF2 (600,000 iterations, SHA-256) → 256-bit key
- Mnemonic encrypted with AES-256-GCM (unique 16-byte salt + 12-byte IV per operation)
- Encrypted blob stored in localStorage via Zustand persist
- On unlock, derived key material goes to `sessionStorage` (cleared on tab close)

This ensures the mnemonic is never stored in plaintext, and the session is ephemeral.

**3. Zustand for Wallet State, TanStack Query for Chain Data**

Clear separation of concerns:
- **Zustand** — local, persistent data: wallet entries, address book, active wallet. Survives page reloads via localStorage.
- **TanStack Query** — remote, volatile data: balance, transactions. Auto-refetches every 10 seconds, with background refresh and stale-while-revalidate.

**4. Feature-Based Module Structure**

Each feature (`wallet/`, `dashboard/`, `send/`, `receive/`) is self-contained with its own `components/`, `hooks/`, and `lib/`. Shared utilities live in `shared/`. This keeps features decoupled and makes it easy to find code by domain rather than by type.

**5. Multi-Version Wallet Support**

During import, the app auto-detects the wallet contract version by trying V5R1, V4, and V3R2 in parallel, selecting the one with a balance. Defaults to V5R1 for new wallets. This ensures compatibility with wallets created by other TON clients.

**6. Mobile-First Responsive Design**

- `useIsDesktop()` hook switches UI between mobile and desktop layouts at 768px
- Modals render as bottom sheets (Vaul drawer) on mobile, dialogs on desktop
- Pull-to-refresh on mobile, refresh button on desktop

**7. Address Security**

- Identicon generation (4×4 mirrored color grid) for visual address recognition
- Levenshtein distance similarity detection warns on potential address typos
- Address book with labels to reduce raw address handling

## UI Flow

```
┌─────────────────────────────────────────────────┐
│                   App Entry (/)                  │
│                                                  │
│  ┌──────────┐   ┌────────────┐   ┌───────────┐  │
│  │ No wallet│   │Has wallet +│   │Has wallet +│  │
│  │  exists   │   │ no session │   │  session   │  │
│  └────┬─────┘   └─────┬──────┘   └─────┬─────┘  │
│       │               │                 │        │
│       ▼               ▼                 ▼        │
│   Welcome         Unlock            Dashboard    │
│   Screen          Screen            (redirect)   │
└─────────────────────────────────────────────────┘

Welcome Screen
  ├── "Create Wallet" → /create
  │     Step 1: Generate & display 24-word mnemonic
  │     Step 2: Verify random words
  │     Step 3: Set password
  │     Step 4: Done → /dashboard
  │
  └── "Import Wallet" → /import
        Step 1: Enter mnemonic (12 or 24 words)
        Step 2: Auto-detect wallet version (V5R1/V4/V3R2)
        Step 3: Set password
        Step 4: Done → /dashboard

Unlock Screen
  └── Enter password → decrypt → store session key → /dashboard

Dashboard (/dashboard)
  ├── Header: wallet switcher, refresh
  ├── Balance card: TON amount, Send & Receive buttons
  ├── Transaction list: last 20, tap to expand details
  │
  ├── Send (modal)
  │     Form → Confirmation → Result (success/error)
  │     - Address validation & similarity warnings
  │     - Optional "save to address book"
  │
  ├── Receive (modal)
  │     QR code + address + copy/share
  │
  ├── Wallet Switcher (modal)
  │     List wallets, select active, manage (rename/delete)
  │
  └── Address Book (modal)
        Saved addresses with labels, used in send flow
```

### Route Guard Logic

| Route Group | Guard | Behavior |
|-------------|-------|----------|
| `(auth)` — `/create`, `/import` | None | Always accessible |
| `(wallet)` — `/dashboard` | Session check | No wallets → redirect to `/create`. No session key → redirect to `/` (unlock). Valid session → render page. |

### Data Flow

```
Browser localStorage          sessionStorage         TonCenter API
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  Zustand Store   │    │   Session Key     │    │  JSON-RPC        │
│  - wallets[]     │    │   (derived from   │    │  - getBalance    │
│  - address book  │◄───│    password)      │───►│  - getTransactions│
│  - active wallet │    │   Cleared on      │    │  - sendBoc       │
│  - encrypted     │    │   tab close       │    │  (testnet)       │
│    mnemonics     │    └──────────────────┘    └──────────────────┘
└──────────────────┘              │
         │                        │
         └────────────────────────┘
              TanStack Query
              (10s polling, background refetch)
```

## Network

The app connects to **TON testnet** only:
- Endpoint: `https://testnet.toncenter.com/api/v2/jsonRPC`
- Network global ID: `-3`
- Workchain: `0`

Get testnet TON from the [Testnet Faucet](https://t.me/testgiver_ton_bot).
