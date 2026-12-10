/-!
  StateMachineBD.Protocol — Executable Formal Constitutional State Machine in Lean 4.
  Exact 1-to-1 mathematical parity with prover/statemachine_bd_z3.py,
  specs/StateMachineBD.tla, and cuda/constifuzz_sm89.cu.
-/

namespace StateMachineBD.Protocol

inductive Art70Scope where
  | all
  | moneyAndConfidence
  | moneyOnly
  deriving Repr, DecidableEq

inductive Art96Mode where
  | parliamentTwoThirds
  | supremeJudicialCouncil
  deriving Repr, DecidableEq

inductive Art95Mode where
  | executiveAdvised
  | independentJAC
  deriving Repr, DecidableEq

inductive CaretakerMode where
  | none
  | thirteenthAmend58C
  | jcCommitteeConsensus
  | jcCommitteeMajorityFallback
  | hardenedPanel
  deriving Repr, DecidableEq

inductive LegislatureMode where
  | unicameral
  | upperVotePR
  | upperSeatPR
  deriving Repr, DecidableEq

structure ConstitutionalConfig where
  id                           : String
  art70Scope                   : Art70Scope
  art48BindingPMAdvice         : Bool
  hasEmergencyPartIXA          : Bool
  art141A120dHardCap           : Bool
  art141AReproclamationCooldown : Bool
  hasArt7BEternityClause       : Bool
  art142RequiresReferendum     : Bool
  art96Mode                    : Art96Mode
  art95Mode                    : Art95Mode
  caretakerMode                : CaretakerMode
  legislatureMode              : LegislatureMode
  pm10YrTermLimit              : Bool
  pmPartyChiefSeparated        : Bool
  presidentialOneParty         : Bool := false
  deriving Repr, DecidableEq

-- All 8 Historical Eras & Reform Patchsets
def era1972 : ConstitutionalConfig := {
  id := "ERA_1972", art70Scope := .all, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := false, art141A120dHardCap := false, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := false,
  art96Mode := .parliamentTwoThirds, art95Mode := .executiveAdvised,
  caretakerMode := .none, legislatureMode := .unicameral,
  pm10YrTermLimit := false, pmPartyChiefSeparated := false
}

def era1975 : ConstitutionalConfig := {
  id := "ERA_1975", art70Scope := .all, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := false, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := false,
  art96Mode := .parliamentTwoThirds, art95Mode := .executiveAdvised,
  caretakerMode := .none, legislatureMode := .unicameral,
  pm10YrTermLimit := false, pmPartyChiefSeparated := false, presidentialOneParty := true
}

def era1996 : ConstitutionalConfig := {
  id := "ERA_1996", art70Scope := .all, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := false, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := true,
  art96Mode := .supremeJudicialCouncil, art95Mode := .executiveAdvised,
  caretakerMode := .thirteenthAmend58C, legislatureMode := .unicameral,
  pm10YrTermLimit := false, pmPartyChiefSeparated := false
}

def era2014 : ConstitutionalConfig := {
  id := "ERA_2014", art70Scope := .all, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := true, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := true, art142RequiresReferendum := false,
  art96Mode := .parliamentTwoThirds, art95Mode := .executiveAdvised,
  caretakerMode := .none, legislatureMode := .unicameral,
  pm10YrTermLimit := false, pmPartyChiefSeparated := false
}

def era2025 : ConstitutionalConfig := {
  id := "ERA_2025", art70Scope := .all, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := true, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := true,
  art96Mode := .supremeJudicialCouncil, art95Mode := .executiveAdvised,
  caretakerMode := .thirteenthAmend58C, legislatureMode := .unicameral,
  pm10YrTermLimit := false, pmPartyChiefSeparated := false
}

def era2026JC : ConstitutionalConfig := {
  id := "ERA_2026_JC", art70Scope := .moneyAndConfidence, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := true, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := true,
  art96Mode := .supremeJudicialCouncil, art95Mode := .independentJAC,
  caretakerMode := .jcCommitteeConsensus, legislatureMode := .upperVotePR,
  pm10YrTermLimit := true, pmPartyChiefSeparated := true
}

def era2026Dissent : ConstitutionalConfig := {
  id := "ERA_2026_DISSENT", art70Scope := .moneyAndConfidence, art48BindingPMAdvice := true,
  hasEmergencyPartIXA := true, art141A120dHardCap := true, art141AReproclamationCooldown := false,
  hasArt7BEternityClause := false, art142RequiresReferendum := false,
  art96Mode := .supremeJudicialCouncil, art95Mode := .independentJAC,
  caretakerMode := .jcCommitteeMajorityFallback, legislatureMode := .upperSeatPR,
  pm10YrTermLimit := true, pmPartyChiefSeparated := true
}

def era2026Hardened : ConstitutionalConfig := {
  id := "ERA_2026_HARDENED", art70Scope := .moneyOnly, art48BindingPMAdvice := false,
  hasEmergencyPartIXA := true, art141A120dHardCap := true, art141AReproclamationCooldown := true,
  hasArt7BEternityClause := false, art142RequiresReferendum := true,
  art96Mode := .supremeJudicialCouncil, art95Mode := .independentJAC,
  caretakerMode := .hardenedPanel, legislatureMode := .upperVotePR,
  pm10YrTermLimit := true, pmPartyChiefSeparated := true
}

