# EquityRadar

**Source-verified investment monitoring, corporate filings triage, and management guidance tracking for Indian equities — built phone-first for fundamental investors who audit primary disclosures.**

EquityRadar maintains a structured record of what company managements promise on earnings calls, checks every new exchange filing and quarterly result against it deterministically in code, and surfaces governance events first. Every figure traces to a primary disclosure and a page number. When EquityRadar lacks data or cannot verify a claim, it says so instead of guessing.

> **Live demo:** _https://equityradar-ochre.vercel.app/_  
> **Not investment advice:** EquityRadar is an open-source research and monitoring tool. It provides no buy/sell/hold recommendations, price targets, or consensus estimates.

---

## Document Control (PRD)

| Field                | Detail                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Product**          | EquityRadar                                                                                                            |
| **Type**             | Mobile-first Progressive Web App (PWA) + Node/Hono API + CLI Ingestion Tool                                            |
| **Target Market**    | Indian Listed Equities (NSE / BSE)                                                                                     |
| **Primary Stack**    | TypeScript monorepo (`pnpm`), React 19, Vite, Tailwind v4, TanStack Query, Hono, Supabase (Postgres + Storage), Vercel |
| **Timezone & Units** | IST (`Asia/Kolkata`, absolute timestamps) · ₹ crore (Indian digit grouping, true minus sign)                           |
| **Status**           | v2.1 — Functional open-source prototype (single-user / portfolio-scoped)                                               |
| **License**          | [MIT](LICENSE)                                                                                                         |

---

## 1. Problem Statement & Product Vision

### The Problem

Long-term equity investors tracking 15–25 Indian companies face two noisy failure modes:

1. **Exchange noise:** NSE and BSE emit hundreds of filings per week (trading-window closures, newspaper ads, investor-meet intimations) that bury material events like auditor resignations, promoter selling, CFO departures, and quarterly results.
2. **Unverifiable AI summaries:** Generic "chat with PDFs" wrappers hallucinate arithmetic, conflate standalone and consolidated numbers, ignore company-specific accounting nuances (such as EBITDA on banks vs. manufacturers), and omit whether management actually delivered on past guidance.
3. **Fragile live-fetching:** Cloud/datacenter IPs are routinely blocked (`403`) by NSE, causing apps that fetch exchange data on page load to render empty or broken screens.

### Product Vision

> **_A management's word is a record._**

EquityRadar separates **extraction** (LLMs reading unstructured text with exact quotes and page citations) from **verification** (deterministic TypeScript arithmetic, rule-based triage, fuzzy quote matching, and verdict evaluation). Ingestion is decoupled from serving so every screen reads fast, cached, timestamped data with transparent staleness indicators.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals

- **Cut filing noise without hiding anything:** Surface governance, capital allocation, and earnings events immediately; fold routine filings into a single auditable summary.
- **Verify every number in code:** Compute EBITDA, margins (in bps), QoQ/YoY deltas, and reconciliation tie-outs in TypeScript — never via LLM arithmetic.
- **Audit management credibility over time:** Track every quantitative forward-looking statement from earnings call transcripts with exact quotes, page links, and deterministic verdicts.
- **Research any NSE ticker on demand:** Execute resumable, multi-step primary-source research pipelines on companies outside the held portfolio.
- **Keep costs near zero and transparent:** Route rules first (Tier 0) and escalate through a 3-tier LLM failover router (`Gemini → Groq → Claude`) with content-hash caching and live per-call INR cost accounting.

### Non-Goals / Deliberately Excluded

