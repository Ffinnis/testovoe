# PRD: TON Testnet Self-Custodial Wallet

## 1. Product Overview

A minimalist, browser-based self-custodial cryptocurrency wallet for the TON testnet. The app allows users to create or import a wallet, view balances and transaction history, receive and send TON — all without a backend server. Sensitive data (mnemonic, private keys) is encrypted client-side and never leaves the browser.

**Target**: Single-page web application, mobile-first responsive layout, deployed as a static-friendly Next.js app.

---

## 2. Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | **Next.js 15 (App Router)** | Industry standard, SSG shell + CSR wallet pages |
| Language | **TypeScript 5** | Type safety for crypto operations |
| Package Manager | **pnpm** | Fast, disk-efficient |
| Styling | **Tailwind CSS v4** | Utility-first, rapid UI development |
| UI Components | **shadcn/ui** | Accessible, composable, no vendor lock-in |
| TON SDK | **@ton/ton ^16, @ton/core ^0.63, @ton/crypto ^3.3** | Official maintained SDK by TON Studio |
| State Management | **Zustand 5** | Minimal boilerplate, built-in `persist` middleware |
| QR Code | **qrcode.react ^4** | SVG rendering, well-maintained |
| Buffer Polyfill | **buffer ^6** | Required by @ton/crypto in browser environment |

### Why These Choices

- **@ton/ton over tonweb**: `tonweb` is legacy (last release Mar 2024, JS-only). `@ton/ton` is actively maintained (v16.2.2, Feb 2026), native TypeScript, supports Wallet V5.
- **Zustand over Redux Toolkit**: Wallet state is simple (address, balance, transactions, lock state). Zustand's `persist` middleware handles localStorage out of the box. Redux Toolkit would add ~35KB for no benefit at this scale.
- **No TonConnect**: TonConnect is a dApp-to-wallet protocol. We are *building* the wallet itself, not connecting to one. TonConnect is irrelevant for core self-custodial functionality.
- **No AppKit**: TON's new AppKit is in public alpha and is TonConnect-oriented. For direct key management and low-level control needed in a self-custodial wallet, `@ton/ton` + `TonClient` is the correct layer.

---

## 3. Architecture

### 3.1 Rendering Strategy

```
SSG Shell (Server)          CSR Wallet Logic (Client)
┌──────────────────┐       ┌──────────────────────────┐
│ layout.tsx        │       │ All wallet pages          │
│ metadata          │  →    │ "use client"              │
│ fonts, theme      │       │ @ton/ton, @ton/crypto     │
│ static HTML shell │       │ Zustand stores            │
└──────────────────┘       └──────────────────────────┘
```

- The app shell (layout, navigation, metadata) is statically generated for fast initial load.
- All wallet-interactive components are Client Components (`"use client"`).
- TON SDK imports are isolated to a service layer, only imported from client components. This avoids SSR issues with Node.js `crypto`/`Buffer` references.

### 3.2 Directory Structure

```
app/
  layout.tsx                  # Server Component — shell, fonts, metadata
  page.tsx                    # Entry: redirect to onboarding or dashboard
  (auth)/
    create/page.tsx           # Create new wallet flow
    import/page.tsx           # Import existing wallet flow
  (wallet)/
    layout.tsx                # Client Component — auth guard, bottom nav
    dashboard/page.tsx        # Balance + transaction list
    send/page.tsx             # Send TON form
    receive/page.tsx          # Address display + QR + copy
components/
  ui/                         # shadcn/ui components
  wallet/                     # Wallet-specific components
    balance-card.tsx
    transaction-list.tsx
    transaction-item.tsx
    address-display.tsx
    send-form.tsx
    send-confirmation.tsx
    security-warnings.tsx
    address-book.tsx
    mnemonic-grid.tsx
lib/
  ton/
    client.ts                 # TonClient singleton, testnet config
    wallet-service.ts         # Create, import, send, getBalance, getTransactions
    address-utils.ts          # Validation, normalization, similarity detection
  crypto-storage.ts           # AES-256-GCM encrypt/decrypt mnemonic (Web Crypto API)
  stores/
    wallet-store.ts           # Persisted: address, encrypted mnemonic, address book
    balance-store.ts          # Ephemeral: balance, transactions, loading states
  hooks/
    use-balance-polling.ts    # Poll balance every 10s
    use-wallet.ts             # Wallet lifecycle (lock/unlock/create/import)
  utils.ts                    # formatTON, truncateAddress, etc.
```

