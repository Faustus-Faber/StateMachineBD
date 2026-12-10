<p align="center">
  <img src="assets/banner.jpg" alt="StateMachineBD — Formal Verification of the Constitution of Bangladesh (1972–2026)" width="100%" />
</p>

<p align="center">
  <img src="assets/logo.jpg" alt="StateMachineBD Emblem" width="84" />
</p>

<p align="center">
  <strong>Developed by <a href="https://github.com/Faustus-Faber">Farhan Zarif (@Faustus-Faber)</a></strong> · Live Demo: <a href="https://statemachinebd.vercel.app">statemachinebd.vercel.app</a>
</p>

# StateMachineBD v2.1

**The entire Constitution of Bangladesh (`1972 → 2026`, including the Page 1 Supra-Preamble) as a Dual-Track Branching Formal State Machine & Synchronous Product-DFA Conflict Engine — adversarially verified across 5 independent engines: Lean 4.36, Z3 SMT, TLA+ TLC, Bare-Metal NVIDIA Ada (`sm_89`) CUDA, and an independent 100%-parity JavaScript Bill & Automata Engine.**

> **Zero `sorry` · Zero `admit` · Zero `native_decide` · Zero Mathlib · 100% Mutation Kill Rate (`379/379`) · 46 Lean Files (`7,742` lines) · `299` Kernel Theorems · `6` Product DFAs (`#conflicts`) · `49` Audited Master Theorems · `80/80` 4-Engine Parity · `181/181` Spoiled Bills Refused · `44.9B` GPU Steps/sec on RTX 4060 Ti**

---

## Why This Exists (And Why It Goes Beyond Single-Track Legal Formalization)

Constitutions are not static books — they are **adversarial multi-actor state machines** whose bugs stay hidden until someone exploits them to lawfully capture a republic.

**StateMachineBD v2.1** combines full verbatim byte-level legal formalization, **Formal Automata Theory (Synchronous Product DFAs)**, and **adversarial protocol verification** built specifically for Bangladesh's unique constitutional architecture (16 December 1972 → 17 Amendments → 6 Supreme Court strike-downs/revivals → the 2025–2026 July National Charter):

| Capability | StateMachineBD v2.1 |
|---|---|
| **Synchronous Product-DFA Conflict Engine (`Automata/`)** | Formalizes **Deterministic Finite Automata, Synchronous Product Automata (`DFA.product_accepts`), Constructive BFS Shortest-Witness Synthesis, and Kernel-Decidable Universal Language-Emptiness (`DFA.isEmpty_sound`: $\mathcal{L}(M) = \emptyset \implies \forall w \in \Sigma^*, M(w) = \text{false}$)** in pure Lean 4.36! Compiles live constitutional bytes into **6 text-anchored Product DFAs** and checks any proposed bill via **`#conflicts <BillName>`**! |
| **Dual-Track Branching Replay (`1972 → 2026`)** | Replays **all 173 provisions** (including the Page 1 Supra-Preamble *Bismillah*, all 153/153 base / 167 Act 367 Articles + revived Chapter IIA Arts. `58A–58E`, `89` dated revisions) simultaneously on **`Track.gazette`** (`bdlaws.minlaw.gov.bd` / 10-12-2026 official 75-page PDF) AND **`Track.courtInForce`** (binding Supreme Court jurisprudence), with byte-level `blame` provenance & universal every-day quantification (`follows_sound`, `always_sound`). |
| **100.00% Mutation Kill Rate (`379/379`)** | 5-way automated mutation suite (`Tests/Mutation.lean`) corrupts every dated revision (`drop`, `shift`, `typoOld`, `typoNew`, `twice` = **379 mutants**). Because `PatchOp.omit` verifies exact omitted bytes, **379 / 379 mutants are rejected (`0` survivors across both active AND omitted articles!)**. |
| **Constitutional `bill` DSL (`#lint`, `#test`, `#cvecheck`, `#conflicts`)** | Write real Bangladesh Constitutional Amendment Bills in Lean 4; auto-proves every edit verbatim (`by decide +kernel`), runs `#lint`, **42 kernel-checked Charter tests**, **`#cvecheck`** (10 Constitutional CVEs & legal-coup reachability), AND **`#conflicts`** (6 Product DFAs with universal emptiness proofs!). |
| **4-Engine Adversarial Stack + GPU Fuzzing** | Independently proves 10 Constitutional CVEs, constructive **3-step (`ERA_2014`)** & **5-step (`ERA_2026_DISSENT`)** 100%-legal coups, unbounded `∀ n` inductive safety (`ERA_2026_HARDENED`), a full **`2^7 = 128`** Z3 patch matrix, real Java **TLA+ TLC** traces, and **~45B steps/sec** bare-metal Ada (`sm_89`) CUDA fuzzing (**0 spills, 33 regs**) with **80/80 cross-engine parity**. |
| **5th Verification Axis: JS/Lean Dual-Engine Parity** | Independent ES2022 browser engine (`web/engine.js`) verified by `node tools/verify_js_lean_parity.mjs` on **346 dual-track replays**, **42 Charter tests**, **all 6 Product DFAs (exact BFS shortest witnesses & emptiness)** across both tracks & all **3 real 2026 Lean Bills**, and **181/181 spoiled bills** with **0 mismatches**. |