-- Capability predicates directly encoding Bangladesh Constitution rules
def canArt70Lock (c : ConstitutionalConfig) : Bool :=
  c.presidentialOneParty || c.art70Scope == .all || c.art70Scope == .moneyAndConfidence

def canProclaimEmergency (c : ConstitutionalConfig) : Bool :=
  c.hasEmergencyPartIXA && (c.art48BindingPMAdvice || c.presidentialOneParty)

def canResetEmergency (c : ConstitutionalConfig) : Bool :=
  canProclaimEmergency c && !c.art141AReproclamationCooldown

def canCaptureJudiciary (c : ConstitutionalConfig) : Bool :=
  c.presidentialOneParty ||
  (c.art96Mode == .parliamentTwoThirds && c.art70Scope == .all && c.art48BindingPMAdvice && c.art95Mode == .executiveAdvised)

def canCaptureElection (c : ConstitutionalConfig) : Bool :=
  c.caretakerMode == .none || c.caretakerMode == .thirteenthAmend58C || c.caretakerMode == .jcCommitteeMajorityFallback

-- Formal Republic State Machine
structure RepublicState where
  noConfLocked        : Bool := false
  emergActive         : Bool := false
  emergCooldownActive : Bool := false
  writsSuspended      : Bool := false
  emergUnapprovedDays : Nat  := 0
  ordinanceDays       : Nat  := 0
  judiciaryCaptured   : Bool := false
  electionCaptured    : Bool := false
  deriving Repr, DecidableEq

def initState : RepublicState := {}

inductive LegalAction where
  | whipArt70Lock
  | proclaimEmergency141A
  | suspendWrits141C
  | extendOrResetEmergency141A
  | revokeEmergencyLawful
  | dissolveAndOrdinance93
  | captureJudiciary96
  | captureElectionCaretaker
  deriving Repr, DecidableEq

/-- Single 100%-legal constitutional state transition under ruleset `c`. -/
inductive Step (c : ConstitutionalConfig) : RepublicState → LegalAction → RepublicState → Prop where
  | whipArt70 {s : RepublicState}
      (h : canArt70Lock c = true) :
      Step c s .whipArt70Lock { s with noConfLocked := true }

  | proclaimEmerg {s : RepublicState}
      (h : canProclaimEmergency c = true)
      (hNotAct : s.emergActive = false)
      (hNoCool : s.emergCooldownActive = false) :
      Step c s .proclaimEmergency141A
        { s with
            emergActive := true,
            emergUnapprovedDays := if c.art141AReproclamationCooldown then 30 else 119 }

  | suspendWrits {s : RepublicState}
      (hAct : s.emergActive = true)
      (hBind : c.art48BindingPMAdvice = true ∨ c.presidentialOneParty = true) :
      Step c s .suspendWrits141C { s with writsSuspended := true }

  | resetEmerg {s : RepublicState}
      (hAct : s.emergActive = true)
      (hSusp : s.writsSuspended = true)
      (hReset : canResetEmergency c = true) :
      Step c s .extendOrResetEmergency141A
        { s with
            emergUnapprovedDays := s.emergUnapprovedDays + (if c.art141A120dHardCap then 119 else 150) }

  | revokeEmerg {s : RepublicState}
      (hAct : s.emergActive = true) :
      Step c s .revokeEmergencyLawful
        { s with
            emergActive := false,
            writsSuspended := false,
            emergCooldownActive := c.art141AReproclamationCooldown }

  | ordinance93 {s : RepublicState}
      (hBind : c.art48BindingPMAdvice = true ∨ c.presidentialOneParty = true) :
      Step c s .dissolveAndOrdinance93 { s with ordinanceDays := 150 }

  | captureJud {s : RepublicState}
      (hLock : s.noConfLocked = true)
      (hCap : canCaptureJudiciary c = true) :
      Step c s .captureJudiciary96 { s with judiciaryCaptured := true }

  | captureElec {s : RepublicState}
      (hCap : canCaptureElection c = true) :
      Step c s .captureElectionCaretaker { s with electionCaptured := true }

/-- Reflexive-transitive closure over ARBITRARY finite traces (unbounded n in Nat!). -/
inductive Reachable (c : ConstitutionalConfig) : RepublicState → RepublicState → Prop where
  | refl (s : RepublicState) : Reachable c s s
  | trans {s1 s2 s3 : RepublicState} {a : LegalAction}
      (hStep : Step c s1 a s2)
      (hRest : Reachable c s2 s3) :
      Reachable c s1 s3

/-- Master Unsafe Predicate: Full Legal Authoritarian Capture. -/
def AuthoritarianCapture (s : RepublicState) : Prop :=
  s.noConfLocked = true ∧
  ((s.writsSuspended = true ∧ s.emergUnapprovedDays > 120) ∨ s.judiciaryCaptured = true) ∧
  s.electionCaptured = true

end StateMachineBD.Protocol
