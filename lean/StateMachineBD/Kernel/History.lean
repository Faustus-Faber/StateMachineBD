import StateMachineBD.Kernel.Bytes
/-!
# StateMachineBD v2.0 — Dual-Track Branching Constitutional History Kernel

Unlike linear single-track constitutional replay, Bangladesh's constitutional
history splits into two authoritative tracks whenever the Supreme Court strikes
down or revives an Amendment that the Ministry of Law portal (`bdlaws.minlaw.gov.bd`)
still prints differently (e.g., 16th Amendment Art. 96 voided Oct 20, 2024;
13th Amendment Caretaker Govt Arts. 58B–58E revived Nov 20, 2025; 15th Amendment
Art. 142 referendum & Arts. 7A/7B partially struck Dec 17, 2024; plus 5 official
`bdlaws` portal printing typos).

Every `Provision` stores its 1972 adopted text, ordered dated `Revision`s tagged
with a `TrackScope`, and its two 2026 endpoints (`gazetteToday` and `courtToday`).
Lean's kernel proves BOTH tracks replay byte-for-byte (`Provision.ok = true`)
and tracks byte-level provenance (`Provision.accounted = true`).
-/

namespace StateMachineBD.V2

/-- Calendar date encoded as `YYYYMMDD` (e.g., `19721216` = 16 Dec 1972). -/
abbrev Day := Nat

/-- Commencement of the Constitution of Bangladesh (Art. 153(1): 16 Dec 1972). -/
def commencementDay : Day := 19721216

/-- Audit reference date (54th Victory Day & Constitutional Anniversary: 16 Dec 2026). -/
def auditDay : Day := 20261216

/-- Which constitutional track we are evaluating on a given calendar day. -/
inductive Track where
  | gazette
  | courtInForce
  deriving DecidableEq, Repr, Inhabited

/-- Which track(s) a historical revision applies to. -/
inductive TrackScope where
  | both
  | gazetteOnly
  | courtOnly
  deriving DecidableEq, Repr, Inhabited

def TrackScope.applies (sc : TrackScope) (tr : Track) : Bool :=
  match sc, tr with
  | .both, _ => true
  | .gazetteOnly, .gazette => true
  | .courtOnly, .courtInForce => true
  | _, _ => false

/-- Provenance of every byte in the Constitution. -/
inductive Authority where
  | original1972
  | amendment (num : Nat) (sec : String)
  | proclamation (name : String)
  | supremeCourt (caseName : String)
  | portalDrift (note : String)
  deriving DecidableEq, Repr, Inhabited

/-- Atomic byte-level edit operation. -/
inductive PatchOp where
  | create (body : DocText)
  | omit (expected : DocText)
  | splice (pos : Nat) (old new : DocText)
  deriving DecidableEq, Repr, Inhabited

/-- One dated constitutional revision. -/
structure Revision where
  auth  : Authority
  scope : TrackScope
  day   : Day
  op    : PatchOp
  deriving DecidableEq, Repr, Inhabited

/-- Apply one `PatchOp` to an optional article state. -/
def PatchOp.apply : Option DocText → PatchOp → Option (Option DocText)
  | none, .create t => some (some t)
  | some t, .omit exp => if t == exp then some none else none
  | some t, .splice pos old new => (t.splice pos old new).map some
  | _, _ => none

/-- Replay a list of revisions in order. Returns `none` if ANY edit fails to match verbatim. -/
def replayList : Option DocText → List Revision → Option (Option DocText)
  | cur, [] => some cur
  | cur, r :: rs =>
    match r.op.apply cur with
    | some nxt => replayList nxt rs
    | none => none

/-- A constitutional provision with full 1972 → 2026 dual-track history. -/
structure Provision where
  id           : String
  title        : String
  part         : String
  adopted1972  : Option DocText
  revisions    : List Revision
  gazetteToday : Option DocText
  courtToday   : Option DocText
  deriving DecidableEq, Repr, Inhabited

namespace Provision

/-- Revisions relevant to track `tr` with `day ≤ d`. -/
def revsOn (p : Provision) (tr : Track) (d : Day) : List Revision :=
  p.revisions.filter fun r => r.scope.applies tr && decide (r.day ≤ d)

/-- All revisions relevant to track `tr`. -/
def revsFor (p : Provision) (tr : Track) : List Revision :=
  p.revisions.filter fun r => r.scope.applies tr

/-- Check that revision dates on a track are non-decreasing and ≥ commencementDay. -/
def datesOrdered : Day → List Revision → Bool
  | _, [] => true
  | prev, r :: rs => decide (prev ≤ r.day) && datesOrdered r.day rs