### 3.3 State Architecture

**Two Zustand stores** with clear separation:

#### Wallet Store (persisted to localStorage)
```
- address: string | null
- encryptedMnemonic: string | null    # AES-256-GCM encrypted blob
- addressBook: { address, label, lastUsed }[]
- isInitialized: boolean
```

#### Balance Store (ephemeral, in-memory only)
```
- balance: string                     # nanotons
- transactions: Transaction[]
- isLoading: boolean
- lastUpdated: number
- pendingTx: PendingTransaction | null
```

**Private key lifecycle**: The decrypted mnemonic and derived keypair exist ONLY in JavaScript variables during an active session. They are never written to any persistent storage. On page close/refresh, they are gone — the user re-enters their password to unlock.

### 3.4 TON Network Integration

| Operation | API | Endpoint |
|-----------|-----|----------|
| Get balance | TON Center v2 | `testnet.toncenter.com/api/v2/jsonRPC` |
| Get transactions | TON Center v2 | `getTransactions` method |
| Send transaction | TON Center v2 | `sendBoc` method |
| Estimate fee | TON Center v2 | `estimateFee` method |

**Client initialization:**
```typescript
const client = new TonClient({
  endpoint: "https://testnet.toncenter.com/api/v2/jsonRPC",
  // API key optional for testnet but recommended for rate limits
});
```

**Wallet contract**: `WalletContractV5R1` — the officially recommended version. Supports up to 255 messages per transaction, gasless transactions, and has testnet-aware wallet ID configuration:
```typescript
WalletContractV5R1.create({
  publicKey: keyPair.publicKey,
  walletId: {
    networkGlobalId: -3,  // testnet
    context: { workchain: 0, walletVersion: "v5r1", subwalletNumber: 0 },
  },
});
```

---

## 4. Functional Requirements

### 4.1 Create Wallet

**Flow:**
1. User clicks "Create New Wallet"
2. Generate 24-word mnemonic via `mnemonicNew(24)` from `@ton/crypto`
3. Display mnemonic words in a 4×6 grid with copy button
4. **Mandatory confirmation step**: User must select correct words (e.g., "What is word #3, #8, #17?") to prove they wrote down the mnemonic
5. User sets a password (min 6 characters) for local encryption
6. Encrypt mnemonic with AES-256-GCM (PBKDF2, 600K iterations) via Web Crypto API
7. Store encrypted blob in localStorage
8. Derive keypair → compute wallet address → redirect to dashboard

**Important**: TON uses BIP39-style mnemonics but with TON-specific key derivation. Standard BIP39 libraries will NOT correctly derive TON keys. Only `@ton/crypto` functions must be used.

### 4.2 Import Wallet

**Flow:**
1. User clicks "Import Existing Wallet"
2. User enters 24 mnemonic words (paste-friendly input: paste all 24 space-separated words at once)
3. Validate mnemonic via `mnemonicValidate()` from `@ton/crypto`
4. If invalid → show error, don't proceed
5. User sets a password for local encryption
6. Encrypt + store, derive address → redirect to dashboard

### 4.3 Dashboard (Main Screen)

**Display:**
- Wallet address (truncated with copy button, full address on tap)
- Balance in TON (formatted to 4 decimal places)
- "Send" and "Receive" action buttons
- Transaction history list (most recent first)
- Search/filter bar for transactions

**Balance polling:**
- Fetch balance every 10 seconds via `contract.getBalance()`
- Show last-updated timestamp
- Skeleton loading state on first load

**Transaction list:**
- Show last 20 transactions, load more on scroll
- Each item: direction (in/out icon), counterparty address (truncated), amount, timestamp
- Incoming dust transactions (< 0.01 TON) are visually de-emphasized (gray, smaller text) with a tooltip: "Micro-transaction — be cautious of address poisoning"
- Transaction comments are displayed as plain text, **never as clickable links** — URLs and HTML-like content in comments are sanitized/escaped
- Click on transaction → expanded detail view with full addresses

**Search:**
- Filter transactions by address substring or amount
- Client-side filtering over cached transaction data

### 4.4 Receive Screen

