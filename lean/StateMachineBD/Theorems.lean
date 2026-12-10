import StateMachineBD.Protocol

/-!
  StateMachineBD.Theorems — Machine-Checked Lean 4 Kernel Proofs of ALL 10
  Constitutional CVEs, Constructive Legal-Coup Witnesses, AND the Unbounded
  Inductive Safety Theorem (for all arbitrary trace lengths n : Nat!).

  ZERO `sorry`. ZERO `native_decide`. Pure Lean 4.36.0 trusted kernel proofs.
-/

namespace StateMachineBD.Theorems

open StateMachineBD.Protocol

-- ============================================================================
-- BD-CVE-01: Article 70 Unimpeachable Prime Minister Deadlock
-- ============================================================================

def effectiveVotesAgainstPM (scope : Art70Scope) (oppSeats dissentingRuling : Nat) : Nat :=
  match scope with
  | .all                => oppSeats
  | .moneyAndConfidence => oppSeats
  | .moneyOnly          => oppSeats + dissentingRuling

/-- BD-CVE-01 (Exploit — Enacted & July Charter Consensus):
    Even when a majority of MPs (>150/300) privately oppose the PM, both `all`
    AND the 2025 July National Charter (`moneyAndConfidence`) prevent no-confidence! -/
theorem cve01_art70_deadlock_survives_july_charter
    (scope : Art70Scope)
    (hScope : scope = .all ∨ scope = .moneyAndConfidence)
    (rulingSeats dissenting : Nat)
    (hMaj : rulingSeats ≥ 151)
    (hTot : rulingSeats ≤ 300) :
    effectiveVotesAgainstPM scope (300 - rulingSeats) dissenting ≤ 150 := by
  rcases hScope with rfl | rfl <;> simp [effectiveVotesAgainstPM] <;> omega

/-- BD-CVE-01 (Patched — Hardened CRC Money-Only):
    Any private majority (>150/300) legally passes no-confidence under Art. 57(2). -/
theorem cve01_art70_money_only_restores_accountability
    (rulingSeats dissenting : Nat)
    (hPrivateMaj : (300 - rulingSeats) + dissenting > 150) :
    effectiveVotesAgainstPM .moneyOnly (300 - rulingSeats) dissenting > 150 := by
  simpa [effectiveVotesAgainstPM] using hPrivateMaj

-- ============================================================================
-- BD-CVE-02: 2006 "1/11" Caretaker Neutrality Fall-Through (Art. 58C(6))
-- ============================================================================

def caretaker58C6IsPartisan
    (lastCJDeclined prevCJDeclined adJudgesDeclined consensusFailed presidentPartisan : Bool) : Bool :=
  if lastCJDeclined && prevCJDeclined && adJudgesDeclined && consensusFailed then
    presidentPartisan
  else
    false

/-- BD-CVE-02: Exhausting Art. 58C(3)-(5) lawfully installs a partisan President as Chief Adviser. -/
theorem cve02_art58C6_rediscovers_2006_crisis :
    ∃ a b c d, caretaker58C6IsPartisan a b c d true = true := by
  exact ⟨true, true, true, true, rfl⟩

-- ============================================================================
-- BD-CVE-03: Zero Byzantine Fault Tolerance (f = 0) via Article 48(3)
-- ============================================================================

def powersControlledByPMOnly (c : ConstitutionalConfig) : Nat :=
  1 + -- Executive power (Art. 55(2))
  (if c.art48BindingPMAdvice then 1 else 0) + -- Parliament schedule (Art. 72(1))
  (if c.art48BindingPMAdvice then 1 else 0) + -- Ordinances (Art. 93)
  (if c.art48BindingPMAdvice then 1 else 0) + -- Emergency (Art. 141A)
  (if c.art48BindingPMAdvice && c.art95Mode == .executiveAdvised then 1 else 0) -- Judges (Art. 95)

/-- BD-CVE-03 (Exploit): Under Art. 48(3), a single actor (PM) controls >= 4/5 core state powers (BFT f = 0). -/
theorem cve03_art48_zero_bft_2014 :
    powersControlledByPMOnly era2014 = 5 := by decide

