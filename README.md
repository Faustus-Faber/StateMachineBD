<p align="center">
  <img src="assets/banner.jpg" alt="StateMachineBD — Formal Verification of the Constitution of Bangladesh (1972–2026)" width="100%" />
</p>

<p align="center">
  <img src="assets/logo.jpg" alt="StateMachineBD Emblem" width="84" />
</p>

<p align="center">
  <strong>Developed by <a href="https://github.com/Faustus-Faber">Farhan Zarif (@Faustus-Faber)</a></strong> · Live Studio: <a href="https://statemachinebd.vercel.app">statemachinebd.vercel.app</a>
</p>

# StateMachineBD v2.3 (Fact-Checked & Audit-Hardened Edition)

**The entire Constitution of Bangladesh (`1972 → 2026`, including the Page 1 Supra-Preamble, all 106 official PDF footnotes, and an Article 153(3) bilingual cross-check against official Bengali Act 957) as a Dual-Track Branching Formal State Machine & Two-Tier Synchronous Product-DFA Engine — independently verified across 5 engines: Lean 4.36, Z3 SMT, TLA+ TLC, Bare-Metal NVIDIA Ada (`sm_89`) CUDA, and an audited JavaScript compiler.**

> **Zero `sorry` · Zero `admit` · Zero `native_decide` · Zero Mathlib · 100% Mutation Kill Rate (`413/413`) · 46 Lean Files (`7,948` LOC) · `313` Kernel Theorems · `64` Axiom-Audited Master Theorems · `6` Product DFAs (`3` Tier-I Direct + `3` Tier-II Structural) · `10` Settled Judicial Overrides + `13` Print Typos + `1` Stayed Appeal (`Art. 116`) · `25` Verbatim PDF Bugs (`22` Body + `3` Footnotes) · `62` Landing / `0` Dangling Cross-Refs · `80/80` 4-Engine Parity · `173/173` Spoiled Bills Refused · `~44B` GPU Steps/sec on RTX 4060 Ti**

---

## Reconciled Corpus Accounting (Zero Cross-Tab Drift)

Every count across all 9 interactive folios, Lean proofs, and signed JSON certificates reconciles identically:

| Corpus Lens | Exact Count | Breakdown |
|---|---:|---|
| Original numbered base Articles | `153` | Articles `1–153` (100% coverage) |
| Lettered Articles printed on `bdlaws` Act 367 | `+14` | `2A, 4A, 7A, 7B, 18A, 23A, 47A, 73A, 92A, 116A, 141A, 141B, 141C, 145A` → **`167` Act 367 article entries** (`166` active + `1` omitted `Art. 92A`) |
| Supra-Preamble & Preamble | `+1` | Page 1 *Bismillah* + Preamble |
| Revived Chapter IIA Caretaker Articles | `+5` | `58A–58E` (omitted on `bdlaws`, revived unanimously by Appellate Division on 20 Nov 2025) |
| **Total Dual-Track Provisions (`Const.lean`)** | **`173`** | `167` active on `Track.gazette` · `170` active on `Track.courtInForce` · **`172` active on ≥1 track** (source of all **518 Deontic Norms**; only `Art. 92A` omitted on both tracks) |
| **Official PDF Footnotes (pp. 71–75)** | **`106`** | Numbered `1..106`, reconciled identically in `constitution_bd_clean_v2.json` and `parity_certificate.json` |
| **Disjoint Drift Partition (`drift_partition_exact`)** | **`10 + 13 = 23`** | **`10` settled Supreme Court overrides** (`7A, 7B, 44(2), 58A–58E, 96, 142` — upheld AD 9 Jul 2026) + **`13` purely typographical/print drifts** (`PRE, 6, 19, 50, 59, 66, 67, 74, 78, 99, 102, 141A, 153`) + **`1` sub judice stayed pending appeal** (`Art. 116`: HCD 2 Sep 2025, stayed by AD 9 Jun 2026) |

---

## Headline Findings Proved Inside Lean 4's Trusted Kernel

### 1. Two-Tier Synchronous Product-DFA Engine (`Automata/ConflictProduct.lean`)
Every automaton is compiled directly from verbatim UTF-8 constitutional bytes via `quote_bd` and explicitly separated into **Tier I (Direct Textual / Normative Collisions)** vs. **Tier II (Structural Constitutional Design Tensions & Deliberate Carve-Outs)** so legal distinctions are never flattened:

