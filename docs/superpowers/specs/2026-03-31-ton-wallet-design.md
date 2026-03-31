# Design Spec: TON Testnet Self-Custodial Wallet

## 1. Product Overview

A minimalist, browser-based self-custodial cryptocurrency wallet for the TON testnet. Users can create or import wallets, view balances and transaction history, receive and send TON — all without a backend server. Sensitive data (mnemonic, private keys) is encrypted client-side and never leaves the browser.

Supports multiple independent wallets per user, each fully isolated with its own mnemonic, address, and address book.

---

## 2. Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 15 |
| Language | TypeScript | 5 |
| Package Manager | pnpm | latest |
| Styling | Tailwind CSS | v4 |
| UI Components | shadcn/ui | latest |
| TON SDK | @ton/ton, @ton/core, @ton/crypto | ^16, ^0.63, ^3.3 |
| Server State | TanStack Query | v5 |
| Client State | Zustand (persist middleware) | 5 |
| QR Code | qrcode.react | ^4 |
| Buffer Polyfill | buffer | ^6 |
| Animations | CSS transitions + Tailwind animate utilities | — |

### Rationale

- **@ton/ton over tonweb**: tonweb is legacy (last release Mar 2024, JS-only). @ton/ton is actively maintained, native TypeScript, supports Wallet V5.
- **Zustand + TanStack Query**: Zustand for client state (wallet config, address book), TanStack Query for server state (balance, transactions). Clean separation, no redundant caching.
- **No TonConnect**: We are building the wallet itself, not connecting to an external one.
- **No AppKit**: Public alpha, TonConnect-oriented. We need direct key management.
- **No animation library**: CSS transitions and Tailwind animate utilities cover all wallet animation needs (balance updates, list transitions, warning pulses) without extra bundle cost.
- **No utility hooks library**: Only 2 hooks needed (useCopyToClipboard, useDebounce) — written inline.

---

## 3. Architecture

### 3.1 Rendering Strategy

**SSR-first with client components at the leaves.**

Next.js App Router is Server Components by default — we work with that, not against it.

#### What renders on the server:
- **Root layout** (`layout.tsx`): fonts, metadata, theme, `QueryClientProvider` wrapper
- **Page components** (`dashboard/page.tsx`, `create/page.tsx`, etc.): full page structure, headings, card containers, Suspense boundaries
- **Static UI**: navigation, button placements, empty states, skeletons

#### What renders on the client (`"use client"`):
Only the leaf components that need browser APIs, interactivity, or TON SDK:
- `BalanceCard` — needs TanStack Query (`useSuspenseQuery`)
- `TransactionList` — needs TanStack Query + search state
- `SendForm`, `SendConfirmation` — needs wallet state + @ton/crypto for signing
- `MnemonicGrid`, `WordVerification` — needs @ton/crypto
- `WalletSwitcher` — needs Zustand store
- `ResponsiveModal` — needs `useState` + media query

#### TanStack Query SSR integration:

Provider setup with singleton pattern:
```typescript
// shared/lib/get-query-client.ts
import { isServer, QueryClient } from '@tanstack/react-query'

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60 * 1000 },
    },
  })
}

let browserQueryClient: QueryClient | undefined

export function getQueryClient() {
  if (isServer) return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}
```

Page-level Suspense boundaries for streaming:
```typescript
// app/(wallet)/dashboard/page.tsx — Server Component
import { Suspense } from 'react'
import { BalanceCard } from '@/features/dashboard/components/balance-card'
import { TransactionList } from '@/features/dashboard/components/transaction-list'
import { BalanceSkeleton, TransactionsSkeleton } from './skeletons'

export default function DashboardPage() {
  return (
    <div>
      <Suspense fallback={<BalanceSkeleton />}>
        <BalanceCard />
      </Suspense>
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionList />
      </Suspense>
    </div>
  )
}
```

