# 🧠 Revenue Recovery Brain

> **An autonomous multi-agent AI system that turns failed payments into intelligent, customer-aware recovery opportunities.**  
> *Built for the Razorpay Buildathon — Track 3: AI Revenue Recovery.*

[![CI](https://github.com/bharathjilkapalli-rgb/revenue-recovery-brain/actions/workflows/ci.yml/badge.svg)](https://github.com/bharathjilkapalli-rgb/revenue-recovery-brain/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-109%20passing-brightgreen?style=for-the-badge)](#-quality-gates)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![Razorpay](https://img.shields.io/badge/Razorpay-Integration-0C2340?style=for-the-badge&logo=razorpay)](https://razorpay.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

---

## 🎯 Executive Summary & Problem Statement

Traditional payment recovery engines rely on **crude, static heuristics**:
```
Payment Failed ──▶ Retry After 24 Hours ──▶ Send Generic Reminder
```
This one-size-fits-all approach causes silent churn, spam complaints, and leaves ~48% of failed revenue unrecovered. A ₹500 one-off order requires a vastly different recovery workflow than a ₹49,999 annual subscription from an 18-month loyal enterprise customer.

**Revenue Recovery Brain** replaces blind retries with an **autonomous collaborative multi-agent AI team**. When a transaction drops, the Brain investigates root causes, profiles customer payment behavior, predicts recovery probability, chooses the optimal recovery strategy, strictly enforces merchant guardrails, executes via Razorpay 1-click links, and learns from every settled outcome.

---

## ⚡ Key Architectural Highlights

* **No Fabricated Numbers**: Every financial metric card (`Revenue at Risk`, `Predicted Recoverable`, `Recovery Rate`) is derived dynamically from underlying database records and Razorpay webhook events, backed by interactive mathematical explainability modals.
* **Dual-Environment Architecture**:
  * 🟡 **TEST / SANDBOX MODE**: Deterministic environment for testing and judging. Includes 6 failure scenarios, simulated webhooks, and sandbox Razorpay shortlinks.
  * 🟢 **LIVE MODE**: Production-ready mode connected to Razorpay APIs with clean zero-data empty states and real-time HMAC-verified webhook ingestion.
* **Deterministic Guardrail Engine**: AI proposes recommendations, but strict deterministic rules (retry caps, maximum customer contacts, and a ₹45,000 high-value human approval ceiling) guarantee enterprise compliance.
* **Cryptographic HMAC SHA-256 Webhook Verification**: Production webhook endpoint (`/api/webhooks/razorpay`) with idempotency deduplication to prevent double charging.
* **Closed-Loop Reinforcement Learning**: Every settled payment feeds back into strategy confidence weights, dynamically improving future recovery recommendations.

---

## 🏗️ System Architecture & Multi-Agent Pipeline

```mermaid
flowchart TD
    A[Payment Failure / Subscription Drop] --> B[Webhook Ingestion & HMAC Validation]
    B --> C[Revenue Recovery Database Record]
    C --> D[Diagnosis Agent: Failure Root-Cause Analysis]
    D --> E[Customer Context Agent: Behavioral & Liquidity Profiler]
    E --> F[Prediction Agent: Clamped Probability & Yield Scoring]
    F --> G[Strategy Agent: Multi-Rail Action Ranking]
    G --> H{Guardrail Agent: Policy Check}
    H -->|Exceeds ₹45,000 Ceiling| I[Human Sign-Off Queue]
    H -->|Compliant with Policies| J[Execution Agent]
    I -->|Merchant Approves| J
    J --> K[Razorpay 1-Click Dynamic Payment Link]
    K --> L[Customer WhatsApp / SMS Notification]
    L --> M[Customer Checkout Modal]
    M --> N[payment.captured Webhook Callback]
    N --> O[Fund Settlement into Merchant Balance]
    O --> P[Closed-Loop Learning Feedback Engine]
```

---

## 🤖 The 6 Specialized Autonomous Agents

| Agent | Core Responsibility | Key Logic & Behavior |
| :--- | :--- | :--- |
| **🔍 Diagnosis Agent** | Root-cause analysis | Classifies failures into `RECOVERABLE`, `POTENTIALLY_RECOVERABLE`, `NON_RECOVERABLE` beyond generic bank decline codes. |
| **👤 Customer Context Agent** | Behavioral profiling | Maps customer liquidity windows (e.g. 7–10 PM IST), tenure, LTV, and preferred payment rails (UPI vs Card). |
| **📈 Prediction Agent** | Yield estimation | Mathematically clamps recovery probability ($0.10 \le p \le 0.98$) and calculates expected recoverable GMV. |
| **🎯 Strategy Agent** | Decision ranking | Evaluates candidate interventions (UPI payment links, optimal-hour retries, card replacement, plan downgrades). |
| **🛡️ Guardrail Agent** | Merchant safety | Enforces non-negotiable boundaries: max 3 retries, contact frequency limits, and high-value approvals. |
| **⚡ Execution Agent** | Razorpay dispatch | Dispatches dynamic shortlinks (`https://rzp.io/i/...`) and generates tailored conversational notifications. |
| **🔄 Learning Loop Engine** | Post-settlement reinforcement | Ingests real payment callbacks to update strategy performance statistics and confidence weights. |

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js 22.x or 24.x (LTS)
- npm or yarn

### 1. Clone the Repository
```bash
git clone https://github.com/bharathjilkapalli-rgb/revenue-recovery-brain.git
cd revenue-recovery-brain
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (Optional for Sandbox Mode)
```bash
cp .env.example .env.local
```
> **Note**: The application operates out-of-the-box in **Test/Sandbox Mode** with zero external setup required! If you wish to connect real Razorpay Test or Live credentials, add your `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env.local`.

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

### 5. Build for Production
```bash
npm run build
npm start
```

---

## ✅ Quality Gates

Every push and pull request runs the full gate in GitHub Actions (`.github/workflows/ci.yml`):

```bash
npm run lint       # ESLint (next/core-web-vitals + typescript)
npm run typecheck  # tsc --noEmit
npm test           # node:test — 106 unit + integration tests
npm run build      # production build
```

The test suite covers session-token signing/expiry/tampering, password hashing, role-based
access control, multi-tenant data isolation (org + TEST/LIVE environment scoping), SQL metric
aggregation, transaction rollback, first-boot seed idempotency, the full auth API flow,
password-reset and email-verification token lifecycle (single-use, hashed at rest), session
listing/revocation, login rate limiting (429 + `Retry-After`), the CSRF origin guard,
webhook HMAC verification + idempotent ingestion, the proxy (`proxy.ts`) session gate, and the
agent guardrail pipeline. Tests run against isolated temporary SQLite files — the development
database is never touched.

---

## 🚀 Deployment

The app has **two deployment targets**, both first-class (the database driver picks the
right one from environment variables — see `lib/db/client.ts`):

### Vercel + Turso (recommended)

Vercel's function filesystem is read-only and ephemeral, so the app connects to a **hosted
libsql database (Turso)** instead of a local file:

1. Create a free database: [Vercel Marketplace → Turso](https://vercel.com/marketplace/tursocloud/database)
   or `turso db create recovery-brain` (https://turso.tech)
2. Import this repo in Vercel (framework auto-detected: Next.js)
3. Set three variables:

   | Variable | Value |
   | --- | --- |
   | `TURSO_DATABASE_URL` | `libsql://<db-name>-<org>.turso.io` |
   | `TURSO_AUTH_TOKEN` | token from `turso db tokens create <db-name>` |
   | `SESSION_SECRET` | ≥ 32 random chars — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

Migrations run automatically on first boot; the first request seeds the demo workspace.

### Docker (Railway, Render, Fly.io)

The app also ships as a production container built on Next.js **standalone output**
(`.next/standalone` — only the traced server and dependencies are copied), using a local
SQLite file on a mounted volume:

```bash
docker build -t revenue-recovery-brain .
docker run -p 3000:3000 \
  -e SESSION_SECRET="$(openssl rand -base64 48)" \
  -v rrb-data:/data \
  revenue-recovery-brain
```

| Concern | Where it lands |
| --- | --- |
| Session signing | `SESSION_SECRET` (≥ 32 chars) — **required**, the app refuses to serve without it |
| Persistence | Turso when `TURSO_DATABASE_URL` is set; otherwise `DATABASE_PATH=/data/recovery-brain.sqlite` (image default) — mount a **volume at `/data`** |
| Demo data | `SEED_DEMO_DATA=true` seeds the founder login + TEST sandbox on first boot |
| Email | `EMAIL_PROVIDER=console` (links land in the server log); set `resend` + `RESEND_API_KEY` for real delivery |
| Health | `GET /api/health` — 200 when the DB is open and migrations are current (used by the Docker `HEALTHCHECK`) |

---

## 🧪 Recruiter / Judge Interactive Test Walkthrough (2-Minute Demo)

1. **Launch the Golden Path Demo**: Click the **`Demo: Rahul S.`** badge in the top navigation.
2. **Review Multi-Agent Reasoning**:
   * Inspect the **Case Investigation Modal** to observe how the Diagnosis Agent identifies liquidity timing, the Customer Context Agent notes Rahul's preference for evening UPI transactions, and the Strategy Agent selects a 1-click UPI link.
3. **Simulate the Customer Experience**:
   * Click **`Preview Customer Phone & Checkout`** to view a realistic smartphone interface with a personalized recovery message.
   * Tap the payment card to open the **Razorpay 1-Click Checkout modal**.
   * Click **`Pay ₹4,999 via UPI`** to simulate instant payment capture.
4. **Witness Real-Time Settlement & Learning**:
   * Experience the **Demo Recovery Settled** celebration with confetti.
   * Observe the dynamic financial metrics increment in real time from the underlying database store.
5. **Explore Policy Guardrails**:
   * Navigate to the **Safety & Guardrails** page (`/guardrails`) to adjust the retry slider or simulate high-value transactions (>₹45,000) requiring manual manager sign-off.
6. **Query the AI Copilot**:
   * Visit `/copilot` to ask questions like *"Why did revenue drop today?"* or *"Execute recovery plan"*, backed by live database analytics.

---

## 📁 Repository Structure

```
├── app/
│   ├── api/
│   │   ├── copilot/             # Contextual AI copilot assistant API
│   │   ├── metrics/             # Dynamic financial metric & explainability endpoint
│   │   ├── recovery/            # Case triage, approval, and execution endpoints
│   │   ├── test/                # Sandbox simulation & golden demo event generators
│   │   └── webhooks/razorpay/   # HMAC SHA256 verified webhook ingestion route
│   ├── cases/                   # Case management & triage directory
│   ├── copilot/                 # Copilot conversational interface
│   ├── guardrails/              # Merchant safety policy configuration & sandbox
│   ├── intelligence/            # Strategy performance & learning matrix analytics
│   └── page.tsx                 # Real-time War Room executive dashboard
├── components/
│   ├── cases/                   # Case investigation, triage, and celebration modals
│   ├── customer/                # Smartphone WhatsApp & Razorpay checkout simulator
│   ├── dashboard/               # Metric cards, triage queue, funnel, and anomaly alerts
│   ├── guardrails/              # Deterministic policy editor & live simulation sandbox
│   ├── layout/                  # Navigation bar with Test/Live switcher & status pills
│   └── simulator/               # 6-scenario payment failure event generator
├── lib/
│   ├── agents/                  # Multi-agent AI engine (Diagnosis, Prediction, Strategy, etc.)
│   ├── db/                      # In-memory relational schema, state store & audit logs
│   ├── razorpay/                # Server-side Razorpay client, webhooks & payment links
│   └── store/                   # Reactive React Context provider for state sync
└── types/                       # Strict TypeScript domain interfaces
```

---

## 🛡️ Security & Production Considerations

- **Rate Limiting**: Fixed-window throttling on every sensitive endpoint — login (per IP *and* per account, so rotating IPs can't brute-force one account), registration, password reset, verification resend, and webhook ingestion. Exceeding the limit returns `429` with a `Retry-After` header.
- **CSRF Defense**: The proxy rejects any state-changing request whose `Origin` header doesn't match the host. Same-origin browser writes and non-browser clients (Razorpay, curl — which send no `Origin`) pass through untouched.
- **Password Reset & Email Verification**: Single-use, SHA-256-hashed tokens (30 min / 24 h TTLs) stored in `auth_tokens`; consumption is an atomic guarded update, so replays can only win once. A completed reset revokes every existing session for the account. Reset responses never reveal whether an address exists.
- **Session Management**: Users can list and individually revoke their active sessions (`/api/auth/sessions`); revocation is scoped to the caller, so a foreign session id is a `404`, never an existence leak.
- **Structured Logging**: One JSON line per event (`lib/log.ts`) — auth events, email delivery, API errors with stack traces. Production error responses return a generic message; internals stay in the log.
- **Secret Isolation**: All Razorpay private keys and webhook secrets reside strictly server-side and are never bundled into client-side JavaScript.
- **Idempotency Guarantee**: Inbound webhooks are indexed by `externalEventId` to prevent duplicate case creation or double-recovery execution.
- **Timing-Safe Signatures**: Webhook signatures are validated using `crypto.timingSafeEqual` to safeguard against timing attacks.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