| Excluded                                                        | Rationale                                                                                                                                     |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Chat-first home screen**                                      | Investors think in companies and holdings, not blank prompt boxes. Q&A is scoped strictly to a single filing or company's verified documents. |
| **Index tickers, macro news, daily gainers/losers**             | Encourages short-term noise. Price moves matter only relative to a stock's own historical volatility.                                         |
| **Broker target prices, consensus estimates, buy/sell signals** | Keeps analysis anchored strictly to primary filings and disclosures.                                                                          |
| **Social, podcast, or news scraping**                           | Secondary sources are excluded by design; primary disclosures are the source of record.                                                       |
| **LinkedIn scraping for executive bios**                        | SEBI appointment filings already contain required background profiles; scraping carries legal risk.                                           |
| **Gamification, streaks, or trading execution**                 | Wrong tone and workflow for long-term fundamental ownership.                                                                                  |
| **Dark mode & multi-theme pickers**                             | One rigorously audited light-only "working papers" aesthetic delivers higher clarity and contrast than two half-verified themes.              |

---

## 3. Target Users & Jobs-to-be-Done

| Persona                             | Job-to-be-Done                                                                                                                                               | Key Workflow                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Long-Term Fundamental Investor**  | _"Between meetings, tell me in 30 seconds whether anything changed in my portfolio that alters my view of management or earnings quality."_                  | Opens **Feed → Needs you**, checks **Alerts**, reviews **Holdings** health states. |
| **Independent Equity Analyst / CA** | _"Show me the exact consolidated number, formula, tie-out check, and transcript page behind every claim — or tell me honestly if a figure isn't available."_ | Inspects **Results cards**, **Company → Guidance**, and **Cash quality** tables.   |
| **Developer / Self-Hoster**         | _"Let me deploy my own private Indian equity monitoring stack using free tiers, clean TypeScript architecture, and swap-friendly LLM providers."_            | Runs Supabase migrations, `pnpm refresh`, and `pnpm dev`.                          |

---

## 4. Functional Requirements

### 4.1 Push Monitoring & Triage

| ID      | Requirement                                                                                                                                                                                                                                                                                                                      | Priority | Status  | Where in App                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- | ----------------------------- |
| `FR-P1` | **Windowed Feed Digest:** Rank filings by impact (category base + position weight + stock reaction) into `Act` ("Needs you"), `Read` ("Worth a look"), and `Routine` (folded summary). Support windows: _Since last visit_, _24h_, _7d_, _Since last results_, and custom range. Auto-widen when quiet with an explicit message. | P0       | Shipped | Feed tab                      |
| `FR-P2` | **Governance Always First:** Auditor resignations/qualifications, pledges, promoter selling, MD/CEO/CFO/CS exits, regulatory penalties, insolvency, credit downgrades, and excluded-activity acquisitions override scoring to `Act` tier. Mandatory auditor rotation is downgraded to `Read`.                                    | P0       | Shipped | Feed, Company → Overview      |
| `FR-P3` | **Results Card Engine:** Display Revenue, EBITDA (one stated formula), EBITDA margin (bps), PBT, and PAT with QoQ and YoY in ₹ crore (consolidated preferred). Run arithmetic checks (`PBT − tax = PAT`, Screener tie-out, >25% other-income one-off flag). Render a bank/NBFC variant (NII instead of EBITDA).                  | P0       | Shipped | Item sheet, Company → Results |
| `FR-P4` | **Management Change Card:** Extract appointed/departed executives, prior roles, tenure, stated reason, and 12-month senior exit count directly from filing PDFs.                                                                                                                                                                 | P1       | Shipped | Item sheet                    |
| `FR-P5` | **Concall Card:** Compare newly extracted guidance statements against the prior call (`new` / `unchanged` / `raised` / `lowered` / `dropped`) with serif quotes and page links.                                                                                                                                                  | P1       | Shipped | Item sheet                    |
| `FR-P6` | **Event Grouping & Feedback:** Fold related filings (results PDF, newspaper ad, press release, deck) into one event; allow _Seen_ and _Mute this kind_ feedback.                                                                                                                                                                 | P1       | Shipped | Feed, Settings                |

### 4.2 Pull Research & Management Record

