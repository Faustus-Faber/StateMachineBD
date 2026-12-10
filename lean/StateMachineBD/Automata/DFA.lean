/-!
# StateMachineBD v2.1 — Formal Automata Theory & Product-DFA Kernel (`Automata/DFA.lean`)

Pure Lean 4.36 (zero Mathlib, zero `sorry`, zero `native_decide`) formalization
of Deterministic Finite Automata (DFAs), Synchronous Product Automata, Deontic
Norm Automata, Constructive Shortest-Witness Synthesis, and **Universal
Language-Emptiness Verification** ($\mathcal{L}(M) = \emptyset \iff \forall w \in \Sigma^*, M(w) = \text{false}$).

Used by `Automata/ConflictProduct.lean` and `Lang/ConflictCheck.lean` (`#conflicts`)
to mathematically detect intra-constitutional contradictions as non-empty Product DFA
languages and prove complete conflict elimination after constitutional reform!
-/

namespace StateMachineBD.V2.Automata

/-- Formal Deterministic Finite Automaton $M = (Q, \Sigma, \delta, q_0, F)$. -/
structure DFA (Q Sym : Type) where
  start  : Q
  step   : Q → Sym → Q
  accept : Q → Bool

namespace DFA

/-- Extended transition function $\hat{\delta}(q, w)$. -/
def run {Q Sym : Type} (m : DFA Q Sym) (q : Q) : List Sym → Q
  | [] => q
  | a :: rest => m.run (m.step q a) rest

/-- Language membership: does $M$ accept finite event word $w \in \Sigma^*$? -/
def accepts {Q Sym : Type} (m : DFA Q Sym) (w : List Sym) : Bool :=
  m.accept (m.run m.start w)

/-- Synchronous Product Automaton $M_1 \times_{\text{comb}} M_2$. -/
def product {Q1 Q2 Sym : Type} (m1 : DFA Q1 Sym) (m2 : DFA Q2 Sym) (comb : Bool → Bool → Bool) :
    DFA (Q1 × Q2) Sym where
  start  := (m1.start, m2.start)
  step   := fun (q1, q2) a => (m1.step q1 a, m2.step q2 a)
  accept := fun (q1, q2) => comb (m1.accept q1) (m2.accept q2)

/-- Product Run Decomposition Theorem: $\hat{\delta}_{1\times 2}((q_1,q_2), w) = (\hat{\delta}_1(q_1, w), \hat{\delta}_2(q_2, w))$. -/
theorem product_run {Q1 Q2 Sym : Type} (m1 : DFA Q1 Sym) (m2 : DFA Q2 Sym)
    (comb : Bool → Bool → Bool) (q1 : Q1) (q2 : Q2) (w : List Sym) :
    (m1.product m2 comb).run (q1, q2) w = (m1.run q1 w, m2.run q2 w) := by
  induction w generalizing q1 q2 with
  | nil => rfl
  | cons a rest ih => exact ih (m1.step q1 a) (m2.step q2 a)

/-- **Product Automaton Correctness Theorem**:
    For EVERY finite word $w \in \Sigma^*$, $(M_1 \times M_2)$ accepts $w$ iff
    `comb (m1.accepts w) (m2.accepts w)`. -/
theorem product_accepts {Q1 Q2 Sym : Type} (m1 : DFA Q1 Sym) (m2 : DFA Q2 Sym)
    (comb : Bool → Bool → Bool) (w : List Sym) :
    (m1.product m2 comb).accepts w = comb (m1.accepts w) (m2.accepts w) := by
  unfold accepts
  rw [product_run]
  rfl

/-- **Closed-Invariant Universal Language-Emptiness Theorem**:
    If an invariant `inv : Q → Bool` holds at `m.start`, is closed under EVERY
    transition `m.step`, and excludes every accepting state, then **$\mathcal{L}(M) = \emptyset$**
    — NO event word $w \in \Sigma^*$ of ANY length can EVER be accepted! -/
theorem language_empty_of_invariant {Q Sym : Type} (m : DFA Q Sym) (inv : Q → Bool)
    (hStart : inv m.start = true)
    (hClosed : ∀ q a, inv q = true → inv (m.step q a) = true)
    (hSafe : ∀ q, inv q = true → m.accept q = false) :
    ∀ w : List Sym, m.accepts w = false := by
  have hRun : ∀ w q, inv q = true → inv (m.run q w) = true := by
    intro w
    induction w with
    | nil => intro q hq; exact hq
    | cons a rest ih => intro q hq; exact ih (m.step q a) (hClosed q a hq)
  intro w
  exact hSafe (m.run m.start w) (hRun w m.start hStart)

