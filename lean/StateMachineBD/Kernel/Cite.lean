import StateMachineBD.Kernel.Temporal
/-!
# StateMachineBD v2.0 — Zero-Drift Compile-Time Quotation Macro (`quote_bd`)

    quote_bd s_sjc : a96 on courtInForce at 20261216 says "Supreme Judicial Council"
    quote_bd s_16th : a96 on gazette at 20261216 says "two-thirds of the total number"

Elaborates to a kernel-verified theorem asserting that those exact UTF-8 bytes
stand in article `a` on track `tr` on day `d`. If a single character drifts
from the law, the file refuses to compile.
-/

open Lean Elab Command Meta Term

namespace StateMachineBD.V2

/-- Proposition: verbatim bytes `q` stand in provision `p` on track `tr` on day `d`. -/
def QuotesOn (p : Provision) (tr : Track) (d : Day) (q : DocText) : Prop :=
  ∃ t i, p.on tr d = some t ∧ t.has i q = true

def quotesAt (p : Provision) (tr : Track) (d : Day) (i : Nat) (q : DocText) : Bool :=
  match p.on tr d with
  | some t => t.has i q
  | none => false

theorem quotes_of_at {p : Provision} {tr : Track} {d : Day} {i : Nat} {q : DocText}
    (h : quotesAt p tr d i q = true) : QuotesOn p tr d q := by
  unfold quotesAt at h
  cases hon : p.on tr d with
  | none => simp [hon] at h
  | some t =>
    simp only [hon] at h
    exact ⟨t, i, hon, h⟩

/-- Every `QuotesOn` proof witnesses exact UTF-8 byte-slice equality. -/
theorem QuotesOn.bytes {p : Provision} {tr : Track} {d : Day} {q : DocText}
    (h : QuotesOn p tr d q) :
    ∃ t i, p.on tr d = some t ∧ (t.bytes.drop i).take q.len = q.bytes := by
  obtain ⟨t, i, h1, h2⟩ := h
  exact ⟨t, i, h1, DocText.has_sound h2⟩

private def findByteSlice (hay needle : ByteArray) : Option Nat := Id.run do
  if needle.size > hay.size then return none
  for i in [0 : hay.size - needle.size + 1] do
    let mut ok := true
    for j in [0 : needle.size] do
      if hay.get! (i + j) != needle.get! j then
        ok := false
        break
    if ok then return some i
  return none

unsafe def evalProvisionTextUnsafe (p tr d : Expr) : MetaM (Option String) := do
  let e ← mkAppM ``Option.map #[mkConst ``DocText.toString, ← mkAppM ``Provision.on #[p, tr, d]]
  evalExpr (Option String) (← mkAppM ``Option #[mkConst ``String]) e

/-- Elaborator-only helper to locate the byte offset; the emitted theorem is checked
    100% by Lean's trusted kernel via `decide +kernel` (never trusted!). -/
@[implemented_by evalProvisionTextUnsafe]
opaque evalProvisionText (p tr d : Expr) : MetaM (Option String)

syntax (name := quoteBdCmd) (docComment)?
  "quote_bd " ident " : " term:max " on " ident " at " term:max " says " str : command

elab_rules : command
  | `($[$doc:docComment]? quote_bd $n : $p on $tr at $d says $q) => do
    let trTerm ← match tr.getId.toString with
      | "gazette" => `(Track.gazette)
      | "courtInForce" => `(Track.courtInForce)
      | other => throwErrorAt tr "unknown track '{other}'; expected 'gazette' or 'courtInForce'"
    let pos ← liftTermElabM do
      let pe  ← elabTermEnsuringType p (mkConst ``Provision)
      let tre ← elabTermEnsuringType trTerm (mkConst ``Track)
      let de  ← elabTermEnsuringType d (mkConst ``Nat)
      synthesizeSyntheticMVarsNoPostponing
      let some txt ← evalProvisionText (← instantiateMVars pe) (← instantiateMVars tre) (← instantiateMVars de)
        | throwErrorAt p "provision does not exist on track '{tr.getId}' on that day"
      let some i := findByteSlice txt.toUTF8 q.getString.toUTF8
        | throwErrorAt q "exact quotation not found on track '{tr.getId}'. Provision reads:\n{txt}"
      return i
    let iLit := Syntax.mkNumLit (toString pos)
    elabCommand (← `($[$doc:docComment]? theorem $n : QuotesOn $p $trTerm $d (bd!$q) :=
      quotes_of_at (i := $iLit) (by decide +kernel)))

end StateMachineBD.V2
