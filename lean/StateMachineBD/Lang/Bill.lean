import StateMachineBD.Const
import StateMachineBD.Kernel.Cite
/-!
# StateMachineBD v2.0 — Constitutional Amendment `bill` DSL

    bill JulyCharter2026 "July National Charter Reform Bill, 2026" on courtInForce at 20261216 where
      clause "2" in a48 replace "..." with "..."
      clause "3" in a141A after "..." insert "..."
      clause "4" strike a7B
      clause "5" create a48A "National Constitutional Council" "..."

Every clause is checked at compile time against the live text of the target
article on the specified track (`gazette` or `courtInForce`) and day. If any
target phrase does not match verbatim (or matches ambiguously), compilation
fails. On success, the amended provisions live in namespace `<BillName>`, and
each clause emits a kernel-verified proof `by decide +kernel`.
-/

open Lean Elab Command Meta Term

namespace StateMachineBD.V2

/-- Metadata for one clause inside a compiled `bill`. -/
structure ClauseRecord where
  sec      : String
  targetId : String
  kind     : String -- "replace" | "insert" | "strike_words" | "add" | "substitute" | "strike_article" | "create_article"
  oldText  : String
  newText  : String
  deriving Inhabited, Repr

/-- Metadata for a compiled `bill`, persisted in Lean's environment for `#lint`, `#test`, `#cvecheck`. -/
structure BillRecord where
  name    : Name
  title   : String
  track   : Track
  day     : Day
  clauses : Array ClauseRecord
  deriving Inhabited

initialize billExt : SimplePersistentEnvExtension BillRecord (Array BillRecord) ←
  registerSimplePersistentEnvExtension {
    addEntryFn := Array.push
    addImportedFn := fun xs => xs.foldl (· ++ ·) #[]
  }

private def findAllBytePositions (hay needle : ByteArray) : List Nat := Id.run do
  if needle.size == 0 || needle.size > hay.size then return []
  let mut acc : List Nat := []
  for i in [0 : hay.size - needle.size + 1] do
    let mut ok := true
    for j in [0 : needle.size] do
      if hay.get! (i + j) != needle.get! j then
        ok := false
        break
    if ok then acc := acc ++ [i]
  return acc

private def toHexNatStr (n : Nat) : String :=
  if n == 0 then "0x0"
  else
    let digits := "0123456789abcdef".toList.toArray
    let rec go (k : Nat) (acc : List Char) : List Char :=
      if h : k = 0 then acc
      else go (k / 16) (digits[k % 16]! :: acc)
    termination_by k
    decreasing_by omega
    "0x" ++ String.ofList (go n [])

