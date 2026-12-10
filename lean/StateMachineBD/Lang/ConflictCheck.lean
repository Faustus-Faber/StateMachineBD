import StateMachineBD.Lang.CveCheck
import StateMachineBD.Automata.ConflictProduct
/-!
# StateMachineBD v2.1 — Kernel-Certified Product-DFA `#conflicts <BillName>` Command

Compiles any proposed constitutional `bill` straight into all **6 Product DFAs**
(`Art. 7B × 142`, `Art. 7A(3) × 32/35`, `Art. 141C × 32/35`, `Art. 2A × 12(b)`,
`Art. 55(3) × 70(b)`, `Art. 47A × 102`) inside Lean 4's trusted kernel (`Kernel.whnf`),
deciding for EVERY pair whether:
* **`CONFLICT (L ≠ ∅)`** — a reachable conflict state exists in the product DFA, OR
* **`SAFE     (L = ∅)`** — language emptiness proved across ALL finite event traces!
-/

open Lean Elab Command Meta Term
open StateMachineBD.V2.Automata
open StateMachineBD.V2.Automata.Conflicts

namespace StateMachineBD.V2

/-- Evaluate exact DFA language-emptiness (`isEmpty`) across all 6 Constitutional Product DFAs,
    explicitly separating Tier I Direct Collisions (DFA-01..03) from Tier II Structural Design
    Tensions & Deliberate Lex Specialis Carve-Outs (DFA-04..06). -/
def evalSixConflictDFAs (f : ConflictFlags) : List (String × String × LegalCategory × Bool) :=
  [ ("DFA-01", "Art. 7B x Art. 142 (Symmetric Override Deadlock)",
      .directTextualCollision, !(prod_7B_142 f).isEmpty allEvents 12),
    ("DFA-02", "Art. 7A(3) x Art. 32/35 (English 'Alleged' Contradiction; Resolved by Bangla Art. 153(3) & HCD 2024)",
      .directTextualCollision, !(prod_7A_35 f).isEmpty allEvents 12),
    ("DFA-03", "Art. 141C x Art. 32/35 (Right-to-Life Emergency Suspension)",
      .directTextualCollision, !(prod_141C_32 f).isEmpty allEvents 12),
    ("DFA-04", "Art. 2A x Art. 12(b) & Art. 8(2) (Non-Justiciable Ideological Tension)",
      .nonJusticiableTension, !(prod_2A_12 f).isEmpty allEvents 12),
    ("DFA-05", "Art. 55(3) x Art. 70(b) (Cabinet Responsibility vs Party-Whip Incentive Lock)",
      .institutionalIncentiveLock, !(prod_55_70 f).isEmpty allEvents 12),
    ("DFA-06", "Art. 47(3)/47A x Art. 102 (Deliberate 1973 Lex Specialis Carve-Out)",
      .deliberateLexSpecialis, !(prod_47A_102 f).isEmpty allEvents 12) ]

elab "#conflicts " b:ident : command => do
  let bs := billExt.getState (← getEnv)
  let some r := bs.find? (fun r => r.name == b.getId || r.name.isSuffixOf b.getId || b.getId.isSuffixOf r.name)
    | throwErrorAt b "no bill named {b.getId}"
  let trTerm ← match r.track with
    | .gazette => `(Track.gazette)
    | .courtInForce => `(Track.courtInForce)
  let dayLit := Syntax.mkNumLit (toString r.day)

  let env ← getEnv
  let resolveArt (nm : Name) : Ident :=
    let cand := r.name ++ nm
    if env.contains cand then mkIdent cand else mkIdent (`StateMachineBD.V2 ++ nm)

  let i2A   := resolveArt `a2A
  let i7A   := resolveArt `a7A
  let i7B   := resolveArt `a7B
  let i12   := resolveArt `a12
  let i47A  := resolveArt `a47A
  let i70   := resolveArt `a70
  let i141C := resolveArt `a141C
  let i142  := resolveArt `a142

  let specs : List (String × String × LegalCategory × Nat) :=
    [ ("DFA-01", "Art. 7B x Art. 142 (Symmetric Override Deadlock)", .directTextualCollision, 0),
      ("DFA-02", "Art. 7A(3) x Art. 32/35 (English 'Alleged' Contradiction)", .directTextualCollision, 1),
      ("DFA-03", "Art. 141C x Art. 32/35 (Right-to-Life Emergency Suspension)", .directTextualCollision, 2),
      ("DFA-04", "Art. 2A x Art. 12(b) & Art. 8(2) (Non-Justiciable Ideological Tension)", .nonJusticiableTension, 3),
      ("DFA-05", "Art. 55(3) x Art. 70(b) (Cabinet Responsibility vs Party-Whip Incentive Lock)", .institutionalIncentiveLock, 4),
      ("DFA-06", "Art. 47(3)/47A x Art. 102 (Deliberate 1973 Lex Specialis Carve-Out)", .deliberateLexSpecialis, 5) ]

  let mut lines : List MessageData := []
  let mut activeDirect : Nat := 0
  let mut activeStructural : Nat := 0
  for (cid, desc, cat, idx) in specs do
    let idxLit := Syntax.mkNumLit (toString idx)
    let stx ← `((((evalSixConflictDFAs (extractConflictFlags $trTerm $dayLit $i2A $i7A $i7B $i12 $i47A $i70 $i141C $i142)).getD $idxLit ("", "", LegalCategory.directTextualCollision, false)).2.2.2))
    let hasConflict ← liftTermElabM do
      let e ← elabTermEnsuringType stx (mkConst ``Bool)
      synthesizeSyntheticMVarsNoPostponing
      askKernelBool (← instantiateMVars e)
    if hasConflict then
      if cat.isDirectCollision then activeDirect := activeDirect + 1
      else activeStructural := activeStructural + 1
    let tag := if hasConflict then "✗ ACTIVE (L ≠ ∅)" else "✓ EMPTY  (L = ∅)"
    lines := lines ++ [m!"  {tag}  {cid} [{cat.label}]: {desc}"]

  let activeTotal := activeDirect + activeStructural
  logInfo (m!"[StateMachineBD #conflicts] {r.title}\nProduct-DFA Reachability Audit: {activeDirect}/3 Tier I Direct Collisions | {activeStructural}/3 Tier II Design Tensions & Carve-Outs | {6 - activeTotal}/6 PROVED EMPTY (∀ w, M(w) = false):\n"
    ++ MessageData.joinSep lines m!"\n")

end StateMachineBD.V2
