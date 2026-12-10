# StateMachineBD — Constitutional Security Audit Report (1972–2026)

**Audit Target:** Complete Constitution of the People's Republic of Bangladesh (`bdlaws.minlaw.gov.bd`, Act 367 — **153/153 base Articles**, **167 total enacted Articles**, Preamble, 7 Schedules, 17 Amendments, 2024–2025 Supreme Court Verdicts, and 2025–2026 July National Charter Proposals)  
**Verification Stack:** Lean 4.36.0 (`34` Kernel Theorems, `0 sorry`, `0 native_decide`) · Z3 SMT 4.15.4 (`1,496` Proofs) · TLA+ TLC (Java 25) · Bare-Metal Ada (`sm_89`) CUDA 13.1 Fuzzer (NVIDIA RTX 4060 Ti 8 GB)  
**Cross-Engine Parity:** `80/80` `(Era × CVE)` cells + capture proofs verified across all 4 engines with **`0` mismatches** (`evidence/parity_certificate.json`)  
**Audit Date:** December 10, 2026 *(Ahead of the 54th Anniversary of Commencement — December 16, 2026, Art. 153(1))*

---

## 1. Executive Summary

Treating the constitutional order as a Byzantine fault-tolerant state machine reveals **10 formally verifiable Constitutional CVEs (`BD-CVE-01` through `BD-CVE-10`)**. Across **1,496 Z3 SMT proofs**, **3 independent TLA+ TLC model-checking runs**, and **16.78 million 10-year GPU adversarial simulations (`4.03 billion` state transitions in `90.26 ms`)**, we prove:

1. **Historical Baseline (`ERA_2014`, 15th + 16th Amendments):** `9 / 10` CVEs exploitable; **3-step legal authoritarian capture** proved by both Z3 BMC and TLA+ TLC; `41.16%` 10-year democratic survival rate under adversarial stress.
2. **Post-Supreme Court Restorations (`ERA_2025`):** Restoring the Supreme Judicial Council (`Art. 96`, Oct 2024) and reviving the Caretaker system (`Nov 20, 2025`) closed `BD-CVE-05`, `BD-CVE-06`, and `BD-CVE-09`, raising survival to `65.56%`, yet a **5-step legal capture chain** remains reachable via `Art. 58C(6)` fallback + `Art. 141A` reset + `Art. 70`.
3. **July National Charter — Consensus (`ERA_2026_JC`):** Eliminates full 3-pillar legal capture (`UNSAT` in K=6 BMC; `100.0%` survival against full capture), **but leaves 5 individual CVEs open**: `BD-CVE-01` (Art. 70 confidence carve-out), `BD-CVE-03` (Art. 48(3) BFT=0), `BD-CVE-04` (Art. 141A emergency reset), `BD-CVE-07` (150-day Ordinance window), and `BD-CVE-10` (Party-Chief Proxy PM bypass).
4. **July National Charter — Party Dissent Variant (`ERA_2026_DISSENT`):** Adopting the two major dissent notes (parliamentary-majority Caretaker fallback + seat-proportional Upper House) **re-introduces full 5-step legal authoritarian capture** (`SAT` in Z3 & `VIOLATED` in TLC), dropping 10-year survival from **`100.00%` to `45.44%`**.
5. **StateMachineBD Hardened Patchset (`ERA_2026_HARDENED`):** Applying 7 orthogonal structural fixes yields **`0 / 10` CVEs (`UNSAT`)**, **`0` TLC errors across 146 reachable states**, and **`100.00%` simulated democratic survival with `0%` trigger rate across every CVE**.

---

## 2. Detailed Vulnerability Findings

### `BD-CVE-01` [CRITICAL · CVSS 9.8] — Article 70 Unimpeachable Prime Minister Deadlock
- **Articles:** `Art. 70(b)`, `Art. 55(3)`, `Art. 57(2)`
- **Mechanism:** Under `Art. 70(b)`, any MP voting against their nominating party vacates their seat. Z3 proves that even when `>150/300` MPs privately oppose the PM, a binding party whip collapses formal no-confidence votes to the opposition minority alone (`SAT`).
- **2026 July Charter Impact:** **STILL EXPLOITABLE.** While the Constitution Reform Commission recommended narrowing Art. 70 to *Money Bills only*, the July Charter added *votes of confidence* back into the exclusion list — preserving the deadlock verbatim.
- **Formal Fix:** Restrict `Art. 70(b)` strictly to Money Bills (CRC original proposal) → Z3 proves `UNSAT`.

