# TON Testnet Wallet — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a self-custodial TON testnet wallet as a Next.js web app — create/import wallets, view balances & transactions, send & receive TON, with address substitution protection.

**Architecture:** SSR-first Next.js 16 App Router (Turbopack). Server Components render page shells with Suspense boundaries; client components at the leaves handle interactivity and TON SDK calls. Zustand persists wallet config to localStorage, TanStack Query manages blockchain state with polling. All crypto via Web Crypto API. Overlays use ResponsiveModal (Dialog on desktop, Drawer on mobile). Buffer polyfill via Turbopack `resolveAlias` + explicit `globalThis.Buffer` in client components.

**Tech Stack:** Next.js 16, TypeScript 5, Tailwind CSS v4, shadcn/ui (base-nova style), @ton/ton ^16, @ton/core ^0.63, @ton/crypto ^3.3, TanStack Query v5, Zustand 5, qrcode.react ^4, Vitest, React Testing Library

**Design Spec:** `docs/superpowers/specs/2026-03-31-ton-wallet-design.md`

---

## Phase 1: Project Setup

### Task 1: Scaffold Next.js + shadcn/ui & Install Dependencies

- [x] `pnpm dlx shadcn@latest init -t next` — scaffolds Next.js 16 + shadcn/ui (base-nova style, Turbopack)

- [x] Move scaffolded project into `src/` directory structure, update tsconfig `@/*` → `./src/*`

- [x] `pnpm add @ton/ton@^16 @ton/core@^0.63 @ton/crypto@^3.3 @tanstack/react-query@^5 zustand@^5 qrcode.react@^4 buffer@^6`

- [x] `pnpm add -D vitest @testing-library/react @testing-library/jest-dom @vitejs/plugin-react jsdom`

- [x] `pnpm dlx shadcn@latest add button input card dialog drawer alert-dialog alert badge skeleton popover tooltip tabs label textarea separator scroll-area checkbox sonner` (toast deprecated → sonner)

- [x] Create feature directory structure (`features/wallet/create`, `features/wallet/import`, `features/dashboard`, `features/send`, `features/receive`, `shared/lib/ton`, `shared/stores`, `shared/hooks`, `shared/components`, `shared/constants`, `app/(auth)/create`, `app/(auth)/import`, `app/(wallet)/dashboard`)

- [x] Commit

### Task 2: Buffer Polyfill & Next.js Config (Turbopack)

- [x] Update `next.config.ts` — Turbopack `resolveAlias` for `buffer` (no webpack needed in Next.js 16)

- [x] Create `src/lib/polyfills.ts` — sets `globalThis.Buffer` for client components (Turbopack has no ProvidePlugin equivalent)

- [x] Verify `pnpm dev`, `pnpm build` pass

- [x] Commit

### Task 3: Vitest Configuration

- [x] Create `vitest.config.ts` (jsdom, react plugin, `@/` alias, `src/**/*.test.{ts,tsx}`)

- [x] Add `"test": "vitest run"` and `"test:watch": "vitest"` to package.json scripts

- [x] Verify `pnpm test` passes

- [x] Commit

---

## Phase 2: Shared Infrastructure

### Task 5: i18n with next-intl (changed from UI String Constants)

- [x] Install `next-intl`, create `src/i18n/request.ts`, `messages/en.json` with all UI strings, update `next.config.ts` with `createNextIntlPlugin`, wrap layout with `NextIntlClientProvider`

- [x] Commit

### Task 6: QueryClient Singleton & Providers

- [x] Create `src/shared/lib/get-query-client.ts` — singleton pattern with `isServer` check, `staleTime: 60_000`

- [x] Create `src/app/providers.tsx` — `"use client"`, wraps children in `QueryClientProvider`

- [x] Commit

### Task 7: Crypto Storage (AES-256-GCM + PBKDF2)

- [x] Write tests in `src/shared/lib/__tests__/crypto-storage.test.ts` — derive key, same salt = same key, encrypt/decrypt roundtrip, wrong key fails, export/import key material

- [x] Run tests → FAIL

- [x] Implement `src/shared/lib/crypto-storage.ts` — `deriveKey` (PBKDF2-SHA-256, 600K iterations, 16-byte salt), `encryptMnemonic` (AES-256-GCM, 12-byte IV, output base64(iv‖ciphertext)), `decryptMnemonic`, `exportKeyMaterial`, `importKeyMaterial`, `storeSessionKey`/`getSessionKey`/`clearSessionKey` (sessionStorage)

- [x] Run tests → PASS

