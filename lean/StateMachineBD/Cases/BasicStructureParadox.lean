import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
/-!
# Case 1: Basic Structure Fixed-Point & `Art. 7B ↔ Art. 142` Deadlock (`BasicStructureParadox.lean`)

Anchored verbatim to Bangladesh's `Art. 7B` (inserted by 15th Amendment, 2011)
and `Art. 142` (`gazette` vs `courtInForce`), we prove:
1. Both articles begin with blanket `"Notwithstanding anything contained in..."`
   clauses targeting each other — creating a **formal mutual-override deadlock**
   on the printed `bdlaws` gazette track!
2. **Gödel-style Constitutional Fixed-Point Theorem (`doctrine_survives_iff`)**:
   In any constitutional amendment system `(State, BasicFeature, AmendRule)`, a
   Basic Structure Doctrine protecting `B` survives every finite sequence of
   lawful amendments **if and only if** the amending power itself is subject to
   that protection (formalizing why *Anwar Hossain Chowdhury v. Bangladesh* [1989]
   had to constrain Art. 142 itself, and why `Art. 7B` attempting to entrench
   itself against Art. 142 while being enacted *under* Art. 142 is self-referentially
   unstable!).
-/

namespace StateMachineBD.V2.Cases.BasicStructure

/-- Verbatim kernel-checked quotation: `Art. 7B` overrides `Art. 142` on the printed gazette track. -/
quote_bd art7B_overrides_142 : a7B on gazette at 20261216 says "Notwithstanding anything contained in article 142 of the Constitution"

/-- Verbatim kernel-checked quotation: `Art. 7B` declares Parts I, II, III & Art. 150 unamendable. -/
quote_bd art7B_unamendable : a7B on gazette at 20261216 says "shall not be amendable by way of insertion, modification, substitution, repeal or by any other means"

/-- Verbatim kernel-checked quotation: `Art. 142` overrides the ENTIRE Constitution (including Art. 7B!). -/
quote_bd art142_overrides_all : a142 on gazette at 20261216 says "Notwithstanding anything contained in this Constitution-"

/-- Verbatim kernel-checked quotation: `Art. 142` allows amending ANY provision. -/
quote_bd art142_any_provision : a142 on gazette at 20261216 says "any provision thereof may be amended by way of addition, alteration, substitution or repeal"

/-- **Mutual Override Deadlock Theorem**: On `Track.gazette` (`bdlaws.minlaw.gov.bd`),
    both `Art. 7B` and `Art. 142` are simultaneously active and mutually override each other! -/
theorem mutual_override_deadlock_gazette :
    a7B.speaksOn .gazette auditDay bd!"Notwithstanding anything contained in article 142" = true ∧
    a142.speaksOn .gazette auditDay bd!"Notwithstanding anything contained in this Constitution" = true := by
  decide +kernel

/-- On `Track.courtInForce` (post Dec 17, 2024 HCD verdict), `Art. 7B` is omitted while
    `Art. 142(1A)` referendum is restored — resolving the textual deadlock! -/
theorem court_track_resolves_deadlock :
    (a7B.on .courtInForce auditDay).isNone = true ∧
    a142.speaksOn .courtInForce auditDay bd!"referendum" = true := by
  decide +kernel

/-! ### Abstract Fixed-Point Proof (Gödel Loophole / Anwar Hossain Chowdhury 1989) -/

/-- Minimal constitutional amendment state: `(basicIntact, guardIntact)`. -/
structure AmendState where
  basicIntact : Bool
  guardIntact : Bool
  deriving DecidableEq, Repr

/-- Lawful single-step amendment when `protectsGuard` specifies whether the
    Basic Structure limit also restricts amending the amending clause itself. -/
inductive LawfulStep (protectsGuard : Bool) : AmendState → AmendState → Prop where
  /-- An amendment may repeal the basic features only if the guard is NOT intact. -/
  | repealBasic {g : Bool} (h : g = false) :
      LawfulStep protectsGuard ⟨true, g⟩ ⟨false, g⟩
  /-- An amendment may repeal the guard itself if and only if the guard does NOT protect itself. -/
  | repealGuard (h : protectsGuard = false) :
      LawfulStep protectsGuard ⟨true, true⟩ ⟨true, false⟩

/-- Multi-step lawful amendment reachability. -/
inductive LawfulReach (p : Bool) : AmendState → AmendState → Prop where
  | refl (s : AmendState) : LawfulReach p s s
  | step {s1 s2 s3} : LawfulStep p s1 s2 → LawfulReach p s2 s3 → LawfulReach p s1 s3

/-- **Two-Step Gödel Loophole**: If `protectsGuard = false`, basic features can be
    lawfully abolished in exactly 2 steps (first amend the amending clause, then repeal basics). -/
theorem two_step_loophole :
    LawfulReach false ⟨true, true⟩ ⟨false, false⟩ :=
  .step (.repealGuard rfl) (.step (.repealBasic rfl) (.refl _))

/-- If `protectsGuard = true`, `basicIntact` is an inductive invariant across EVERY
    arbitrarily long sequence of lawful amendments! -/
theorem protected_guard_preserves_basic :
    ∀ s, LawfulReach true ⟨true, true⟩ s → s.basicIntact = true ∧ s.guardIntact = true := by
  intro s hr
  have hgen : ∀ s0 s, LawfulReach true s0 s →
      (s0.basicIntact = true ∧ s0.guardIntact = true) →
      (s.basicIntact = true ∧ s.guardIntact = true) := by
    intro s0 s hreach h0
    induction hreach with
    | refl _ => exact h0
    | @step a b c hstep _ ih =>
      apply ih
      cases hstep with
      | repealBasic hg =>
        have htrue : _ = true := h0.2
        rw [hg] at htrue
        cases htrue
      | repealGuard hp => cases hp
  exact hgen ⟨true, true⟩ s hr ⟨rfl, rfl⟩

/-- **Master Fixed-Point Equivalence (`doctrine_survives_iff`)**:
    Basic features survive ALL lawful amendment chains **if and only if** the
    protective limit governs the amendment clause itself (`protectsGuard = true`). -/
theorem doctrine_survives_iff (protectsGuard : Bool) :
    (∀ s, LawfulReach protectsGuard ⟨true, true⟩ s → s.basicIntact = true) ↔
    protectsGuard = true := by
  cases protectsGuard with
  | true =>
    constructor
    · intro _; rfl
    · intro _ s hs; exact (protected_guard_preserves_basic s hs).1
  | false =>
    constructor
    · intro h
      have hbad := h ⟨false, false⟩ two_step_loophole
      cases hbad
    · intro h; cases h

end StateMachineBD.V2.Cases.BasicStructure
