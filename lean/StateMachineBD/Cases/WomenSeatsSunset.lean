import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
import StateMachineBD.Kernel.Temporal
/-!
# Case 5: The 10-Year Sunset Extended to 72 Years (`WomenSeatsSunset.lean`)

Article 65(3) of the 1972 Constitution reserved **15 seats** for women for a
temporary sunset of **ten years from commencement (1972–1982)**. Across five
subsequent constitutional amendments (5th, 10th, 14th, 15th, 17th), it expanded
to **50 seats** running until **2044 (72 years after commencement)** — and left
spent transitional clause `Art. 65(3A)` (for the 2011 Parliament) still printed
verbatim in 2026!

Every single date interval below is proved for **ALL calendar days `d ≥ 19721216`**
via `Provision.follows_sound`.
-/

namespace StateMachineBD.V2.Cases.WomenSeatsSunset

quote_bd current_25_years : a65 on courtInForce at 20261216 says "twenty five years"
quote_bd spent_clause_3A : a65 on courtInForce at 20261216 says "(3A) For the remaining period of the Parliament in existence at the time of the commencement of the Constitution (Fifteenth Amendment) Act, 2011"

/-- 1972–1979: **15 reserved seats** for 10 years (`[19721216, 19790406)`). -/
theorem fifteen_seats_1972_1979 {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"fifteen seats" = lit [19721216, 19790406] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"fifteen seats" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- 1979–2004: **30 reserved seats** across 5th and 10th Amendments (`[19790406, 20040517)`). -/
theorem thirty_seats_1979_2004 {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"thirty seats" = lit [19790406, 20040517] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"thirty seats" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- 2004–2011: **45 reserved seats** under 14th Amendment (`[20040517, 20110703)`). -/
theorem forty_five_seats_2004_2011 {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"forty-five seats" = lit [20040517, 20110703] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"forty-five seats" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- 2011–Present: **50 reserved seats** under 15th & 17th Amendments (`[20110703, ∞)`). -/
theorem fifty_seats_2011_onwards {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"fifty seats" = lit [20110703] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"fifty seats" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- 2018–Present: 17th Amendment extended the sunset to **25 years** from the 11th Parliament (`2019 + 25 = 2044`). -/
theorem twenty_five_years_2018_onwards {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"twenty five years" = lit [20180729] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"twenty five years" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- Spent transitional clause `Art. 65(3A)` (written solely for the 2009–2014 9th Parliament)
    has remained printed in the Constitution for EVERY day since 3 July 2011! -/
theorem spent_3A_persists_every_day {d : Nat} (h : 19721216 ≤ d) :
    a65.speaksOn .courtInForce d bd!"(3A) For the remaining period" = lit [20110703] d :=
  Provision.follows_sound
    (P := fun o => match o with | some t => t.contains bd!"(3A) For the remaining period" | none => false)
    (by decide) (by decide +kernel) (by decide +kernel) h

/-- Exact duration arithmetic: original 10-year sunset (`1972 + 10 = 1982`) vs current
    17th Amendment expiry (`2019 + 25 = 2044`): **72 years total (`7.2×` original sunset)**! -/
theorem sunset_span_72_years : 2044 - 1972 = 72 ∧ 2044 - 1982 = 62 := by decide

end StateMachineBD.V2.Cases.WomenSeatsSunset