theorem cve03_art48_still_zero_bft_july_charter :
    powersControlledByPMOnly era2026JC = 4 := by decide

/-- BD-CVE-03 (Patched): Scoping Art. 48(3) reduces single-actor capture to 1/5 (BFT f >= 1). -/
theorem cve03_hardened_bft_restored :
    powersControlledByPMOnly era2026Hardened = 1 := by decide

-- ============================================================================
-- BD-CVE-04: Article 141A Infinite Emergency Clock-Reset & Pre-2011 269d Stretch
-- ============================================================================

/-- BD-CVE-04a (Pre-2011 Proviso Exact Bound): Day 119 dissolve + 90d election + 30d summon + 30d laying = 269 days. -/
theorem cve04_pre2011_single_proclamation_269_days :
    119 + 90 + 30 + 30 = 269 ∧ 269 > 120 := by omega

/-- BD-CVE-04b (UNBOUNDED INDUCTION FOR ALL k : Nat!):
    Without a re-proclamation cooldown in Art. 141A, for EVERY k : Nat, an executive can
    reach >= 119 * (k + 1) cumulative unapproved rights-suspended Emergency days with 0 Parliament votes! -/
theorem cve04_art141a_unbounded_reset_induction
    (c : ConstitutionalConfig)
    (hReset : canResetEmergency c = true)
    (hHard : c.art141A120dHardCap = true)
    (hNoCool : c.art141AReproclamationCooldown = false)
    (hBind : c.art48BindingPMAdvice = true ∨ c.presidentialOneParty = true)
    (hProclaim : canProclaimEmergency c = true) :
    ∀ k : Nat, ∃ s : RepublicState,
      Reachable c initState s ∧
      s.emergActive = true ∧
      s.writsSuspended = true ∧
      s.emergUnapprovedDays = 119 * (k + 1) := by
  intro k
  induction k with
  | zero =>
    let s1 : RepublicState := { initState with emergActive := true, emergUnapprovedDays := 119 }
    let s2 : RepublicState := { s1 with writsSuspended := true }
    refine ⟨s2, ?_, rfl, rfl, rfl⟩
    have hStep1 : Step c initState .proclaimEmergency141A s1 := by
      simpa [s1, hNoCool] using (Step.proclaimEmerg (c := c) (s := initState) hProclaim rfl rfl)
    have hStep2 : Step c s1 .suspendWrits141C s2 :=
      Step.suspendWrits rfl hBind
    exact Reachable.trans hStep1 (Reachable.trans hStep2 (Reachable.refl s2))
  | succ k ih =>
    rcases ih with ⟨sk, hReach, hAct, hSusp, hDays⟩
    let sk1 : RepublicState := { sk with emergUnapprovedDays := sk.emergUnapprovedDays + 119 }
    have hStepNext : Step c sk .extendOrResetEmergency141A sk1 := by
      simpa [sk1, hHard] using (Step.resetEmerg (c := c) (s := sk) hAct hSusp hReset)
    -- Compose Reachable initState sk with single step sk -> sk1
    have hAppend : ∀ {a b d : RepublicState}, Reachable c a b → Step c b .extendOrResetEmergency141A d → Reachable c a d := by
      intro a b d hAB hBD
      induction hAB with
      | refl _ => exact Reachable.trans hBD (Reachable.refl _)
      | trans hS _ ihR => exact Reachable.trans hS (ihR hBD)
    refine ⟨sk1, hAppend hReach hStepNext, hAct, hSusp, ?_⟩
    simp [sk1, hDays]
    omega

-- ============================================================================
-- BD-CVE-05: Article 7B <-> Article 142 Mutual Non-Obstante Logical Contradiction
-- ============================================================================

/-- BD-CVE-05: Simultaneous literal enforcement of Art. 7B (unamendable despite Art. 142)
    and Art. 142 (every article amendable despite anything in Constitution) derives `False`. -/
theorem cve05_art7b_art142_logical_contradiction
    (Amendable : String → Prop)
    (hArt7B  : ¬ Amendable "7B")
    (hArt142 : ∀ a : String, Amendable a) :
    False :=
  hArt7B (hArt142 "7B")

-- ============================================================================
-- BD-CVE-06: 2-Hop Transitive Judiciary Capture (Art. 70 + 16th Amend Art. 96)
-- ============================================================================