| DFA ID | Legal Tier | Constitutional Pair | `bdlaws` Portal (`gazette`) | Living Law (`courtInForce`) | After `JulyCharter2026` |
|---|---|---|---|---|---|
| **`DFA-01`** | **Tier I · Direct Collision** | `Art. 7B × Art. 142` (Mutual `"Notwithstanding"` paradox) | **ACTIVE** (`len 2`) | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** |
| **`DFA-02`** | **Tier I · Direct Collision** | `Art. 7A(3) × Art. 32/35(3)` (English `"alleged"` sentencing defect — **superseded by Bengali Act 957 `"দোষী ব্যক্তি"` under Art. 153(3)** & HCD 2024) | **ACTIVE** (`len 2`, English text) | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** |
| **`DFA-03`** | **Tier I · Direct Collision** | `Art. 141C(1) × Art. 32/35/44` (Emergency Right-to-Life & Anti-Torture suspension; lacks India's 44th Amend carve-out) | **ACTIVE** (`len 3`) | **ACTIVE** (`len 3`) | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** via Clause 8 |
| **`DFA-04`** | **Tier II · Non-Justiciable Tension** | `Art. 2A × Art. 12(b) & Art. 8(2)` (State Religion vs. Secularism; Part II non-justiciable → harmonious construction) | Structural (`len 1`) | Structural (`len 1`) | Structural (`len 1`) |
| **`DFA-05`** | **Tier II · Incentive Lock** | `Art. 55(3) × Art. 70(b)` (Collective Cabinet responsibility vs. party-whip seat vacation; institutional incentive deadlock) | Structural (`len 2`) | Structural (`len 2`) | **EMPTY ($\mathcal{L} = \emptyset$ ∀ $w$)** via Clause 3 |
| **`DFA-06`** | **Tier II · Lex Specialis (1973)** | `Art. 47(3)/47A × Art. 26/44/102` (Deliberate First Amendment 1973 carve-out for war-crimes/genocide prosecutions) | Carve-out (`len 2`) | Carve-out (`len 2`) | Carve-out (`len 2`) |

### 2. Landmark Bilingual Article 153(3) Discovery & 25 Verbatim PDF Bugs (`Cases/OfficialPrintDrift.lean`)
- **Bilingual Art. 153(3) Proof (`art7A_3_bengali_says_guilty_not_alleged`)**: Under **Article 153(3)**, *"in the event of conflict between the Bengali and the English text, the Bengali text shall prevail."* Decoding the official authoritative Bengali Constitution directly from [`bdlaws.minlaw.gov.bd/act-details-957.html`](https://bdlaws.minlaw.gov.bd/act-details-957.html) (SHA-256 `effda078fc1d8472fa8f5df76aeb98fa65c1a03d14b1d886b19e69f4dd5ebc44`) proves that authoritative Bengali **অনুচ্ছেদ ৭ক(৩)** reads **`"দোষী ব্যক্তি"`** (*guilty / convicted person*), NOT `"অভিযুক্ত"` (*alleged*). Thus the official English PDF's `"Any person alleged to have committed ... shall be sentenced"` (p. 4) is a severe English translation defect legally superseded by the authoritative Bengali text (independently of the HCD striking down Arts. 7A–7B on 17 Dec 2024).
- **Disjoint Drift Partition (`drift_partition_exact`)**: Proves **10 settled judicial-override drifts** (`7A, 7B, 44(2), 58A–58E, 96, 142`) and **13 purely typographical/print drifts** (`PRE, 6, 19, 50, 59, 66, 67, 74, 78, 99, 102, 141A, 153`) with zero overlap, plus **`art116_stayed_pending_appeal`** modeling `Art. 116`'s HCD 2 Sep 2025 revival and Appellate Division 9 Jun 2026 stay pending appeal.
- **25 Verbatim Official PDF Defects (Zero Normalization Artifacts)**:
  - **22 Enacted-Body Defects**: p. 1 `"the Beneficient"` · p. 3 `"Bangladeshies"` · p. 3 `"any of its article ;"` · p. 4 `"Any person alleged ... shall be sentenced"` · p. 7 `"(3)The State Shall"` · p. 18 `"five years form the date"` · p. 24 `"Everybody such as is referred"` · p. 27 `"not to be disqualified its holder"` · p. 28 `"(a) if fails,"` · p. 31 `"(b) it he"` & `"(d) it he"` · **p. 34 Art. 78(5) `"committees and member may be determined"`** · p. 45 Art. 99 `"offece of profit"`, `"Jugde"`, `"rermoval therefrom"` · pp. 45–46 Art. 102 `"in connec-tion with"`, `"the forgoing clauses"`, **`"(4) Whereon an application made"`**, `"has heen given"`, `"sub-caluse (b)"` · p. 61 Art. 141A(2)(c) **`"occurs first.]."`** (stray duplicate period across closing editorial bracket) · p. 70 Art. 153(3) `"accordance which clause (2)"`.
  - **3 Official Footnote Defects (pp. 71–73 of the 106 Footnotes)**: **fn. 9** `"formar article 6"` · **fn. 36** `"Act No 29 0f 2018"` (digit zero `0` in `0f`) · **fn. 67** `"Election Commissoners"`.
  - *(Note: Raw PDF p. 31 prints `Art. 73A(2)` as `"Prime Minister, [* * *], Minister of State"` — normalized cleanly and explicitly excluded from the bug count.)*

### 3. Quantitative Legal Proofs, Zero-Dangling Reference Graph & Classified Central Statutes
- **Bangladesh Tax Cliffs (`Cases/BangladeshTaxCliff.lean`)**: Finance Ordinance 2025 minimum-tax cliffs — flat **Tk 5,000 nationwide** for existing individual taxpayers (`500,000%` marginal rate across all `4,999` consecutive incomes `Tk 375,001..379,999`) and **Tk 1,000** for new taxpayers (`100,000%` across `999` consecutive incomes `Tk 375,001..375,999`) — plus net-wealth surcharge cliff (`11,175,000%` at `Tk 4 Crore + Tk 1`), and formally proved monotonic repair (`repaired_tax_monotonic`).
- **233/350 Supermajority Trap (`Cases/SupermajorityTrap.lean`)**: `3 * (m + (m * 50) / 300) ≥ 700 ↔ 201 ≤ m` (`200/300` elected seats yields only `233/350`, short of Art. 142 by 1/3 of a seat).
- **One-Vote Act (`Cases/OneVoteAct.lean`)**, **Emergency Clock Reset (`Cases/EmergencyClockReset.lean`)**, **72-Year Women's Seats Sunset (`Cases/WomenSeatsSunset.lean`)**, and **100% Reference Integrity (`Refs.lean`)**: Section 19(a) of the 12th Amendment (1991) excised `, 58, 80, 92A` from `Art. 142(1A)` before its Dec 2024 judicial revival, leaving **62 landing cross-article references and 0 dangling pointers** across all 173 dual-track provisions!
- **Central Statutes (`Central/ColonialGhosts.lean` & `StatuteCascade.lean`)**: 33 verbatim cross-statute links across 9 living Acts, plus all 14 passages verified to exact primary-source section numbers (`s. 230`, `s. 241`, `s. 263A(4)`, `s. 61`, `s. 53A(3)` Penal Code; `s. 3(14a)`, `s. 5A` General Clauses Act; `s. 12` Essential Commodities Act 1956; `s. 8(2)(i)` State Acquisition Bonds Act 1957; `Preamble` Essential Services Ord. 1958) and classified via `ghost_category_partition`: **3 encoding/adaptation bugs**, **6 obsolete imperial/currency remnants**, and **5 historical adaptation citations** intentionally retained by adaptation orders (P.O. 48 of 1972).

---

## Methodological Scope & Epistemic Boundaries

1. **What Is Mathematically Guaranteed**: 100% mathematical fidelity between our formal models, UTF-8 statutory bytes, and all 5 independent verification engines (Lean 4.36, Z3 4.15, TLA+ TLC, RTX 4060 Ti CUDA, ES2022 JS) with `0 sorry`, `0 native_decide`, and `0` mismatches.
2. **What Formal Verification Cannot Prove**:
   - **Model-to-law abstraction & judicial doctrine**: Formal proof checkers cannot validate the human translation of legal prose into finite-state transitions, nor mechanically replace judicial doctrines like *harmonious construction* (`Art. 8(2)` in `DFA-04`), *proportionality*, or *lex specialis* (First Amendment 1973 carve-out in `DFA-06`).
   - **Normative threat-model assumptions**: The 10 `#cvecheck` advisory vectors (`BD-CVE-01..10`) evaluate executive-concentration risks relative to a specific, inspectable threat model; `0/10` on `JulyCharter2026` proves it closes all 10 encoded vectors rather than making a value-free claim against alternative parliamentary designs.
   - **Simulation boundary**: A `0.00%` modeled capture rate on `ERA_2026_HARDENED` (16.78M GPU timelines) proves zero reachable bad states within our 64-byte legal transition alphabet — it cannot rule out extra-constitutional coups or coercion outside the model.
   - **Article 153(3) Bengali supremacy**: Binding constitutional meaning rests on the authoritative Bengali text whenever English and Bengali conflict (demonstrated live via our official Act 957 proof on `Art. 7A(3)`).

---

## Reproducing Everything Locally (1 Command)

Requires: Lean 4.36 (`elan`), Python 3.11+ (`z3-solver`), Java 21+ (for TLA+ TLC), Node 20+, and NVIDIA CUDA Toolkit (tested on RTX 4060 Ti `sm_89`).

```powershell
# Re-runs all 8 stages: Full Audit (106 Footnotes) -> Generators -> 46 Lean Files ->
# Zero-Trust Axiom Audit -> Node JS/Lean Parity -> Z3 SMT -> TLA+ TLC -> RTX 4060 Ti CUDA -> Web Bundle
.\reproduce.ps1
```

Launch **StateMachineBD Studio v2.2** locally (`React 19`, `Vite 8`, strict TypeScript, Tailwind CSS v4, Framer Motion, React Flow, Recharts, Icônes):
```powershell
cd app
npm install
npm run dev
```

Deploy directly to Vercel (zero-config root [`vercel.json`](vercel.json)):
```powershell
npx vercel --prod
```
