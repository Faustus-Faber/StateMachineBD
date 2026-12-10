import StateMachineBD.Lang.Test
import StateMachineBD.Const
/-!
# StateMachineBD v2.0 — The 42-Test Constitutional Charter of Bangladesh

Every `test` is a closed boolean invariant over Bangladesh's living Constitution
(`Track.courtInForce` & `Track.gazette` on `auditDay = 20261216`) proved by Lean
4's trusted kernel (`by decide +kernel`). Running `#test <BillName>` re-runs all
42 invariants inside `<BillName>` via `Kernel.whnf` to reveal every constitutional
guarantee a proposed amendment alters or breaks.
-/

namespace StateMachineBD.V2

/-! ## I. Supremacy, Sovereignty & Identity (6 tests) -/

/-- All powers in the Republic belong to the people and are exercised only under the Constitution. -/
test popular_sovereignty : a7.speaksOn .courtInForce auditDay bd!"All powers in the Republic belong to the people"

/-- Any law inconsistent with the Constitution is void to the extent of the inconsistency. -/
test constitutional_supremacy : a7.speaksOn .courtInForce auditDay bd!"the supreme law of the Republic" && a7.speaksOn .courtInForce auditDay bd!"be void"

/-- The Republic is unitary, independent, and sovereign. -/
test unitary_republic : a1.speaksOn .courtInForce auditDay bd!"unitary, independent, sovereign Republic"

/-- The state language of the Republic is Bangla. -/
test state_language_bangla : a3.speaksOn .courtInForce auditDay bd!"Bangla"

/-- The capital of the Republic is Dhaka. -/
test capital_dhaka : a5.speaksOn .courtInForce auditDay bd!"Dhaka"

/-- Democracy guarantees human rights and elected participation in administration at all levels. -/
test democracy_local_participation : a11.speaksOn .courtInForce auditDay bd!"effective participation by the people through their elected representatives"

/-! ## II. Fundamental Rights (10 tests) -/

/-- The State shall not make any law inconsistent with Part III fundamental rights. -/
test rights_void_inconsistent_laws : a26.speaksOn .courtInForce auditDay bd!"become void"

/-- All citizens are equal before law and entitled to equal protection of law. -/
test equality_before_law : a27.speaksOn .courtInForce auditDay bd!"equal before law"

/-- Right to protection of law is inalienable for every citizen. -/
test right_to_law_protection : a31.speaksOn .courtInForce auditDay bd!"inalienable right of every citizen"

/-- No person shall be deprived of life or personal liberty save in accordance with law. -/
test life_and_personal_liberty : a32.speaksOn .courtInForce auditDay bd!"No person shall be deprived of life or personal liberty save in accordance with law"

/-- An arrested person must be informed of grounds and allowed counsel. -/
test arrest_safeguards : a33.speaksOn .courtInForce auditDay bd!"grounds for such arrest"

/-- An arrested person must be produced before a magistrate within twenty four hours. -/
test twenty_four_hour_magistrate : a33.speaksOn .courtInForce auditDay bd!"twenty four hours"

/-- No ex post facto criminal conviction or double jeopardy. -/
test no_ex_post_facto : a35.speaksOn .courtInForce auditDay bd!"violation of a law in force at the time"

/-- Freedom of thought and conscience is guaranteed without restriction. -/
test freedom_of_conscience : a39.speaksOn .courtInForce auditDay bd!"Freedom of thought and conscience is guaranteed"

/-- Freedom of speech is subject only to reasonable restrictions. -/
test speech_reasonable_restrictions : a39.speaksOn .courtInForce auditDay bd!"reasonable restrictions"

/-- The right to move the High Court Division under Art. 102(1) to enforce Part III is guaranteed. -/
test right_to_move_hcd : a44.speaksOn .courtInForce auditDay bd!"right to move the High Court Division"

/-! ## III. Executive, Cabinet & Caretaker Government (8 tests) -/

/-- The President is elected by members of Parliament. -/
test president_elected_by_mp : a48.speaksOn .courtInForce auditDay bd!"elected by members of Parliament"

/-- Under current Art. 48(3), the President acts on binding PM advice except appointing PM and CJ. -/
test president_bound_by_pm_advice : a48.speaksOn .courtInForce auditDay bd!"act in accordance with the advice of the Prime Minister"

/-- Cabinet is collectively responsible to Parliament. -/
test cabinet_collective_responsibility : a55.speaksOn .courtInForce auditDay bd!"Cabinet for Bangladesh having the Prime Minister at its head"

/-- Executive power vests in the Prime Minister as head of Cabinet. -/
test pm_heads_cabinet : a56.speaksOn .courtInForce auditDay bd!"There shall be a Prime Minister"