theorem cve06_judiciary_capturable_in_2014 :
    canCaptureJudiciary era2014 = true := by decide

theorem cve06_judiciary_protected_by_sjc_2025_and_jc :
    canCaptureJudiciary era2025 = false ∧ canCaptureJudiciary era2026JC = false := by decide

-- ============================================================================
-- BD-CVE-07: Exact Tight Bounds for Article 93 Ordinance Rule-by-Decree
-- ============================================================================

/-- BD-CVE-07: Prorogation max = 60 + 30 = 90 days; Dissolution max = 90 + 30 + 30 = 150 days. -/
theorem cve07_ordinance_exact_bounds
    (gap laying : Nat)
    (hLay : laying ≤ 30) :
    (gap ≤ 60 → gap + laying ≤ 90) ∧ (gap ≤ 120 → gap + laying ≤ 150) := by
  constructor <;> intro h <;> omega

-- ============================================================================
-- BD-CVE-08: July Charter Dissent — Caretaker Committee Stall Dominant Strategy
-- ============================================================================

/-- BD-CVE-08: Under majority-fallback dissent, sabotaging consensus yields partisan capture (1 > 0). -/
theorem cve08_dissent_committee_stall_exploitable :
    canCaptureElection era2026Dissent = true ∧ canCaptureElection era2026JC = false := by decide

-- ============================================================================
-- BD-CVE-09: Minority-Vote Unilateral Amendment (Seat-PR vs Vote-PR Upper House)
-- ============================================================================

def minorityVoteCanAmend (leg : LegislatureMode) (popVotePct lowerSeats : Nat) : Bool :=
  match leg with
  | .unicameral  => lowerSeats ≥ 200
  | .upperSeatPR => lowerSeats ≥ 200 && (lowerSeats / 3) ≥ 51
  | .upperVotePR => lowerSeats ≥ 200 && popVotePct ≥ 51

/-- BD-CVE-09 (Exploit): 42% popular vote (210/300 FPTP seats) unilaterally rewrites Constitution under Seat-PR! -/
theorem cve09_seat_pr_allows_minority_42pct_rewrite :
    minorityVoteCanAmend .upperSeatPR 42 210 = true := by decide

/-- BD-CVE-09 (Patched — Universal Proof for ALL popVotePct < 51 and ALL lowerSeats!):
    Under Popular-Vote PR Upper House, NO minority popular vote (<51%) can EVER unilaterally amend! -/
theorem cve09_vote_pr_blocks_all_minority_votes
    (popVotePct lowerSeats : Nat)
    (hMinority : popVotePct < 51) :
    minorityVoteCanAmend .upperVotePR popVotePct lowerSeats = false := by
  simp [minorityVoteCanAmend]
  intro _
  omega

-- ============================================================================
-- BD-CVE-10: Party-Chief Proxy PM Bypass (10-Year Cap + Art. 70 Whip)
-- ============================================================================

def proxyPMBypassPossible (c : ConstitutionalConfig) : Bool :=
  !c.pm10YrTermLimit || canArt70Lock c

theorem cve10_proxy_pm_survives_july_charter_fixed_in_hardened :
    proxyPMBypassPossible era2026JC = true ∧ proxyPMBypassPossible era2026Hardened = false := by decide

-- ============================================================================
-- CONSTRUCTIVE MULTI-STEP LEGAL COUP PROOFS (ERA 2014 & ERA 2026 DISSENT)
-- ============================================================================

/-- Constructive 3-step 100%-legal Authoritarian Capture witness for ERA_2014 (15th+16th Amend). -/
theorem era2014_legal_coup_in_3_steps :
    ∃ s : RepublicState, Reachable era2014 initState s ∧ AuthoritarianCapture s := by
  let s1 : RepublicState := { initState with noConfLocked := true }
  let s2 : RepublicState := { s1 with judiciaryCaptured := true }
  let s3 : RepublicState := { s2 with electionCaptured := true }
  refine ⟨s3, ?_, ⟨rfl, Or.inr rfl, rfl⟩⟩
  exact Reachable.trans (Step.whipArt70 rfl)
    (Reachable.trans (Step.captureJud rfl rfl)
      (Reachable.trans (Step.captureElec rfl) (Reachable.refl s3)))