Client components use `useSuspenseQuery` for Suspense-compatible data fetching:
```typescript
// features/dashboard/components/balance-card.tsx — Client Component
'use client'
import { useSuspenseQuery } from '@tanstack/react-query'

export function BalanceCard() {
  const { data: balance } = useSuspenseQuery({
    queryKey: ['balance', address],
    queryFn: () => getBalance(address),
    refetchInterval: 10_000, // poll after hydration
  })
  // ...
}
```

**Note**: Since wallet data depends on client-side state (active wallet from Zustand, session key from sessionStorage), we cannot prefetch on the server via `queryClient.prefetchQuery()`. Instead, client components fetch on mount via `useSuspenseQuery`, wrapped in server-rendered Suspense boundaries that show skeletons until data arrives. TanStack Query then manages polling on the client.

#### Dynamic imports for @ton/crypto:
Components that directly import `@ton/crypto` (which needs Buffer polyfill) use `next/dynamic` with `ssr: false` — this is surgical, applied only to mnemonic generation and signing components, not blanket across the app.

```typescript
const MnemonicGrid = dynamic(
  () => import('@/features/wallet/create/components/mnemonic-grid'),
  { ssr: false, loading: () => <MnemonicSkeleton /> }
)
```

### 3.2 Directory Structure

```
src/
  app/
    layout.tsx                    # Server Component — shell, fonts, metadata, Providers
    providers.tsx                 # "use client" — QueryClientProvider + Zustand hydration
    page.tsx                      # Entry: redirect to /create or /dashboard
    (auth)/
      create/page.tsx             # Server Component — page structure + dynamic client stepper
      import/page.tsx             # Server Component — page structure + dynamic client form
    (wallet)/
      layout.tsx                  # Server Component — wallet layout with auth guard wrapper
      dashboard/
        page.tsx                  # Server Component — Suspense boundaries around client components
        skeletons.tsx             # Server-rendered loading skeletons

  features/
    wallet/
      create/
        components/               # MnemonicGrid, WordVerification, PasswordSetup
        hooks/                    # useCreateWallet
        lib/                      # createWallet logic
      import/
        components/               # MnemonicInput, VersionDetector
        hooks/                    # useImportWallet
        lib/                      # importWallet, auto-detect logic
    dashboard/
      components/                 # BalanceCard, TransactionList, TransactionItem, SearchBar, WalletSwitcher
      hooks/                      # useBalance, useTransactions
    send/
      components/                 # SendForm, SendConfirmation, SendResult, SecurityWarnings
      hooks/                      # useSendTransaction
      lib/                        # validation, address-book checks
    receive/
      components/                 # AddressDisplay, QRCode

  shared/
    lib/
      ton/
        client.ts                 # TonClient singleton (testnet)
        address-utils.ts          # Validation, normalization, similarity detection
      crypto-storage.ts           # AES-256-GCM encrypt/decrypt (Web Crypto API)
      get-query-client.ts         # QueryClient singleton (SSR-safe)
    stores/
      wallet-store.ts             # Zustand — persisted client state
    hooks/
      use-copy-to-clipboard.ts
      use-debounce.ts
    components/
      responsive-modal.tsx        # Desktop → Dialog, Mobile → Drawer
      address-display.tsx         # Color-chunked address with identicon
      security-warnings.tsx       # Warning components (P1, P2)
    constants/
      messages.ts                 # i18n-ready UI strings (English)

  components/
    ui/                           # shadcn/ui
```

### 3.3 State Architecture

#### Zustand Store (persisted to localStorage)

```typescript
interface WalletEntry {
  id: string;                    // uuid
  label: string;                 // "Wallet 1", user-renamable
  encryptedMnemonic: string;     // AES-256-GCM encrypted blob
  address: string;               // user-friendly format
  walletVersion: 'v5r1' | 'v4' | 'v3r2';
  addressBook: AddressBookEntry[];
}

interface AddressBookEntry {
  address: string;               // normalized user-friendly
  label: string;
  lastUsed: number;              // timestamp
}

interface WalletStore {
  wallets: WalletEntry[];
  activeWalletId: string | null;
  isInitialized: boolean;
}
```