/-- Replay track `tr` up to day `d`, returning `none` if absent (or if replay failed). -/
def on (p : Provision) (tr : Track) (d : Day) : Option DocText :=
  if d < commencementDay then none
  else
    match replayList p.adopted1972 (p.revsOn tr d) with
    | some state => state
    | none => none

/-- Exact track replay verification: dates ordered, every single edit matches verbatim,
    and final byte state equals the declared 2026 endpoint. -/
def okTrack (p : Provision) (tr : Track) : Bool :=
  let rs := p.revsFor tr
  let target := match tr with | .gazette => p.gazetteToday | .courtInForce => p.courtToday
  datesOrdered commencementDay rs &&
  match replayList p.adopted1972 rs with
  | some finalState => decide (finalState == target)
  | none => false

/-- Dual-track soundness: BOTH official portal (`gazette`) AND living Supreme Court
    (`courtInForce`) histories replay verbatim from 16 Dec 1972 to 16 Dec 2026. -/
def ok (p : Provision) : Bool :=
  p.okTrack .gazette && p.okTrack .courtInForce

/-- Does the official `bdlaws` gazette diverge from binding Supreme Court law on day `d`? -/
def driftsOn (p : Provision) (d : Day) : Bool :=
  decide (p.on .gazette d != p.on .courtInForce d)

/-- Is this divergence a **substantive judicial-override drift** (i.e., a Supreme Court
    verdict altered living law on `courtInForce` by day `d`, while `bdlaws` prints superseded text)? -/
def hasJudicialDrift (p : Provision) (d : Day) : Bool :=
  p.driftsOn d &&
  p.revisions.any fun r =>
    match r.auth with
    | .supremeCourt _ => decide (r.day ≤ d)
    | _ => false

/-- Is this divergence a **purely textual / typographical print drift** (no judicial override;
    divergence stems strictly from official `bdlaws` portal/PDF printing errors)? -/
def hasTypoOnlyDrift (p : Provision) (d : Day) : Bool :=
  p.driftsOn d && !p.hasJudicialDrift d

/-! ### Byte-Level Provenance (`blame` & `accounted`) -/

/-- Run-length provenance span: `count` contiguous bytes authored by `auth`. -/
structure Span where
  len  : Nat
  auth : Authority
  deriving DecidableEq, Repr

def spansTotal (xs : List Span) : Nat :=
  xs.foldl (fun acc s => acc + s.len) 0

def takeSpans : Nat → List Span → List Span
  | 0, _ => []
  | _, [] => []
  | n, s :: rest =>
    if n < s.len then [⟨n, s.auth⟩]
    else if n == s.len then [s]
    else s :: takeSpans (n - s.len) rest

def dropSpans : Nat → List Span → List Span
  | 0, xs => xs
  | _, [] => []
  | n, s :: rest =>
    if n < s.len then ⟨s.len - n, s.auth⟩ :: rest
    else if n == s.len then rest
    else dropSpans (n - s.len) rest

def applyBlame (cur : Option (List Span)) (r : Revision) : Option (Option (List Span)) :=
  match cur, r.op with
  | none, .create t => some (some (if t.len == 0 then [] else [⟨t.len, r.auth⟩]))
  | some xs, .omit exp => if spansTotal xs == exp.len then some none else none
  | some xs, .splice pos old new =>
    if pos + old.len ≤ spansTotal xs then
      let pre := takeSpans pos xs
      let mid := if new.len == 0 then [] else [⟨new.len, r.auth⟩]
      let suf := dropSpans (pos + old.len) xs
      some (some (pre ++ mid ++ suf))
    else
      none
  | _, _ => none

def blameLoop : Option (List Span) → List Revision → Option (Option (List Span))
  | cur, [] => some cur
  | cur, r :: rs =>
    match applyBlame cur r with
    | some nxt => blameLoop nxt rs
    | none => none

/-- Compute exact run-length byte provenance on track `tr`. -/
def blame (p : Provision) (tr : Track) : Option (Option (List Span)) :=
  let init := p.adopted1972.map fun t => if t.len == 0 then [] else [⟨t.len, .original1972⟩]
  blameLoop init (p.revsFor tr)

/-- Proves every single byte in both 2026 tracks is accounted for by an exact constitutional authority. -/
def accountedTrack (p : Provision) (tr : Track) : Bool :=
  let target := match tr with | .gazette => p.gazetteToday | .courtInForce => p.courtToday
  match p.blame tr, target with
  | some none, none => true
  | some (some xs), some t => decide (spansTotal xs == t.len)
  | _, _ => false

def accounted (p : Provision) : Bool :=
  p.accountedTrack .gazette && p.accountedTrack .courtInForce

end Provision

end StateMachineBD.V2