| ID      | Requirement                                                                                                                                                                                                                                                              | Priority | Status                                         | Where in App                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ---------------------------------------------- | ---------------------------- |
| `FR-R1` | **On-Demand Resumable Research:** Search any NSE-listed company and run a bounded, resumable multi-step job (documents, prices, annual report, mandate check, earnings calls, guidance extraction, verdicts, snapshot) with live 2-second polling.                       | P0       | Shipped                                        | Research tab, Company page   |
| `FR-R2` | **Guidance Extraction & Quote Verification:** Extract structured forward-looking statements from transcripts with exact quotes, page numbers, and verbatim hedge words. Fuzzy-match every quote against its cited page; drop below 85% match and count drops explicitly. | P0       | Shipped                                        | Company → Guidance           |
| `FR-R3` | **Deterministic Verdict Engine:** Evaluate each guidance thread in code into `Met`, `Missed`, `Behind`, `Revised`, `Too early`, `Not measurable`, or `Not mentioned since` with neutral, factual reasons and a credibility summary (`Met X of Y targets due`).           | P0       | Shipped                                        | Holdings, Company → Guidance |
| `FR-R4` | **Cash Quality & Trajectory:** Display CFO ÷ PAT bars against a 1.0× reference line, plus multi-year revenue, margin, and ROCE small multiples. Every chart includes an accessible table view.                                                                           | P1       | Shipped                                        | Company → Research           |
| `FR-R5` | **Questions for Management:** Surface targeted questions derived from gaps in the record and financial trends, each linked to its source.                                                                                                                                | P1       | Shipped                                        | Company → Overview           |
| `FR-R6` | **Downside Risk Synthesis:** Generate cited "What could go wrong" summaries from annual reports via the Tier-3 model.                                                                                                                                                    | P1       | Partial (UI ready; Tier-3 step wiring pending) | Company → Research           |

### 4.3 Portfolio, Mandate & Alerts

| ID       | Requirement                                                                                                                                                                                                                 | Priority | Status                                                            | Where in App                           |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- | -------------------------------------- |
| `FR-PF1` | **Attention-Sorted Holdings:** Display holdings ordered `Concern → Watch → On track`, then weight, showing Record strip, 60-session price reaction, governance flags, and mandate status.                                   | P0       | Shipped                                                           | Holdings tab                           |
| `FR-PF2` | **Configurable Mandate Screening:** Scan annual report segment notes and holdings edits against editable ethical exclusions (default demo: alcohol, tobacco, gambling, real-money gaming, animal harm).                     | P1       | Shipped                                                           | Settings, Holdings, Company → Overview |
| `FR-PF3` | **Holdings Editor:** Edit symbols and weights with validation (known NSE symbols, sum to 100%, concentration warning above 10%).                                                                                            | P1       | Shipped                                                           | Holdings → Edit                        |
| `FR-A1`  | **Volatility-Relative Price & Volume Alerts:** Alert on unusual moves relative to each stock's own 60-session σ and 20-day average volume. Pair every alert with its explaining filing or `"No filing explains this move"`. | P0       | Shipped                                                           | Alerts tab                             |
| `FR-A2`  | **Live Rule Preview:** Adjusting thresholds updates `"With these settings, N alerts would have fired in the last 30 days."` immediately.                                                                                    | P0       | Shipped                                                           | Alerts → Rules                         |
| `FR-A3`  | **Push Delivery (Telegram / WhatsApp):** Daily 08:00 IST digest and Act-tier alerts capped at 3 messages/day.                                                                                                               | P2       | Planned (UI rules & webhook scaffolded; bot token not configured) | Alerts → Rules                         |

### 4.4 Transparency & Scoped Q&A

| ID      | Requirement                                                                                                                                                                                                      | Priority | Status  | Where in App                       |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- | ---------------------------------- |
| `FR-X1` | **Methodology & Cost Transparency:** Expose ranking weights, always-act triggers, EBITDA formula, tolerances, quote-match threshold, model routing table, cache hit ratio, and logged INR cost from `llm_calls`. | P0       | Shipped | Settings → How EquityRadar decides |
| `FR-X2` | **Card-Scoped Cited Q&A:** Answer questions strictly from a single company's stored documents with numbered inline citations; refuse when sources cannot answer.                                                 | P1       | Shipped | Item sheet → Ask about this        |