/-! ### Decidable Finite Reachability & Emptiness Certification -/

/-- Expand a frontier set by one step across the finite alphabet `alpha`, deduplicating via `DecidableEq`. -/
def expandOnce {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) (visited : List Q) : List Q :=
  let nexts := visited.flatMap fun q => alpha.map fun a => m.step q a
  nexts.foldl (fun acc q => if acc.contains q then acc else q :: acc) visited

/-- Iterate reachability expansion `fuel` times (exact fixpoint once `fuel ≥ |Q|`). -/
def reachLoop {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) : Nat → List Q → List Q
  | 0, visited => visited
  | k + 1, visited =>
    let nxt := expandOnce m alpha visited
    if nxt.length == visited.length then visited
    else reachLoop m alpha k nxt

/-- Exact decidable emptiness check on a closed reachable state list `R`:
    checks (1) `start ∈ R`, (2) `R` is closed under all transitions in `alpha`,
    and (3) NO state in `R` is accepting! -/
def verifyClosedSafe {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) (R : List Q) : Bool :=
  R.contains m.start &&
  R.all (fun q => alpha.all fun a => R.contains (m.step q a)) &&
  R.all (fun q => !m.accept q)

/-- Run finite reachability from `m.start` and certify closed emptiness! -/
def isEmpty {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) (fuel : Nat) : Bool :=
  let R := reachLoop m alpha fuel [m.start]
  verifyClosedSafe m alpha R

/-- **Kernel-Decidable Language Emptiness Soundness Theorem (`isEmpty_sound`)**:
    Whenever `m.isEmpty alpha fuel = true` (discharged in Lean by `by decide +kernel`)
    and `alpha` covers all events `Sym`, **$\mathcal{L}(M) = \emptyset$** holds universally
    for EVERY finite event trace $w \in \Sigma^*$ of arbitrary length! -/
theorem isEmpty_sound {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) (fuel : Nat)
    (hAlpha : ∀ a : Sym, a ∈ alpha)
    (hEmpty : m.isEmpty alpha fuel = true) :
    ∀ w : List Sym, m.accepts w = false := by
  unfold isEmpty verifyClosedSafe at hEmpty
  simp only [Bool.and_eq_true] at hEmpty
  obtain ⟨⟨hStart, hClosed⟩, hSafe⟩ := hEmpty
  apply language_empty_of_invariant m (fun q => (reachLoop m alpha fuel [m.start]).contains q) hStart
  · intro q a hq
    have hmem : q ∈ reachLoop m alpha fuel [m.start] := List.contains_iff_mem.mp hq
    have hall1 := List.all_eq_true.mp hClosed q hmem
    exact List.all_eq_true.mp hall1 a (hAlpha a)
  · intro q hq
    have hmem : q ∈ reachLoop m alpha fuel [m.start] := List.contains_iff_mem.mp hq
    have hnot := List.all_eq_true.mp hSafe q hmem
    cases ha : m.accept q with
    | false => rfl
    | true => simp [ha] at hnot

/-! ### Constructive Shortest-Witness Synthesizer (BFS) -/

