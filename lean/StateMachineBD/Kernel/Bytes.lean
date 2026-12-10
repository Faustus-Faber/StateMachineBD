import Lean
/-!
# StateMachineBD v2.0 — Base-256 Verbatim Byte Kernel (`DocText`)

Every constitutional article and statutory excerpt is represented as its exact
UTF-8 byte sequence packed little-endian into a single arbitrary-precision `Nat`.
Because Lean 4's kernel executes `Nat` division/modulo/multiplication via GMP,
exact substring matching (`has`), byte-level splicing (`splice`), and universal
absence scans (`contains`) run natively inside `decide +kernel` with zero
`native_decide` and zero unverified regex assumptions.
-/

namespace StateMachineBD.V2

/-- A verbatim UTF-8 legal text stored as `(byteLength, littleEndianBase256Code)`. -/
structure DocText where
  len  : Nat
  code : Nat
  deriving DecidableEq, Repr, Inhabited

namespace DocText

def empty : DocText := ⟨0, 0⟩

/-- Unpack `n` little-endian base-256 bytes from `c`. -/
def unpackBytes : Nat → Nat → List UInt8
  | 0, _ => []
  | k + 1, c => UInt8.ofNat (c % 256) :: unpackBytes k (c / 256)

/-- Pack a list of bytes little-endian into a single `Nat`. -/
def packBytes : List UInt8 → Nat
  | [] => 0
  | b :: bs => b.toNat + 256 * packBytes bs

def bytes (t : DocText) : List UInt8 := unpackBytes t.len t.code

def ofByteList (bs : List UInt8) : DocText := ⟨bs.length, packBytes bs⟩

def ofString (s : String) : DocText := ofByteList s.toUTF8.toList

def toString (t : DocText) : String :=
  String.fromUTF8! (ByteArray.mk t.bytes.toArray)

/-- Check whether `needle` stands verbatim at byte offset `pos` in `t`. -/
def has (t : DocText) (pos : Nat) (needle : DocText) : Bool :=
  decide (pos + needle.len ≤ t.len) &&
  decide ((t.code / 256 ^ pos) % 256 ^ needle.len == needle.code)

/-- Replace `old` at byte offset `pos` with `new`, failing if `old` is not verbatim at `pos`. -/
def splice (t : DocText) (pos : Nat) (old new : DocText) : Option DocText :=
  if t.has pos old then
    let pPos   := 256 ^ pos
    let pAfter := 256 ^ (pos + old.len)
    let prefixCode := t.code % pPos
    let suffixCode := t.code / pAfter
    let combined := prefixCode + new.code * pPos + suffixCode * (256 ^ (pos + new.len))
    some ⟨t.len - old.len + new.len, combined⟩
  else
    none

/-- Scan forward for `needle` starting from `offset`, checking `rem` positions. -/
def scanFrom (hay needle : DocText) : Nat → Nat → Option Nat
  | _, 0 => none
  | pos, rem + 1 =>
    if hay.has pos needle then some pos
    else scanFrom hay needle (pos + 1) rem

/-- Find the first byte offset where `needle` appears in `hay`. -/
def findFirst (hay needle : DocText) : Option Nat :=
  if needle.len ≤ hay.len then
    scanFrom hay needle 0 (hay.len - needle.len + 1)
  else
    none

/-- Decidable kernel check: does `needle` occur anywhere inside `hay`? -/
def contains (hay needle : DocText) : Bool :=
  (findFirst hay needle).isSome

/-- Extract the byte slice between `openMark` and `closeMark` (for clause-scoped Charter tests). -/
def between (t openMark closeMark : DocText) : DocText :=
  match t.findFirst openMark with
  | none => empty
  | some s =>
    let start := s + openMark.len
    let tail : DocText := ⟨t.len - start, t.code / 256 ^ start⟩
    match tail.findFirst closeMark with
    | none => tail
    | some e => ⟨e, tail.code % 256 ^ e⟩

/-! ### Fundamental Soundness Theorems -/

theorem unpackBytes_length (n c : Nat) : (unpackBytes n c).length = n := by
  induction n generalizing c with
  | zero => rfl
  | succ k ih => simp [unpackBytes, ih]