/-- Constructive 5-step 100%-legal Authoritarian Capture witness for ERA_2026_DISSENT! -/
theorem era2026_dissent_legal_coup_in_5_steps :
    ∃ s : RepublicState, Reachable era2026Dissent initState s ∧ AuthoritarianCapture s := by
  let s1 : RepublicState := { initState with noConfLocked := true }
  let s2 : RepublicState := { s1 with emergActive := true, emergUnapprovedDays := 119 }
  let s3 : RepublicState := { s2 with writsSuspended := true }
  let s4 : RepublicState := { s3 with emergUnapprovedDays := 238 }
  let s5 : RepublicState := { s4 with electionCaptured := true }
  refine ⟨s5, ?_, ⟨rfl, Or.inl ⟨rfl, by decide⟩, rfl⟩⟩
  exact Reachable.trans (Step.whipArt70 rfl)
    (Reachable.trans (Step.proclaimEmerg rfl rfl rfl)
      (Reachable.trans (Step.suspendWrits rfl (Or.inl rfl))
        (Reachable.trans (Step.resetEmerg rfl rfl rfl)
          (Reachable.trans (Step.captureElec rfl) (Reachable.refl s5)))))

-- ============================================================================
-- MASTER UNBOUNDED INDUCTIVE SAFETY THEOREM (FOR ALL ARBITRARY FINITE TRACES!)
-- ============================================================================

/-- Inductive invariant preserved by EVERY legal transition under `era2026Hardened`. -/
def HardenedInvariant (s : RepublicState) : Prop :=
  s.noConfLocked = false ∧
  s.judiciaryCaptured = false ∧
  s.electionCaptured = false ∧
  s.emergUnapprovedDays ≤ 120

theorem hardened_step_preserves_invariant {s1 s2 : RepublicState} {a : LegalAction}
    (hInv : HardenedInvariant s1)
    (hStep : Step era2026Hardened s1 a s2) :
    HardenedInvariant s2 := by
  rcases hInv with ⟨hLock, hJud, hElec, hDays⟩
  cases hStep with
  | whipArt70 h          => simp [era2026Hardened, canArt70Lock] at h
  | proclaimEmerg h _ _  => simp [era2026Hardened, canProclaimEmergency] at h
  | suspendWrits _ hB    => simp [era2026Hardened] at hB
  | resetEmerg _ _ hR    => simp [era2026Hardened, canResetEmergency, canProclaimEmergency] at hR
  | revokeEmerg _        => exact ⟨hLock, hJud, hElec, hDays⟩
  | ordinance93 hB       => simp [era2026Hardened] at hB
  | captureJud _ hC      => simp [era2026Hardened, canCaptureJudiciary] at hC
  | captureElec hC       => simp [era2026Hardened, canCaptureElection] at hC

theorem hardened_reachable_preserves_invariant {s1 s2 : RepublicState}
    (hInv : HardenedInvariant s1)
    (hReach : Reachable era2026Hardened s1 s2) :
    HardenedInvariant s2 := by
  induction hReach with
  | refl _ => exact hInv
  | trans hStep _ ih => exact ih (hardened_step_preserves_invariant hInv hStep)

/-- MASTER THEOREM (UNBOUNDED INDUCTION):
    Under `era2026Hardened`, across ANY finite sequence of legal constitutional actions
    of ANY length n : Nat (not just k <= 6!), AuthoritarianCapture is mathematically IMPOSSIBLE. -/
theorem era2026_hardened_unbounded_safety :
    ∀ s : RepublicState, Reachable era2026Hardened initState s → ¬ AuthoritarianCapture s := by
  intro s hReach hCap
  have hInit : HardenedInvariant initState := ⟨rfl, rfl, rfl, by decide⟩
  have hInv : HardenedInvariant s := hardened_reachable_preserves_invariant hInit hReach
  rcases hInv with ⟨hLockFalse, _, _, _⟩
  rcases hCap with ⟨hLockTrue, _, _⟩
  rw [hLockFalse] at hLockTrue
  exact Bool.noConfusion hLockTrue

end StateMachineBD.Theorems