- [x] Commit

### Task 8: TON Client & Address Utilities

- [x] Write tests in `src/shared/lib/ton/__tests__/address-utils.test.ts` — validate address, reject invalid, truncate, color chunks, similarity detection (prefix+suffix match = high, levenshtein ≤ 3 = medium, different = none)

- [x] Run tests → FAIL

- [x] Implement `src/shared/lib/ton/address-utils.ts` — `isValidAddress`, `normalizeAddress`, `truncateAddress`, `getAddressChunks` (4-char groups, HSL from hash), `getIdenticonGrid` (4x4 mirrored), `getIdenticonColor`, `addressSimilarity`, `levenshteinDistance`, `checkAddressAgainstKnown`

- [x] Implement `src/shared/lib/ton/client.ts` — `getTonClient()` singleton, testnet endpoint, optional API key from env

- [x] Run tests → PASS

- [x] Commit

### Task 9: Zustand Wallet Store

- [x] Write tests in `src/shared/stores/__tests__/wallet-store.test.ts` — empty initial state, add wallet sets active, switch active, remove wallet, address book CRUD, rename wallet

- [x] Run tests → FAIL

- [x] Implement `src/shared/stores/wallet-store.ts` — `WalletEntry` (id, label, encryptedMnemonic, address, walletVersion, salt, addressBook), `WalletStore` with persist middleware (localStorage). Actions: `addWallet`, `removeWallet`, `setActiveWallet`, `renameWallet`, `updateWalletMnemonics`, `addAddressBookEntry`, `updateAddressBookEntry`, `removeAddressBookEntry`, `getActiveWallet`, `initialize`

- [x] Run tests → PASS

- [x] Commit

### Task 10: Utility Hooks

- [x] Create `src/shared/hooks/use-copy-to-clipboard.ts` — returns `{ copied, copy }`, auto-resets after 2s

- [x] Create `src/shared/hooks/use-debounce.ts` — returns debounced value after 300ms delay

- [x] Commit

---

## Phase 3: Shared UI Components

### Task 11: ResponsiveModal

- [x] Create `src/shared/components/responsive-modal.tsx` — `useIsDesktop` (matchMedia 768px via useSyncExternalStore), renders shadcn `Dialog` on desktop, `Drawer` on mobile. Props: `open`, `onOpenChange`, `title`, `description?`, `children`

- [x] Commit

### Task 12: Address Display & Identicon

- [x] Create `src/shared/components/address-display.tsx` — `Identicon` (SVG 4x4 grid from address hash), `AddressDisplay` with two modes: `full` (color-chunked monospace, all characters visible) and truncated (with tooltip showing full address). Copyable on click.

- [x] Commit

### Task 13: Security Warning Components

- [x] Create `src/shared/components/security-warnings.tsx` — `KnownAddressBadge` (green, P1), `UnknownAddressWarning` (yellow Alert, P1), `SimilarAddressDialog` (red AlertDialog with side-by-side address comparison, P2), `DustWarningBanner` (yellow Alert, P6)

- [x] Commit

---

## Phase 4: Auth Flows

### Task 14: App Layout & Entry Page

- [ ] Update `src/app/layout.tsx` — DM Sans + JetBrains Mono fonts, metadata, `Providers` wrapper, `max-w-md` container, `Toaster`

- [ ] Create `src/app/page.tsx` — client component, checks wallet store + session key → redirect to `/create` (no wallets), `/dashboard` (has session), or render unlock UI

- [ ] Commit

### Task 15: Unlock Screen

- [ ] In `src/app/page.tsx`, implement `UnlockScreen` — password input, derive key with stored salt, attempt decrypt to verify, on success store session key + redirect to `/dashboard`. Show identicon + wallet label. "Forgot password?" links to /import.

- [ ] Commit

### Task 16: Create Wallet Flow

- [ ] Create `src/features/wallet/create/lib/create-wallet.ts` — `generateMnemonic()` (mnemonicNew(24)), `createWalletFromMnemonic(mnemonic, password, label)` (derive V5R1 address with networkGlobalId:-3, encrypt, store)

- [ ] Create `src/features/wallet/create/components/mnemonic-grid.tsx` — 4x6 numbered grid, copy button, warning text, "I've Written It Down" button

- [ ] Create `src/features/wallet/create/components/word-verification.tsx` — 3 random word challenges, 4 multiple-choice options each, progress dots

- [ ] Create `src/features/wallet/create/components/password-setup.tsx` — password + confirm inputs, min 6 chars validation, reusable for both create and import