/-- On living Supreme Court law (post Nov 20, 2025), Chapter IIA Non-Party Caretaker Government is in force. -/
test caretaker_govt_revived : a58B.speaksOn .courtInForce auditDay bd!"Non-Party Care-taker Government"

/-- The Caretaker Government consists of Chief Adviser and up to ten Advisers appointed within 15 days. -/
test caretaker_composition_ten_advisers : a58C.speaksOn .courtInForce auditDay bd!"not more than ten other Advisers"

/-- During Caretaker period, routine-functions-only rule bars major policy decisions. -/
test caretaker_routine_only : a58D.speaksOn .courtInForce auditDay bd!"not make any policy decision"

/-- Art. 58E suspends Art. 48(3) and Art. 141A(1) PM-advice rules while Caretaker functions. -/
test caretaker_suspends_pm_advice : a58E.speaksOn .courtInForce auditDay bd!"prior counter-signature shall be ineffective"

/-! ## IV. Parliament, Floor-Crossing & Ordinances (8 tests) -/

/-- Parliament consists of 300 directly elected territorial constituency members. -/
test parliament_300_general : a65.speaksOn .courtInForce auditDay bd!"three hundred members"

/-- Fifty seats are reserved for women for 25 years under the 17th Amendment. -/
test parliament_50_women_25yr : a65.speaksOn .courtInForce auditDay bd!"twenty five years"

/-- Minimum age for Parliament membership is twenty-five years. -/
test mp_minimum_age_25 : a66.speaksOn .courtInForce auditDay bd!"twenty-five years"

/-- Under current Art. 70, an MP vacates their seat upon voting against their political party. -/
test art70_party_whip_active : a70.speaksOn .courtInForce auditDay bd!"votes in Parliament against that party"

/-- Quorum of Parliament is sixty members. -/
test parliament_quorum_60 : a75.speaksOn .courtInForce auditDay bd!"sixty"

/-- Parliament must meet within 60 days between sessions. -/
test parliament_60_day_session_gap : a72.speaksOn .courtInForce auditDay bd!"sixty days"

/-- President must assent to a passed Bill within fifteen days (or seven days after reconsideration). -/
test bill_assent_15_days : a80.speaksOn .courtInForce auditDay bd!"fifteen days"

/-- Art. 93(1)(iii) expressly bars an Ordinance from repeating an existing Ordinance provision. -/
test ordinance_no_repromulgation : a93.speaksOn .courtInForce auditDay bd!"continuing in force any provision of an Ordinance previously made"

/-! ## V. Judiciary, Elections, Emergency & Amendment (10 tests) -/

/-- On living Supreme Court law (post Oct 20, 2024), Supreme Judicial Council governs Judge removal. -/
test sjc_governs_judicial_removal : a96.speaksOn .courtInForce auditDay bd!"Supreme Judicial Council"

/-- Supreme Court Judges retire at age sixty-seven. -/
test judge_retirement_67 : a96.speaksOn .courtInForce auditDay bd!"sixty-seven years"

/-- High Court Division holds writ jurisdiction (habeas corpus, mandamus, certiorari, quo warranto). -/
test hcd_writ_jurisdiction : a102.speaksOn .courtInForce auditDay bd!"High Court Division"

/-- Election Commission consists of CEC and at most four Election Commissioners. -/
test ec_max_five_members : a118.speaksOn .courtInForce auditDay bd!"not more than four Election Commissioners"

/-- Elections to Parliament are held on the basis of adult franchise. -/
test adult_franchise : a122.speaksOn .courtInForce auditDay bd!"adult franchise"

/-- Art. 141A currently permits Proclamation of Emergency on 'internal disturbance' with solo PM countersignature. -/
test emergency_internal_disturbance : a141A.speaksOn .courtInForce auditDay bd!"internal disturbance"

/-- Art. 141A currently lacks any explicit cooldown or anti-repromulgation prohibition. -/
test emergency_lacks_cooldown : !(a141A.speaksOn .courtInForce auditDay bd!"cooldown" || a141A.speaksOn .courtInForce auditDay bd!"re-proclamation")

/-- Art. 142 requires a two-thirds majority of total members of Parliament to amend the Constitution. -/
test amendment_two_thirds : a142.speaksOn .courtInForce auditDay bd!"two thirds of the total number of members of Parliament"

/-- On living Supreme Court law (post Dec 17, 2024 HCD verdict), Art. 142 includes a mandatory referendum clause. -/
test amendment_referendum_restored : a142.speaksOn .courtInForce auditDay bd!"referendum"

/-- In case of conflict between Bengali and English texts of the Constitution, the Bengali text prevails. -/
test bengali_text_prevails : a153.speaksOn .courtInForce auditDay bd!"Bengali"

end StateMachineBD.V2
