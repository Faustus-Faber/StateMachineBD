import StateMachineBD.Kernel.History
/-!
# StateMachineBD v2.0 — Every-Day Temporal Quantification Engine

Because `Provision.on tr d` only changes on the finitely many revision dates
in `p.revisions`, any boolean predicate `P : Option DocText → Bool` holds for
**every single calendar day** `d ≥ d0` (all ~19,724 days since 16 Dec 1972 and
every future day `d : Nat`!) if and only if it holds at `d0` and on each
revision date `≥ d0`.

`always_sound` and `follows_sound` reduce an infinite `∀ d : Nat` quantifier
to a tiny finite check executable inside Lean 4's kernel (`by decide +kernel`).
-/

namespace StateMachineBD.V2

/-- Does `p` exist on track `tr` on day `d` and contain `q` verbatim? -/
def Provision.speaksOn (p : Provision) (tr : Track) (d : Nat) (q : DocText) : Bool :=
  match p.on tr d with
  | some t => t.contains q
  | none => false

/-- Is `q` absent from `p` on track `tr` on day `d` (either omitted or not containing `q`)? -/
def Provision.quietOn (p : Provision) (tr : Track) (d : Nat) (q : DocText) : Bool :=
  !p.speaksOn tr d q

/-- Toggle schedule: flips between `false` and `true` on each sorted date in `flips`. -/
def lit : List Nat → Nat → Bool
  | [], _ => false
  | t :: ts, d => if d < t then false else !(lit ts d)

private theorem filter_eq_of_same_pred {α : Type} (p q : α → Bool) :
    ∀ xs : List α, (∀ x ∈ xs, p x = q x) → xs.filter p = xs.filter q
  | [], _ => rfl
  | x :: xs, h => by
    have hx : p x = q x := h x (List.mem_cons_self ..)
    have hxs : xs.filter p = xs.filter q :=
      filter_eq_of_same_pred p q xs (fun y hy => h y (List.mem_cons_of_mem x hy))
    simp only [List.filter_cons, hx, hxs]

/-- If no revision date of `p` on track `tr` falls in `(a, b]`, then `p.on tr a = p.on tr b`. -/
theorem Provision.on_const (p : Provision) (tr : Track) {a b : Nat}
    (ha : commencementDay ≤ a) (hab : a ≤ b)
    (hno : ∀ r ∈ p.revisions, r.scope.applies tr = true → ¬ (a < r.day ∧ r.day ≤ b)) :
    p.on tr a = p.on tr b := by
  have hna : ¬ (a < commencementDay) := Nat.not_lt.mpr ha
  have hnb : ¬ (b < commencementDay) := Nat.not_lt.mpr (Nat.le_trans ha hab)
  unfold Provision.on Provision.revsOn
  simp only [hna, hnb, ↓reduceIte]
  have hfilt : p.revisions.filter (fun r => r.scope.applies tr && decide (r.day ≤ a)) =
               p.revisions.filter (fun r => r.scope.applies tr && decide (r.day ≤ b)) := by
    apply filter_eq_of_same_pred
    intro r hr
    cases hsc : r.scope.applies tr with
    | false => simp
    | true =>
      simp only [Bool.true_and]
      by_cases hra : r.day ≤ a
      · have hrb : r.day ≤ b := Nat.le_trans hra hab
        simp [hra, hrb]
      · have hlt : a < r.day := Nat.lt_of_not_le hra
        have hnotb : ¬ (r.day ≤ b) := fun hrb => hno r hr hsc ⟨hlt, hrb⟩
        simp [hra, hnotb]
  rw [hfilt]

/-- Strictly sorted list of unique change points. -/
def insertSorted (x : Nat) : List Nat → List Nat
  | [] => [x]
  | y :: ys =>
    if x < y then x :: y :: ys
    else if x == y then y :: ys
    else y :: insertSorted x ys

def sortUnique : List Nat → List Nat
  | [] => []
  | x :: xs => insertSorted x (sortUnique xs)

/-- Check that `xs` is strictly increasing. -/
def isSorted : List Nat → Bool
  | [] => true
  | [_] => true
  | a :: b :: rest => decide (a < b) && isSorted (b :: rest)

/-- All critical checkpoints for checking a temporal predicate against `flips` starting at `d0`. -/
def checkpoints (p : Provision) (tr : Track) (flips : List Nat) (d0 : Nat) : List Nat :=
  let revDays := (p.revsFor tr).map (·.day)
  let raw := d0 :: (revDays ++ flips).filter (fun d => decide (d0 ≤ d))
  sortUnique raw

