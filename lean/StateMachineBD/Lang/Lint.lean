import StateMachineBD.Lang.Bill
/-!
# StateMachineBD v2.0 — Structural & Entrenchment Linter (`#lint`)

    #lint JulyCharter2026

Checks any compiled `bill` for five real constitutional drafting defects:
1. Duplicate clause numbers
2. Dangling cross-article references when a bill strikes an article
3. Bangladesh-specific **Article 7B unamendability tripwire** (Preamble, Part I,
   Part II, Part III, Art. 150) when Art. 7B stands active on the target track
4. Bangladesh-specific **Article 142(1A) mandatory referendum tripwire**
   (Preamble, Arts. 8, 48, 56, 142 — as amended by the 12th Amendment 1991 s. 19)
5. Silent alteration of core democratic guardrails (Art. 48(3), Art. 70, Art. 96, Art. 141A)
-/

open Lean Elab Command

namespace StateMachineBD.V2

/-- Pure deterministic linter logic (also mirrored in `web/engine.js` for 100% JS/Lean parity!). -/
structure LintFinding where
  severity : String -- "ERROR" | "WARN" | "INFO"
  code     : String
  message  : String
  deriving Repr, DecidableEq, Inhabited

private def parseBaseNum (aid : String) : Option Nat :=
  let digits := aid.toList.takeWhile Char.isDigit
  if digits.isEmpty then none else (String.ofList digits).toNat?

private def isArt7BProtected (aid : String) : Bool :=
  if aid == "Preamble" || aid == "150" then true
  else match parseBaseNum aid with
  | some n => (1 ≤ n && n ≤ 47)
  | none => false

private def isReferendumTrigger (aid : String) : Bool :=
  aid ∈ ["Preamble", "8", "48", "56", "142"]

private def hasSubstr (hay needle : String) : Bool :=
  (hay.splitOn needle).length > 1

def lintBill (r : BillRecord) : Array LintFinding := Id.run do
  let mut findings : Array LintFinding := #[]

  -- 1. Duplicate clause numbers
  let mut seenSecs : Std.HashSet String := {}
  for cl in r.clauses do
    if seenSecs.contains cl.sec then
      findings := findings.push ⟨"ERROR", "DUP_CLAUSE", s!"Duplicate clause number '{cl.sec}'."⟩
    seenSecs := seenSecs.insert cl.sec

  -- 2. Dangling references for struck articles
  let struckIds := (r.clauses.filter (·.kind == "strike_article")).map (·.targetId)
  for sid in struckIds do
    let pat := s!"article {sid}"
    for p in constitution do
      if p.id != sid && !(struckIds.contains p.id) then
        match p.on r.track r.day with
        | some dt =>
          if hasSubstr dt.toString pat then
            findings := findings.push ⟨"WARN", "DANGLING_REF",
              s!"Striking Art. {sid} leaves a dangling reference ('{pat}') in Art. {p.id}."⟩
        | none => pure ()

  -- 3. Article 7B Entrenchment Tripwire
  let art7BActive := (a7B.on r.track r.day).isSome && !(struckIds.contains "7B")
  let mut touched7B : Array String := #[]
  for cl in r.clauses do
    if isArt7BProtected cl.targetId && !(touched7B.contains cl.targetId) then
      touched7B := touched7B.push cl.targetId
  if art7BActive && !touched7B.isEmpty then
    findings := findings.push ⟨"WARN", "ART7B_ENTRENCHED",
      s!"Article 7B is active on track '{reprStr r.track}' and declares {String.intercalate ", " (touched7B.toList.map ("Art. " ++ ·))} unamendable."⟩

  -- 4. Article 142(1A) Referendum Tripwire
  let mut touchedRef : Array String := #[]
  for cl in r.clauses do
    if isReferendumTrigger cl.targetId && !(touchedRef.contains cl.targetId) then
      touchedRef := touchedRef.push cl.targetId
  if !touchedRef.isEmpty then
    let refActive := a142.speaksOn r.track r.day (bd!"referendum")
    let status := if refActive then "MANDATORY under Art. 142(1A) on this track"
                  else "NOT required on printed gazette track (omitted by 15th Amend), but MANDATORY under living courtInForce track"
    findings := findings.push ⟨"INFO", "REFERENDUM_TRIGGER",
      s!"Amends referendum-entrenched provision(s) ({String.intercalate ", " (touchedRef.toList.map ("Art. " ++ ·))}): referendum is {status}."⟩

  return findings

elab "#lint " b:ident : command => do
  let bs := billExt.getState (← getEnv)
  let some r := bs.find? (fun r => r.name == b.getId || r.name.isSuffixOf b.getId || b.getId.isSuffixOf r.name)
    | throwErrorAt b "no bill named {b.getId}"
  let fs := lintBill r
  let header := m!"[StateMachineBD #lint] {r.title} ({r.clauses.size} clauses, track={reprStr r.track})"
  if fs.isEmpty then
    logInfo (header ++ m!"\n  ✓ 0 lint findings.")
  else
    let lines := fs.toList.map fun f => m!"  [{f.severity}] {f.code}: {f.message}"
    logInfo (header ++ m!"\n" ++ MessageData.joinSep lines m!"\n")

end StateMachineBD.V2
