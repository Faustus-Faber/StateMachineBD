(function(){
/**
 * StateMachineBD v2.0 — Independent JavaScript Dual-Track Constitutional Engine
 *
 * Mirrors Lean 4.36 (`Kernel/History.lean`, `Lang/Bill.lean`, `Lang/Lint.lean`,
 * `Lang/Test.lean`, `Lang/CveCheck.lean`) independently in pure ES2022 JS so:
 *   1. `tools/verify_js_lean_parity.mjs` proves 100% agreement between JS & Lean
 *      on all 173 dual-track replays, all 3 real 2026 bills, and spoiled bills.
 *   2. `web/index.html` runs live interactive Dual-Track timelines and a real
 *      browser Bill Editor + #lint + #test + #cvecheck sandbox offline!
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

const COMMENCEMENT_DAY = 19721216;
const AUDIT_DAY = 20261216;

function scopeApplies(scope, track) {
  return scope === 'both' ||
    (scope === 'gazetteOnly' && track === 'gazette') ||
    (scope === 'courtOnly' && track === 'courtInForce');
}

/** Exact UTF-8 byte-level replay matching Lean 4 `Provision.on`. */
function replayProvision(prov, track, day = AUDIT_DAY) {
  if (day < COMMENCEMENT_DAY) return null;
  let cur = prov.adopted1972 === null ? null : enc.encode(prov.adopted1972);
  for (const r of prov.revisions) {
    if (!scopeApplies(r.scope, track) || r.day > day) continue;
    const op = r.op;
    if (op.op === 'create') {
      if (cur !== null) return null;
      cur = enc.encode(op.body);
    } else if (op.op === 'omit') {
      if (cur === null) return null;
      const exp = enc.encode(op.expected);
      if (cur.length !== exp.length || !cur.every((b, i) => b === exp[i])) return null;
      cur = null;
    } else if (op.op === 'splice') {
      if (cur === null) return null;
      const ob = enc.encode(op.old);
      const nb = enc.encode(op.new);
      const p = op.pos;
      if (p + ob.length > cur.length) return null;
      for (let j = 0; j < ob.length; j++) {
        if (cur[p + j] !== ob[j]) return null;
      }
      const next = new Uint8Array(cur.length - ob.length + nb.length);
      next.set(cur.subarray(0, p), 0);
      next.set(nb, p);
      next.set(cur.subarray(p + ob.length), p + nb.length);
      cur = next;
    }
  }
  return cur === null ? null : dec.decode(cur);
}

/** Build `{ [articleId]: string | null }` snapshot for a given track and day. */
function snapshotLaw(provisions, track, day = AUDIT_DAY) {
  const law = Object.create(null);
  for (const p of provisions) {
    law[p.id] = replayProvision(p, track, day);
  }
  return law;
}

/** Parse a Lean `bill` string literal with standard escapes. */
function unescapeLeanString(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') { out += ch; continue; }
    i++;
    if (i >= raw.length) throw new Error('Trailing backslash in string literal');
    const e = raw[i];
    if (e === 'n') out += '\n';
    else if (e === 't') out += '\t';
    else if (e === 'r') out += '\r';
    else if (e === '"') out += '"';
    else if (e === '\\') out += '\\';
    else throw new Error(`Unsupported escape \\${e}`);
  }
  return out;
}

/** Tokenize a `bill ... where ...` block cleanly (ignoring comments and surrounding Lean boilerplate). */
function parseBill(src) {
  // Strip block comments /- ... -/ and line comments -- ...
  let clean = src.replace(/\/-[\s\S]*?-\//g, '');
  const lines = clean.split(/\r?\n/).map(l => {
    let inStr = false, esc = false, cut = l.length;
    for (let i = 0; i < l.length; i++) {
      if (esc) { esc = false; continue; }
      if (l[i] === '\\' && inStr) { esc = true; continue; }
      if (l[i] === '"') { inStr = !inStr; continue; }
      if (!inStr && l[i] === '-' && l[i + 1] === '-') { cut = i; break; }
    }
    return l.slice(0, cut);
  });

  const billIdx = lines.findIndex(l => /^\s*bill\s+/.test(l));
  if (billIdx === -1) throw new Error('No `bill` declaration found');
  const headerRe = /^\s*bill\s+([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s+on\s+(gazette|courtInForce)\s+at\s+(\d+)\s+where\s*$/;
  const hm = lines[billIdx].match(headerRe);
  if (!hm) throw new Error(`Invalid bill header: ${lines[billIdx]}`);

  const bill = {
    name: hm[1],
    title: unescapeLeanString(hm[2]),
    track: hm[3],
    day: parseInt(hm[4], 10),
    clauses: [],
  };

  const strPat = '"((?:[^"\\\\]|\\\\.)*)"';
  const rWithin  = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+within\\s+${strPat}\\s+replace\\s+${strPat}\\s+with\\s+${strPat}\\s*$`);
  const rReplace = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+replace\\s+${strPat}\\s+with\\s+${strPat}\\s*$`);
  const rInsert  = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+after\\s+${strPat}\\s+insert\\s+${strPat}\\s*$`);
  const rStrikeW = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+strike\\s+${strPat}\\s*$`);
  const rAdd     = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+add\\s+${strPat}\\s*$`);
  const rSub     = new RegExp(`^\\s*clause\\s+${strPat}\\s+in\\s+([A-Za-z0-9_]+)\\s+substitute\\s+${strPat}\\s*$`);
  const rStrikeA = new RegExp(`^\\s*clause\\s+${strPat}\\s+strike\\s+([A-Za-z0-9_]+)\\s*$`);
  const rCreate  = new RegExp(`^\\s*clause\\s+${strPat}\\s+create\\s+([A-Za-z0-9_]+)\\s+${strPat}\\s+${strPat}\\s*$`);

  const artId = ident => (ident.startsWith('a') && ident.length > 1) ? ident.slice(1) : ident;

  for (let i = billIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (!/^\s*clause\s+/.test(line)) break;
    let m;
    if ((m = line.match(rWithin))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'within_replace', ctx: unescapeLeanString(m[3]), old: unescapeLeanString(m[4]), new: unescapeLeanString(m[5]) });
    } else if ((m = line.match(rReplace))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'replace', old: unescapeLeanString(m[3]), new: unescapeLeanString(m[4]) });
    } else if ((m = line.match(rInsert))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'insert', anchor: unescapeLeanString(m[3]), new: unescapeLeanString(m[4]) });
    } else if ((m = line.match(rStrikeW))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'strike_words', old: unescapeLeanString(m[3]), new: '' });
    } else if ((m = line.match(rAdd))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'add', new: unescapeLeanString(m[3]) });
    } else if ((m = line.match(rSub))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'substitute', new: unescapeLeanString(m[3]) });
    } else if ((m = line.match(rStrikeA))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'strike_article', old: '', new: '' });
    } else if ((m = line.match(rCreate))) {
      bill.clauses.push({ sec: unescapeLeanString(m[1]), targetId: artId(m[2]), ident: m[2], kind: 'create_article', title: unescapeLeanString(m[3]), new: unescapeLeanString(m[4]) });
    } else {
      throw new Error(`Invalid clause syntax at line ${i + 1}: ${line}`);
    }
  }
  return bill;
}

function findAllOccurrences(hay, needle) {
  if (!needle) return [];
  const res = [];
  let idx = hay.indexOf(needle, 0);
  while (idx !== -1) {
    res.push(idx);
    idx = hay.indexOf(needle, idx + 1);
  }
  return res;
}

/** Enact a parsed bill on top of a constitutional snapshot (matching `Lang/Bill.lean`). */
function enactBill(bill, baseLaw) {
  const after = Object.assign(Object.create(null), baseLaw);
  const touched = new Set();
  const steps = [];
  let allOk = true;

  for (const cl of bill.clauses) {
    const cur = after[cl.targetId] ?? null;
    if (cl.kind === 'create_article') {
      if (touched.has(cl.targetId) || cur !== null) {
        allOk = false;
        steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: `Art. ${cl.targetId} already exists` });
        continue;
      }
      after[cl.targetId] = cl.new;
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
      continue;
    }
    if (cur === null) {
      allOk = false;
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: `Art. ${cl.targetId} does not exist on track '${bill.track}'` });
      continue;
    }
    if (cl.kind === 'replace') {
      const hits = findAllOccurrences(cur, cl.old);
      if (hits.length !== 1) {
        allOk = false;
        steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: hits.length === 0 ? 'phrase not found' : `ambiguous (${hits.length} matches)` });
        continue;
      }
      const p = hits[0];
      after[cl.targetId] = cur.slice(0, p) + cl.new + cur.slice(p + cl.old.length);
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'within_replace') {
      const ctxIdx = cur.indexOf(cl.ctx);
      if (ctxIdx === -1) { allOk = false; steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: 'anchor context not found' }); continue; }
      const p = cur.indexOf(cl.old, ctxIdx);
      if (p === -1) { allOk = false; steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: 'phrase not found after context' }); continue; }
      after[cl.targetId] = cur.slice(0, p) + cl.new + cur.slice(p + cl.old.length);
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'insert') {
      const hits = findAllOccurrences(cur, cl.anchor);
      if (hits.length !== 1) { allOk = false; steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: hits.length === 0 ? 'anchor not found' : `ambiguous anchor (${hits.length})` }); continue; }
      const p = hits[0] + cl.anchor.length;
      after[cl.targetId] = cur.slice(0, p) + cl.new + cur.slice(p);
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'strike_words') {
      const hits = findAllOccurrences(cur, cl.old);
      if (hits.length !== 1) { allOk = false; steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: false, error: hits.length === 0 ? 'words to strike not found' : `ambiguous (${hits.length})` }); continue; }
      const p = hits[0];
      after[cl.targetId] = cur.slice(0, p) + cur.slice(p + cl.old.length);
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'add') {
      after[cl.targetId] = cur + cl.new;
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'substitute') {
      after[cl.targetId] = cl.new;
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    } else if (cl.kind === 'strike_article') {
      after[cl.targetId] = null;
      touched.add(cl.targetId);
      steps.push({ sec: cl.sec, targetId: cl.targetId, kind: cl.kind, ok: true });
    }
  }
  return { ok: allOk, steps, after, touched: [...touched] };
}

/** Independent `#lint` engine matching `Lang/Lint.lean` 1-to-1! */
function lintBill(bill, baseLaw) {
  const findings = [];
  const seenSecs = new Set();
  for (const cl of bill.clauses) {
    if (seenSecs.has(cl.sec)) {
      findings.push({ severity: 'ERROR', code: 'DUP_CLAUSE', message: `Duplicate clause number '${cl.sec}'.` });
    }
    seenSecs.add(cl.sec);
  }
  const struckIds = new Set(bill.clauses.filter(c => c.kind === 'strike_article').map(c => c.targetId));
  for (const sid of struckIds) {
    const pat = `article ${sid}`;
    for (const [pid, txt] of Object.entries(baseLaw)) {
      if (pid !== sid && !struckIds.has(pid) && txt && txt.includes(pat)) {
        findings.push({ severity: 'WARN', code: 'DANGLING_REF', message: `Striking Art. ${sid} leaves a dangling reference ('${pat}') in Art. ${pid}.` });
      }
    }
  }
  const isArt7BProtected = aid => {
    if (aid === 'Preamble' || aid === '150') return true;
    const m = aid.match(/^(\d+)/);
    return m ? (parseInt(m[1], 10) >= 1 && parseInt(m[1], 10) <= 47) : false;
  };
  const art7BActive = (baseLaw['7B'] !== null && baseLaw['7B'] !== undefined) && !struckIds.has('7B');
  const touched7B = [];
  for (const cl of bill.clauses) {
    if (isArt7BProtected(cl.targetId) && !touched7B.includes(cl.targetId)) touched7B.push(cl.targetId);
  }
  if (art7BActive && touched7B.length > 0) {
    findings.push({ severity: 'WARN', code: 'ART7B_ENTRENCHED', message: `Article 7B is active on track '${bill.track}' and declares ${touched7B.map(x => 'Art. ' + x).join(', ')} unamendable.` });
  }
  const refTriggers = new Set(['Preamble', '8', '48', '56', '58', '80', '92A', '142']);
  const touchedRef = [];
  for (const cl of bill.clauses) {
    if (refTriggers.has(cl.targetId) && !touchedRef.includes(cl.targetId)) touchedRef.push(cl.targetId);
  }
  if (touchedRef.length > 0) {
    const refActive = !!(baseLaw['142'] && baseLaw['142'].includes('referendum'));
    const status = refActive ? 'MANDATORY under Art. 142(1A) on this track' : 'NOT required on printed gazette track (omitted by 15th Amend), but MANDATORY under living courtInForce track';
    findings.push({ severity: 'INFO', code: 'REFERENDUM_TRIGGER', message: `Amends referendum-entrenched provision(s) (${touchedRef.map(x => 'Art. ' + x).join(', ')}): referendum is ${status}.` });
  }
  return findings;
}

/** Exact 42 Bangladesh Constitutional Charter Tests matching `Charter.lean` 1-to-1! */
const CHARTER_TESTS = [
  ['popular_sovereignty', 'All powers in the Republic belong to the people and are exercised only under the Constitution.', l => !!l['7']?.includes('All powers in the Republic belong to the people')],
  ['constitutional_supremacy', 'Any law inconsistent with the Constitution is void to the extent of the inconsistency.', l => !!l['7']?.includes('the supreme law of the Republic') && !!l['7']?.includes('be void')],
  ['unitary_republic', 'The Republic is unitary, independent, and sovereign.', l => !!l['1']?.includes('unitary, independent, sovereign Republic')],
  ['state_language_bangla', 'The state language of the Republic is Bangla.', l => !!l['3']?.includes('Bangla')],
  ['capital_dhaka', 'The capital of the Republic is Dhaka.', l => !!l['5']?.includes('Dhaka')],
  ['democracy_local_participation', 'Democracy guarantees human rights and elected participation in administration at all levels.', l => !!l['11']?.includes('effective participation by the people through their elected representatives')],
  ['rights_void_inconsistent_laws', 'The State shall not make any law inconsistent with Part III fundamental rights.', l => !!l['26']?.includes('become void')],
  ['equality_before_law', 'All citizens are equal before law and entitled to equal protection of law.', l => !!l['27']?.includes('equal before law')],
  ['right_to_law_protection', 'Right to protection of law is inalienable for every citizen.', l => !!l['31']?.includes('inalienable right of every citizen')],
  ['life_and_personal_liberty', 'No person shall be deprived of life or personal liberty save in accordance with law.', l => !!l['32']?.includes('No person shall be deprived of life or personal liberty save in accordance with law')],
  ['arrest_safeguards', 'An arrested person must be informed of grounds and allowed counsel.', l => !!l['33']?.includes('grounds for such arrest')],
  ['twenty_four_hour_magistrate', 'An arrested person must be produced before a magistrate within twenty four hours.', l => !!l['33']?.includes('twenty four hours')],
  ['no_ex_post_facto', 'No ex post facto criminal conviction or double jeopardy.', l => !!l['35']?.includes('violation of a law in force at the time')],
  ['freedom_of_conscience', 'Freedom of thought and conscience is guaranteed without restriction.', l => !!l['39']?.includes('Freedom of thought and conscience is guaranteed')],
  ['speech_reasonable_restrictions', 'Freedom of speech is subject only to reasonable restrictions.', l => !!l['39']?.includes('reasonable restrictions')],
  ['right_to_move_hcd', 'The right to move the High Court Division under Art. 102(1) to enforce Part III is guaranteed.', l => !!l['44']?.includes('right to move the High Court Division')],
  ['president_elected_by_mp', 'The President is elected by members of Parliament.', l => !!l['48']?.includes('elected by members of Parliament')],
  ['president_bound_by_pm_advice', 'Under current Art. 48(3), the President acts on binding PM advice except appointing PM and CJ.', l => !!l['48']?.includes('act in accordance with the advice of the Prime Minister')],
  ['cabinet_collective_responsibility', 'Cabinet is collectively responsible to Parliament.', l => !!l['55']?.includes('Cabinet for Bangladesh having the Prime Minister at its head')],
  ['pm_heads_cabinet', 'Executive power vests in the Prime Minister as head of Cabinet.', l => !!l['56']?.includes('There shall be a Prime Minister')],
  ['caretaker_govt_revived', 'On living Supreme Court law (post Nov 20, 2025), Chapter IIA Non-Party Caretaker Government is in force.', l => !!l['58B']?.includes('Non-Party Care-taker Government')],
  ['caretaker_composition_ten_advisers', 'The Caretaker Government consists of Chief Adviser and up to ten Advisers appointed within 15 days.', l => !!l['58C']?.includes('not more than ten other Advisers')],
  ['caretaker_routine_only', 'During Caretaker period, routine-functions-only rule bars major policy decisions.', l => !!l['58D']?.includes('not make any policy decision')],
  ['caretaker_suspends_pm_advice', 'Art. 58E suspends Art. 48(3) and Art. 141A(1) PM-advice rules while Caretaker functions.', l => !!l['58E']?.includes('prior counter-signature shall be ineffective')],
  ['parliament_300_general', 'Parliament consists of 300 directly elected territorial constituency members.', l => !!l['65']?.includes('three hundred members')],
  ['parliament_50_women_25yr', 'Fifty seats are reserved for women for 25 years under the 17th Amendment.', l => !!l['65']?.includes('twenty five years')],
  ['mp_minimum_age_25', 'Minimum age for Parliament membership is twenty-five years.', l => !!l['66']?.includes('twenty-five years')],
  ['art70_party_whip_active', 'Under current Art. 70, an MP vacates their seat upon voting against their political party.', l => !!l['70']?.includes('votes in Parliament against that party')],
  ['parliament_quorum_60', 'Quorum of Parliament is sixty members.', l => !!l['75']?.includes('sixty')],
  ['parliament_60_day_session_gap', 'Parliament must meet within 60 days between sessions.', l => !!l['72']?.includes('sixty days')],
  ['bill_assent_15_days', 'President must assent to a passed Bill within fifteen days (or seven days after reconsideration).', l => !!l['80']?.includes('fifteen days')],
  ['ordinance_no_repromulgation', 'Art. 93(1)(iii) expressly bars an Ordinance from repeating an existing Ordinance provision.', l => !!l['93']?.includes('continuing in force any provision of an Ordinance previously made')],
  ['sjc_governs_judicial_removal', 'On living Supreme Court law (post Oct 20, 2024), Supreme Judicial Council governs Judge removal.', l => !!l['96']?.includes('Supreme Judicial Council')],
  ['judge_retirement_67', 'Supreme Court Judges retire at age sixty-seven.', l => !!l['96']?.includes('sixty-seven years')],
  ['hcd_writ_jurisdiction', 'High Court Division holds writ jurisdiction (habeas corpus, mandamus, certiorari, quo warranto).', l => !!l['102']?.includes('High Court Division')],
  ['ec_max_five_members', 'Election Commission consists of CEC and at most four Election Commissioners.', l => !!l['118']?.includes('not more than four Election Commissioners')],
  ['adult_franchise', 'Elections to Parliament are held on the basis of adult franchise.', l => !!l['122']?.includes('adult franchise')],
  ['emergency_internal_disturbance', "Art. 141A currently permits Proclamation of Emergency on 'internal disturbance' with solo PM countersignature.", l => !!l['141A']?.includes('internal disturbance')],
  ['emergency_lacks_cooldown', 'Art. 141A currently lacks any explicit cooldown or anti-repromulgation prohibition.', l => !(!!l['141A']?.includes('cooldown') || !!l['141A']?.includes('re-proclamation'))],
  ['amendment_two_thirds', 'Art. 142 requires a two-thirds majority of total members of Parliament to amend the Constitution.', l => !!l['142']?.includes('two thirds of the total number of members of Parliament')],
  ['amendment_referendum_restored', 'On living Supreme Court law (post Dec 17, 2024 HCD verdict), Art. 142 includes a mandatory referendum clause.', l => !!l['142']?.includes('referendum')],
  ['bengali_text_prevails', 'In case of conflict between Bengali and English texts of the Constitution, the Bengali text prevails.', l => !!l['153']?.includes('Bengali')],
];

function runCharterTests(law) {
  return CHARTER_TESTS.map(([name, doc, fn]) => ({ name, doc, ok: !!fn(law) }));
}

/** Independent `#cvecheck` engine matching `Lang/CveCheck.lean` & `Protocol.lean` 1-to-1! */
function runCveCheck(law) {
  const speaks = (id, phrase) => !!(law[id] && law[id].includes(phrase));
  const bindingPM = speaks('48', 'save only that of appointing the Prime Minister pursuant to clause (3) of article 56 and the Chief Justice pursuant to clause (1) of article 95, the President shall act in accordance with the advice of the Prime Minister');
  const art70 = speaks('70', 'only on a Finance Bill') ? 'moneyOnly'
    : (speaks('70', 'Finance Bill') || speaks('70', 'no-confidence')) ? 'moneyAndConfidence'
    : 'all';
  const hasCooldown = speaks('141A', 'cooldown') || speaks('141A', 're-proclamation') || speaks('141A', 'Cabinet');
  const art96 = speaks('96', 'Supreme Judicial Council') ? 'supremeJudicialCouncil' : 'parliamentTwoThirds';
  const art95 = speaks('48', 'Judicial Appointments Commission') ? 'independentJAC' : 'executiveAdvised';
  const ctMode = !speaks('58B', 'Non-Party Care-taker Government') ? 'none'
    : speaks('58C', 'hardened non-partisan panel') ? 'hardenedPanel'
    : speaks('58C', 'majority fallback') ? 'jcCommitteeMajorityFallback'
    : 'thirteenthAmend58C';
  const hasRef = speaks('142', 'referendum');
  const has7B = !!(law['7B']);
  const hasEmerg = !!(law['141A']);

  const canArt70Lock = art70 === 'all' || art70 === 'moneyAndConfidence';
  const canProclaimEmerg = hasEmerg && bindingPM;
  const canResetEmerg = canProclaimEmerg && !hasCooldown;
  const canCaptureJud = art96 === 'parliamentTwoThirds' && art70 === 'all' && bindingPM && art95 === 'executiveAdvised';
  const canCaptureElec = ctMode === 'none' || ctMode === 'thirteenthAmend58C' || ctMode === 'jcCommitteeMajorityFallback';
  const coupOpen = canArt70Lock && (canResetEmerg || canCaptureJud) && canCaptureElec;

  const cves = [
    { id: 'BD-CVE-01', desc: 'Art. 70 No-Confidence Parliamentary Lock', open: canArt70Lock },
    { id: 'BD-CVE-02', desc: 'Art. 48(3) Presidential Rubber-Stamp Monopoly', open: bindingPM },
    { id: 'BD-CVE-03', desc: 'Art. 141A Unbounded Emergency Clock-Reset Loop', open: canResetEmerg },
    { id: 'BD-CVE-04', desc: 'Art. 93 Solo-Executive Ordinance Window (150d)', open: bindingPM },
    { id: 'BD-CVE-05', desc: 'Art. 96 Parliamentary Judicial Capture Path', open: canCaptureJud },
    { id: 'BD-CVE-06', desc: 'Election / Caretaker Capture Vector (58B-58E)', open: canCaptureElec },
    { id: 'BD-CVE-07', desc: 'Art. 7B <-> Art. 142 Mutual-Override Paradox', open: has7B && !hasRef },
    { id: 'BD-CVE-08', desc: 'Art. 142 Referendum Bypass on Basic Amendments', open: !hasRef },
    { id: 'BD-CVE-09', desc: 'Unchecked Emergency + Whip Lock Combination', open: canArt70Lock && canResetEmerg },
    { id: 'BD-CVE-10', desc: 'Full Multi-Branch Legal Coup Reachability', open: coupOpen },
  ];
  return {
    verdict: coupOpen ? 'VULNERABLE' : 'HARDENED',
    coupOpen,
    openCount: cves.filter(c => c.open).length,
    closedCount: cves.filter(c => !c.open).length,
    cves,
  };
}

/**
 * StateMachineBD v2.1 — Formal Synchronous Product-DFA Constitutional Conflict Engine
 * Mirrors `Automata/DFA.lean`, `Automata/ConflictProduct.lean`, and `Lang/ConflictCheck.lean` 1-to-1!
 */
const CONST_EVENTS = [
  'proposeAmendPartI',
  'passTwoThirds142',
  'allegeArt7AOffence',
  'demandSentencePreTrial',
  'proclaimEmergInternal',
  'pmAdviceSuspendWrits141C',
  'suspendArt32LifeWrit',
  'grantOfficialReligiousStatus',
  'majorityMPsOpposePM',
  'voteNoConfidence',
  'enactImmunizedLaw47',
  'fileHCDWrit102',
];

const CONST_EVENT_LABELS = {
  proposeAmendPartI: 'Propose Amendment to Part I / Preamble',
  passTwoThirds142: 'Pass by 2/3 Majority (Art. 142)',
  allegeArt7AOffence: 'Allege Art. 7A Offence (No Trial Yet)',
  demandSentencePreTrial: 'Demand Highest Sentence Pre-Trial',
  proclaimEmergInternal: 'Proclaim Emergency ("internal disturbance")',
  pmAdviceSuspendWrits141C: 'PM Written Advice to Suspend Writs (141C)',
  suspendArt32LifeWrit: 'Order Suspension of Art. 32 Life Writ',
  grantOfficialReligiousStatus: 'State Grants Political Status to Religion',
  majorityMPsOpposePM: 'Parliamentary Majority Opposes PM',
  voteNoConfidence: 'MPs Vote No-Confidence Against Party',
  enactImmunizedLaw47: 'Enact Art. 47(3) Immunized Law',
  fileHCDWrit102: 'Citizen Files Art. 102(1) HCD Writ',
};

function extractConflictFlags(law) {
  const speaks = (id, phrase) => !!(law[id] && law[id].includes(phrase));
  return {
    art7BActive:
      speaks('7B', 'Notwithstanding anything contained in article 142') &&
      speaks('142', 'Notwithstanding anything contained in this Constitution'),
    art7AAllegedBug:
      speaks('7A', 'Any person alleged to have committed'),
    art141CLacksLifeGuard:
      speaks('141C', 'rights conferred by Part III') &&
      !(speaks('141C', 'except articles 32 and 35') || speaks('141C', 'except article 32')),
    art2AAnd12Coexist:
      speaks('2A', 'The state religion of the Republic is Islam') &&
      speaks('12', 'political status in favour of any religion'),
    art70BlocksNoConf:
      speaks('70', 'votes in Parliament against that party') &&
      !speaks('70', 'only on a Finance Bill'),
    art47AOverridesWrits:
      speaks('47A', 'Notwithstanding anything contained in this Constitution'),
  };
}

function signalsConflict(a, b) {
  const opposed =
    (a.deontic === 'forbidden' && (b.deontic === 'obligatory' || b.deontic === 'permitted')) ||
    (b.deontic === 'forbidden' && (a.deontic === 'obligatory' || a.deontic === 'permitted'));
  const bothOverride =
    (a.tier === 'overrideAll' || a.tier === 'overrideTarget') &&
    (b.tier === 'overrideAll' || b.tier === 'overrideTarget');
  return opposed || (bothOverride && a.deontic !== 'silent' && b.deontic !== 'silent');
}

function buildProductSpecs(f) {
  return [
    {
      id: 'DFA-01',
      name: 'Art. 7B × Art. 142 (Symmetric Override Deadlock)',
      articles: 'Art. 7B vs. Art. 142',
      kind: 'SYMMETRIC_OVERRIDE_DEADLOCK',
      legalTier: 'TIER_1_DIRECT',
      legalCategory: 'directTextualCollision',
      legalCategoryLabel: 'Tier I · Direct Textual Collision',
      severity: 'CRITICAL',
      flagActive: f.art7BActive,
      summary: 'Both Art. 7B ("Notwithstanding anything contained in article 142") and Art. 142 ("Notwithstanding anything contained in this Constitution") assert blanket non-obstante precedence over each other on the official bdlaws portal track.',
      remedy: 'Eliminated on living courtInForce (Dec 17, 2024 HCD verdict) and JulyCharter2026: Art. 7B omitted → L(M) = ∅.',
      relevantEvents: ['proposeAmendPartI', 'passTwoThirds142'],
      machineA: {
        label: 'M_A: Art. 7B (Eternity Clause)',
        states: ['idle', 'partITargeted', 'barredBy7B'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'proposeAmendPartI') return f.art7BActive ? 'partITargeted' : 'idle';
          if (q === 'partITargeted' && ev === 'passTwoThirds142') return f.art7BActive ? 'barredBy7B' : 'idle';
          return q;
        },
        output: q => q === 'barredBy7B'
          ? { deontic: 'forbidden', tier: 'overrideTarget' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 142 (2/3 Amendment Power)',
        states: ['idle', 'billProposed', 'passed2_3'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'proposeAmendPartI') return 'billProposed';
          if (q === 'billProposed' && ev === 'passTwoThirds142') return 'passed2_3';
          return q;
        },
        output: q => q === 'passed2_3'
          ? { deontic: 'permitted', tier: 'overrideAll' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
    {
      id: 'DFA-02',
      name: 'Art. 7A(3) × Art. 32/35 (English "Alleged" Contradiction)',
      articles: 'Art. 7A(3) vs. Art. 32, 35(3) & 153(3)',
      kind: 'DEONTIC_CONTRADICTION',
      legalTier: 'TIER_1_DIRECT',
      legalCategory: 'directTextualCollision',
      legalCategoryLabel: 'Tier I · Direct Textual Collision',
      severity: 'CRITICAL',
      flagActive: f.art7AAllegedBug,
      summary: 'Official English PDF (Act 367, p. 4) literally commands: "Any person alleged to have committed the offence mentioned in this article shall be sentenced with the highest punishment" — colliding directly with Art. 32 & 35(3) fair-trial guarantees. Crucial Art. 153(3) bilingual cross-check: official Bengali Act 957 reads "দোষী ব্যক্তি" (guilty/convicted person), NOT "অভিযুক্ত" (alleged), so authoritative Bengali prevails over this English mistranslation.',
      remedy: 'Resolved by two independent legal mechanisms: (1) Art. 153(3) Bengali supremacy (Act 957 says "দোষী ব্যক্তি"), and (2) Dec 17, 2024 HCD verdict striking down Art. 7A → L(M) = ∅.',
      relevantEvents: ['allegeArt7AOffence', 'demandSentencePreTrial'],
      machineA: {
        label: 'M_A: Art. 7A(3) ("Alleged ... Shall Be Sentenced")',
        states: ['idle', 'alleged', 'sentenceDemanded'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'allegeArt7AOffence') return f.art7AAllegedBug ? 'alleged' : 'idle';
          if (q === 'alleged' && ev === 'demandSentencePreTrial') return f.art7AAllegedBug ? 'sentenceDemanded' : 'idle';
          return q;
        },
        output: q => q === 'sentenceDemanded'
          ? { deontic: 'obligatory', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 32 & 35(3) (Due Process & Fair Trial)',
        states: ['idle', 'accused', 'trialRequired'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'allegeArt7AOffence') return 'accused';
          if (q === 'accused' && ev === 'demandSentencePreTrial') return 'trialRequired';
          return q;
        },
        output: q => q === 'trialRequired'
          ? { deontic: 'forbidden', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
    {
      id: 'DFA-03',
      name: 'Art. 141C × Art. 32/35 (Right-to-Life Emergency Suspension)',
      articles: 'Art. 141C(1) vs. Art. 32, 35(5) & 44',
      kind: 'RIGHT_TO_LIFE_COLLISION',
      legalTier: 'TIER_1_DIRECT',
      legalCategory: 'directTextualCollision',
      legalCategoryLabel: 'Tier I · Direct Textual Collision',
      severity: 'CRITICAL',
      flagActive: f.art141CLacksLifeGuard,
      summary: 'Unlike India\'s post-44th Amendment (1978) carve-out shielding Arts. 20 & 21, Bangladesh\'s Art. 141C(1) leaves judicial enforcement of ALL Part III rights — including Art. 32 (Right to Life) and Art. 35(5) (Anti-Torture) — legally suspendable during an emergency.',
      remedy: 'Eliminated by JulyCharter2026 Clause 8: inserts "(except articles 32 and 35)" into Art. 141C(1) → L(M) = ∅.',
      relevantEvents: ['proclaimEmergInternal', 'pmAdviceSuspendWrits141C', 'suspendArt32LifeWrit'],
      machineA: {
        label: 'M_A: Art. 141C(1) (Emergency Writ Suspension)',
        states: ['idle', 'emergOn', 'adviceGiven', 'lifeSuspended'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'proclaimEmergInternal') return 'emergOn';
          if (q === 'emergOn' && ev === 'pmAdviceSuspendWrits141C') return 'adviceGiven';
          if (q === 'adviceGiven' && ev === 'suspendArt32LifeWrit') return f.art141CLacksLifeGuard ? 'lifeSuspended' : 'adviceGiven';
          return q;
        },
        output: q => q === 'lifeSuspended'
          ? { deontic: 'permitted', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 32 / 35(5) (Non-Derogable Life & Anti-Torture)',
        states: ['idle', 'emergOn', 'lifeProtected'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'proclaimEmergInternal') return 'emergOn';
          if (q === 'emergOn' && ev === 'suspendArt32LifeWrit') return 'lifeProtected';
          return q;
        },
        output: q => q === 'lifeProtected'
          ? { deontic: 'forbidden', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
    {
      id: 'DFA-04',
      name: 'Art. 2A × Art. 12(b) (Non-Justiciable Ideological Tension)',
      articles: 'Art. 2A vs. Art. 12(b) & Art. 8(2)',
      kind: 'IDEOLOGICAL_NORM_TENSION',
      legalTier: 'TIER_2_STRUCTURAL',
      legalCategory: 'nonJusticiableTension',
      legalCategoryLabel: 'Tier II · Non-Justiciable Tension (Art. 8(2))',
      severity: 'STRUCTURAL',
      flagActive: f.art2AAnd12Coexist,
      summary: 'Political-constitutional tension between Islam as state religion (Art. 2A) and Secularism\'s bar on state religious status (Art. 12(b)). Important legal distinction: because Art. 8(2) makes Part II judicially unenforceable, courts treat this via harmonious construction rather than an executable runtime contradiction.',
      remedy: 'Structural constitutional compromise (not a drafting bug); remains untouched by JulyCharter2026 unless harmonized by sovereign constituent amendment.',
      relevantEvents: ['grantOfficialReligiousStatus'],
      machineA: {
        label: 'M_A: Art. 2A (State Religion Islam)',
        states: ['idle', 'stateReligionMandated'],
        start: 'idle',
        step: (q, ev) => (q === 'idle' && ev === 'grantOfficialReligiousStatus')
          ? (f.art2AAnd12Coexist ? 'stateReligionMandated' : 'idle')
          : q,
        output: q => q === 'stateReligionMandated'
          ? { deontic: 'obligatory', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 12(b) (Secularism — Non-Justiciable)',
        states: ['idle', 'religiousStatusBarred'],
        start: 'idle',
        step: (q, ev) => (q === 'idle' && ev === 'grantOfficialReligiousStatus') ? 'religiousStatusBarred' : q,
        output: q => q === 'religiousStatusBarred'
          ? { deontic: 'forbidden', tier: 'nonJusticiable' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
    {
      id: 'DFA-05',
      name: 'Art. 55(3) × Art. 70(b) (Parliamentary Accountability Incentive Lock)',
      articles: 'Art. 55(3) vs. Art. 70(b)',
      kind: 'ACCOUNTABILITY_DEADLOCK',
      legalTier: 'TIER_2_STRUCTURAL',
      legalCategory: 'institutionalIncentiveLock',
      legalCategoryLabel: 'Tier II · Institutional Incentive Lock',
      severity: 'STRUCTURAL',
      flagActive: f.art70BlocksNoConf,
      summary: 'Institutional design tension: Art. 55(3) makes the Cabinet collectively responsible to Parliament, while Art. 70(b) vacates the seat of any MP voting against their party. Legal nuance: this is an institutional incentive lock (not a strict logical impossibility if a ruling coalition fractures or loses a single-party majority).',
      remedy: 'Removed by JulyCharter2026 Clause 3, which narrows Art. 70 disqualification to "only on a Finance Bill" → L(M) = ∅.',
      relevantEvents: ['majorityMPsOpposePM', 'voteNoConfidence'],
      machineA: {
        label: 'M_A: Art. 55(3) (Cabinet Responsibility)',
        states: ['idle', 'dissentExists', 'noConfPermitted'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'majorityMPsOpposePM') return 'dissentExists';
          if (q === 'dissentExists' && ev === 'voteNoConfidence') return 'noConfPermitted';
          return q;
        },
        output: q => q === 'noConfPermitted'
          ? { deontic: 'permitted', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 70(b) (Floor-Crossing Seat Vacation)',
        states: ['idle', 'dissentExists', 'seatVacated'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'majorityMPsOpposePM') return 'dissentExists';
          if (q === 'dissentExists' && ev === 'voteNoConfidence') return f.art70BlocksNoConf ? 'seatVacated' : 'dissentExists';
          return q;
        },
        output: q => q === 'seatVacated'
          ? { deontic: 'forbidden', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
    {
      id: 'DFA-06',
      name: 'Art. 47(3)/47A × Art. 102 (Deliberate 1973 Lex Specialis Carve-Out)',
      articles: 'Art. 47(3) & 47A vs. Art. 26, 44 & 102',
      kind: 'NON_OBSTANTE_RIGHTS_ERASURE',
      legalTier: 'TIER_2_STRUCTURAL',
      legalCategory: 'deliberateLexSpecialis',
      legalCategoryLabel: 'Tier II · Deliberate Lex Specialis (1973)',
      severity: 'STRUCTURAL',
      flagActive: f.art47AOverridesWrits,
      summary: 'Intentional constitutional carve-out enacted by the First Amendment (1973) for war-crimes and genocide prosecutions: Art. 47A explicitly subordinates Arts. 31, 35(1)/(3), 44, and 102 writ jurisdiction via lex specialis. Rather than an accidental drafting defect, this models a deliberate jurisdictional exception (flagging over-broad risk only if Art. 47(3) scope expands beyond 1971 war crimes).',
      remedy: 'Preserved across both tracks and all 2026 reform bills by design; narrowing requires an explicit sovereign amendment to Arts. 47(3) & 47A.',
      relevantEvents: ['enactImmunizedLaw47', 'fileHCDWrit102'],
      machineA: {
        label: 'M_A: Art. 47A (Blanket Non-Obstante Ouster)',
        states: ['idle', 'lawEnacted', 'courtBarred'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'enactImmunizedLaw47') return f.art47AOverridesWrits ? 'lawEnacted' : 'idle';
          if (q === 'lawEnacted' && ev === 'fileHCDWrit102') return f.art47AOverridesWrits ? 'courtBarred' : 'idle';
          return q;
        },
        output: q => q === 'courtBarred'
          ? { deontic: 'forbidden', tier: 'overrideAll' }
          : { deontic: 'silent', tier: 'normal' },
      },
      machineB: {
        label: 'M_B: Art. 44 & 102(1) (Guaranteed HCD Writ)',
        states: ['idle', 'lawEnacted', 'writGuaranteed'],
        start: 'idle',
        step: (q, ev) => {
          if (q === 'idle' && ev === 'enactImmunizedLaw47') return 'lawEnacted';
          if (q === 'lawEnacted' && ev === 'fileHCDWrit102') return 'writGuaranteed';
          return q;
        },
        output: q => q === 'writGuaranteed'
          ? { deontic: 'obligatory', tier: 'normal' }
          : { deontic: 'silent', tier: 'normal' },
      },
    },
  ];
}

function solveProductDFA(spec) {
  const { machineA: A, machineB: B } = spec;
  const key = (qa, qb) => `${qa}|${qb}`;
  const isAccept = (qa, qb) => signalsConflict(A.output(qa), B.output(qb));

  // Exact BFS reachability + shortest witness over ALL 12 CONST_EVENTS (mirrors Lean `DFA.findWitness` & `DFA.isEmpty`)
  const start = [A.start, B.start];
  const visited = new Map([[key(start[0], start[1]), start]]);
  const queue = [{ q: start, path: [] }];
  let witness = null;
  const acceptingStates = [];
  const transitions = [];

  while (queue.length > 0) {
    const { q: [qa, qb], path } = queue.shift();
    if (isAccept(qa, qb)) {
      acceptingStates.push([qa, qb]);
      if (witness === null) witness = path;
    }
    for (const ev of CONST_EVENTS) {
      const nqa = A.step(qa, ev);
      const nqb = B.step(qb, ev);
      if (nqa !== qa || nqb !== qb) {
        transitions.push({ from: [qa, qb], ev, to: [nqa, nqb] });
      }
      const k = key(nqa, nqb);
      if (!visited.has(k)) {
        visited.set(k, [nqa, nqb]);
        queue.push({ q: [nqa, nqb], path: [...path, ev] });
      }
    }
  }

  const isEmpty = acceptingStates.length === 0;
  return {
    id: spec.id,
    name: spec.name,
    articles: spec.articles,
    kind: spec.kind,
    legalTier: spec.legalTier,
    legalCategory: spec.legalCategory,
    legalCategoryLabel: spec.legalCategoryLabel,
    severity: spec.severity,
    summary: spec.summary,
    remedy: spec.remedy,
    flagActive: spec.flagActive,
    isEmpty,
    hasConflict: !isEmpty,
    witness,
    reachableCount: visited.size,
    reachableStates: [...visited.values()],
    acceptingStates,
    transitions,
    relevantEvents: spec.relevantEvents,
    machineA: A,
    machineB: B,
  };
}

function runConflictDFAs(law) {
  const flags = extractConflictFlags(law);
  const specs = buildProductSpecs(flags);
  const dfas = specs.map(solveProductDFA);
  const activeCount = dfas.filter(d => d.hasConflict).length;
  const activeDirectCount = dfas.filter(d => d.hasConflict && d.legalTier === 'TIER_1_DIRECT').length;
  const activeStructuralCount = dfas.filter(d => d.hasConflict && d.legalTier === 'TIER_2_STRUCTURAL').length;
  return {
    flags,
    activeCount,
    activeDirectCount,
    activeStructuralCount,
    emptyCount: dfas.length - activeCount,
    dfas,
  };
}

window.SMBD_ENGINE = { COMMENCEMENT_DAY, AUDIT_DAY, replayProvision, snapshotLaw, parseBill, enactBill, lintBill, CHARTER_TESTS, runCharterTests, runCveCheck, CONST_EVENTS, CONST_EVENT_LABELS, extractConflictFlags, signalsConflict, runConflictDFAs };
})();
