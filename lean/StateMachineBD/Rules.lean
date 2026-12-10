import StateMachineBD.Rules.Part1_4
import StateMachineBD.Rules.Part5_7
import StateMachineBD.Rules.Part8_11
/-!
# StateMachineBD v2.0 — Unified 172-Provision Deontic Rule Suite (519 Norms)

Proves inside Lean 4's trusted kernel that across ALL 172 active
provisions (Preamble + 166 active Act 367 Articles + 5 revived Chapter IIA Articles),
all 519 extracted deontic rules quote verbatim UTF-8 bytes (`all_rules_quote`)
with ZERO skipped enacted clauses (`all_rules_complete`).
-/

namespace StateMachineBD.V2.Rules

def allReadings : List Reading := rulesPart1_4 ++ rulesPart5_7 ++ rulesPart8_11

def totalNormCount : Nat :=
  (allReadings.map fun r => r.norms.length).foldl (· + ·) 0

theorem reading_count : allReadings.length = 172 := by decide +kernel
theorem norm_count : totalNormCount = 519 := by decide +kernel

theorem all_rules_quote : allReadings.all Reading.quotes = true := by
  simp [allReadings, rulesPart1_4_quotes, rulesPart5_7_quotes, rulesPart8_11_quotes]

theorem all_rules_complete : allReadings.all Reading.complete = true := by
  simp [allReadings, rulesPart1_4_complete, rulesPart5_7_complete, rulesPart8_11_complete]

end StateMachineBD.V2.Rules