**Display:**
- Full wallet address in monospace font with visual chunking (groups of 4-6 characters)
- Copy-to-clipboard button with toast confirmation
- QR code (bonus) encoding `ton://transfer/<address>` URI via `qrcode.react`
- "Share" button using Web Share API (if available)

### 4.5 Send Screen

**Form fields:**
- Recipient address (text input, paste-enabled)
- Amount in TON (numeric input)
- Optional comment/memo field

**Validation:**
- Address format: Must be valid TON user-friendly format (48 chars, valid base64url, valid CRC16 checksum) — use `Address.parse()` from `@ton/core` which throws on invalid
- Amount: Must be > 0, must be ≤ current balance minus estimated fee
- Prevent sending to own address (warning, not block)
- Prevent sending 0 TON

**Send flow:**
1. User fills form → clicks "Review"
2. **Confirmation screen** (see Section 5 for security warnings)
3. User confirms → app decrypts mnemonic with password → derives keypair
4. Construct transfer via `contract.sendTransfer()`
5. Show "Submitting..." state
6. On API success (BOC accepted) → optimistic update:
   - Subtract amount from displayed balance
   - Add pending transaction to list with "Pending" badge
7. Poll for confirmation every 3 seconds (up to 60 seconds)
8. On confirmed → update transaction status to "Confirmed"
9. On timeout → show "Transaction submitted but not yet confirmed. It may take a few minutes." (NOT an error — TON block time is ~5s but propagation can vary)
10. Clear private key from memory

---

## 5. Address Substitution Protection (Security Feature)

This is the core differentiating feature. The wallet implements layered defense against address poisoning and clipboard hijacking.

### 5.1 Threat Model

| Attack Vector | Description | Likelihood |
|--------------|-------------|------------|
| **Transaction history poisoning** | Attacker sends dust from a lookalike address so victim copies it from history | HIGH |
| **Clipboard hijacking** | Malware replaces clipboard content when a TON address is detected | MEDIUM |
| **Vanity address spoofing** | Attacker brute-forces address matching first/last N characters of a target | MEDIUM |
| **Comment phishing** | Attacker sends TX with phishing URLs in the comment field | MEDIUM |

### 5.2 Implemented Protections

#### P1: Address Book with First-Time Warning (HIGH PRIORITY)

- Users can save addresses with human-readable labels
- On send confirmation screen:
  - **Known address** → green badge: "Sending to: [Label]"
  - **Unknown address** → prominent yellow warning banner: "You have never sent to this address before. Please verify it carefully."
- Address book is persisted in localStorage (non-sensitive data)
- Incoming transaction addresses are NEVER auto-added to address book

#### P2: Similar Address Detection (HIGH PRIORITY)

When user enters a recipient address, compare against:
1. All addresses in the address book
2. Recent transaction counterparties (last 50 transactions)

**Detection algorithm:**
```
1. Compare first 6 + last 6 characters of user-friendly format
2. If prefix AND suffix match but full address differs → HIGH RISK
3. Also check Levenshtein distance ≤ 3 → MEDIUM RISK
4. Always normalize to raw format before comparison (handles bounceable/non-bounceable variants)
```

**On detection** → Red warning dialog (blocking, requires explicit dismissal):
> "This address looks similar to **[Known Label / Recent Contact]** but is NOT the same address. This could be an address poisoning attempt. Please verify the full address with the recipient."
>
> Side-by-side comparison highlighting differing characters.

#### P3: Visual Address Differentiation (HIGH PRIORITY)

- All addresses rendered in **monospace font**
- Addresses on confirmation screen are displayed in **full** (never truncated)
- **Color-coded chunking**: Break address into 4-character groups with alternating colors derived from the address hash — helps humans visually compare addresses
- **Identicon**: Generate a unique geometric avatar from the address hash (simple 4×4 grid pattern). Different addresses produce visibly different patterns

#### P4: Clipboard Integrity Check (MEDIUM PRIORITY)

When user pastes an address:
1. Record the pasted value
2. After 500ms delay, re-read clipboard
3. If clipboard content changed AND the new content is also a TON address AND differs from what was pasted → Alert: "Your clipboard content appears to have been modified by another application. Please verify the address."

#### P5: Amount-Tiered Confirmation (MEDIUM PRIORITY)

