import StateMachineBD.Lang.Lint
import StateMachineBD.Lang.CveCheck
import StateMachineBD.Lang.ConflictCheck
import StateMachineBD.Charter
/-!
# Bill 3: Adversarial 3-Clause "Silent Capture" Stress-Test Bill

Demonstrates how `StateMachineBD` acts as a pre-vote Constitutional Firewall:
a short 3-clause bill that (1) strikes `Art. 58B` (Non-Party Caretaker Govt),
(2) restores parliamentary 2/3 judicial removal in `Art. 96`, and (3) deletes the
`Art. 142(1A)` referendum clause is immediately caught by `#lint` (dangling
references + referendum trigger), `#test` (multiple Charter guarantees felled),
AND `#cvecheck` (all 9 active CVEs + 3-branch Legal Coup tripped!).
-/

namespace StateMachineBD.V2

bill AdversarialCapture "Adversarial Silent Capture Stress-Test Bill" on courtInForce at 20261216 where
  clause "2" strike a58B
  clause "3" in a96 substitute "96. (1) Subject to the other provisions of this article, a Judge shall hold office until he attains the age of sixty-seven years. (2) A Judge may be removed by resolution of two-thirds of Parliament."
  clause "4" in a142 strike " (1A) Notwithstanding anything in clause (1), when a Bill, passed as aforesaid, which provides for the amendment of the Preamble or any provisions of articles 8, 48 or 56 or this article, is presented to the President for assent, the President shall within the period of seven days after the Bill is presented to him cause to be referred to a referendum the question whether the Bill should or should not be assented to."

#lint AdversarialCapture
#test AdversarialCapture
#cvecheck AdversarialCapture
#conflicts AdversarialCapture

/-- Kernel theorem: AdversarialCapture opens a full 3-branch Legal Coup path. -/
theorem adversarial_capture_opens_coup :
    isCoupReachable (compileConstitutionalConfig .courtInForce 20261216
      a48 a70 AdversarialCapture.a58B a58C AdversarialCapture.a96
      a141A AdversarialCapture.a142 a7B) = true := by
  decide +kernel

end StateMachineBD.V2