### `BD-CVE-02` [CRITICAL · CVSS 9.6] — 2006 "1/11" Caretaker Neutrality Fall-Through
- **Articles:** `Art. 48(1)`, `Art. 58B–58E` (13th Amend), `Art. 123(3)`
- **Mechanism:** Given only the literal `Art. 58C(3)–(6)` succession ladder, Z3 independently synthesized the exact October 2006 constitutional failure: when retired CJs/Appellate judges decline or consensus fails, `Art. 58C(6)` lawfully vests Chief Adviser powers in the Parliament-elected partisan President.
- **Formal Fix:** Ranked-choice / judicial-panel non-partisan selection with no executive fallback → `UNSAT`.

### `BD-CVE-03` [CRITICAL · CVSS 9.5] — Zero Byzantine Fault Tolerance (`f = 0`) via Article 48(3)
- **Articles:** `Art. 48(3)` & Proviso, `Art. 55(2)`, `Art. 72(1)`, `Art. 93`, `Art. 95`, `Art. 141A`
- **Mechanism:** Z3 Optimization proves `min_coalition_size = 1`: compromising the single Prime Minister actor grants deterministic write-access over 4–5 of 5 core state powers, while the `Art. 48(3)` Proviso bars courts from inquiring into PM advice.
- **Formal Fix:** Scope `Art. 48(3)` to require independent presidential/constitutional-council concurrence on dissolution, ordinances, emergency, and appointments → raises BFT to `f >= 1` (`UNSAT`).

### `BD-CVE-04` [CRITICAL · CVSS 9.4] — Article 141A Infinite Emergency Clock-Reset Loop
- **Articles:** `Art. 141A(1)`, `Art. 141A(2)(a)`, `Art. 141A(2)(c)` Proviso, `Art. 141B`, `Art. 141C`
- **Mechanism:**
  - *Pre-2011 Text:* Dissolving Parliament on Day 119 extended a single unapproved Emergency to **`269 days`** (`119 + 90d election + 30d summon + 30d post-meeting`).
  - *Post-2011 Text:* Footnote 89 capped one proclamation at 120 days, **but omitted any re-proclamation cooldown** (unlike `Art. 93(1)(iii)`). Revoking on Day 119 (`141A(2)(a)`) and issuing a new Proclamation on Day 120 (`141A(1)`) sustains rights suspension (`141C`) indefinitely (`357 days` in 3 cycles; unbounded as $k \to \infty$) with `0` parliamentary votes.
- **Formal Fix:** Hard 30-day unapproved limit + mandatory 180-day cooldown + non-suspendable `Art. 102` habeas corpus → `UNSAT`.

### `BD-CVE-05` [HIGH · CVSS 8.8] — Article 7B ↔ Article 142 Mutual Non-Obstante Paradox
- **Articles:** `Art. 7B`, `Art. 142`
- **Mechanism:** `Art. 7B` opens *"Notwithstanding anything contained in article 142..."* while `Art. 142` opens *"Notwithstanding anything contained in this Constitution..."* — a direct syntactic contradiction creating a Gödelian self-locking state that Parliament cannot lawfully exit without out-of-band judicial strike-down (as occurred on Dec 17, 2024).

### `BD-CVE-06` [CRITICAL · CVSS 9.3] — 2-Hop Transitive Judiciary Capture (`Art. 70` + 16th Amend)
- **Articles:** `Art. 70`, `Art. 95(1)`, `Art. 96(2)`, `Art. 102`
- **Mechanism:** Combining 2/3 seats + `Art. 70` whip + parliamentary judge removal (`16th Amend`) + `Art. 95`/`48(3)` replacement creates a legal 2-hop capture of the Supreme Court. **PATCHED (`UNSAT`)** by the October 2024 Appellate Division judgment restoring the Supreme Judicial Council and the July Charter's Judicial Appointments Commission.

### `BD-CVE-07` [HIGH · CVSS 8.5] — 150-Day Executive Rule-by-Decree Ordinance Window
- **Articles:** `Art. 93(1)–(2)`, `Art. 72(1)–(2)`, `Art. 123(3)(b)`, `Art. 48(3)`
- **Mechanism:** Z3 Optimize proves exact legal maximums of unratified executive legislation: **90 days** during prorogation (`60d` gap + `30d` laying) and **150 days** during dissolution (`90d` election + `30d` summon + `30d` laying).