| Amount | Confirmation Level |
|--------|-------------------|
| < 10 TON | Standard confirmation screen |
| 10–100 TON | Enhanced: first-time address warning is more prominent, longer visible delay before "Confirm" button becomes active (3s) |
| > 100 TON | Full: suggest sending a small test transaction first. If user proceeds, require typing last 4 characters of recipient address manually |

#### P6: Transaction History Hardening (MEDIUM PRIORITY)

- No "send to this address" shortcut from incoming transactions
- Dust transactions (< 0.01 TON) are collapsed/grayed with label: "Micro-transaction"
- Transaction comments rendered as plain text only — no clickable links, no HTML rendering
- If multiple incoming dust transactions arrive from addresses similar to saved contacts → consolidated warning banner at top of transaction list

### 5.3 UX Design for Warnings

Warnings must be **noticeable but not annoying**. Design principles:

- **Yellow warnings** (first-time address, clipboard) use `shadcn/ui Alert` with `variant="warning"` — visible but non-blocking
- **Red warnings** (similar address detected, large amount) use `shadcn/ui AlertDialog` — blocking, requires explicit "I understand" + click
- **Never cry wolf**: Warnings only appear when there's genuine reason. No generic "are you sure?" on every transaction
- **Progressive disclosure**: Standard sends get 1 confirmation screen. Risky sends get 2 screens with additional context

---

## 6. Data Flow Diagrams

### 6.1 Wallet Creation
```
User clicks "Create"
  → mnemonicNew(24)                      # Generate 24 words
  → Display mnemonic, user confirms
  → User sets password
  → PBKDF2(password, salt) → AES key     # Web Crypto API
  → AES-GCM encrypt(mnemonic)            # 600K PBKDF2 iterations
  → Store { encryptedBlob, salt, iv }    # localStorage
  → mnemonicToPrivateKey(mnemonic)        # In-memory only
  → WalletContractV5R1.create(pubkey)    # Compute address
  → Store address in Zustand (persist)
  → Redirect to dashboard
```

### 6.2 Send Transaction
```
User fills form (address, amount)
  → Validate address (Address.parse)
  → Check address book → warn if first-time
  → Check similar addresses → warn if match
  → Show confirmation screen
  → User confirms
  → Decrypt mnemonic (password → PBKDF2 → AES-GCM decrypt)
  → mnemonicToPrivateKey → keypair
  → contract.sendTransfer({ seqno, secretKey, messages: [...] })
  → Optimistic update (pending TX, decreased balance)
  → Poll getTransactions every 3s
  → Update UI on confirmation
  → Clear keypair from memory
```

### 6.3 Balance Polling
```
Every 10 seconds:
  → contract.getBalance()
  → Update balance store
  → contract.provider.getTransactions(address, { limit: 20 })
  → Update transactions store
  → Diff with previous → highlight new transactions
```

---

## 7. Encryption Specification

| Parameter | Value |
|-----------|-------|
| Algorithm | AES-256-GCM |
| Key Derivation | PBKDF2-SHA-256 |
| Iterations | 600,000 (OWASP 2023 recommendation) |
| Salt | 16 bytes, `crypto.getRandomValues()` |
| IV | 12 bytes, `crypto.getRandomValues()` |
| Storage format | Base64(salt ‖ iv ‖ ciphertext) |
| API | Web Crypto API (`crypto.subtle`) |

**No custom crypto**. Only browser-native Web Crypto API is used. No `crypto-js`, no `sjcl`, no polyfills.

---

## 8. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| First paint | < 1.5s (SSG shell) |
| Time to interactive | < 3s |
| Bundle size (JS) | < 300KB gzipped |
| Mobile support | iOS Safari 15+, Android Chrome 90+ |
| Desktop support | Chrome 90+, Firefox 90+, Safari 15+, Edge 90+ |
| Accessibility | WCAG 2.1 AA (keyboard nav, screen reader labels, contrast ratios) |
| Offline | App shell works offline; wallet operations require network |

---

## 9. Known Compromises & Trade-offs

### Security

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| Mnemonic in browser memory during session | Vulnerable to browser extensions, devtools, memory dumps | Acceptable for testnet. Production wallet would use Web Worker isolation or Secure Enclave |
| Password-based encryption (not biometric) | Weaker than hardware-backed keys | Browser API limitations. WebAuthn could be explored as improvement |
| No auto-lock on tab switch | Convenience over security | Testnet context. Production would auto-lock after 5min inactivity |
| localStorage for encrypted blob | Accessible to same-origin JS | Acceptable for testnet. Production would consider IndexedDB with non-extractable CryptoKey |

