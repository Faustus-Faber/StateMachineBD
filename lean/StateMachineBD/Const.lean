import StateMachineBD.Const.Preamble
import StateMachineBD.Const.Executive
import StateMachineBD.Const.Judiciary
import StateMachineBD.Const.State
/-!
# StateMachineBD v2.0 — Complete 173-Provision Dual-Track Constitution of Bangladesh

Unifies Preamble + all 167 Act 367 Articles + 5 revived Chapter IIA Caretaker
Articles (`58A–58E`), replayed on BOTH `Track.gazette` (`bdlaws.minlaw.gov.bd`)
and `Track.courtInForce` (living Supreme Court jurisprudence) from 16 Dec 1972
to 16 Dec 2026.

* Total provisions: 173
* Total dated dual-track revisions: 89
* Provisions currently drifting between official portal and living court law: 22 (Preamble, 6, 7A, 7B, 19, 50, 58A, 58B, 58C, 58D, 58E, 59, 66, 67, 73A, 74, 96, 99, 102, 141A, 142, 153)
-/

namespace StateMachineBD.V2

def constitution : List Provision :=
  partPreamble ++ partExecutive ++ partJudiciary ++ partState

/-- All 173 provisions replay byte-for-byte on BOTH gazette and courtInForce tracks. -/
theorem constitution_dual_track_ok : constitution.all Provision.ok = true := by
  simp [constitution, partPreamble_dual_track_ok, partExecutive_dual_track_ok,
        partJudiciary_dual_track_ok, partState_dual_track_ok]

/-- Every single byte across all 173 provisions has verified authority provenance on BOTH tracks. -/
theorem constitution_accounted : constitution.all Provision.accounted = true := by
  simp [constitution, partPreamble_accounted, partExecutive_accounted,
        partJudiciary_accounted, partState_accounted]

/-- Exact total count of provisions in the Dual-Track Constitution corpus. -/
theorem constitution_count : constitution.length = 173 := by decide +kernel

/-- Exact list of provisions where `bdlaws.minlaw.gov.bd` (`Track.gazette`) diverges from
    living Supreme Court / enacted law (`Track.courtInForce`) on 16 Dec 2026. -/
def driftingIds2026 : List String :=
  (constitution.filter fun p => p.driftsOn auditDay).map (·.id)

theorem drifting_2026_exact :
    driftingIds2026 = ["Preamble", "6", "7A", "7B", "19", "50", "58A", "58B", "58C", "58D", "58E", "59", "66", "67", "73A", "74", "96", "99", "102", "141A", "142", "153"] := by
  decide +kernel

theorem drifting_2026_count : driftingIds2026.length = 22 := by
  rw [drifting_2026_exact]; rfl

end StateMachineBD.V2