---

## Headline Findings Proved Inside Lean 4's Trusted Kernel

### 1. Six Synchronous Product-DFA Constitutional Conflicts & Universal Emptiness Proofs (`Automata/ConflictProduct.lean`)
Every constitutional conflict is proved **directly from the verbatim UTF-8 text** via `quote_bd` + synchronous product automata $M_{A \times B} = M_A \times M_B$:

| DFA ID | Constitutional Pair | Conflict Class | `bdlaws` Portal (`gazette`) | Living Law (`courtInForce`) | After `JulyCharter2026` |
|---|---|---|---|---|---|
| **`DFA-01`** | `Art. 7B × Art. 142` | Symmetric Override Deadlock | **CONFLICT** (`len 2`) | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** |
| **`DFA-02`** | `Art. 7A(3) × Art. 32/35(3)` | **"Sentenced on Allegation"** Contradiction (PDF p. 4!) | **CONFLICT** (`len 2`) | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** |
| **`DFA-03`** | `Art. 141C(1) × Art. 32/35/44` | **Right-to-Life Emergency Suspension** (lacks India's 44th Amend guard!) | **CONFLICT** (`len 3`) | **CONFLICT** (`len 3`) | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** via Clause 8! |
| **`DFA-04`** | `Art. 2A × Art. 12(b)` | State Religion vs. Secularism Tension (muted by `Art. 8(2)`) | **CONFLICT** (`len 1`) | **CONFLICT** (`len 1`) | Structural (`CONFLICT`) |
| **`DFA-05`** | `Art. 55(3) × Art. 70(b)` | Cabinet Responsibility vs. Floor-Crossing Lock | **CONFLICT** (`len 2`) | **CONFLICT** (`len 2`) | **SAFE ($\mathcal{L} = \emptyset$ ∀ $w$)** via Clause 3! |
| **`DFA-06`** | `Art. 47(3)/47A × Art. 26/44/102` | Blanket Non-Obstante Supreme Court Writ Ouster | **CONFLICT** (`len 2`) | **CONFLICT** (`len 2`) | Structural (`CONFLICT`) |

- **`bfs_finds_all_six_conflicts_on_gazette`**: Automatically synthesizes all 6 shortest conflict traces via BFS inside Lean 4's kernel.
- **`july_charter_four_conflicts_empty`**: Universally proves **`∀ w : List ConstEvent, M.accepts w = false`** for `DFA-01`, `DFA-02`, `DFA-03`, and `DFA-05` under `JulyCharter2026`!

### 2. 22 Live Portal Drifts & 21 Verbatim Official PDF Bugs (`Cases/OfficialPrintDrift.lean`)
Replaying 1972 → 2026 against the **75-page official Ministry of Law PDF (printed 10/12/2026)** proves **22 provisions diverge on 16 December 2026**:
- **9 Judicial-Override Drifts** unreflected on `bdlaws.minlaw.gov.bd`:
  - **`Art. 96` (p. 44)**: Still prints struck-down **16th Amendment (2014)** instead of the Oct 20, 2024 Appellate Division-revived **Supreme Judicial Council**.
  - **`Arts. 58A–58E` (p. 23)**: Still prints `[OMITTED]` despite the Nov 20, 2025 unanimous Appellate Division revival of **Chapter IIA (Non-Party Caretaker Government)**.
  - **`Arts. 7A, 7B, 142` (pp. 3–4, 62)**: Still prints `Art. 7A/7B` and omits the referendum clause after the Dec 17, 2024 High Court Division verdict.
- **21 Verbatim Official PDF Printing & Drafting Bugs** proved byte-for-byte via `quote_bd`:
  - **Substantive Drafting Bug (p. 4, `Art. 7A(3)`)**: Literally commands **`"Any person alleged to have committed the offence mentioned in this article shall be sentenced with the highest punishment"`** (sentencing upon *allegation*, not conviction!).
  - **20 Official Print/Grammar Defects**: `p. 1 Supra-Preamble "Beneficient"` · `p. 3 Art. 6(2) "Bangladeshies"` · `p. 3 Art. 7A "any of its article ;"` · `p. 7 Art. 19 "(3)The State Shall"` · `p. 18 Art. 50 "five years form the date"` · `p. 24 Art. 59 "Everybody such as is referred"` · `p. 27 Art. 66 "not to be disqualified its holder"` · `p. 28 Art. 67 "(a) if fails,"` · `p. 31 Art. 73A "Prime Minister,,"` · `p. 31 Art. 74 "(b) it he" & "(d) it he"` · `p. 45 Art. 99 "offece of profit" / "Jugde" / "rermoval therefrom"` (3 typos in 2 sentences!) · `pp. 45–46 Art. 102 "in connec-tion with" / "the forgoing clauses" / "has heen given" / "sub-caluse (b)"` · `p. 61 Art. 141A "occurs first.."` · `p. 70 Art. 153 "accordance which clause (2)"`.

### 3. Live 2026 Constitutional Bills Tested by `#lint`, `#test`, `#cvecheck`, & `#conflicts`
- **[`Bills/JulyCharter2026.lean`](lean/StateMachineBD/Bills/JulyCharter2026.lean)** (Comprehensive July National Charter Reform Bill): `7 clauses` (including Clause 8 Right-to-Life guard in `Art. 141C`) → **HARDENED (`0/10 CVEs OPEN`, `4/6 Product DFAs PROVED EMPTY ∀ w`, unbounded coup safety proved via `decide +kernel`)**.
- **[`Bills/DissentVariant2026.lean`](lean/StateMachineBD/Bills/DissentVariant2026.lean)** (Party-Dissent Partial Reform Bill): `3 clauses` → **VULNERABLE (`8/10 CVEs OPEN`, `4/6 Product DFAs ACTIVE`, legal coup path remains OPEN)**.
- **[`Bills/AdversarialCapture.lean`](lean/StateMachineBD/Bills/AdversarialCapture.lean)** (3-Clause Silent Capture Stress-Test): `#lint` catches **`DANGLING_REF` (`article 58B` in Art. 58A)** + **`REFERENDUM_TRIGGER`**, `#test` catches 3 broken Charter guarantees, `#cvecheck` catches **`9/10 CVEs OPEN`**, and `#conflicts` flags `4/6 Product DFAs ACTIVE` BEFORE a vote!

### 4. Bangladesh's 500,000% & 11,175,000% Tax Cliffs + Formally Proved Repair (`Cases/BangladeshTaxCliff.lean`)
Pinned via `enactment` to Bangladesh's **Finance Ordinance 2025 (AY 2026–27 & 2027–28, SHA-256 `3cf670b3a7991a95`)**:
- **Minimum-Tax Cliff (Dhaka/Chattogram City Corp)**: Earning **Tk 1** above `Tk 3,75,000` (`Tk 3,75,001`) triggers an instant **Tk 5,000** tax (`500,000%` marginal rate). Proved universally: **all `4,999` consecutive whole-Taka incomes (`375,001 .. 379,999`)** leave the citizen strictly poorer after tax than earning `Tk 3,75,000`!
- **Net-Wealth Surcharge Cliffs (`4 Cr`, `10 Cr`, `20 Cr`, `50 Cr` + `8,000 sq ft`)**: Zero marginal relief at all four slabs! At `income = Tk 50L` (`baseTax = Tk 11,17,500`), crossing `Tk 4 Crore` by **1 Taka** (or `7,999 → 8,000 sq ft` by **1 sq ft**) triggers an instant **Tk 1,11,750** surcharge (`11,175,000%` marginal rate)!
- **Environmental Surcharge Cliff**: Crossing `3500 cc → 3501 cc` (+1 cc) jumps annual tax by **+Tk 1,50,000**.
- **Proved Repair (`repaired_tax_monotonic`)**: Proves `∀ x y : Nat, x ≤ y → afterTaxRepaired x ≤ afterTaxRepaired y`!

### 5. 14 Colonial & Obsolete Ghosts in Living Bangladesh Statutes (`Central/ColonialGhosts.lean`)
Extracted strictly from **enacted statutory bodies** (footnotes excluded) on `bdlaws.minlaw.gov.bd`:
- **The Penal Code, 1860 (`act-details-11.html`, s. 230 Illus. d)**: Still defines **`"The coin denominated as the Company's taka is the Queen's coin"`** (a 1973 find-and-replace of `"rupee" → "taka"` on East India Company coinage!), still cites **`"Her Majesty's dominions"`**, and contains broken UTF-8 **`"in force shallð-"`**.
- **The Essential Services (Second) Ordinance, 1958 (`act-details-279.html`)**: Still invokes **`"Article 193 of the Constitution of the Islamic Republic of Pakistan"`** in its enacted preamble!
- **The General Clauses Act, 1897 (`act-details-73.html`, s. 3(14a))**: Defines `"Dhaka Metropolitan Area"` using **`"Dacca Metropolitan Area as defined in the Dacca Metropolitan Police Ordinance, 1976"`**, and s. 5A still cites **`"Governor General's Order 20 of 1947"`**.
- **Control of Essential Commodities Act, 1956 (`act-details-262.html`)** & **State Acquisition (Bonds) Act, 1957 (`act-details-276.html`)**: Still impose statutory fines and limits in **`"rupees"`**!
- **Repeal Cascade (`Central/StatuteCascade.lean`)**: Proves **33 verbatim cross-statute links** across 9 living Acts (e.g., CrPC 1898 cites the Penal Code **81 times**, Evidence Act **9 times**, and Constitution **9 times**).

### 6. Four More Signature Constitutional Proofs (`Cases/`, `Refs.lean`, `Rules.lean`)
- **The 233/350 Supermajority Trap (`Cases/SupermajorityTrap.lean`)**: Winning `200/300` elected seats (`66.67%`) yields only `233/350` total (`699 < 700`), failing Art. 142 by 1/3 of a seat — exact iff theorem `3 * totalSeats m ≥ 700 ↔ 201 ≤ m` proved for ALL `m ≤ 300`.
- **The 10-Year Sunset Extended to 72 Years (`Cases/WomenSeatsSunset.lean`)**: Every-day `follows_sound` proofs of `Art. 65(3)` from 1972 (15 seats, 10 yrs) → 2018 (50 seats, 25 yrs until 2044) + spent `Art. 65(3A)`.
- **One-Vote Act & Unentitled-Voter Immunity (`Cases/OneVoteAct.lean`)**: `Art. 75` allows a 1-vote Act (60 present, 59 abstaining, 1 Aye) and validates proceedings even with unentitled voters (`Art. 75(1)(c)`).
- **Live Dangling Constitutional Reference (`Refs.lean`)**: Proves **65 landing cross-article citations** AND **1 live dangling pointer**: restored `Art. 142(1A)` STILL points at **`article 92A`** (omitted by the 12th Amendment in 1991!).
- **519 Clause-Complete Typed Deontic Norms (`Rules.lean`)**: Every enacted clause across all **172 active provisions** verified verbatim (`all_rules_quote`) with zero skipped clauses (`all_rules_complete`).

---

## Reproducing Everything Locally (1 Command)

Requires: Lean 4.36 (`elan`), Python 3.11+ (`z3-solver`), Java 21+ (for TLA+ TLC), Node 20+, and NVIDIA CUDA Toolkit (tested on RTX 4060 Ti `sm_89`).

```powershell
# Re-runs all 8 stages: Generators -> 46 Lean Files (6 Product DFAs) -> Zero-Trust Axiom Audit ->
# Node JS/Lean Parity -> Z3 SMT -> TLA+ TLC -> RTX 4060 Ti CUDA -> Web Bundle
.\reproduce.ps1
```

Or run the zero-trust Lean 4.36 audit and JS/Lean parity checks individually:
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\audit_lean.ps1
node .\tools\verify_js_lean_parity.mjs
```

Launch **StateMachineBD Studio v2.1** locally (React 19 + Vite 8 + TypeScript `strict: true` + Tailwind CSS v4 + Framer Motion + React Flow + Recharts + Icônes):
```powershell
cd app
npm install
npm run dev
# Opens at http://127.0.0.1:5173/ (or build production assets via `npm run build`)
```

### One-Click Deployment to Vercel
The repository includes a root [`vercel.json`](vercel.json) preconfigured to build `app/` into `app/dist/` (with `app/public/v2_data.json`, Open Graph banner `/og-banner.jpg`, and SPA rewrites ready out of the box):
1. Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new) (no manual Root Directory or Build Command overrides needed!).
2. Or deploy straight from the command line:
   ```powershell
   npx vercel --prod
   ```

*(A zero-server offline fallback also remains bundled at [`web/index.html`](web/index.html).)*

---

## Repository Map

| Directory / File | Contents |
|---|---|
| `app/` | **StateMachineBD Studio v2.1** web application (`React 19`, `Vite 8`, `DESIGN.md`, strict TypeScript, `public/v2_data.json`, `og-banner.jpg`, `logo-mark.png`) |
| `assets/` | Repository editorial branding (`banner.jpg` 16:9 social banner & `logo.jpg` 1:1 DFA seal) |
| `docs/` | Full audit documentation ([`SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md)) |
| `lean/StateMachineBD/Automata/` | Formal `DFA.lean` (`product_accepts`, `isEmpty_sound`, BFS) & `ConflictProduct.lean` (**6 text-anchored Product DFAs**) |
| `lean/StateMachineBD/Kernel/` | Base-256 GMP `Bytes.lean`, Dual-Track `History.lean`, Every-Day `Temporal.lean`, `Cite.lean` (`quote_bd`), `Statute.lean` (`enactment`) |
| `lean/StateMachineBD/Const/` | All **173 Dual-Track Provisions** (`1972 → 2026`, `89` revisions, `22` drifts) + `Tests/Mutation.lean` (**379/379 mutants killed**) |
| `lean/StateMachineBD/Lang/` & `Bills/` | Constitutional `bill` DSL, `#lint`, `#test` (42 invariants), `#cvecheck`, `#conflicts`, & 3 real 2026 Bills |
| `lean/StateMachineBD/Refs.lean` & `Rules/` | 65 landing + 1 live dangling cross-article ref; **519 verbatim, clause-complete deontic norms** across 172 active provisions |
| `lean/StateMachineBD/Central/` & `Cases/` | 14 living colonial ghosts, 33 cross-statute cascade links, & **7 signature mathematical legal cases (21 PDF bugs)** |
| `lean/StateMachineBD/Protocol.lean` & `Theorems.lean` | Executable 8-Era state machine, 10 CVEs, 3-step & 5-step legal coups, & unbounded `∀ n` safety |
| `prover/`, `specs/`, `cuda/` | Z3 4.15 SMT prover (`1,496` checks), real TLA+ TLC spec, & bare-metal Ada `sm_89` CUDA fuzzer (`45.19B steps/s`) |
| `data/` & `evidence/` | Primary JSON corpora & all signed zero-trust proof / cross-engine parity certificates |
| `web/` | Single-source JS + Product-DFA engine (`web/engine.js`) & offline single-file fallback (`web/index.html`) |
| `vercel.json` & `reproduce.ps1` | Zero-config Vercel deployment config & 1-command 8-stage reproducible verification pipeline |