### Functionality

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| V5R1 wallet only | Can't import V3/V4 wallets by mnemonic and get the same address | V5R1 is officially recommended. Adding V3/V4 support would complicate the UI with wallet version selection |
| TON Center v2 API | Less rich transaction data than v3/TonAPI | Simpler integration, directly supported by `TonClient`, sufficient for balance + basic TX history |
| No Jetton/NFT support | Only native TON transfers | Scope constraint — Jettons require additional contract interactions and token metadata resolution |
| No TON DNS resolution | Users must use raw addresses | DNS adds attack surface (domain spoofing) and implementation complexity |
| Client-side TX search only | Limited to cached transactions | No backend means no server-side indexing. Adequate for recent history |

### UX

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| max-w-md layout constraint | Unused screen space on desktop | Wallet is inherently a mobile-first UI. Constrained width looks intentional, not broken |
| No dark/light theme toggle | Fewer preferences | Ship faster. Uses system preference via `prefers-color-scheme` |
| Mnemonic confirmation step is mandatory | Slower onboarding | Critical for self-custodial — users who skip backup lose funds |

---

## 10. Future Improvements

1. **Jetton (token) support** — display and transfer fungible tokens (USDT, etc.)
2. **Multiple wallet accounts** — derive multiple addresses from one mnemonic via HD paths
3. **Biometric unlock** — WebAuthn/passkey integration for faster unlock
4. **Web Worker key isolation** — move crypto operations to a dedicated worker to reduce memory exposure
5. **Auto-lock** — lock wallet after N minutes of inactivity or on visibility change
6. **TON DNS support** — resolve `.ton` domains with change-detection warnings
7. **Mainnet toggle** — network switcher (with strong visual distinction and confirmation)
8. **Transaction export** — CSV download of transaction history
9. **Fee estimation display** — show estimated network fee before confirmation
10. **Multi-language** — i18n support (at minimum EN/RU)

---

## 11. Pages & Screen Map

```
/                       → Redirect: has wallet? → /dashboard : /create
/create                 → Create wallet flow (mnemonic generation + confirmation + password)
/import                 → Import wallet flow (mnemonic input + validation + password)
/dashboard              → Main screen (balance + transactions + search)
/send                   → Send form → confirmation → result
/receive                → Address display + QR code + copy
```

**Navigation**: Bottom tab bar with 3 items: Dashboard (home), Send, Receive. Persistent across all `/dashboard`, `/send`, `/receive` routes.

---

## 12. Component Breakdown

### shadcn/ui Components Needed

| Component | Usage |
|-----------|-------|
| Button | Primary actions (send, create, copy) |
| Input | Address, amount, password, mnemonic words |
| Card | Balance display, transaction items |
| Dialog | Standard confirmations |
| AlertDialog | Security warnings (blocking) |
| Alert | Inline warnings (first-time address, clipboard) |
| Toast | Success feedback (copied, sent) |
| Badge | Transaction status (pending/confirmed/failed), direction (in/out) |
| Skeleton | Loading states during polling |
| Drawer | Mobile-friendly bottom sheets |
| Tabs | Transaction filter (All / Sent / Received) |
| Tooltip | Truncated address hover, dust TX explanation |

---

## 13. Testing Strategy

| Level | Tool | Coverage |
|-------|------|----------|
| Unit | Vitest | Address validation, similarity detection, encryption/decryption, amount formatting |
| Component | React Testing Library | Form validation, warning display logic, address book CRUD |
| E2E | Playwright | Full flows: create wallet → receive → send → verify history |
| Manual | Testnet faucet | Real transactions on TON testnet |

**Testnet faucet**: Use `@testgiver_ton_bot` on Telegram or `testnet.toncenter.com` faucet to get test TON.

---

## 14. Deployment

- **Build**: `pnpm build` → static-optimized Next.js output
- **Deploy**: Vercel (recommended), Netlify, or any static hosting
- **Environment variables**: None required (testnet endpoints are public, no API keys needed for basic rate limits)
- **Optional**: TON Center API key for higher rate limits (set via `NEXT_PUBLIC_TONCENTER_API_KEY`)