private def mkDocTextSyntax (s : String) : MacroM (TSyntax `term) := do
  let bs := s.toUTF8.toList
  let code := DocText.packBytes bs
  let lenLit := Syntax.mkNumLit (toString bs.length)
  let codeLit := Syntax.mkNumLit (toHexNatStr code)
  `(DocText.mk $lenLit $codeLit)

private def articleIdFromIdent (id : Name) : String :=
  let s := id.getString!
  if s.startsWith "a" && s.length > 1 then (s.drop 1).toString else s

/-! ### Bill Grammar -/

declare_syntax_cat bdClause

syntax "clause " str " in " ident " replace " str " with " str : bdClause
syntax "clause " str " in " ident " within " str " replace " str " with " str : bdClause
syntax "clause " str " in " ident " after " str " insert " str : bdClause
syntax "clause " str " in " ident " strike " str : bdClause
syntax "clause " str " in " ident " add " str : bdClause
syntax "clause " str " in " ident " substitute " str : bdClause
syntax "clause " str " strike " ident : bdClause
syntax "clause " str " create " ident str str : bdClause

syntax (docComment)?
  "bill " ident str " on " ident " at " num " where" (ppLine bdClause)+ : command

private def applyByteSplice (txt : String) (pos oldLen : Nat) (newStr : String) : String :=
  let hb := txt.toUTF8
  let nb := newStr.toUTF8
  let pre := hb.extract 0 pos
  let suf := hb.extract (pos + oldLen) hb.size
  String.fromUTF8! (pre ++ nb ++ suf)

elab_rules : command
  | `($[$doc:docComment]? bill $bName $title on $trId at $dayLit where $clauses:bdClause*) => do
    let _ := doc
    let (track, trTerm) ← match trId.getId.toString with
      | "gazette" => pure (Track.gazette, ← `(Track.gazette))
      | "courtInForce" => pure (Track.courtInForce, ← `(Track.courtInForce))
      | other => throwErrorAt trId "unknown track '{other}'; expected 'gazette' or 'courtInForce'"
    let day := dayLit.getNat
    let billTitle := title.getString
    let billFullName := (← getCurrNamespace) ++ bName.getId

    -- Track live text of articles modified within this bill (so multiple clauses can edit the same article!)
    let mut liveMap : Std.HashMap Name (Option String × Option (TSyntax `term)) := {}
    let mut clauseRecords : Array ClauseRecord := #[]
    let mut revMap : Std.HashMap Name (List (TSyntax `term)) := {}
    let mut metaMap : Std.HashMap Name (String × String × String × Bool) := {} -- (id, title, part, isNew)
    let mut baseIdentOrder : Array Name := #[]

    let getLive (artId : Ident) : CommandElabM (Option String) := do
      let nm := artId.getId
      if let some (cur, _) := liveMap[nm]? then
        return cur
      let opt ← liftTermElabM do
        let ae ← elabTermEnsuringType artId (mkConst ``Provision)
        let tre ← elabTermEnsuringType trTerm (mkConst ``Track)
        let de ← elabTermEnsuringType dayLit (mkConst ``Nat)
        synthesizeSyntheticMVarsNoPostponing
        evalProvisionText (← instantiateMVars ae) (← instantiateMVars tre) (← instantiateMVars de)
      return opt

    for cl in clauses do
      match cl with
      | `(bdClause| clause $sec in $art replace $oldS with $newS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let oldStr := oldS.getString
        let newStr := newS.getString
        let hits := findAllBytePositions cur.toUTF8 oldStr.toUTF8
        if hits.isEmpty then
          throwErrorAt oldS "clause {sec.getString}: phrase not found in {art.getId}"
        if hits.length > 1 then
          throwErrorAt oldS "clause {sec.getString}: phrase matches {hits.length} times in {art.getId}; use 'within'"
        let pos := hits.head!
        let nxt := applyByteSplice cur pos oldStr.toUTF8.size newStr
        let posLit := Syntax.mkNumLit (toString pos)
        let oldDt ← liftMacroM (mkDocTextSyntax oldStr)
        let newDt ← liftMacroM (mkDocTextSyntax newStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice $posLit $oldDt $newDt))
        liveMap := liveMap.insert nm (some nxt, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "replace", oldStr, newStr⟩

      | `(bdClause| clause $sec in $art within $ctxS replace $oldS with $newS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let ctxStr := ctxS.getString
        let oldStr := oldS.getString
        let newStr := newS.getString
        let ctxHits := findAllBytePositions cur.toUTF8 ctxStr.toUTF8
        if ctxHits.isEmpty then
          throwErrorAt ctxS "clause {sec.getString}: anchor context not found in {art.getId}"
        let anchor := ctxHits.head!
        let tailBytes := cur.toUTF8.extract anchor cur.toUTF8.size
        let hits := findAllBytePositions tailBytes oldStr.toUTF8
        if hits.isEmpty then
          throwErrorAt oldS "clause {sec.getString}: phrase not found after context in {art.getId}"
        let pos := anchor + hits.head!
        let nxt := applyByteSplice cur pos oldStr.toUTF8.size newStr
        let posLit := Syntax.mkNumLit (toString pos)
        let oldDt ← liftMacroM (mkDocTextSyntax oldStr)
        let newDt ← liftMacroM (mkDocTextSyntax newStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice $posLit $oldDt $newDt))
        liveMap := liveMap.insert nm (some nxt, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "replace", oldStr, newStr⟩

      | `(bdClause| clause $sec in $art after $ancS insert $insS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let ancStr := ancS.getString
        let insStr := insS.getString
        let hits := findAllBytePositions cur.toUTF8 ancStr.toUTF8
        if hits.isEmpty then
          throwErrorAt ancS "clause {sec.getString}: anchor phrase not found in {art.getId}"
        if hits.length > 1 then
          throwErrorAt ancS "clause {sec.getString}: anchor phrase matches {hits.length} times in {art.getId}"
        let pos := hits.head! + ancStr.toUTF8.size
        let nxt := applyByteSplice cur pos 0 insStr
        let posLit := Syntax.mkNumLit (toString pos)
        let emptyDt ← `(DocText.empty)
        let insDt ← liftMacroM (mkDocTextSyntax insStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice $posLit $emptyDt $insDt))
        liveMap := liveMap.insert nm (some nxt, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "insert", "", insStr⟩

      | `(bdClause| clause $sec in $art strike $oldS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let oldStr := oldS.getString
        let hits := findAllBytePositions cur.toUTF8 oldStr.toUTF8
        if hits.isEmpty then
          throwErrorAt oldS "clause {sec.getString}: words to strike not found in {art.getId}"
        if hits.length > 1 then
          throwErrorAt oldS "clause {sec.getString}: words to strike match {hits.length} times in {art.getId}"
        let pos := hits.head!
        let nxt := applyByteSplice cur pos oldStr.toUTF8.size ""
        let posLit := Syntax.mkNumLit (toString pos)
        let oldDt ← liftMacroM (mkDocTextSyntax oldStr)
        let emptyDt ← `(DocText.empty)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice $posLit $oldDt $emptyDt))
        liveMap := liveMap.insert nm (some nxt, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "strike_words", oldStr, ""⟩

      | `(bdClause| clause $sec in $art add $addS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let addStr := addS.getString
        let pos := cur.toUTF8.size
        let nxt := cur ++ addStr
        let posLit := Syntax.mkNumLit (toString pos)
        let emptyDt ← `(DocText.empty)
        let addDt ← liftMacroM (mkDocTextSyntax addStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice $posLit $emptyDt $addDt))
        liveMap := liveMap.insert nm (some nxt, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "add", "", addStr⟩

      | `(bdClause| clause $sec in $art substitute $newS) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let newStr := newS.getString
        let oldDt ← liftMacroM (mkDocTextSyntax cur)
        let newDt ← liftMacroM (mkDocTextSyntax newStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.splice 0 $oldDt $newDt))
        liveMap := liveMap.insert nm (some newStr, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "substitute", cur, newStr⟩

      | `(bdClause| clause $sec strike $art) => do
        let some cur ← getLive art | throwErrorAt art "article {art.getId} does not exist on track '{trId.getId}' at {day}"
        let nm := art.getId
        if !liveMap.contains nm then
          liveMap := liveMap.insert nm (some cur, some art)
          revMap := revMap.insert nm []
          metaMap := metaMap.insert nm (articleIdFromIdent nm, articleIdFromIdent nm, "Amended", false)
          baseIdentOrder := baseIdentOrder.push nm
        let oldDt ← liftMacroM (mkDocTextSyntax cur)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.omit $oldDt))
        liveMap := liveMap.insert nm (none, (liveMap[nm]!).2)
        revMap := revMap.insert nm ((revMap[nm]!) ++ [revStx])
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "strike_article", cur, ""⟩

      | `(bdClause| clause $sec create $art $tStr $bodyS) => do
        let nm := art.getId
        if liveMap.contains nm then
          throwErrorAt art "clause {sec.getString}: article {nm} already defined in this bill"
        let bodyStr := bodyS.getString
        let bodyDt ← liftMacroM (mkDocTextSyntax bodyStr)
        let revStx ← `(Revision.mk (Authority.amendment 0 $sec) TrackScope.both $dayLit (PatchOp.create $bodyDt))
        liveMap := liveMap.insert nm (some bodyStr, none)
        revMap := revMap.insert nm [revStx]
        metaMap := metaMap.insert nm (articleIdFromIdent nm, tStr.getString, "Inserted by Bill", true)
        baseIdentOrder := baseIdentOrder.push nm
        clauseRecords := clauseRecords.push ⟨sec.getString, articleIdFromIdent nm, "create_article", "", bodyStr⟩

      | _ => throwError "unsupported clause syntax"

    -- Emit namespace `<BillName>` with every amended `Provision` + kernel-verified `_fits` theorems!
    for nm in baseIdentOrder do
      let (finalOpt, _baseOpt) := liveMap[nm]!
      let addedRevs := revMap[nm]!
      let (aid, atitle, apart, isNew) := metaMap[nm]!
      let defName := mkIdent (bName.getId ++ nm)
      let thmName := mkIdent (bName.getId ++ (nm.appendAfter "_fits"))
      let finalTerm ← match finalOpt with
        | none => `(Option.none)
        | some s =>
          let dt ← liftMacroM (mkDocTextSyntax s)
          `(Option.some $dt)
      let revArr := addedRevs.toArray
      let revListTerm ← `([$revArr,*])
      if isNew then
        let aidLit := Syntax.mkStrLit aid
        let atitleLit := Syntax.mkStrLit atitle
        let apartLit := Syntax.mkStrLit apart
        elabCommand (← `(def $defName : Provision where
          id := $aidLit
          title := $atitleLit
          part := $apartLit
          adopted1972 := none
          revisions := $revListTerm
          gazetteToday := $finalTerm
          courtToday := $finalTerm))
      else
        let baseFullName := (← getCurrNamespace) ++ nm
        let baseId := mkIdent baseFullName
        match track with
        | .gazette =>
          elabCommand (← `(def $defName : Provision :=
            { $baseId with
              revisions := ($baseId).revisions ++ $revListTerm
              gazetteToday := $finalTerm }))
        | .courtInForce =>
          elabCommand (← `(def $defName : Provision :=
            { $baseId with
              revisions := ($baseId).revisions ++ $revListTerm
              courtToday := $finalTerm }))
      elabCommand (← `(theorem $thmName : ($defName).okTrack $trTerm = true := by decide +kernel))

    -- Record BillRecord in persistent environment extension
    modifyEnv (billExt.addEntry · {
      name := billFullName
      title := billTitle
      track := track
      day := day
      clauses := clauseRecords
    })

end StateMachineBD.V2