private theorem mem_insertSorted {x y : Nat} {ys : List Nat} :
    y ∈ insertSorted x ys ↔ y = x ∨ y ∈ ys := by
  induction ys with
  | nil => simp [insertSorted]
  | cons z zs ih =>
    unfold insertSorted
    by_cases hlt : x < z
    · simp [hlt]
    · simp only [hlt, ↓reduceIte]
      by_cases heq : x = z
      · subst heq
        simp only [beq_self_eq_true, ↓reduceIte, List.mem_cons]
        constructor
        · intro h
          cases h with
          | inl h1 => exact Or.inl h1
          | inr h2 => exact Or.inr (Or.inr h2)
        · intro h
          cases h with
          | inl h1 => exact Or.inl h1
          | inr h2 =>
            cases h2 with
            | inl h3 => exact Or.inl h3
            | inr h4 => exact Or.inr h4
      · have hne : (x == z) = false := beq_false_of_ne heq
        simp only [hne, Bool.false_eq_true, ↓reduceIte, List.mem_cons, ih]
        constructor
        · intro h
          cases h with
          | inl h1 => exact Or.inr (Or.inl h1)
          | inr h2 =>
            cases h2 with
            | inl h3 => exact Or.inl h3
            | inr h4 => exact Or.inr (Or.inr h4)
        · intro h
          cases h with
          | inl h1 => exact Or.inr (Or.inl h1)
          | inr h2 =>
            cases h2 with
            | inl h3 => exact Or.inl h3
            | inr h4 => exact Or.inr (Or.inr h4)

private theorem mem_sortUnique {x : Nat} {xs : List Nat} :
    x ∈ sortUnique xs ↔ x ∈ xs := by
  induction xs with
  | nil => simp [sortUnique]
  | cons y ys ih => simp [sortUnique, mem_insertSorted, ih]

private theorem lit_const {flips : List Nat} {a b : Nat} (hab : a ≤ b)
    (hno : ∀ f ∈ flips, ¬ (a < f ∧ f ≤ b)) :
    lit flips a = lit flips b := by
  induction flips with
  | nil => rfl
  | cons f fs ih =>
    have hf : ¬ (a < f ∧ f ≤ b) := hno f (List.mem_cons_self ..)
    have hfs : lit fs a = lit fs b := ih (fun g hg => hno g (List.mem_cons_of_mem f hg))
    unfold lit
    by_cases haf : a < f
    · have hbf : b < f := by
        cases Nat.lt_or_ge b f with
        | inl hlt => exact hlt
        | inr hge => exact absurd ⟨haf, hge⟩ hf
      simp [haf, hbf]
    · have hbf : ¬ (b < f) := fun hlt => haf (Nat.lt_of_le_of_lt hab hlt)
      simp [haf, hbf, hfs]

private theorem isSorted_head_le :
    ∀ (y : Nat) (ys : List Nat), isSorted (y :: ys) = true → ∀ z ∈ (y :: ys), y ≤ z := by
  intro y ys
  induction ys generalizing y with
  | nil =>
    intro _ z hz
    simp only [List.mem_singleton] at hz
    rw [hz]
    exact Nat.le_refl y
  | cons w ws ih =>
    intro hs z hz
    simp only [isSorted, Bool.and_eq_true, decide_eq_true_eq] at hs
    cases hz with
    | head => exact Nat.le_refl y
    | tail _ hzw => exact Nat.le_trans (Nat.le_of_lt hs.1) (ih w hs.2 z hzw)

private theorem exists_floor_in (d : Nat) :
    ∀ pts : List Nat, isSorted pts = true →
      ∀ c ∈ pts, c ≤ d →
        ∃ m ∈ pts, m ≤ d ∧ (∀ k ∈ pts, ¬ (m < k ∧ k ≤ d)) := by
  intro pts
  induction pts with
  | nil => intro _ c hc; cases hc
  | cons x xs ih =>
    intro hsort c hc hcd
    cases xs with
    | nil =>
      simp only [List.mem_singleton] at hc
      subst hc
      refine ⟨c, List.mem_cons_self .., hcd, ?_⟩
      intro k hk ⟨hlt, _⟩
      simp only [List.mem_singleton] at hk
      rw [hk] at hlt
      exact Nat.lt_irrefl c hlt
    | cons y ys =>
      simp only [isSorted, Bool.and_eq_true, decide_eq_true_eq] at hsort
      obtain ⟨hxy, hsort'⟩ := hsort
      by_cases hyd : y ≤ d
      · obtain ⟨m, hm_mem, hm_le, hm_max⟩ := ih hsort' y (List.mem_cons_self ..) hyd
        have hym : y ≤ m := isSorted_head_le y ys hsort' m hm_mem
        have hxm : x < m := Nat.lt_of_lt_of_le hxy hym
        refine ⟨m, List.mem_cons_of_mem x hm_mem, hm_le, ?_⟩
        intro k hk
        cases hk with
        | head => intro ⟨hmx, _⟩; exact Nat.lt_asymm hxm hmx
        | tail _ hky => exact hm_max k hky
      · have hxd : x ≤ d := by
          cases hc with
          | head => exact hcd
          | tail _ hcy =>
            have hyc := isSorted_head_le y ys hsort' c hcy
            exact absurd (Nat.le_trans hyc hcd) hyd
        refine ⟨x, List.mem_cons_self .., hxd, ?_⟩
        intro k hk
        cases hk with
        | head => intro ⟨hxx, _⟩; exact Nat.lt_irrefl x hxx
        | tail _ hky =>
          intro ⟨_, hkd⟩
          have hyk := isSorted_head_le y ys hsort' k hky
          exact hyd (Nat.le_trans hyk hkd)

