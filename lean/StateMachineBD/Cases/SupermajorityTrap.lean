import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
/-!
# Case 2: The 233/350 Supermajority Trap (`SupermajorityTrap.lean`)

Anchored verbatim to `Art. 65(2)` (`three hundred members`), `Art. 65(3)`
(`fifty seats` allocated proportionally), and `Art. 142(a)(ii)` (`not less than
two thirds of the total number of members of Parliament`), we prove:

* Winning a **two-thirds supermajority of all directly elected seats (`200 / 300 = 66.67%`)**
  entitles a party to `floor(200 * 50 / 300) = 33` reserved women's seats, giving
  `200 + 33 = 233` total seats out of `350` (`66.57%`).
* Because `233 * 3 = 699 < 700 = 2 * 350`, a party that won **2/3 of the elected
  House STILL FAILS `Art. 142` by 1/3 of a seat!**
* We prove the **exact closed-form threshold theorem** over ALL `m ≤ 300`:
  a party reaches a constitutional supermajority **if and only if** it wins at
  least **201 directly elected seats** (`201 + 33 = 234`, `234 * 3 = 702 ≥ 700`).
-/

namespace StateMachineBD.V2.Cases.Supermajority

quote_bd general_300 : a65 on courtInForce at 20261216 says "three hundred members"
quote_bd women_50 : a65 on courtInForce at 20261216 says "fifty seats exclusively for women members"
quote_bd two_thirds_total : a142 on courtInForce at 20261216 says "not less than two thirds of the total number of members of Parliament"

/-- Total seats controlled by a party winning `m` out of 300 directly elected seats
    plus its largest-whole proportional share of the 50 reserved women's seats. -/
def totalSeats (m : Nat) : Nat := m + (m * 50) / 300

/-- Does `seats` meet `Art. 142`'s `≥ 2/3` of 350 total seats (`3 * seats ≥ 700`)? -/
def meetsArt142 (seats : Nat) : Bool := decide (3 * seats ≥ 2 * 350)

/-- Winning 200 of 300 elected seats is an exact 2/3 majority of elected seats (`200 * 3 = 600`)... -/
theorem elected_200_is_two_thirds : 3 * 200 ≥ 2 * 300 := by decide

/-- ...yet yields only 233 of 350 total seats, FAILING `Art. 142` by 1/3 of a seat (`699 < 700`)! -/
theorem two_hundred_elected_fails_art142 :
    totalSeats 200 = 233 ∧ meetsArt142 (totalSeats 200) = false := by decide

/-- Winning 201 of 300 elected seats yields 234 of 350 total seats (`702 ≥ 700`), PASSING `Art. 142`! -/
theorem two_hundred_one_passes_art142 :
    totalSeats 201 = 234 ∧ meetsArt142 (totalSeats 201) = true := by decide

/-- **Exact Closed-Form Supermajority Theorem** across ALL 301 possible general-election outcomes! -/
theorem exact_supermajority_threshold :
    (List.range 301).all (fun m => decide (meetsArt142 (totalSeats m) == decide (201 ≤ m))) = true := by
  decide +kernel

/-- Universal arithmetic formulation for EVERY `m ≤ 300`. -/
theorem supermajority_iff (m : Nat) (hm : m ≤ 300) :
    3 * totalSeats m ≥ 2 * 350 ↔ 201 ≤ m := by
  unfold totalSeats
  omega

/-- Even for ordinary legislation (`> 1/2` of 350 = 176), 151/300 elected seats gives
    `151 + 25 = 176` — exact majority threshold is `151` elected seats! -/
theorem ordinary_majority_iff (m : Nat) (hm : m ≤ 300) :
    2 * totalSeats m > 350 ↔ 151 ≤ m := by
  unfold totalSeats
  omega

end StateMachineBD.V2.Cases.Supermajority