---

## 5. Non-Functional Requirements

| Dimension                  | Specification                                                                                                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Arithmetic Accuracy**    | All financial calculations run in deterministic TypeScript; `PBT − tax = PAT` checked within 1% (or ₹0.05 cr); Screener cross-check within 1% (or ₹0.51 cr).                                        |
| **Source Grounding**       | Quotes failing an 85% word-level match against their cited PDF page are dropped. Secondary sources are never shown as filings.                                                                      |
| **Staleness Transparency** | Every API response uses the `{ ok, data, as_of, stale, stale_reason }` envelope in IST. Stale or offline data shows an amber indicator with absolute time.                                          |
| **Resilience**             | NSE cloud blocking (`403`) is mitigated via `bom1` (Mumbai) deployment, automatic BSE fallback, and the local residential-IP `tools/refresher` CLI.                                                 |
| **Performance**            | Main web bundle ~145 KB gzipped; company pages and sheets lazy-load on first use; CDN caching (`s-maxage=60, stale-while-revalidate=600`) on read endpoints.                                        |
| **Mobile & Accessibility** | Tested down to 360px/375px width with zero horizontal overflow, 44px touch targets, WCAG AA contrast, `prefers-reduced-motion`, glyph+word+color status encoding, and table equivalents for charts. |
| **Data Access & Security** | Frontend talks only to `/v1/*`; Supabase RLS is enabled on all tables with zero public policies (service-role key stays server-side).                                                               |

---

## 6. Two-Minute Product Walkthrough

The same six interactive steps are built into the app under **?** (_"EquityRadar in two minutes"_):

| Step | Where                                                                         | What to Look For                                                                                   |
| ---- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1    | **Feed → Needs you**                                                          | Filings ranked by portfolio impact, each with a plain-English reason and adaptive window.          |
| 2    | **Feed → a results filing** (e.g. Dixon, Page Industries)                     | Revenue, EBITDA, margin in bps, PBT, PAT with QoQ/YoY, basis label, and self-checks.               |
| 3    | **Alerts → Rules**                                                            | Adjust "unusual" move/volume thresholds and watch the 30-day historical preview count update live. |
| 4    | **Holdings → Dixon or KPIT → Guidance**                                       | Extracted management promises grouped by call, with **p. N** links back to source transcripts.     |
| 5    | **Research → search an unheld company** (e.g. `SUNPHARMA`, `LT`, `TATAELXSI`) | Live step-by-step progress as EquityRadar fetches and reads the annual report and calls (1–3 min). |
| 6    | **⚙ → How EquityRadar decides**                                               | Complete ranking rules, EBITDA formula, model routing map, cache ratio, and INR compute cost.      |

**Notable demo holdings:** `DIXON` and `KPITTECH` (full research populated), `HDFCBANK` and `BAJFINANCE` (bank/NBFC card without EBITDA).

---

## 7. System Architecture

Detailed specs: [`EQUITYRADAR_backend_architecture.md`](EQUITYRADAR_backend_architecture.md) · [`EQUITYRADAR_frontend_design.md`](EQUITYRADAR_frontend_design.md)

```
 Local / Scheduled Ingestion             Vercel bom1 (Mumbai)                   Supabase ap-south-1
 ┌──────────────────────────┐            ┌──────────────────────────────┐       ┌──────────────────────────┐
 │ tools/refresher (CLI)    │   writes   │ apps/api: Hono on Node 22    │ reads │ Postgres: companies,     │
 │  NSE → BSE fallback      │ ─────────▶ │  /v1 read endpoints (cached) │ ◀───▶ │ filings, results,        │
 │  Yahoo prices, Screener  │            │  research jobs (resumable)   │       │ guidance, verdicts, ...  │
 │  packages/core           │            │  cron endpoints (secret)     │       │ Storage: document text,  │
 └──────────────────────────┘            │  packages/core (same code)   │       │ large model outputs      │
                                         └──────────────▲───────────────┘       └──────────────────────────┘
                                                        │ JSON only
                                         ┌──────────────┴───────────────┐
                                         │ apps/web: React 19 + Vite    │
                                         │ PWA, talks only to /v1       │
                                         └──────────────────────────────┘
```

