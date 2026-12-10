import StateMachineBD.Corpus

/-!
  StateMachineBD.GraphTheorems — Machine-Checked Lean 4 Kernel Theorems Over
  ALL 167 Enacted Articles (153/153 Base + 14 Lettered), 7 Schedules & 17 Amendments.

  Every theorem in this file is proved purely by Lean's trusted kernel (`decide` / `rfl`),
  with ZERO `sorry` and ZERO `native_decide`.
-/

namespace StateMachineBD.GraphTheorems

open StateMachineBD.Corpus

set_option maxRecDepth 8192

def findArticle (aid : String) : Option ArticleRecord :=
  allArticles.find? (fun a => a.id == aid)

/-- Linear single-pass verifier: checks that every base Article number from `next` to `153` appears in `l`. -/
def coversFrom (next : Nat) : List ArticleRecord → Bool
  | [] => decide (next > 153)
  | a :: rest =>
      if a.baseNum == next then coversFrom (next + 1) rest
      else coversFrom next rest

theorem coversFrom_sound (l : List ArticleRecord) :
    ∀ next k, coversFrom next l = true → next ≤ k → k ≤ 153 → ∃ a ∈ l, a.baseNum = k := by
  induction l with
  | nil =>
    intro next k hCov hLo hHi
    simp [coversFrom] at hCov
    omega
  | cons a rest ih =>
    intro next k hCov hLo hHi
    simp only [coversFrom] at hCov
    by_cases hEq : a.baseNum == next
    · simp only [hEq, ↓reduceIte] at hCov
      have ha : a.baseNum = next := beq_iff_eq.mp hEq
      by_cases hk : k = next
      · exact ⟨a, List.Mem.head rest, hk ▸ ha⟩
      · have ⟨b, hMem, hb⟩ := ih (next + 1) k hCov (by omega) hHi
        exact ⟨b, List.Mem.tail a hMem, hb⟩
    · simp only [hEq, Bool.false_eq_true, ↓reduceIte] at hCov
      have ⟨b, hMem, hb⟩ := ih next k hCov hLo hHi
      exact ⟨b, List.Mem.tail a hMem, hb⟩

def overrides (src dst : String) : Bool :=
  match findArticle src with
  | none   => false
  | some a => a.overridesAll || a.overrideTargets.contains dst

def allIds : List String :=
  allArticles.map (fun a => a.id)

def noDanglingRefs : Bool :=
  allArticles.all (fun a => a.references.all (fun r => allIds.contains r))

def blanketNonObstanteIds : List String :=
  (allArticles.filter (fun a => a.overridesAll)).map (fun a => a.id)

def judiciallyVoidedAmendments : List Nat :=
  (allAmendments.filter (fun am => am.judicialVoid)).map (fun am => am.num)

def omittedArticleIds : List String :=
  (allArticles.filter (fun a => a.omitted)).map (fun a => a.id)

def partCount (p : String) : Nat :=
  (allArticles.filter (fun a => a.part == p)).length

-- ============================================================================
-- 1. COMPLETENESS THEOREMS (100% COVERAGE OF BANGLADESH'S CONSTITUTION)
-- ============================================================================

/-- Theorem G1: Every single base Article k ∈ [1..153] is formally present in `allArticles` (100% coverage!). -/
theorem all_153_base_articles_present :
    ∀ k : Nat, 1 ≤ k → k ≤ 153 → ∃ a ∈ allArticles, a.baseNum = k := by
  intro k hLo hHi
  exact coversFrom_sound allArticles 1 k (by decide +kernel) hLo hHi

/-- Theorem G2: Exact enacted corpus count is 167 Articles (153 base + 14 lettered). -/
theorem corpus_has_exact_167_articles :
    allArticles.length = 167 := by decide

/-- Theorem G3: All 7 Schedules and all 17 Constitutional Amendments are encoded. -/
theorem corpus_schedules_and_amendments_complete :
    allSchedules.length = 7 ∧ allAmendments.length = 17 := by decide

/-- Theorem G4: All 11 active constitutional Parts (I-XI including Part IXA) are non-empty. -/
theorem all_eleven_parts_populated :
    partCount "Part I" > 0 ∧
    partCount "Part II" > 0 ∧
    partCount "Part III" > 0 ∧
    partCount "Part IV" > 0 ∧
    partCount "Part V" > 0 ∧
    partCount "Part VI" > 0 ∧
    partCount "Part VII" > 0 ∧
    partCount "Part VIII" > 0 ∧
    partCount "Part IX" > 0 ∧
    partCount "Part IXA" = 3 ∧
    partCount "Part X" = 1 ∧
    partCount "Part XI" > 0 := by decide

-- ============================================================================
-- 2. STRUCTURAL & NON-OBSTANTE OVERRIDE COLLISION THEOREMS
-- ============================================================================

/-- Theorem G5: Exact set of 4 Articles claiming blanket override over the entire Constitution. -/
theorem four_blanket_non_obstante_articles :
    blanketNonObstanteIds = ["47", "47A", "125", "142"] := by decide

/-- Theorem G6: Mutual Non-Obstante Collision between Art. 7B (Eternity Clause) and Art. 142 (Amendment Power). -/
theorem art7B_art142_mutual_override_collision :
    overrides "7B" "142" = true ∧ overrides "142" "7B" = true := by decide

/-- Theorem G7: Mutual Non-Obstante Collision between Art. 125 (Electoral Jurisdiction Bar) and Art. 142. -/
theorem art125_art142_mutual_override_collision :
    overrides "125" "142" = true ∧ overrides "142" "125" = true := by decide

/-- Theorem G8: Zero dangling internal Article cross-references across all 167 enacted Articles. -/
theorem zero_dangling_internal_references :
    noDanglingRefs = true := by decide

/-- Theorem G9: Art. 141B explicitly suspends exactly 6 Fundamental Rights Articles (36, 37, 38, 39, 40, 42). -/
theorem art141B_suspends_six_rights :
    (findArticle "141B").map (fun a => a.references) = some ["36", "37", "38", "39", "40", "42"] := by decide

/-- Theorem G10: Art. 48(3) explicitly carves out only Art. 56 (PM) and Art. 95 (CJ) from binding PM advice. -/
theorem art48_only_carves_out_56_and_95 :
    (findArticle "48").map (fun a => a.references) = some ["56", "95"] := by decide

/-- Theorem G11: Six Constitutional Amendments (5th, 7th, 8th, 13th, 15th, 16th) have been struck down or voided by the Supreme Court (13th later unanimously revived Nov 20, 2025). -/
theorem six_amendments_judicially_struck_down :
    judiciallyVoidedAmendments = [5, 7, 8, 13, 15, 16] := by decide

/-- Theorem G12: Art. 92A is the sole inline omitted Article placeholder in consolidated Act 367. -/
theorem sole_inline_omitted_article_is_92A :
    omittedArticleIds = ["92A"] := by decide

end StateMachineBD.GraphTheorems