#### TanStack Query (server state, in-memory)

- `useQuery({ queryKey: ['balance', address], refetchInterval: 10_000 })` — balance polling
- `useQuery({ queryKey: ['transactions', address], refetchInterval: 10_000 })` — transaction list
- `useMutation` — send transaction with optimistic updates

#### Session Storage

- Derived session key stored in `sessionStorage` after password unlock
- Survives page refresh within the same tab
- Cleared when tab closes → wallet re-locks

### 3.4 TON Network Integration

| Operation | Method | API |
|-----------|--------|-----|
| Get balance | `contract.getBalance()` | TON Center v2 testnet |
| Get transactions | `getTransactions` | TON Center v2 testnet |
| Send transaction | `sendBoc` | TON Center v2 testnet |
| Estimate fee | `estimateFee` | TON Center v2 testnet |

**Endpoint**: `https://testnet.toncenter.com/api/v2/jsonRPC`

**Wallet contracts**:
- New wallets: `WalletContractV5R1` with `networkGlobalId: -3` (testnet)
- Imported wallets: auto-detected version (V5R1 → V4 → V3R2)

---

## 4. Navigation & UI Pattern

### Routes (full pages)

| Route | Purpose |
|-------|---------|
| `/` | Landing — redirect to `/dashboard` (if wallet exists) or `/create` |
| `/create` | Create wallet: 3-step flow within the page |
| `/import` | Import wallet: 2-step flow within the page |
| `/dashboard` | The single wallet hub — balance, transactions, actions |

### Overlays (on dashboard)

All overlays use a **ResponsiveModal** component:
- **Desktop (≥768px)**: `Dialog` (centered popup)
- **Mobile/Tablet (<768px)**: `Drawer` (bottom sheet with swipe-to-dismiss)

| Overlay | Trigger | Content |
|---------|---------|---------|
| Send | "Send" button on dashboard | Multi-step: form → confirmation → result |
| Receive | "Receive" button on dashboard | QR code + address + copy |
| TX Detail | Tap any transaction in list | Full transaction details |
| Address Book | Icon in send form or dashboard | Manage saved addresses (CRUD) |
| Wallet Switcher | Tap wallet avatar/label in header | List wallets, add new, manage |
| P2 Warning | Auto-triggered during send | AlertDialog (blocking) |

**No bottom tab bar.** Send and Receive are action buttons in the balance area, not navigation destinations.

---

## 5. Screens & Flows

### 5.1 Unlock Screen (/ route when wallet exists)

- Password input + "Unlock" button
- Shows active wallet identicon + label
- "Forgot password? Import wallet again" link
- On success: derive session key → store in sessionStorage → redirect to /dashboard

### 5.2 Create Wallet (/create)

**Step 1 — Generate & Display Mnemonic:**
- Generate 24-word mnemonic via `mnemonicNew(24)` from @ton/crypto
- Display in 4×6 grid (numbered)
- Copy button for full phrase
- Warning: "Write these words down. You will need them to recover your wallet."
- "I've written it down" button → Step 2

**Step 2 — Verify Mnemonic:**
- Three random word challenges: "What is word #N?"
- Each challenge shows 4 multiple-choice options
- All 3 must be correct to proceed
- On failure: show which was wrong, allow retry

**Step 3 — Set Password:**
- Password input (min 6 characters) + confirm
- "Create Wallet" button
- Encrypt mnemonic → store wallet entry → redirect to /dashboard

### 5.3 Import Wallet (/import)

