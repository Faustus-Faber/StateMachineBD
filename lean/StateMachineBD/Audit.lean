import StateMachineBD
/-!
# StateMachineBD v2.1 — Zero-Trust Kernel Axiom Audit (`Audit.lean`)

Prints the exact axiom footprint of EVERY master theorem across v1.0, v2.0 & v2.1.
Allowed axioms: strictly Lean's standard logical foundations
`{propext, Classical.choice, Quot.sound}` — ZERO `sorryAx`, ZERO `Lean.ofReduceBool`,
ZERO `Lean.trustCompiler`, ZERO custom axioms!
-/

-- v1.0 Executable Protocol & Unbounded Safety Theorems
#print axioms StateMachineBD.Theorems.era2014_legal_coup_in_3_steps
#print axioms StateMachineBD.Theorems.era2026_dissent_legal_coup_in_5_steps
#print axioms StateMachineBD.Theorems.era2026_hardened_unbounded_safety
#print axioms StateMachineBD.Theorems.cve04_art141a_unbounded_reset_induction

-- v2.0 Dual-Track Byte Kernel & Temporal Soundness
#print axioms StateMachineBD.V2.DocText.has_sound
#print axioms StateMachineBD.V2.DocText.splice_sound
#print axioms StateMachineBD.V2.DocText.absent_sound
#print axioms StateMachineBD.V2.Provision.follows_sound
#print axioms StateMachineBD.V2.Provision.always_sound

-- v2.0 173-Provision Dual-Track Replay & 100% Mutation Kill Rate
#print axioms StateMachineBD.V2.constitution_dual_track_ok
#print axioms StateMachineBD.V2.constitution_accounted
#print axioms StateMachineBD.V2.drifting_2026_exact
#print axioms StateMachineBD.V2.judicial_drift_2026_exact
#print axioms StateMachineBD.V2.typo_drift_2026_exact
#print axioms StateMachineBD.V2.drift_partition_exact
#print axioms StateMachineBD.V2.Tests.mutation_count
#print axioms StateMachineBD.V2.Tests.zero_mutants_survive
#print axioms StateMachineBD.V2.Tests.all_provisions_zero_survivors

-- v2.0 Real 2026 Constitutional Bills (#cvecheck kernel proofs)
#print axioms StateMachineBD.V2.july_charter_zero_cves
#print axioms StateMachineBD.V2.dissent_variant_still_vulnerable
#print axioms StateMachineBD.V2.adversarial_capture_opens_coup

-- v2.0 Cross-Article References & 172-Provision Deontic Rules
#print axioms StateMachineBD.V2.Refs.all_landing_court_verified
#print axioms StateMachineBD.V2.Refs.all_dangling_court_verified
#print axioms StateMachineBD.V2.Rules.all_rules_quote
#print axioms StateMachineBD.V2.Rules.all_rules_complete

-- v2.0 Central Statutes Colonial Ghosts & Cascade
#print axioms StateMachineBD.V2.Central.Ghosts.all_colonial_ghosts_verified
#print axioms StateMachineBD.V2.Central.Ghosts.penal_code_queens_coin
#print axioms StateMachineBD.V2.Central.Ghosts.ghost_category_partition
#print axioms StateMachineBD.V2.Central.Cascade.all_statute_links_verified

-- v2.0 All 7 Signature Mathematical Legal Cases
#print axioms StateMachineBD.V2.Cases.BasicStructure.doctrine_survives_iff
#print axioms StateMachineBD.V2.Cases.BasicStructure.mutual_override_deadlock_gazette
#print axioms StateMachineBD.V2.Cases.Supermajority.two_hundred_elected_fails_art142
#print axioms StateMachineBD.V2.Cases.Supermajority.supermajority_iff
#print axioms StateMachineBD.V2.Cases.OneVoteAct.one_vote_passes_act
#print axioms StateMachineBD.V2.Cases.OneVoteAct.art75_2_unentitled_voter_invariant
#print axioms StateMachineBD.V2.Cases.EmergencyClockReset.pm_countersign_every_day
#print axioms StateMachineBD.V2.Cases.EmergencyClockReset.art141A_lacks_cooldown_everywhere
#print axioms StateMachineBD.V2.Cases.EmergencyClockReset.unbounded_clock_reset_exceeds_any_bound
#print axioms StateMachineBD.V2.Cases.WomenSeatsSunset.fifteen_seats_1972_1979
#print axioms StateMachineBD.V2.Cases.WomenSeatsSunset.twenty_five_years_2018_onwards
#print axioms StateMachineBD.V2.Cases.TaxCliff.all_4999_incomes_strictly_poorer
#print axioms StateMachineBD.V2.Cases.TaxCliff.all_999_new_taxpayer_incomes_strictly_poorer
#print axioms StateMachineBD.V2.Cases.TaxCliff.all_four_wealth_cliffs_jump
#print axioms StateMachineBD.V2.Cases.TaxCliff.repaired_tax_monotonic
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.art44_2_voided_on_court
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.art116_stayed_pending_appeal
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.ten_judicial_overrides_2026
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.thirteen_typo_drifts_2026
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.twentythree_provisions_drift_2026
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p1_beneficient
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p4_7A_alleged
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p34_78_member
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p46_102_whereon
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p71_fn9_formar
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p72_fn36_zero_of
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.pdf_p73_fn67_commissoners
#print axioms StateMachineBD.V2.Cases.OfficialPrintDrift.art7A_3_bengali_says_guilty_not_alleged

-- v2.1 Formal Automata Theory & Synchronous Product-DFA Conflict Proofs
#print axioms StateMachineBD.V2.Automata.DFA.product_accepts
#print axioms StateMachineBD.V2.Automata.DFA.language_empty_of_invariant
#print axioms StateMachineBD.V2.Automata.DFA.isEmpty_sound
#print axioms StateMachineBD.V2.Automata.Conflicts.conflict_1_art7B_art142_empty_on_court
#print axioms StateMachineBD.V2.Automata.Conflicts.conflict_2_art7A_empty_on_court
#print axioms StateMachineBD.V2.Automata.Conflicts.bfs_finds_all_six_conflicts_on_gazette
#print axioms StateMachineBD.V2.july_charter_four_conflicts_empty
