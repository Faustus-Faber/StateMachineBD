import StateMachineBD.Const.Preamble
import StateMachineBD.Const.Executive
import StateMachineBD.Const.Judiciary
import StateMachineBD.Const.State
/-!
# StateMachineBD v2.3 — Complete 173-Provision Dual-Track Constitution of Bangladesh

Unifies Preamble + all 167 Act 367 Articles (153 base + 14 lettered) + 5 revived
Chapter IIA Caretaker Articles (`58A–58E`), replayed on BOTH `Track.gazette`
(`bdlaws.minlaw.gov.bd`) and `Track.courtInForce` (living Supreme Court jurisprudence)
from 16 Dec 1972 to 16 Dec 2026.

* Total dual-track provisions: 173 (167 active on `gazette`, 170 active on `courtInForce`, 172 active on at least one track; only `Art. 92A` omitted on both)
* Total dated dual-track revisions: 96
* Substantive judicial-override drifts (Portal ≠ Supreme Court): **10** (7A, 7B, 44, 58A, 58B, 58C, 58D, 58E, 96, 142)
* Purely textual / typographical print drifts on `bdlaws`: **13** (Preamble, 6, 19, 50, 59, 66, 67, 74, 78, 99, 102, 141A, 153)
* Sub judice / stayed pending appeal (excluded from settled overrides): **1** (`Art. 116` — HCD struck down 2 Sep 2025, stayed by Appellate Division 9 Jun 2026)
* Disjoint union (`10 + 13 = 23`): proved strictly inside Lean 4's kernel (`drift_partition_exact`).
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

/-- Exact list of all provisions where `Track.gazette` differs from `Track.courtInForce` on 16 Dec 2026. -/
def driftingIds2026 : List String :=
  (constitution.filter fun p => p.driftsOn auditDay).map (·.id)

/-- Strictly the **10 substantive judicial-override drifts** (Supreme Court altered operative law while `bdlaws` prints superseded text). -/
def judicialDriftIds2026 : List String :=
  (constitution.filter fun p => p.hasJudicialDrift auditDay).map (·.id)

/-- Strictly the **13 purely textual / typographical print drifts** on `bdlaws` (zero judicial override). -/
def typoDriftIds2026 : List String :=
  (constitution.filter fun p => p.hasTypoOnlyDrift auditDay).map (·.id)

theorem drifting_2026_exact :
    driftingIds2026 = ["Preamble", "6", "7A", "7B", "19", "44", "50", "58A", "58B", "58C", "58D", "58E", "59", "66", "67", "74", "78", "96", "99", "102", "141A", "142", "153"] := by
  decide +kernel

theorem drifting_2026_count : driftingIds2026.length = 23 := by
  rw [drifting_2026_exact]; rfl

theorem judicial_drift_2026_exact :
    judicialDriftIds2026 = ["7A", "7B", "44", "58A", "58B", "58C", "58D", "58E", "96", "142"] := by
  decide +kernel

theorem judicial_drift_2026_count : judicialDriftIds2026.length = 10 := by
  rw [judicial_drift_2026_exact]; rfl

theorem typo_drift_2026_exact :
    typoDriftIds2026 = ["Preamble", "6", "19", "50", "59", "66", "67", "74", "78", "99", "102", "141A", "153"] := by
  decide +kernel

theorem typo_drift_2026_count : typoDriftIds2026.length = 13 := by
  rw [typo_drift_2026_exact]; rfl

/-- Disjointness & exhaustiveness proof: `10 judicial overrides + 13 print typos = 23 total drifts` (zero overlap!). -/
theorem drift_partition_exact :
    judicialDriftIds2026.length + typoDriftIds2026.length = driftingIds2026.length ∧
    (judicialDriftIds2026.all fun x => !typoDriftIds2026.contains x) = true := by
  decide +kernel

end StateMachineBD.V2