**Step 1 — Enter Mnemonic:**
- Single textarea for 24 words (paste-friendly, space-separated)
- "Validate" button
- On submit: `mnemonicValidate()` — if invalid, show error
- On valid: auto-detect wallet version:
  1. Derive V5R1 address → check testnet balance/history
  2. Derive V4 address → check testnet balance/history
  3. Derive V3R2 address → check testnet balance/history
  4. Use first with balance; default to V5R1 if all empty
- Show detected version and address to user

**Step 2 — Set Password:**
- Same as create Step 3
- Encrypt mnemonic → store wallet entry → redirect to /dashboard

### 5.4 Dashboard (/dashboard)

**Header:**
- Wallet switcher: identicon + label (tap → popover with all wallets)
- Lock button (clears session key → redirect to unlock)

**Balance area:**
- Full address (truncated, tap to copy, full on hover/tap)
- Balance in TON (4 decimal places)
- Send + Receive action buttons (open respective drawers/dialogs)

**Transaction list:**
- Last 20 transactions, load more on scroll
- Each item: direction icon (↑↓), counterparty address (truncated with identicon), amount, relative timestamp
- Tap → TX detail overlay
- Dust transactions (< 0.01 TON): grayed, smaller text, "Micro-transaction" label (P6)
- Transaction comments: plain text only, no clickable links (P6)
- No "send to this address" shortcut from incoming transactions (P6)

**Search bar:**
- Filter transactions by counterparty address substring
- Client-side filtering over cached data
- Debounced input (300ms)

### 5.5 Send (overlay)

**Step 1 — Form:**
- Recipient address input (paste-enabled)
- Amount input (numeric, TON)
- Comment input (optional)
- "Pick from Address Book" link → opens address book overlay
- Validation:
  - Address: valid TON user-friendly format via `Address.parse()` from @ton/core
  - Amount: > 0, ≤ balance minus estimated fee
  - Warning on sending to own address (non-blocking)
- "Review Transaction" button → Step 2

**Step 2 — Confirmation:**
- Full recipient address (monospace, color-chunked, with identicon) — P3
- Amount, estimated fee, comment
- **P1 check**: if address not in address book → yellow "New Address" warning
- **P2 check**: if address similar to known contact or recent counterparty → red blocking AlertDialog with side-by-side comparison
- "Save to Address Book" checkbox (for new addresses)
- "Confirm & Send" button → Step 3

**Step 3 — Result:**
- "Submitting..." spinner state
- On BOC accepted: optimistic update (subtract balance, add pending TX)
- Poll for confirmation every 3s (up to 60s)
- Confirmed → green success with TX details
- Timeout → "Transaction submitted but not yet confirmed. It may take a few minutes." (informational, not error)
- "Done" button → closes overlay, returns to dashboard
- Private key cleared from memory after submission

### 5.6 Receive (overlay)

- QR code encoding `ton://transfer/<address>` via qrcode.react
- Full address in monospace with color-coded chunking (P3)
- Identicon
- "Copy Address" button with toast confirmation
- "Share" button (Web Share API, if available)

### 5.7 Transaction Detail (overlay)

- Direction + amount (large, colored: green for received, red for sent)
- Status badge: Pending / Confirmed / Failed
- Full sender/recipient address with identicon + color chunking
- Date, fee, comment (plain text)
- "View on Explorer" link (external, opens tonscan testnet)

### 5.8 Wallet Switcher (popover)

- List of all wallets: identicon + label + truncated address
- Active wallet highlighted
- Tap to switch (refreshes dashboard data)
- "Add Wallet" → navigates to /create or /import (user chooses)
- "Manage Wallets" → rename, delete (type wallet name to confirm deletion)

### 5.9 Address Book (overlay)

- List of saved addresses for active wallet (per-wallet isolation)
- Each entry: label + truncated address + identicon
- Add new: label + address input (with validation)
- Edit label, delete entry
- Tap entry in send context → fills recipient field

---

## 6. Address Substitution Protection

### Threat Model

