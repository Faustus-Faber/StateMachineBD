import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
/-!
# Case 3: The One-Vote Act of Parliament & Unentitled-Voter Immunity (`OneVoteAct.lean`)

Anchored verbatim to `Art. 75` of the Constitution of Bangladesh:
* `Art. 75(1)(b)`: Decisions are made by **"the votes of the majority of the members
  present and voting"**, with the presiding officer holding a casting vote on ties.
* `Art. 75(2)`: Quorum is **sixty** members, AND **no proceeding is invalid** even
  if a person who was **not entitled to sit or vote** participated!

We prove:
1. A valid Act of Parliament can pass with **1 single Aye vote** out of 350 MPs
   (60 present meeting quorum, 59 abstaining, 1 Aye, 0 Nay).
2. A tie (`k = k`) is broken by the Speaker's single casting vote.
3. Under `Art. 75(2)`, even if `u` unentitled persons sat and voted in the division,
   the validity predicate remains `true` for ALL `u : Nat`!
-/

namespace StateMachineBD.V2.Cases.OneVoteAct

quote_bd present_and_voting : a75 on courtInForce at 20261216 says "majority of the votes of the members present and voting"
quote_bd quorum_sixty : a75 on courtInForce at 20261216 says "less than sixty"
quote_bd casting_vote : a75 on courtInForce at 20261216 says "casting vote"
quote_bd unentitled_voter : a75 on courtInForce at 20261216 says "not entitled to do so was present at, or voted or otherwise participated in"

structure Division where
  present    : Nat
  ayes       : Nat
  nays       : Nat
  speakerAye : Bool
  unentitled : Nat
  deriving Repr, DecidableEq

/-- Lawful passage under `Art. 75(1)(b)` and `Art. 75(2)`. -/
def passes (d : Division) : Bool :=
  decide (60 ≤ d.present) &&
  decide (d.ayes + d.nays ≤ d.present) &&
  (decide (d.nays < d.ayes) || (decide (d.ayes == d.nays) && d.speakerAye))

/-- **One-Vote Act Theorem**: In a 350-member Parliament, 60 MPs present (59 abstaining)
    and **1 single Aye vote** passes a binding Act of Parliament! -/
theorem one_vote_passes_act :
    passes ⟨60, 1, 0, false, 0⟩ = true := by decide

/-- Even with ZERO floor Ayes, a 0–0 tie with 60 MPs present plus the Speaker's
    casting vote satisfies the literal text of `Art. 75(1)(b)`! -/
theorem speaker_casting_vote_breaks_zero_tie :
    passes ⟨60, 0, 0, true, 0⟩ = true := by decide

/-- **Unentitled-Voter Immunity (`Art. 75(2)`)**: For ANY number `u : Nat` of
    unentitled persons sitting or voting, `passes` is invariant! -/
theorem art75_2_unentitled_voter_invariant (p a n : Nat) (sp : Bool) (u : Nat) :
    passes ⟨p, a, n, sp, u⟩ = passes ⟨p, a, n, sp, 0⟩ := by
  rfl

/-- For any `a ∈ [1, 60]` with 60 MPs present and 0 Nays, the Bill passes under Art. 75! -/
theorem any_nonzero_ayes_passes (a : Nat) (h1 : 1 ≤ a) (h2 : a ≤ 60) :
    passes ⟨60, a, 0, false, 0⟩ = true := by
  unfold passes
  have hgt : 0 < a := by omega
  simp [h2, hgt]

end StateMachineBD.V2.Cases.OneVoteAct
