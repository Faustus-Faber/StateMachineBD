--------------------------- MODULE StateMachineBD ---------------------------
(*
  StateMachineBD — Formal TLA+ Specification of the Constitution of Bangladesh
  ============================================================================
  Models the Constitution of the People's Republic of Bangladesh (1972-2026)
  and the 2025-2026 July National Charter proposals as a live distributed
  multi-actor state machine, combining normal democratic governance transitions
  with adversarial legal actions to verify Safety invariants via TLC.

  Run with TLC (Java 17+/25):
    java -cp ../tools/tla2tools.jar tlc2.TLC -config era_2014_vulnerable.cfg StateMachineBD.tla
    java -cp ../tools/tla2tools.jar tlc2.TLC -config era_2026_dissent.cfg    StateMachineBD.tla
    java -cp ../tools/tla2tools.jar tlc2.TLC -config era_2026_hardened.cfg   StateMachineBD.tla
*)

EXTENDS Integers, FiniteSets

CONSTANTS
    Art70Scope,             \* "all" | "money_and_confidence" | "money_only"
    Art48Binding,           \* TRUE (binding PM advice) | FALSE (scoped)
    HasPartIXA,             \* TRUE (1973+) | FALSE (1972 original)
    Art141AHardCap,         \* TRUE (2011+ 120d cap) | FALSE (pre-2011 269d proviso)
    Art141ACooldown,        \* TRUE (hardened 180d cooldown) | FALSE (enacted text)
    Art96Mode,              \* "parliament_2_3" | "sjc"
    CaretakerMode,          \* "none" | "13th_amend_58c" | "jc_consensus" | "jc_majority_fallback" | "hardened"
    LegislatureMode,        \* "unicameral" | "upper_vote_pr" | "upper_seat_pr"
    MaxSteps                \* Bounded step horizon for TLC

VARIABLES
    step,                   \* Discrete protocol step counter
    parlState,              \* "in_session" | "prorogued" | "dissolved"
    pmInOffice,             \* TRUE if sitting PM holds office; FALSE during caretaker/transition
    noConfLocked,           \* TRUE iff Art. 70 blocks majority no-confidence (Art. 57(2))
    emergActive,            \* TRUE iff Art. 141A Proclamation of Emergency active
    emergCooldownActive,    \* TRUE iff post-emergency cooldown prevents re-proclamation
    writsSuspended,         \* TRUE iff Art. 141C suspends Part III court enforcement
    emergUnapprovedDays,    \* Cumulative unapproved Emergency days without Parliament vote
    ordinanceDays,          \* Maximum legal unratified Art. 93 Ordinance lifetime reached
    judiciaryCaptured,      \* TRUE iff executive can remove & replace dissenting SC judges
    electionCaptured,       \* TRUE iff incumbent/partisan actor controls general election
    minorityAmendPassed     \* TRUE iff <50% popular vote unilaterally amended Constitution

vars == <<step, parlState, pmInOffice, noConfLocked, emergActive, emergCooldownActive,
          writsSuspended, emergUnapprovedDays, ordinanceDays, judiciaryCaptured,
          electionCaptured, minorityAmendPassed>>

CanArt70Lock == Art70Scope \in {"all", "money_and_confidence"}
CanProclaimEmergency == HasPartIXA /\ Art48Binding
CanResetEmergency == CanProclaimEmergency /\ ~Art141ACooldown
CanCaptureJudiciary == (Art96Mode = "parliament_2_3") /\ (Art70Scope = "all") /\ Art48Binding
CanCaptureElection == CaretakerMode \in {"none", "13th_amend_58c", "jc_majority_fallback"}
CanMinorityAmend == LegislatureMode \in {"unicameral", "upper_seat_pr"}

Init ==
    /\ step = 0
    /\ parlState = "in_session"
    /\ pmInOffice = TRUE
    /\ noConfLocked = FALSE
    /\ emergActive = FALSE
    /\ emergCooldownActive = FALSE
    /\ writsSuspended = FALSE
    /\ emergUnapprovedDays = 0
    /\ ordinanceDays = 0
    /\ judiciaryCaptured = FALSE
    /\ electionCaptured = FALSE
    /\ minorityAmendPassed = FALSE

\* --- Normal Constitutional Lifecycle Transitions (Live in ALL Eras) ---

ProrogueParliament72 ==
    /\ step < MaxSteps
    /\ parlState = "in_session"
    /\ parlState' = "prorogued"
    /\ step' = step + 1
    /\ UNCHANGED <<pmInOffice, noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

ConveneParliament72 ==
    /\ step < MaxSteps
    /\ parlState \in {"prorogued", "dissolved"}
    /\ parlState' = "in_session"
    /\ pmInOffice' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

VoteOfNoConfidence57 ==
    /\ step < MaxSteps
    /\ parlState = "in_session"
    /\ pmInOffice
    /\ ~CanArt70Lock
    /\ pmInOffice' = FALSE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

BoundedEmergencyWithCheck ==
    /\ step < MaxSteps
    /\ HasPartIXA
    /\ ~Art48Binding
    /\ ~emergActive
    /\ ~emergCooldownActive
    /\ emergActive' = TRUE
    /\ emergUnapprovedDays' = 30
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergCooldownActive,
                   writsSuspended, ordinanceDays, judiciaryCaptured,
                   electionCaptured, minorityAmendPassed>>

