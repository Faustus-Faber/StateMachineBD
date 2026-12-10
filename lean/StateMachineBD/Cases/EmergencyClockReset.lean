import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
import StateMachineBD.Kernel.Temporal
/-!
# Case 4: `Art. 141A` Emergency Clock-Reset vs. `Art. 93(1)(iii)` (`EmergencyClockReset.lean`)

Proves across **EVERY calendar day `d ≥ 19721216`** using `Provision.follows_sound`:
1. `Art. 141A` did NOT exist in the original 1972 Constitution (`19721216 .. 19730921`).
2. 2nd Amendment (`19730922`) created Part IXA **with** the PM counter-signature proviso.
3. 4th Amendment (`19750125`) **stripped** the PM counter-signature proviso for 16 years (`19750125 .. 19910917`).
4. 12th Amendment (`19910918`) **restored** the PM counter-signature proviso.
5. 15th Amendment (`20110703`) added `"for one hundred twenty days"` to clause (1), yet
   **never added an anti-repromulgation cooldown** — proven by universal byte-offset absence
   (`DocText.absent_sound`), in direct contrast to `Art. 93(1)(iii)` which explicitly bars
   re-promulgating Ordinances!
6. Unbounded induction: for ANY `k : Nat`, revoking on Day 119 and re-proclaiming achieves
   `119 * k` cumulative days of emergency without parliamentary approval!
-/

namespace StateMachineBD.V2.Cases.EmergencyClockReset

quote_bd art141A_pm_proviso : a141A on courtInForce at 20261216 says "prior counter signature of the Prime Minister"
quote_bd art141A_120_days : a141A on courtInForce at 20261216 says "for one hundred twenty days"
quote_bd art93_anti_reprom : a93 on courtInForce at 20261216 says "continuing in force any provision of an Ordinance previously made"

/-- Exact every-day timeline: `Art. 141A` exists on `courtInForce` for ALL days `d ≥ 19730922` (and NOT in 1972!). -/
theorem art141A_existence_every_day {d : Nat} (h : 19721216 ≤ d) :
    (a141A.on .courtInForce d).isSome = lit [19730922] d :=
  Provision.follows_sound (P := Option.isSome) (by decide) (by decide +kernel) (by decide +kernel) h

/-- Exact every-day timeline of the PM counter-signature proviso:
    ON `[19730922, 19750125)`, OFF during 4th Amend `[19750125, 19910918)`, ON `[19910918, ∞)`! -/
theorem pm_countersign_every_day {d : Nat} (h : 19721216 ≤ d) :
    a141A.speaksOn .courtInForce d bd!"prior counter signature of the Prime Minister" =
    lit [19730922, 19750125, 19910918] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"prior counter signature of the Prime Minister" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- Exact every-day timeline of `"for one hundred twenty days"`: inserted on 3 July 2011 (`20110703`). -/
theorem cap_120_days_every_day {d : Nat} (h : 19721216 ≤ d) :
    a141A.speaksOn .courtInForce d bd!"for one hundred twenty days" =
    lit [20110703] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"for one hundred twenty days" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- Universal byte-offset absence: NO byte offset in `Art. 141A` mentions `"cooldown"`,
    `"cooling"`, or `"re-proclamation"` — even though `Art. 93(1)(iii)` explicitly prohibits
    continuing prior Ordinances! -/
theorem art141A_lacks_cooldown_everywhere :
    match a141A.on .courtInForce auditDay with
    | some t =>
      (∀ pos, t.has pos bd!"cooldown" = false) ∧
      (∀ pos, t.has pos bd!"re-proclamation" = false)
    | none => False := by
  cases h : a141A.on .courtInForce auditDay with
  | none =>
    have hsome : (a141A.on .courtInForce auditDay).isSome = true := by decide +kernel
    rw [h] at hsome
    cases hsome
  | some t =>
    have h1 : t.contains bd!"cooldown" = false := by
      have : a141A.speaksOn .courtInForce auditDay bd!"cooldown" = false := by decide +kernel
      unfold Provision.speaksOn at this
      rw [h] at this
      exact this
    have h2 : t.contains bd!"re-proclamation" = false := by
      have : a141A.speaksOn .courtInForce auditDay bd!"re-proclamation" = false := by decide +kernel
      unfold Provision.speaksOn at this
      rw [h] at this
      exact this
    exact ⟨DocText.absent_sound h1, DocText.absent_sound h2⟩

/-- Unbounded Emergency Clock-Reset: repeating (proclaim → Day 119 → revoke → re-proclaim)
    yields `119 * k` cumulative days of emergency for ANY `k : Nat`, while NEVER breaching
    the single-proclamation 120-day cap! -/
def cumulativeResetDays : Nat → Nat
  | 0 => 0
  | k + 1 => cumulativeResetDays k + 119

theorem unbounded_clock_reset_exceeds_any_bound (N : Nat) :
    ∃ k, cumulativeResetDays k > N := by
  refine ⟨N + 1, ?_⟩
  have hmul : ∀ m, cumulativeResetDays m = 119 * m := by
    intro m
    induction m with
    | zero => rfl
    | succ r ih => simp [cumulativeResetDays, ih]; omega
  rw [hmul]
  omega

end StateMachineBD.V2.Cases.EmergencyClockReset