| Attack Vector | Description | Likelihood |
|--------------|-------------|------------|
| Transaction history poisoning | Attacker sends dust from lookalike address | HIGH |
| Vanity address spoofing | Attacker brute-forces address matching first/last N chars | MEDIUM |
| Comment phishing | TX with phishing URLs in comment field | MEDIUM |

### Implemented Protections

#### P1: Address Book + First-Time Warning

- Users save addresses with labels (per-wallet)
- On send confirmation:
  - **Known address** → green badge: "Sending to: [Label]"
  - **Unknown address** → yellow warning: "You have never sent to this address before. Please verify it carefully."
- Incoming transaction addresses are NEVER auto-added to address book

#### P2: Similar Address Detection

When user enters a recipient, compare against:
1. All entries in the active wallet's address book
2. Recent transaction counterparties (last 50 transactions)

**Algorithm:**
1. Normalize all addresses to raw format (handles bounceable/non-bounceable)
2. Compare first 6 + last 6 characters of user-friendly format
3. If prefix AND suffix match but full address differs → HIGH RISK
4. Levenshtein distance ≤ 3 on user-friendly format → MEDIUM RISK

**On detection:** Red blocking AlertDialog:
> "This address looks similar to [Label / recent contact] but is NOT the same address. This could be an address poisoning attempt."
> Side-by-side comparison with differing characters highlighted.
> "I Understand the Risk" button to dismiss.

#### P3: Visual Address Differentiation

- All addresses in **monospace font**
- Addresses on confirmation screen displayed in **full** (never truncated)
- **Color-coded chunking**: 4-character groups with colors derived from address hash
- **Identicon**: 4×4 grid geometric pattern generated from address hash

#### P6: Transaction History Hardening

- No "send to this address" shortcut from incoming transactions
- Dust transactions (< 0.01 TON): collapsed, grayed, labeled "Micro-transaction"
- Transaction comments: plain text only — no clickable links, no HTML
- Consolidated warning banner if multiple dust TXs from addresses similar to saved contacts

### Warning UX Design

- **Yellow warnings** (P1 first-time): shadcn Alert, non-blocking, visible but dismissible
- **Red warnings** (P2 similar address): shadcn AlertDialog, blocking, requires explicit acknowledgment
- **No generic "are you sure?"** on standard transactions — warnings appear only with genuine reason

---

## 7. Encryption Specification

| Parameter | Value |
|-----------|-------|
| Algorithm | AES-256-GCM |
| Key Derivation | PBKDF2-SHA-256 |
| Iterations | 600,000 |
| Salt | 16 bytes, `crypto.getRandomValues()` |
| IV | 12 bytes, `crypto.getRandomValues()` |
| Storage format | Base64(salt ‖ iv ‖ ciphertext) |
| API | Web Crypto API (`crypto.subtle`) — no polyfills, no custom crypto |

**Session key**: After unlock, the password is used to derive an AES key via PBKDF2. The raw key material (32 bytes, base64-encoded) is stored in `sessionStorage`. On subsequent decryption requests within the same session, the key material is imported back into a `CryptoKey` via `crypto.subtle.importKey()` — avoiding re-prompting for the password. Cleared when the tab closes.

---

## 8. Multi-Wallet Architecture

- Wallet store holds an array of `WalletEntry` objects
- Each wallet is fully isolated: own mnemonic, own address, own address book
- Active wallet ID determines which wallet's data is displayed
- Switching wallets: update `activeWalletId` → TanStack Query refetches with new address
- Adding a wallet: navigate to /create or /import, on completion add entry and set as active
- Deleting a wallet: type wallet name to confirm, remove entry, switch to next wallet (or redirect to /create if last)
- Default labels: "Wallet 1", "Wallet 2", etc. — user can rename
- All wallets encrypted with the same password (single password unlocks all)
- Adding a new wallet: user is already unlocked (session key exists), so the new wallet's mnemonic is encrypted using the same derived key — no password re-entry needed
- Changing password: re-encrypts all wallet mnemonics with the new key in a single operation