- [ ] Create `src/features/wallet/create/components/create-wallet-stepper.tsx` — assembles 3 steps with progress bar

- [ ] Create `src/app/(auth)/create/page.tsx` — dynamic import with `ssr: false`, skeleton loading

- [ ] Manual test: full create flow

- [ ] Commit

### Task 17: Import Wallet Flow

- [ ] Create `src/features/wallet/import/lib/import-wallet.ts` — `validateMnemonic`, `detectWalletVersion` (try V5R1→V4→V3R2, check testnet balance, default V5R1), `importWallet` (reuse session key if exists, else derive new)

- [ ] Create `src/features/wallet/import/components/mnemonic-input.tsx` — textarea for 24 words, validate button, show detected version + address

- [ ] Create `src/features/wallet/import/components/import-wallet-stepper.tsx` — 2 steps (mnemonic → password), reuses PasswordSetup

- [ ] Create `src/app/(auth)/import/page.tsx` — dynamic import with `ssr: false`

- [ ] Commit

---

## Phase 5: Dashboard

### Task 18: Dashboard Layout & Skeletons

- [ ] Create `src/app/(wallet)/layout.tsx` — auth guard (redirect to / if no session, /create if no wallets)

- [ ] Create `src/app/(wallet)/dashboard/skeletons.tsx` — `BalanceSkeleton`, `TransactionsSkeleton`

- [ ] Create `src/app/(wallet)/dashboard/page.tsx` — dynamic import DashboardContent with `ssr: false`, Suspense with skeletons

- [ ] Commit

### Task 19: Balance Card & Dashboard Header

- [ ] Create `src/features/dashboard/hooks/use-balance.ts` — `useQuery` with `getBalance`, `refetchInterval: 10_000`

- [ ] Create `src/features/dashboard/components/balance-card.tsx` — address display, balance (4 decimals), Send + Receive buttons

- [ ] Create `src/features/dashboard/components/dashboard-header.tsx` — wallet identicon + label (tap opens switcher), Lock button

- [ ] Create `src/features/dashboard/components/dashboard-content.tsx` — assembles header, balance, transaction list, and all overlay state (send, receive, wallet switcher, address book). Start with stub overlays.

- [ ] Commit

### Task 20: Transaction List & Detail

- [ ] Create `src/features/dashboard/hooks/use-transactions.ts` — `useQuery` with `getTransactions`, parse in/out messages, extract comment (op=0 → loadStringTail), `refetchInterval: 10_000`

- [ ] Create `src/features/dashboard/components/transaction-item.tsx` — direction icon, counterparty identicon + truncated address, amount (green/red), relative time, dust de-emphasis (P6)

- [ ] Create `src/features/dashboard/components/transaction-list.tsx` — tabs (All/Sent/Received), debounced search, renders items, opens detail overlay

- [ ] Create `src/features/dashboard/components/transaction-detail.tsx` — large colored amount, status badge, full from/to addresses with identicons, date, fee, sanitized comment (strip URLs for P6), "View on Explorer" link

- [ ] Commit

---

## Phase 6: Overlays

### Task 21: Receive Overlay

- [ ] Create `src/features/receive/components/receive-content.tsx` — QR code (`ton://transfer/<address>`), full color-chunked address, identicon, Copy button (with toast), Share button (Web Share API)

- [ ] Wire into DashboardContent receive modal

- [ ] Commit

### Task 22: Send Flow

- [ ] Create `src/features/send/lib/send-validation.ts` — `validateSendForm` (address valid, amount &gt; 0, amount ≤ balance - fee, self-send warning), `checkAddressSecurity` (known/unknown P1 + similarity P2)

- [ ] Create `src/features/send/hooks/use-send-transaction.ts` — `useMutation`, decrypt mnemonic → derive keys → build transfer → `sendTransfer` → invalidate balance/tx queries. Clear secret key after send.

- [ ] Create `src/features/send/components/send-form.tsx` — address input, amount input (with available balance), comment, "Pick from Address Book" link, validation errors, "Review" button

- [ ] Create `src/features/send/components/send-confirmation.tsx` — full address with identicon (P3), amount, fee, comment, P1 known/unknown badge/warning, P2 SimilarAddressDialog if triggered, "Save to Address Book" checkbox, Confirm button

- [ ] Create `src/features/send/components/send-result.tsx` — spinner → success/timeout/error states, Done button

- [ ] Create `src/features/send/components/send-flow.tsx` — assembles form → confirm → result steps

- [ ] Wire into DashboardContent send modal

- [ ] Commit