/-- Breadth-first search returning the shortest witness trace `w` accepted by `m` up to `depth`. -/
def bfsLoop {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) :
    Nat → List (Q × List Sym) → List Q → Option (List Sym)
  | 0, _, _ => none
  | _, [], _ => none
  | k + 1, frontier, visited =>
    match frontier.find? (fun p => m.accept p.1) with
    | some (_, w) => some w
    | none =>
      let (nextFront, nextVis) := frontier.foldl (fun (acc : List (Q × List Sym) × List Q) (item : Q × List Sym) =>
        alpha.foldl (fun (st : List (Q × List Sym) × List Q) a =>
          let q' := m.step item.1 a
          if st.2.contains q' then st
          else (st.1 ++ [(q', item.2 ++ [a])], q' :: st.2)
        ) acc
      ) ([], visited)
      bfsLoop m alpha k nextFront nextVis

def findWitness {Q Sym : Type} [DecidableEq Q] (m : DFA Q Sym) (alpha : List Sym) (maxDepth : Nat) :
    Option (List Sym) :=
  bfsLoop m alpha (maxDepth + 1) [(m.start, [])] [m.start]

end DFA

/-! ### Deontic Norm Automaton & Constitutional Conflict Product -/

/-- Normative status emitted by a constitutional article on a state. -/
inductive Deontic where
  | silent
  | obligatory
  | permitted
  | forbidden
  deriving DecidableEq, Repr, Inhabited

/-- Legal precedence tier of an emitted norm. -/
inductive Tier where
  | nonJusticiable -- Part II Fundamental Principles of State Policy (Art. 8(2))
  | normal         -- Standard constitutional provision
  | overrideTarget -- Specific non-obstante (e.g., Art. 7B "Notwithstanding Art. 142")
  | overrideAll    -- Blanket non-obstante (e.g., Art. 142 / 47(2) / 47A(2))
  deriving DecidableEq, Repr, Inhabited

/-- Output verdict of a Constitutional Deontic DFA at state `q`. -/
structure NormSignal where
  deontic : Deontic
  tier    : Tier
  deriving DecidableEq, Repr, Inhabited

/-- A constitutional article modeled as a Moore-style Deontic Finite Automaton. -/
structure DeonticDFA (Q Sym : Type) where
  start  : Q
  step   : Q → Sym → Q
  output : Q → NormSignal

/-- Formal taxonomy of intra-constitutional conflicts detected by a Product DFA. -/
inductive ConflictKind where
  | none
  | symmetricOverrideDeadlock
  | deonticContradiction
  | ideologicalNormTension
  | rightToLifeCollision
  | accountabilityDeadlock
  | nonObstanteErasure
  deriving DecidableEq, Repr, Inhabited

/-- Legal-validity tier distinguishing plain-text normative collisions from
    structural constitutional design tensions and intentional carve-outs. -/
inductive LegalCategory where
  | directTextualCollision    -- Tier I: Plain-text deontic or non-obstante collision (DFA-01, 02, 03)
  | nonJusticiableTension     -- Tier II: Ideological tension muted by Art. 8(2) non-justiciability (DFA-04)
  | institutionalIncentiveLock -- Tier II: Institutional accountability incentive lock, not strict logical impossibility (DFA-05)
  | deliberateLexSpecialis    -- Tier II: Intentional 1st Amendment (1973) carve-out for war-crimes/genocide tribunals (DFA-06)
  deriving DecidableEq, Repr, Inhabited

def LegalCategory.isDirectCollision : LegalCategory → Bool
  | .directTextualCollision => true
  | _ => false

def LegalCategory.label : LegalCategory → String
  | .directTextualCollision     => "Tier I: Direct Collision"
  | .nonJusticiableTension      => "Tier II: Non-Justiciable Tension (Art. 8(2))"
  | .institutionalIncentiveLock => "Tier II: Institutional Incentive Lock"
  | .deliberateLexSpecialis     => "Tier II: Deliberate Lex Specialis (1973)"

/-- Core Normative Conflict Detector between two simultaneously active constitutional norms! -/
def signalsConflict (a b : NormSignal) : Bool :=
  let opposed :=
    (a.deontic == .forbidden && (b.deontic == .obligatory || b.deontic == .permitted)) ||
    (b.deontic == .forbidden && (a.deontic == .obligatory || a.deontic == .permitted))
  let bothOverride :=
    (a.tier == .overrideAll || a.tier == .overrideTarget) &&
    (b.tier == .overrideAll || b.tier == .overrideTarget)
  opposed || (bothOverride && a.deontic != .silent && b.deontic != .silent)

/-- Build the **Synchronous Conflict Product DFA** $M_{A \times B}^{\text{conflict}}$ from
    two Constitutional Deontic DFAs! Accepts a legal event trace $w \in \Sigma^*$ iff
    both articles land simultaneously in conflicting deontic/override states. -/
def DeonticDFA.conflictProduct {Q1 Q2 Sym : Type}
    (m1 : DeonticDFA Q1 Sym) (m2 : DeonticDFA Q2 Sym) : DFA (Q1 × Q2) Sym where
  start  := (m1.start, m2.start)
  step   := fun (q1, q2) a => (m1.step q1 a, m2.step q2 a)
  accept := fun (q1, q2) => signalsConflict (m1.output q1) (m2.output q2)

end StateMachineBD.V2.Automata