### Monorepo Structure (`pnpm` Workspace)

| Path                | Responsibility                                                                                                                                                                                                              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared`   | Shared Zod schemas and TypeScript types (`ResultsCard`, `GuidanceStatement`, `Verdict`, API envelopes).                                                                                                                     |
| `packages/core`     | Pure domain logic with injected ports (HTTP, clock, store, LLM): fetchers, triage pipeline, results engine, verdict engine, governance/mandate checks, model router. Zero direct I/O so identical code runs in API and CLI. |
| `packages/adapters` | Concrete Node adapters: `fetch`, `yahoo-finance2` chart client, Supabase store, logger, clock, SHA-256 hasher.                                                                                                              |
| `apps/api`          | Hono HTTP API under `/v1`, deployed to Vercel `bom1` with Fluid compute.                                                                                                                                                    |
| `apps/web`          | React 19 + Vite + Tailwind v4 + TanStack Query PWA (light-only "working papers" design with IBM Plex Sans for EquityRadar prose/numbers and IBM Plex Serif strictly for management quotes).                                 |
| `tools/refresher`   | CLI runner for executing ingestion from a residential IP when NSE blocks datacenter ranges.                                                                                                                                 |
| `supabase/`         | SQL migrations (RLS enabled, no public policies), storage bucket setup, and the 18-stock demo portfolio seed.                                                                                                               |

---

## 8. Key Technical Decisions & Trade-Offs

### Four-Tier Model Routing (Rules First)

| Tier          | Workload                                                                                   | Primary (env var)                       | 1st Failover                 | 2nd Failover         |
| ------------- | ------------------------------------------------------------------------------------------ | --------------------------------------- | ---------------------------- | -------------------- |
| **0: code**   | Rule classification, scoring, template headlines, arithmetic, verdicts, grouping, alerts   | None                                    | None                         | None                 |
| **1: cheap**  | Unmatched filings, headline rewrites, meeting dates, mandate segment tagging               | `MODEL_CHEAP` (`gemini-3.1-flash-lite`) | Groq (`openai/gpt-oss-20b`)  | Claude (`haiku-5.5`) |
| **2: mid**    | Earnings transcript guidance extraction, PDF results fallback, people profiles, scoped Q&A | `MODEL_MID` (`gemini-3.5-flash`)        | Groq (`openai/gpt-oss-120b`) | Claude (`haiku-5.5`) |
| **3: strong** | Downside risk write-ups & management question wording                                      | `MODEL_STRONG` (`gemini-2.5-pro`)       | Groq (`openai/gpt-oss-120b`) | Claude (`haiku-5.5`) |

- **Structured output only:** Every LLM call passes a JSON Schema derived from Zod, allows one repair retry, and fails closed (`"Not available"`) rather than hallucinating.
- **Content-addressed caching:** Keys are `SHA-256(task + promptVersion + model + input)`. Every call logs tokens, cache status, and INR list-price cost to `llm_calls`. _(In the reference demo dataset: 100 model calls totaled ₹26.54, of which ₹25.79 was transcript guidance extraction across 17 companies; 241 filings were triaged by rules alone at ₹0.)_

### Deterministic Verdict Rules

| Verdict                 | Condition                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Met**                 | Reported actual falls within tolerance (`0.5 pp` for margins; `2%` relative for growth and amounts).                |
| **Missed**              | Target period reported and actual is outside tolerance.                                                             |
| **Behind**              | Period still in progress; interim pace trails the target trajectory.                                                |
| **Revised**             | A later earnings call changed the target (both quotes preserved).                                                   |
| **Too early**           | Target period has not yet been reported.                                                                            |
| **Not measurable**      | Vague statement, missing period, segment-only target, or unavailable actual (shown as _"Can't check"_ with reason). |
| **Not mentioned since** | Dropped across subsequent calls without explicit revision.                                                          |

### Conservative EBITDA Formula

For non-financial companies:

```text
EBITDA = PBT before exceptional items + finance costs + depreciation & amortisation − other income − share of JV/associate profit
```

Banks and NBFCs display **Net Interest Income (NII)** instead of EBITDA.

### Architecture Trade-Offs

| Chose                                       | Over                               | Why                                                                                            |
| ------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| Precomputed DB rows with `as_of` timestamps | Live exchange fetches on page load | Prevents 403 failures and blank screens when NSE blocks cloud IPs.                             |
| Rules-first triage                          | LLM-per-filing classification      | Faster, cheaper, auditable, and stays functional during model outages.                         |
| Scoped, cited Q&A                           | Open-ended global chat box         | Eliminates cross-company hallucination and forces explicit refusals when sources lack answers. |
| Weights-only portfolio ledger + value index | Synthetic share quantities         | Avoids inventing ₹ totals when real position sizes aren't provided.                            |
| Saying _"Can't check"_ / _"Not read yet"_   | Estimating missing data            | Honest blanks earn trust; confident wrong numbers break it.                                    |

---

## 9. API Surface (`/v1`)

| Endpoint                                                              | Purpose                                                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `GET /v1/health`                                                      | Per-source ingestion health, `as_of`, and degraded flags (`no-store`).                             |
| `GET /v1/brief`                                                       | Windowed, tiered filing digest with facets, pagination cursor, `routine_summary`, and `coming_up`. |
| `GET /v1/items/:id`                                                   | Detailed sheet payload for results, management change, concall, or general filing.                 |
| `GET /v1/holdings` · `PUT /v1/holdings`                               | Attention-sorted holdings with mandate status; validated portfolio edits.                          |
| `GET /v1/companies/:symbol`                                           | Header, sparkline, latest results summary, governance strip, mandate note, questions.              |
| `GET /v1/companies/:symbol/{results,filings,record,financials}`       | Company tab datasets.                                                                              |
| `GET /v1/research` · `POST /v1/research/:symbol` · `GET /v1/jobs/:id` | Research index, idempotent job creation, and step-by-step polling.                                 |
| `GET /v1/alerts` · `GET /v1/alerts/preview` · `PUT /v1/alerts/rules`  | Triggered alerts, live 30-day rule preview, and threshold updates.                                 |
| `GET /v1/search?q=`                                                   | Full NSE symbol/company search.                                                                    |
| `GET /v1/method`                                                      | Ranking rules, formulas, model routing, and INR cost ledger.                                       |
| `POST /v1/ask`                                                        | Single-company, cited Q&A with refusal.                                                            |
| `POST /v1/cron/{daily,filings,digest}`                                | Secret-authenticated (`CRON_SECRET`) scheduled endpoints.                                          |

---

## 10. Getting Started (Local Development)

### Prerequisites

- Node.js **22+**
- pnpm **11+**
- A [Supabase](https://supabase.com/) project (recommended region: `ap-south-1` Mumbai)
- At least one LLM API key (`GEMINI_API_KEY`, `GROQ_API_KEY`, and/or `ANTHROPIC_API_KEY`) for guidance extraction and scoped Q&A

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with SUPABASE_URL, SUPABASE_SERVICE_KEY, and your LLM API key(s)
```