### Task 23: Wallet Switcher

- [ ] Create `src/features/dashboard/components/wallet-switcher.tsx` — list wallets (identicon + label + truncated address, active highlighted), tap to switch, "Add Wallet" (→ /create or /import), "Manage" mode (rename, delete with name-confirmation)

- [ ] Wire into DashboardContent wallet switcher modal

- [ ] Commit

### Task 24: Address Book

- [ ] Create `src/features/dashboard/components/address-book.tsx` — list entries (identicon + label + address), add new (label + address with validation), edit label, delete, tap to select (fills send form)

- [ ] Wire into DashboardContent address book modal + send flow integration

- [ ] Commit

---

## Phase 7: Hardening & Final

### Task 25: P6 Transaction History Hardening

- [ ] Verify dust transactions (&lt; 0.01 TON) grayed + "Micro-transaction" badge

- [ ] Verify comments rendered as plain text, URLs stripped with `[link removed]`

- [ ] Verify no "send to this address" shortcut from incoming transactions

- [ ] Add `DustWarningBanner` in TransactionList when ≥2 dust TXs from addresses similar to contacts

- [ ] Commit

### Task 26: Build Verification

- [ ] `pnpm build` — fix any TypeScript or build errors

- [ ] `pnpm lint` — fix any linting issues

- [ ] `pnpm test` — all unit tests pass

- [ ] Commit

### Task 27: Manual E2E Smoke Test

- [ ] Create wallet → verify mnemonic → set password → dashboard

- [ ] Receive: QR code renders, copy works

- [ ] Send: form validates, confirmation shows security warnings, transaction submits

- [ ] Lock → unlock → dashboard persists

- [ ] Import wallet with mnemonic → auto-detects version

- [ ] Wallet switcher: add second wallet, switch between them

- [ ] Address book: add, edit, delete, select in send flow

- [ ] Mobile viewport: overlays render as drawers

---

## File Map

| File | Responsibility |
| --- | --- |
| `src/app/layout.tsx` | Root layout, fonts, Providers, Toaster |
| `src/app/providers.tsx` | QueryClientProvider |
| `src/app/page.tsx` | Entry redirect + Unlock screen |
| `src/app/(auth)/create/page.tsx` | Create wallet page |
| `src/app/(auth)/import/page.tsx` | Import wallet page |
| `src/app/(wallet)/layout.tsx` | Auth guard |
| `src/app/(wallet)/dashboard/page.tsx` | Dashboard page + Suspense |
| `src/app/(wallet)/dashboard/skeletons.tsx` | Loading skeletons |
| `src/shared/lib/crypto-storage.ts` | AES-256-GCM encrypt/decrypt, PBKDF2, session key |
| `src/shared/lib/get-query-client.ts` | QueryClient singleton |
| `src/shared/lib/ton/client.ts` | TonClient singleton |
| `src/shared/lib/ton/address-utils.ts` | Validation, chunks, identicon, similarity |
| `src/shared/stores/wallet-store.ts` | Zustand persisted store |
| `src/shared/hooks/use-copy-to-clipboard.ts` | Clipboard hook |
| `src/shared/hooks/use-debounce.ts` | Debounce hook |
| `src/shared/components/responsive-modal.tsx` | Dialog/Drawer responsive |
| `src/shared/components/address-display.tsx` | Color-chunked address + identicon |
| `src/shared/components/security-warnings.tsx` | P1, P2, P6 warnings |
| `src/shared/constants/messages.ts` | All UI strings |
| `src/features/wallet/create/lib/create-wallet.ts` | Mnemonic gen, wallet creation |
| `src/features/wallet/create/components/*.tsx` | MnemonicGrid, WordVerification, PasswordSetup, Stepper |
| `src/features/wallet/import/lib/import-wallet.ts` | Validation, version detection, import |
| `src/features/wallet/import/components/*.tsx` | MnemonicInput, Stepper |
| `src/features/dashboard/hooks/*.ts` | useBalance, useTransactions |
| `src/features/dashboard/components/*.tsx` | BalanceCard, Header, TransactionList/Item/Detail, WalletSwitcher, AddressBook, DashboardContent |
| `src/features/send/lib/send-validation.ts` | Form + security validation |
| `src/features/send/hooks/use-send-transaction.ts` | Send mutation |
| `src/features/send/components/*.tsx` | SendForm, SendConfirmation, SendResult, SendFlow |
| `src/features/receive/components/receive-content.tsx` | QR + address + copy/share |

**Total tasks:** 27 | **Total commits:** \~27