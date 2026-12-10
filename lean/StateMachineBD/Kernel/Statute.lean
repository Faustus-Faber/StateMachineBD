import StateMachineBD.Kernel.Cite
/-!
# StateMachineBD v2.0 — External Statutory Enactment Macro (`enactment`)

    enactment penal_s230 "The Penal Code, 1860, s. 230" at 18601006
      source "https://bdlaws.minlaw.gov.bd/act-details-11.html" sha "c863519d6af20e0c"
      text "..."

Registers any official Bangladesh Act excerpt (Penal Code, CrPC, Income Tax Act,
Finance Ordinance) with its official URL and SHA-256 hash as a first-class
`Provision` that can be quoted with `quote_bd`, scanned, and reasoned about.
-/

open Lean Elab Command

namespace StateMachineBD.V2

structure ProvenanceNote where
  url : String
  sha : String
  deriving Repr, DecidableEq, Inhabited

structure EnactmentRecord where
  name  : Name
  title : String
  day   : Day
  prov  : ProvenanceNote
  deriving Inhabited

initialize enactmentExt : SimplePersistentEnvExtension EnactmentRecord (Array EnactmentRecord) ←
  registerSimplePersistentEnvExtension {
    addEntryFn := Array.push
    addImportedFn := fun xs => xs.foldl (· ++ ·) #[]
  }

syntax (docComment)?
  "enactment " ident str " at " num ppLine
  &"source " str &" sha " str ppLine
  &"text " str : command

elab_rules : command
  | `($[$doc:docComment]? enactment $n $t at $d source $u sha $h text $w) => do
    elabCommand (← `($[$doc:docComment]? def $n : Provision where
      id := $t
      title := $t
      part := "Central Statute"
      adopted1972 := some (bd!$w)
      revisions := []
      gazetteToday := some (bd!$w)
      courtToday := some (bd!$w)))
    modifyEnv (enactmentExt.addEntry · {
      name := (← getCurrNamespace) ++ n.getId
      title := t.getString
      day := d.getNat
      prov := ⟨u.getString, h.getString⟩
    })

end StateMachineBD.V2