Apply database migrations and seed the 18-stock demo portfolio (either in the Supabase SQL Editor by running `supabase/migrations/*.sql` in order followed by `supabase/seed.sql`, or via CLI):

```bash
npx supabase db push \
  --db-url "postgresql://postgres.<project-ref>:<db-password>@aws-1-ap-south-1.pooler.supabase.com:5432/postgres" \
  --include-seed
```

_(Use the **session pooler** connection string from Supabase Project Settings → Database; direct hosts may be unreachable on IPv4-only networks.)_

Ingest data from your local machine (residential IP avoids NSE cloud blocks):

```bash
pnpm refresh --companies
pnpm refresh --portfolio --only prices,filings,screener --since 30d
```

Start API (`:8787`) and web app (`:5173`) together:

```bash
pnpm dev
```

Open `http://localhost:5173` (best previewed at mobile width, 375–430px).

### Verification Commands

```bash
pnpm typecheck
pnpm --filter @equityradar/core test
pnpm --filter @equityradar/api test:live   # Requires live Supabase credentials in .env
```

---

## 11. Known Limitations & Current Status

- **No authentication yet:** Single-user prototype; write endpoints (`PUT /v1/holdings`, `PUT /v1/alerts/rules`, `PUT /v1/settings`, `POST /v1/research/:symbol`) are unauthenticated. Add auth and per-IP rate limiting before exposing a public writable deployment.
- **Push delivery not live:** Telegram and WhatsApp delivery controls exist in **Alerts → Rules**, and the webhook route is scaffolded, but no live bot token or WhatsApp Business API integration is wired up.
- **Risk synthesis pending wiring:** The Tier-3 downside risk step is not yet automatically invoked inside resumable research jobs; the UI displays an honest status message when absent.
- **Few verdicts due in demo seed:** Most extracted guidance targets are for FY27 or later and show as `Too early` / Pending until those periods close.
- **Partial transcript coverage:** Very long transcripts can exceed failover context limits, and occasional BSE transcript links serve HTML instead of PDFs.
- **One request-path download:** Opening an uncached management-change sheet fetches its filing PDF from BSE once to extract executive details; all other screens read stored data only.

