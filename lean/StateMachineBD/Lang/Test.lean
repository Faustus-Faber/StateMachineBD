import StateMachineBD.Lang.Bill
/-!
# StateMachineBD v2.0 — Kernel-Checked Constitutional Charter Tests (`test` & `#test`)

    /-- The Supreme Judicial Council governs judicial removal on living court law. -/
    test sjc_in_force : a96.speaksOn .courtInForce auditDay bd!"Supreme Judicial Council"

Declaring a `test` proves it holds on today's Constitution via `by decide +kernel`.
Running `#test <BillName>` re-evaluates EVERY registered test inside Lean's
trusted kernel (`Kernel.whnf`) with `<BillName>`'s amended provisions shadowed
in scope, immediately listing every constitutional guarantee the bill changes.
-/

open Lean Elab Command Meta Term

namespace StateMachineBD.V2

structure CharterTestRecord where
  name : Name
  doc  : String
  stx  : Syntax
  ns   : Name
  deriving Inhabited

initialize charterTestExt : SimplePersistentEnvExtension CharterTestRecord (Array CharterTestRecord) ←
  registerSimplePersistentEnvExtension {
    addEntryFn := Array.push
    addImportedFn := fun xs => xs.foldl (· ++ ·) #[]
  }

syntax docComment "test " ident " : " term : command

/-- Ask Lean's trusted kernel (`Kernel.whnf`) to evaluate a closed `Bool` expression. -/
def askKernelBool (e : Expr) : MetaM Bool := do
  let r ← ofExceptKernelException (Kernel.whnf (← getEnv) {} e)
  if r.isConstOf ``Bool.true then return true
  if r.isConstOf ``Bool.false then return false
  throwError "kernel did not reduce test to Bool: {r}"

elab_rules : command
  | `($doc:docComment test $n : $t) => do
    elabCommand (← `($doc:docComment theorem $n : ($t : Bool) = true := by decide +kernel))
    let d ← getDocStringText doc
    modifyEnv (charterTestExt.addEntry · {
      name := (← getCurrNamespace) ++ n.getId
      doc  := d.trimAscii.toString
      stx  := t
      ns   := ← getCurrNamespace
    })

/-- Re-run every Charter test inside bill namespace `billName` via `Kernel.whnf`. -/
def runCharterTests (billName : Name) : CommandElabM (Nat × Array CharterTestRecord) := do
  let ts := charterTestExt.getState (← getEnv)
  let mut fell : Array CharterTestRecord := #[]
  for t in ts do
    let ok ← liftTermElabM <|
      withTheReader Core.Context (fun c => { c with currNamespace := billName, openDecls := .simple t.ns [] :: c.openDecls }) do
        let e ← elabTermEnsuringType t.stx (mkConst ``Bool)
        synthesizeSyntheticMVarsNoPostponing
        askKernelBool (← instantiateMVars e)
    unless ok do
      fell := fell.push t
  return (ts.size, fell)

elab "#test " b:ident : command => do
  let bs := billExt.getState (← getEnv)
  let some r := bs.find? (fun r => r.name == b.getId || r.name.isSuffixOf b.getId || b.getId.isSuffixOf r.name)
    | throwErrorAt b "no bill named {b.getId}"
  let (n, fell) ← runCharterTests r.name
  let lines := fell.toList.map fun t => m!"  ✗ {t.name.componentsRev.head!}: {t.doc}"
  let body := if fell.isEmpty then m!"  ✓ All {n} constitutional charter tests still hold."
              else MessageData.joinSep lines m!"\n"
  logInfo (m!"[StateMachineBD #test] {r.title}\n{n} charter tests: {n - fell.size} hold, {fell.size} changed:\n" ++ body)

end StateMachineBD.V2
