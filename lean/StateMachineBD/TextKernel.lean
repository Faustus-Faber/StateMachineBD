/-!
  StateMachineBD.TextKernel — GMP-Backed Zero-Trust Byte Verification Kernel.

  Packs raw UTF-8 byte streams into little-endian base-256 natural numbers so Lean 4's
  native C++ GMP arithmetic checks verbatim constitutional citations AND universal
  absence (silence) proofs in milliseconds inside the trusted kernel.

  Core Lean 4.36.0 only. Zero Mathlib. Zero `sorry`. Zero `native_decide`.
-/

namespace StateMachineBD.TextKernel

/-- Unpack `n` little-endian bytes from a base-256 natural number `c`. -/
def unpackBytes : Nat → Nat → List Nat
  | 0, _     => []
  | n + 1, c => (c % 256) :: unpackBytes n (c / 256)

/-- Pack a list of bytes (each < 256) into a little-endian base-256 natural number. -/
def packBytes : List Nat → Nat
  | []      => 0
  | b :: bs => b + 256 * packBytes bs

def packString (s : String) : Nat :=
  packBytes (s.toUTF8.toList.map UInt8.toNat)

@[simp] theorem unpackBytes_length : ∀ n c, (unpackBytes n c).length = n
  | 0, _     => rfl
  | n + 1, c => by simp [unpackBytes, unpackBytes_length n]

theorem unpackBytes_append : ∀ m n c,
    unpackBytes (m + n) c = unpackBytes m c ++ unpackBytes n (c / 256 ^ m)
  | 0, n, c => by simp [unpackBytes]
  | m + 1, n, c => by
    have hEq : m + 1 + n = (m + n) + 1 := by omega
    rw [hEq]
    simp only [unpackBytes, List.cons_append]
    rw [unpackBytes_append m n (c / 256), Nat.div_div_eq_div_mul, Nat.pow_succ, Nat.mul_comm (256 ^ m) 256]

theorem unpackBytes_add_high : ∀ n c d,
    unpackBytes n (c + 256 ^ n * d) = unpackBytes n c
  | 0, _, _ => rfl
  | n + 1, c, d => by
    have hEq : c + 256 ^ (n + 1) * d = c + 256 * (256 ^ n * d) := by
      rw [Nat.pow_succ, Nat.mul_comm (256 ^ n) 256, Nat.mul_assoc]
    have hMod : (c + 256 * (256 ^ n * d)) % 256 = c % 256 := by omega
    have hDiv : (c + 256 * (256 ^ n * d)) / 256 = c / 256 + 256 ^ n * d := by omega
    rw [hEq]; simp only [unpackBytes]; rw [hMod, hDiv, unpackBytes_add_high n]

theorem unpackBytes_mod (n c : Nat) : unpackBytes n (c % 256 ^ n) = unpackBytes n c := by
  have h := unpackBytes_add_high n (c % 256 ^ n) (c / 256 ^ n)
  rw [Nat.mod_add_div] at h
  exact h.symm

/-- Extract exact byte-slice `[pos, pos + nLen)` from `unpackBytes len code`. -/
theorem slice_unpack_sound {len code pos nLen : Nat} (hBound : pos + nLen ≤ len) :
    ((unpackBytes len code).drop pos).take nLen = unpackBytes nLen ((code / 256 ^ pos) % 256 ^ nLen) := by
  obtain ⟨tail, hLen⟩ : ∃ tail, len = pos + (nLen + tail) := ⟨len - (pos + nLen), by omega⟩
  rw [hLen, unpackBytes_append pos (nLen + tail), unpackBytes_append nLen tail]
  rw [List.drop_append_of_le_length (by simp), List.drop_eq_nil_of_le (by simp), List.nil_append]
  rw [List.take_append_of_le_length (by simp), List.take_of_length_le (by simp), unpackBytes_mod]

/-- O(1)-GMP verified byte-slice check at offset `pos`. -/
def matchSlice (len code pos nLen nCode : Nat) : Bool :=
  Nat.ble (pos + nLen) len && Nat.beq ((code / 256 ^ pos) % 256 ^ nLen) nCode

/-- Soundness of `matchSlice`: `true` implies exact byte-for-byte slice equality! -/
theorem matchSlice_sound {len code pos nLen nCode : Nat}
    (h : matchSlice len code pos nLen nCode = true) :
    ((unpackBytes len code).drop pos).take nLen = unpackBytes nLen nCode := by
  simp only [matchSlice, Bool.and_eq_true] at h
  have hLe := Nat.le_of_ble_eq_true h.1
  have hEq := Nat.eq_of_beq_eq_true h.2
  rw [slice_unpack_sound hLe, hEq]

/-- Single-pass GMP shift-and-mask scanner verifying `nCode` occurs NOWHERE in `rem` positions. -/
def absentScan (rem code nPow nCode : Nat) : Bool :=
  match rem with
  | 0     => true
  | r + 1 =>
      if Nat.beq (code % nPow) nCode then false
      else absentScan r (code / 256) nPow nCode

/-- Soundness of `absentScan`: `true` proves NO offset `p < rem` matches `nCode`! -/
theorem absentScan_sound (nPow nCode : Nat) :
    ∀ rem code, absentScan rem code nPow nCode = true →
      ∀ p, p < rem → (code / 256 ^ p) % nPow ≠ nCode := by
  intro rem
  induction rem with
  | zero =>
    intro _ _ p hP; omega
  | succ r ih =>
    intro code hScan p hP
    simp only [absentScan] at hScan
    by_cases hEq : Nat.beq (code % nPow) nCode
    · simp [hEq] at hScan
    · simp only [hEq, Bool.false_eq_true, ↓reduceIte] at hScan
      cases p with
      | zero =>
        simp only [Nat.pow_zero, Nat.div_one]
        intro hC
        exact hEq (by rw [hC]; exact Nat.beq_refl _)
      | succ p' =>
        have hSub := ih (code / 256) hScan p' (by omega)
        have hDiv : code / 256 ^ (p' + 1) = (code / 256) / 256 ^ p' := by
          rw [Nat.pow_succ, Nat.mul_comm (256 ^ p') 256, Nat.div_div_eq_div_mul]
        rw [hDiv]
        exact hSub

/-- Check universal absence of a pattern `(nLen, nCode)` across all valid offsets in `(len, code)`. -/
def isAbsent (len code nLen nCode : Nat) : Bool :=
  if len < nLen then true
  else absentScan (len - nLen + 1) code (256 ^ nLen) nCode

/-- Soundness of `isAbsent`: `true` proves NO valid offset `p` with `p + nLen ≤ len` matches! -/
theorem isAbsent_sound {len code nLen nCode : Nat}
    (h : isAbsent len code nLen nCode = true) :
    ∀ p, p + nLen ≤ len → (code / 256 ^ p) % 256 ^ nLen ≠ nCode := by
  intro p hBound
  simp only [isAbsent] at h
  have hNotLt : ¬ (len < nLen) := by omega
  simp only [hNotLt, ↓reduceIte] at h
  exact absentScan_sound (256 ^ nLen) nCode (len - nLen + 1) code h p (by omega)

end StateMachineBD.TextKernel