---

## 12. Roadmap

| Priority | Milestone                          | Description                                                                                                                                 |
| -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| P1       | **Auth & Rate Limiting**           | Add user/demo-mode auth (read-only public demo vs. authenticated editor) and Postgres-backed per-IP limits on `/v1/research` and `/v1/ask`. |
| P1       | **Live Push Delivery**             | Wire Telegram Bot API and Web Push notifications enforcing the 3 messages/day digest budget.                                                |
| P1       | **Tier-3 Risk Synthesis**          | Connect annual-report downside risk and management-question generation to the resumable job runner.                                         |
| P2       | **Continuous Mandate Monitoring**  | Screen every incoming acquisition/segment announcement — not only annual reports — against ethical exclusions.                              |
| P2       | **Capital-Allocation Audit Trail** | Multi-year tracking of capex, M&A, buybacks, and fund raises vs. stated rationales.                                                         |
| P2       | **Quantities & Cost Basis**        | Optional share quantities for true ₹ portfolio value and realised/unrealised return calculations.                                           |
| P2       | **Evaluation Harness**             | Labelled benchmark measuring filing-triage recall, results reconciliation accuracy, and guidance extraction precision.                      |

---

## 13. Documentation Index

| File                                                                         | Description                                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [`EQUITYRADAR_backend_architecture.md`](EQUITYRADAR_backend_architecture.md) | Decoupled ingestion, pipelines, deterministic verdict engine, model router, DB schema, and API contract.    |
| [`EQUITYRADAR_frontend_design.md`](EQUITYRADAR_frontend_design.md)           | "Working papers" design tokens, mobile page-length rules, component specifications, and UX copy guidelines. |
| `.env.example`                                                               | Full environment configuration, model tier IDs, and failover mappings.                                      |

---

## 14. Security & Disclaimer

- Source PDFs and exchange downloads are git-ignored (`*.pdf`). No API keys or secrets are stored in this repository.
- **License:** Released under the [MIT License](LICENSE).
- **Disclaimer:** EquityRadar is provided strictly for educational, research, and portfolio-monitoring demonstration purposes. Verify all financial figures against official NSE/BSE filings before making investment decisions.