### `BD-CVE-08` [CRITICAL · CVSS 9.1] — July Charter Dissent: Caretaker Committee Stall Backdoor
- **Source:** July National Charter 2025 Dissent Variant
- **Mechanism:** Routing a deadlocked 5-member Parliamentary Selection Committee back to the sitting parliamentary majority makes **deliberately sabotaging consensus** a strictly dominant strategy for the ruling bloc (`SAT` in Z3; `87%` trigger rate in RTX 4060 Ti simulations).

### `BD-CVE-09` [HIGH · CVSS 8.6] — Minority-Vote Unilateral Amendment & Seat-PR Illusion
- **Articles:** `Art. 65`, `Art. 142` + Upper House Proposal
- **Mechanism:** Under FPTP, `42%` popular vote can capture `>= 200/300` Lower House seats. A **seat-proportional** Upper House (Dissent variant) replicates the same supermajority (`67+/100`), offering `0` extra protection. A **popular-vote PR** Upper House (`42/100 < 51`) mathematically blocks unilateral minority-vote constitutional rewrites (`UNSAT`).

### `BD-CVE-10` [HIGH · CVSS 8.2] — Party-Chief Proxy PM Term-Limit Bypass
- **Articles:** `Art. 56`, `Art. 57`, `Art. 70` + July Charter 10-Year PM Cap
- **Mechanism:** Even when a leader exits the PM office at Year 10 and respects `PM != Party Chief`, retaining Party Chief alongside `Art. 70`'s confidence-vote whip allows indefinite de-facto control via a proxy PM (`SAT`; `83%` trigger rate in GPU fuzzing). Patched only when `Art. 70` confidence coercion is removed (`UNSAT`).

---

## 3. Full-Constitution Structural & Lean 4.36.0 Kernel Receipts

- **100% Base-Article Coverage Proved in Lean 4:** `StateMachineBD.GraphTheorems.all_153_base_articles_present` proves $\forall k \in [1, 153],\; \exists a \in \texttt{allArticles},\; a.\texttt{baseNum} = k$ (`167` total enacted Articles, `7` Schedules, `17` Amendments, `19,483` words, `0` dangling internal references).
- **7 Mutual Non-Obstante Override Collisions Verified:** Blanket override clauses `['47', '47A', '125', '142']` collide pairwise and with explicit override `Art. 7B ↔ Art. 142` (`art7B_art142_mutual_override_collision`, `art125_art142_mutual_override_collision`).
- **Unbounded Safety Proved by Induction:** Unlike bounded model checking ($k \le 6$), `StateMachineBD.Theorems.era2026_hardened_unbounded_safety` proves across **all finite trace lengths $n \in \mathbb{N}$** that `AuthoritarianCapture` is mathematically unreachable under `era2026Hardened` (standard axiom `[propext]` only; `0 sorry`, `0 native_decide`).
- **Article 153(3) Bilingual Statutory Authority Audit:** Under `Art. 153(3)`, the Bengali text legally prevails in any conflict with English — yet official `bdlaws.minlaw.gov.bd` Act 957 is still served in legacy non-Unicode Bijoy font encoding (`0` Unicode `U+0980–U+09FF` characters in raw HTML), obstructing automated statutory verification.

## 4. Hardware Verification Receipts (`RTX 4060 Ti`, `sm_89`)

```text
Compiler: nvcc V13.1.115 (-O3 -arch=sm_89 -use_fast_math -std=c++17 --ptxas-options=-v)
ptxas:    33 registers/thread | 0 bytes stack frame | 0 bytes spill stores | 0 bytes spill loads | 0 barriers
GPU:      NVIDIA GeForce RTX 4060 Ti (Compute Cap 8.9 | 34 SMs | 32.0 MB L2 Cache | 8188 MiB VRAM)
State:    alignas(64) RepublicState = 64 bytes (100% register-resident)
Run:      2,097,152 timelines/era x 8 eras x 240 epochs = 16.78M timelines (4.03 BILLION state transitions)
Time:     90.26 ms  -->  185.87 MILLION timelines/sec  |  44.61 BILLION state-steps/sec
```