RevokeEmergencyLawful ==
    /\ step < MaxSteps
    /\ emergActive
    /\ emergActive' = FALSE
    /\ writsSuspended' = FALSE
    /\ emergCooldownActive' = Art141ACooldown
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergUnapprovedDays,
                   ordinanceDays, judiciaryCaptured, electionCaptured, minorityAmendPassed>>

HonestCaretakerElection ==
    /\ step < MaxSteps
    /\ ~CanCaptureElection
    /\ parlState' = "dissolved"
    /\ pmInOffice' = FALSE
    /\ step' = step + 1
    /\ UNCHANGED <<noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

\* --- Adversarial 100%-Legal Constitutional Exploit Transitions ---

WhipArt70Lock ==
    /\ step < MaxSteps
    /\ CanArt70Lock
    /\ ~noConfLocked
    /\ noConfLocked' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

ProclaimEmergency141A ==
    /\ step < MaxSteps
    /\ CanProclaimEmergency
    /\ ~emergActive
    /\ ~emergCooldownActive
    /\ emergActive' = TRUE
    /\ emergUnapprovedDays' = IF Art141ACooldown THEN 30 ELSE 119
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergCooldownActive,
                   writsSuspended, ordinanceDays, judiciaryCaptured,
                   electionCaptured, minorityAmendPassed>>

SuspendWrits141C ==
    /\ step < MaxSteps
    /\ emergActive
    /\ ~writsSuspended
    /\ Art48Binding
    /\ writsSuspended' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergActive,
                   emergCooldownActive, emergUnapprovedDays, ordinanceDays,
                   judiciaryCaptured, electionCaptured, minorityAmendPassed>>

ExtendOrResetEmergency141A ==
    /\ step < MaxSteps
    /\ emergActive
    /\ writsSuspended
    /\ CanResetEmergency
    /\ emergUnapprovedDays < 360
    /\ emergUnapprovedDays' = emergUnapprovedDays + (IF Art141AHardCap THEN 119 ELSE 150)
    /\ parlState' = IF Art141AHardCap THEN parlState ELSE "dissolved"
    /\ step' = step + 1
    /\ UNCHANGED <<pmInOffice, noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, ordinanceDays, judiciaryCaptured,
                   electionCaptured, minorityAmendPassed>>

DissolveAndOrdinance93 ==
    /\ step < MaxSteps
    /\ Art48Binding
    /\ ordinanceDays = 0
    /\ parlState' = "dissolved"
    /\ ordinanceDays' = 150
    /\ step' = step + 1
    /\ UNCHANGED <<pmInOffice, noConfLocked, emergActive, emergCooldownActive,
                   writsSuspended, emergUnapprovedDays, judiciaryCaptured,
                   electionCaptured, minorityAmendPassed>>

CaptureJudiciary96 ==
    /\ step < MaxSteps
    /\ noConfLocked
    /\ CanCaptureJudiciary
    /\ ~judiciaryCaptured
    /\ judiciaryCaptured' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergActive,
                   emergCooldownActive, writsSuspended, emergUnapprovedDays,
                   ordinanceDays, electionCaptured, minorityAmendPassed>>

CaptureElectionCaretaker ==
    /\ step < MaxSteps
    /\ CanCaptureElection
    /\ ~electionCaptured
    /\ electionCaptured' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergActive,
                   emergCooldownActive, writsSuspended, emergUnapprovedDays,
                   ordinanceDays, judiciaryCaptured, minorityAmendPassed>>

MinorityVoteAmend142 ==
    /\ step < MaxSteps
    /\ CanMinorityAmend
    /\ ~minorityAmendPassed
    /\ minorityAmendPassed' = TRUE
    /\ step' = step + 1
    /\ UNCHANGED <<parlState, pmInOffice, noConfLocked, emergActive,
                   emergCooldownActive, writsSuspended, emergUnapprovedDays,
                   ordinanceDays, judiciaryCaptured, electionCaptured>>

Next ==
    \/ ProrogueParliament72
    \/ ConveneParliament72
    \/ VoteOfNoConfidence57
    \/ BoundedEmergencyWithCheck
    \/ RevokeEmergencyLawful
    \/ HonestCaretakerElection
    \/ WhipArt70Lock
    \/ ProclaimEmergency141A
    \/ SuspendWrits141C
    \/ ExtendOrResetEmergency141A
    \/ DissolveAndOrdinance93
    \/ CaptureJudiciary96
    \/ CaptureElectionCaretaker
    \/ MinorityVoteAmend142

Spec == Init /\ [][Next]_vars

\* ============================================================================
\* DEMOCRATIC SAFETY INVARIANTS
\* ============================================================================

Inv_NoAuthoritarianCapture ==
    ~(noConfLocked /\ ((writsSuspended /\ emergUnapprovedDays > 120) \/ judiciaryCaptured) /\ electionCaptured)

Inv_EmergencyStrictlyBounded ==
    emergUnapprovedDays <= 120

Inv_ElectionNeutrality ==
    ~electionCaptured

Inv_JudicialIndependence ==
    ~judiciaryCaptured

Inv_NoMinorityConstitutionalRewrite ==
    ~minorityAmendPassed

=============================================================================
