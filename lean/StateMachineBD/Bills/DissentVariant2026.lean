import StateMachineBD.Lang.Lint
import StateMachineBD.Lang.CveCheck
import StateMachineBD.Lang.ConflictCheck
import StateMachineBD.Charter
/-!
# Bill 2: Party-Dissent Partial Reform Bill, 2026

Formalizes the weaker "note-of-dissent" partial reform position debated during
the 2025–2026 National Consensus Commission negotiations:

* Keeps `Art. 48(3)` binding solo-PM advice intact.
* Retains `Art. 70` whip lock on BOTH Finance Bills and votes of no-confidence
  (leaving `BD-CVE-01` OPEN!).
* Adopts a parliamentary `majority fallback` in `Art. 58C` Caretaker selection
  (leaving `BD-CVE-06` OPEN!).
* Leaves `Art. 141A` solo-PM emergency counter-signature without a re-proclamation
  cooldown (leaving `BD-CVE-03` OPEN!).

Lean 4's `#cvecheck` proves mathematically that despite looking like a reform bill,
the 5-step Legal Coup path (`BD-CVE-10`) REMAINS OPEN!
-/

namespace StateMachineBD.V2

bill DissentVariant2026 "Party-Dissent Partial Constitutional Reform Bill, 2026" on courtInForce at 20261216 where
  clause "2" in a70 replace "votes in Parliament against that party;" with "votes in Parliament against that party on a Finance Bill or a vote of no-confidence;"
  clause "3" in a58C replace "all of whom shall be appointed by the President." with "all of whom shall be appointed by a parliamentary selection committee with a majority fallback if consensus fails."
  clause "4" in a142 strike " (1A) Notwithstanding anything in clause (1), when a Bill, passed as aforesaid, which provides for the amendment of the Preamble or any provisions of articles 8, 48 or 56 or this article, is presented to the President for assent, the President shall within the period of seven days after the Bill is presented to him cause to be referred to a referendum the question whether the Bill should or should not be assented to."

#lint DissentVariant2026
#test DissentVariant2026
#cvecheck DissentVariant2026
#conflicts DissentVariant2026

/-- Kernel theorem: Party-Dissent partial reforms STILL leave Legal Authoritarian Capture reachable! -/
theorem dissent_variant_still_vulnerable :
    isCoupReachable (compileConstitutionalConfig .courtInForce 20261216
      a48 DissentVariant2026.a70 a58B DissentVariant2026.a58C a96
      a141A DissentVariant2026.a142 a7B) = true := by
  decide +kernel

end StateMachineBD.V2