/-- **Master Temporal Theorem (`follows_sound`)**:
    Proves that `P (p.on tr d) = lit flips d` for **EVERY calendar day `d ≥ d0`**
    merely by checking the finite checkpoint list inside Lean's kernel! -/
theorem Provision.follows_sound {p : Provision} {tr : Track} {P : Option DocText → Bool}
    {flips : List Nat} {d0 : Nat}
    (hd0 : commencementDay ≤ d0)
    (hcheck : (checkpoints p tr flips d0).all (fun c => decide (P (p.on tr c) == lit flips c)) = true)
    (hsort : isSorted (checkpoints p tr flips d0) = true) :
    ∀ {d : Nat}, d0 ≤ d → P (p.on tr d) = lit flips d := by
  intro d hd
  have hd0_mem : d0 ∈ checkpoints p tr flips d0 := by
    unfold checkpoints
    rw [mem_sortUnique]
    exact List.mem_cons_self ..
  obtain ⟨m, hm_mem, hm_le, hm_max⟩ :=
    exists_floor_in d (checkpoints p tr flips d0) hsort d0 hd0_mem hd
  have hm_ge_d0 : d0 ≤ m := by
    unfold checkpoints at hm_mem
    dsimp only at hm_mem
    rw [mem_sortUnique] at hm_mem
    cases hm_mem with
    | head => exact Nat.le_refl d0
    | tail _ hmem =>
      exact of_decide_eq_true (List.mem_filter.mp hmem).2
  have hm_ok : P (p.on tr m) = lit flips m := by
    have hall := List.all_eq_true.mp hcheck m hm_mem
    exact beq_iff_eq.mp (of_decide_eq_true hall)
  have hon : p.on tr m = p.on tr d := by
    apply Provision.on_const p tr (Nat.le_trans hd0 hm_ge_d0) hm_le
    intro r hr hsc ⟨hgt, hle⟩
    have hr_mem : r.day ∈ checkpoints p tr flips d0 := by
      unfold checkpoints
      rw [mem_sortUnique]
      apply List.mem_cons_of_mem
      simp only [List.mem_filter, decide_eq_true_eq, List.mem_append, List.mem_map]
      refine ⟨Or.inl ⟨r, ?_, rfl⟩, Nat.le_trans hm_ge_d0 (Nat.le_of_lt hgt)⟩
      unfold Provision.revsFor
      simp only [List.mem_filter]
      exact ⟨hr, hsc⟩
    exact hm_max r.day hr_mem ⟨hgt, hle⟩
  have hlit : lit flips m = lit flips d := by
    apply lit_const hm_le
    intro f hf ⟨hgt, hle⟩
    have hf_mem : f ∈ checkpoints p tr flips d0 := by
      unfold checkpoints
      rw [mem_sortUnique]
      apply List.mem_cons_of_mem
      simp only [List.mem_filter, decide_eq_true_eq, List.mem_append]
      exact ⟨Or.inr hf, Nat.le_trans hm_ge_d0 (Nat.le_of_lt hgt)⟩
    exact hm_max f hf_mem ⟨hgt, hle⟩
  rw [← hon, ← hlit, hm_ok]

/-- **Universal Invariant Theorem (`always_sound`)**:
    Proves `P (p.on tr d) = true` for EVERY day `d ≥ d0` from a finite kernel check! -/
theorem Provision.always_sound {p : Provision} {tr : Track} {P : Option DocText → Bool}
    {d0 : Nat} (hd0 : commencementDay ≤ d0)
    (hcheck : (checkpoints p tr [d0] d0).all (fun c => decide (P (p.on tr c) == lit [d0] c)) = true)
    (hsort : isSorted (checkpoints p tr [d0] d0) = true) :
    ∀ {d : Nat}, d0 ≤ d → P (p.on tr d) = true := by
  intro d hd
  have h := Provision.follows_sound hd0 hcheck hsort hd
  have hlit : lit [d0] d = true := by
    have hnot : ¬ (d < d0) := Nat.not_lt.mpr hd
    simp [lit, hnot]
  rw [h, hlit]

end StateMachineBD.V2