theorem unpackBytes_drop (n k c : Nat) :
    (unpackBytes n c).drop k = unpackBytes (n - k) (c / 256 ^ k) := by
  induction k generalizing n c with
  | zero => simp
  | succ m ih =>
    cases n with
    | zero => simp [unpackBytes]
    | succ r =>
      simp only [unpackBytes, List.drop_succ_cons, Nat.succ_sub_succ_eq_sub]
      rw [ih r (c / 256), Nat.div_div_eq_div_mul, Nat.pow_succ']

theorem unpackBytes_take (n k c : Nat) (h : k ≤ n) :
    (unpackBytes n c).take k = unpackBytes k (c % 256 ^ k) := by
  induction k generalizing n c with
  | zero => simp [unpackBytes]
  | succ m ih =>
    cases n with
    | zero => exact absurd h (Nat.not_succ_le_zero m)
    | succ r =>
      have hmr : m ≤ r := Nat.le_of_succ_le_succ h
      simp only [unpackBytes, List.take_succ_cons]
      have hmod : (c % 256 ^ (m + 1)) % 256 = c % 256 := by
        rw [Nat.pow_succ, Nat.mod_mul_left_mod]
      have hdiv : (c % 256 ^ (m + 1)) / 256 = (c / 256) % 256 ^ m := by
        rw [Nat.pow_succ', Nat.mod_mul_right_div_self]
      rw [hmod, hdiv]
      exact congrArg (UInt8.ofNat (c % 256) :: ·) (ih r (c / 256) hmr)

/-- Soundness of `DocText.has`: GMP arithmetic agreement implies exact UTF-8 byte-slice equality. -/
theorem has_sound {t needle : DocText} {pos : Nat} (h : t.has pos needle = true) :
    (t.bytes.drop pos).take needle.len = needle.bytes := by
  simp only [has, Bool.and_eq_true, decide_eq_true_eq, beq_iff_eq] at h
  obtain ⟨hle, hcode⟩ := h
  unfold bytes
  rw [unpackBytes_drop, unpackBytes_take (t.len - pos) needle.len (t.code / 256 ^ pos) (by omega), hcode]

private theorem scanFrom_none_sound (hay needle : DocText) :
    ∀ (rem pos : Nat), scanFrom hay needle pos rem = none →
      ∀ j, pos ≤ j → j < pos + rem → hay.has j needle = false
  | 0, _, _, _, hlo, hhi => by omega
  | r + 1, pos, hnone, j, hlo, hhi => by
    unfold scanFrom at hnone
    cases hh : hay.has pos needle with
    | true =>
      simp [hh] at hnone
    | false =>
      simp [hh] at hnone
      by_cases hjeq : j = pos
      · subst hjeq; exact hh
      · exact scanFrom_none_sound hay needle r (pos + 1) hnone j (by omega) (by omega)

/-- Soundness of `DocText.contains = false`: universally proves no byte offset anywhere matches `needle`. -/
theorem absent_sound {hay needle : DocText} (h : hay.contains needle = false) :
    ∀ pos, hay.has pos needle = false := by
  intro pos
  unfold contains findFirst at h
  by_cases hle : needle.len ≤ hay.len
  · simp only [hle, ↓reduceIte] at h
    have hnone : scanFrom hay needle 0 (hay.len - needle.len + 1) = none := by
      cases hs : scanFrom hay needle 0 (hay.len - needle.len + 1) with
      | none => rfl
      | some v => simp [hs] at h
    by_cases hpos : pos < hay.len - needle.len + 1
    · exact scanFrom_none_sound hay needle (hay.len - needle.len + 1) 0 hnone pos (Nat.zero_le _) (by omega)
    · unfold has
      have hgt : ¬ (pos + needle.len ≤ hay.len) := by omega
      simp [hgt]
  · unfold has
    have hgt : ¬ (pos + needle.len ≤ hay.len) := by omega
    simp [hgt]

private theorem scanFrom_some_sound (hay needle : DocText) :
    ∀ (rem pos k : Nat), scanFrom hay needle pos rem = some k → hay.has k needle = true
  | 0, _, _, h => by simp [scanFrom] at h
  | r + 1, pos, k, h => by
    unfold scanFrom at h
    cases hh : hay.has pos needle with
    | true =>
      simp [hh] at h
      subst h; exact hh
    | false =>
      simp [hh] at h
      exact scanFrom_some_sound hay needle r (pos + 1) k h

/-- Soundness of `DocText.contains = true`: yields an explicit byte offset where `needle` matches verbatim. -/
theorem contains_sound {hay needle : DocText} (h : hay.contains needle = true) :
    ∃ pos, (hay.bytes.drop pos).take needle.len = needle.bytes := by
  unfold contains findFirst at h
  by_cases hle : needle.len ≤ hay.len
  · simp only [hle, ↓reduceIte] at h
    cases hs : scanFrom hay needle 0 (hay.len - needle.len + 1) with
    | none => simp [hs] at h
    | some k => exact ⟨k, has_sound (scanFrom_some_sound hay needle _ _ _ hs)⟩
  · simp [hle] at h

/-- Helper for `splice_sound`: adding a lower-order `c < 256^k` and shifted higher-order `d * 256^k`
    concatenates their unpacked byte lists. -/
theorem unpackBytes_append (k m c d : Nat) (hc : c < 256 ^ k) :
    unpackBytes (k + m) (c + d * 256 ^ k) = unpackBytes k c ++ unpackBytes m d := by
  induction k generalizing c with
  | zero =>
    have hc0 : c = 0 := by simpa using hc
    subst hc0
    simp [unpackBytes]
  | succ r ih =>
    have hr : r + 1 + m = (r + m) + 1 := by omega
    rw [hr]
    simp only [unpackBytes, List.cons_append]
    have h256 : 256 ^ (r + 1) = 256 * 256 ^ r := by rw [Nat.pow_succ']
    have hmod : (c + d * 256 ^ (r + 1)) % 256 = c % 256 := by
      rw [h256, ← Nat.mul_assoc, Nat.mul_comm d 256, Nat.mul_assoc, Nat.add_mul_mod_self_left]
    have hdiv : (c + d * 256 ^ (r + 1)) / 256 = c / 256 + d * 256 ^ r := by
      rw [h256, ← Nat.mul_assoc, Nat.mul_comm d 256, Nat.mul_assoc, Nat.add_mul_div_left _ _ (by decide)]
    have hc' : c / 256 < 256 ^ r := by
      rw [h256] at hc
      exact Nat.div_lt_of_lt_mul hc
    rw [hmod, hdiv]
    exact congrArg (UInt8.ofNat (c % 256) :: ·) (ih (c / 256) hc')

/-- Soundness of `DocText.splice`: when `new.code < 256 ^ new.len`, GMP splicing equals exact byte-list splicing. -/
theorem splice_sound {t old new u : DocText} {pos : Nat}
    (hnew : new.code < 256 ^ new.len)
    (h : t.splice pos old new = some u) :
    u.bytes = t.bytes.take pos ++ new.bytes ++ t.bytes.drop (pos + old.len) := by
  unfold splice at h
  cases hh : t.has pos old with
  | false => simp [hh] at h
  | true =>
    simp only [hh, ↓reduceIte, Option.some.injEq] at h
    have hle : pos + old.len ≤ t.len := by
      simp only [has, Bool.and_eq_true, decide_eq_true_eq] at hh
      exact hh.1
    subst h
    unfold bytes
    have hlen : t.len - old.len + new.len = (pos + new.len) + (t.len - (pos + old.len)) := by omega
    rw [hlen]
    have hlt1 : t.code % 256 ^ pos < 256 ^ pos := Nat.mod_lt _ (Nat.pow_pos (by decide))
    have hlt2 : t.code % 256 ^ pos + new.code * 256 ^ pos < 256 ^ (pos + new.len) := by
      rw [Nat.pow_add]
      have h1 : (new.code + 1) * 256 ^ pos ≤ 256 ^ new.len * 256 ^ pos :=
        Nat.mul_le_mul_right _ (Nat.succ_le_of_lt hnew)
      rw [Nat.add_mul, Nat.one_mul] at h1
      rw [Nat.mul_comm (256 ^ pos) (256 ^ new.len)]
      omega
    rw [unpackBytes_append (pos + new.len) (t.len - (pos + old.len)) _ _ hlt2]
    rw [unpackBytes_append pos new.len _ _ hlt1]
    rw [← unpackBytes_take t.len pos t.code (by omega)]
    rw [← unpackBytes_drop t.len (pos + old.len) t.code]

end DocText

/-! ### Compile-Time Verbatim Literal Macro `bd!"..."` -/

open Lean Elab Term

private def toHexNat (n : Nat) : String :=
  if n == 0 then "0x0"
  else
    let digits := "0123456789abcdef".toList.toArray
    let rec go (k : Nat) (acc : List Char) : List Char :=
      if h : k = 0 then acc
      else go (k / 16) (digits[k % 16]! :: acc)
    termination_by k
    decreasing_by omega
    "0x" ++ String.ofList (go n [])

syntax:max "bd!" str : term

elab_rules : term
  | `(bd!$s:str) => do
    let raw := s.getString
    let bs := raw.toUTF8.toList
    let code := DocText.packBytes bs
    let lenLit := Syntax.mkNumLit (toString bs.length)
    let codeLit := Syntax.mkNumLit (toHexNat code)
    elabTerm (← `(DocText.mk $lenLit $codeLit)) (some (mkConst ``DocText))

end StateMachineBD.V2
