# SplitSafe Checkout

Multi-party split payment coordination on Sui — create a group checkout, split the bill among N participants, and settle on-chain.

**Track:** DeFi & Payments

## Architecture

```
split-safe-checkout/
├── app/                    # React + Vite+ frontend (port 31727)
├── contracts/              # Move package (SplitCheckout)
│   ├── Move.toml
│   └── sources/
│       └── split_checkout.move
├── scripts/                # Deploy & seed scripts
│   ├── deploy.ts
│   └── seed-demo.ts
├── doc/
│   ├── MVP.md
│   └── TECHNICAL_PLAN.md
├── logo.png
└── README.md
```

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) 1.3+
- [Sui CLI](https://docs.sui.io/guides/developer/install-sui) (testnet configured)
- Move compiler (ships with Sui CLI)

### 1. Install dependencies

```bash
cd app
bun install
cd ..
```

### 2. Build Move contract

```bash
cd contracts
sui move build
cd ..
```

### 3. Build frontend

```bash
cd app
bun run build
cd ..
```

### 4. Run dev server

```bash
cd app
bun run dev
# → http://localhost:31727
```

### 5. Deploy to testnet

> **Note:** Deploying requires testnet SUI. The build step only compiles — it does not deploy.

```bash
sui client switch --env testnet
bun run scripts/deploy.ts
```

### 6. Seed demo data

```bash
bun run scripts/seed-demo.ts
```

## Contract

The `Checkout` object records:

| Field | Type | Description |
|-------|------|-------------|
| `merchant` | `address` | Creator who receives total payment |
| `total_amount` | `u64` | Total SUI required (MIST) |
| `share_amount` | `u64` | Equal share per participant |
| `num_participants` | `u8` | Number of participants |
| `paid_bitmap` | `vector<u8>` | Per-index paid status (0/1) |
| `participants` | `vector<address>` | Payer addresses |
| `deadline` | `u64` | Unix timestamp ms (timeout) |
| `status` | `u8` | 0=Open, 1=Complete, 2=Refunded |
| `created_at` | `u64` | Creation timestamp ms |

### Functions

- `create_checkout(participants, total_amount, deadline, clock, ctx)` — create a shared checkout
- `pay_share(checkout, index, payment, clock, ctx)` — pay your equal share
- `claim(checkout, ctx)` — merchant collects when all paid
- `timeout_refund(checkout, clock, ctx)` — anyone can trigger after deadline

### Events

- `CheckoutCreated`
- `SharePaid`
- `CheckoutComplete`
- `CheckoutRefunded`

## Verification Checklist

- [ ] `cd app && bun install` — installs cleanly
- [ ] `cd contracts && sui move build` — compiles without errors
- [ ] `cd app && bun run build` — frontend builds without errors
- [ ] LSP diagnostics clean (no `@ts-ignore`, no `@ts-expect-error`)
- [ ] No mock data in the app (empty states show "no data" naturally)
- [ ] All data sourced from Sui RPC

## Pages

| Route | Page | Purpose |
|-------|------|---------|
| `/` | Landing | Project pitch + network status |
| `/console` | Console | Create checkouts, pay, claim, refund |
| `/evidence` | Evidence | Lookup Package ID, Object ID, Transaction |
| `/submission` | Submission | Copy-paste kit for hackathon submission |

## Theme Tokens

| Variable | Purpose |
|----------|---------|
| `--bg` | Background |
| `--panel` | Card/panel surface |
| `--accent` | Primary action color |
| `--danger` | Error/risk state |
| `--success` | Complete/success state |
| `--text` | Body text |
| `--text-h` | Heading text |

## Port

The dev server runs on **31727** (not the default).