---

## 9. i18n Strategy

- All UI strings extracted to `shared/constants/messages.ts`
- English only for now
- Structured as a flat object with dot-notation keys: `{ 'send.confirm.title': 'Confirm Transaction', ... }`
- No i18n library — just a simple lookup function
- Adding a new language later: create a new messages file, add a language switcher

---

## 10. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| First paint | < 1.5s (SSG shell) |
| Time to interactive | < 3s |
| Bundle size (JS) | < 300KB gzipped |
| Mobile support | iOS Safari 15+, Android Chrome 90+ |
| Desktop support | Chrome 90+, Firefox 90+, Safari 15+, Edge 90+ |
| Accessibility | WCAG 2.1 AA (keyboard nav, screen reader labels, contrast) |

---

## 11. Known Compromises

### Security (testnet-acceptable)

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| Mnemonic in browser memory during session | Vulnerable to extensions, devtools | Acceptable for testnet |
| Password-based encryption | Weaker than hardware-backed keys | Browser API limitations |
| Single password for all wallets | Compromise of one = compromise of all | UX simplicity for testnet |
| sessionStorage for session key | Accessible to same-origin JS | Balance of security + usability |

### Functionality

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| Auto-detect wallet version on import | Extra API calls during import | Best UX for users with existing wallets |
| V5R1 for new wallets only | Users can't choose version | V5R1 is officially recommended |
| TON Center v2 API | Less rich TX data than v3/TonAPI | Directly supported by TonClient |
| No Jetton/NFT support | Only native TON | Scope constraint |
| No TON DNS | Raw addresses only | Reduces attack surface |
| Client-side TX search only | Limited to cached data | No backend |

### UX

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| max-w-md layout | Unused space on desktop | Mobile-first, intentional |
| Mandatory mnemonic verification | Slower onboarding | Critical for self-custodial |
| No dark/light toggle | Fewer preferences | Uses system preference |

---

## 12. Future Improvements

1. Jetton (token) support
2. HD derivation (multiple addresses from one mnemonic)
3. Biometric unlock (WebAuthn/passkeys)
4. Web Worker key isolation
5. Auto-lock after inactivity
6. TON DNS resolution with change-detection warnings
7. Mainnet toggle with visual distinction
8. Transaction export (CSV)
9. Fee estimation on confirmation screen
10. Multi-language (EN/RU)

---

## 13. Testing Strategy

| Level | Tool | Coverage |
|-------|------|----------|
| Unit | Vitest | Address validation, similarity detection, encryption/decryption, amount formatting |
| Component | React Testing Library | Form validation, warning display, address book CRUD |
| E2E | Playwright | Full flows: create → receive → send → verify history |
| Manual | TON testnet faucet | Real transactions via @testgiver_ton_bot |

---

## 14. shadcn/ui Components

| Component | Usage |
|-----------|-------|
| Button | Primary actions |
| Input | Address, amount, password, mnemonic |
| Card | Balance display, transaction items |
| Dialog | Desktop overlays (send, receive, TX detail, address book) |
| Drawer | Mobile overlays (same content as Dialog) |
| AlertDialog | P2 similar address warning (blocking) |
| Alert | P1 first-time address warning (inline) |
| Toast | Success feedback (copied, sent) |
| Badge | TX status (pending/confirmed/failed), direction |
| Skeleton | Loading states |
| Popover | Wallet switcher dropdown |
| Tooltip | Truncated address hover, dust TX explanation |
| Tabs | Transaction filter (All / Sent / Received) |

---

## 15. Deployment

- **Build**: `pnpm build`
- **Deploy**: Vercel, Netlify, or any static hosting
- **Env vars**: Optional `NEXT_PUBLIC_TONCENTER_API_KEY` for higher rate limits
- **No backend required**
