"""
Extract 100% COMPLETE Constitution of Bangladesh (Preamble + ALL 153/153 base Articles
+ EVERY lettered/inserted/omitted Article + ALL 11 Parts + Footnotes) directly from
the official Laws of Bangladesh (bdlaws.minlaw.gov.bd/act-details-367.html) scrape,
and compute the complete 153-Article Formal Cross-Reference, Override & Rot Audit.
"""

from __future__ import annotations

import hashlib
import html
import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any

RAW_EN_PATH = Path(
    r"C:\Users\faustus\.gemini\antigravity\brain\c999b5f3-1529-411c-8e16-d81791cba339\.system_generated\steps\154\output.txt"
)
OUT_CORPUS = Path(r"d:\Project\Ada Kernel\StateMachineBD\data\constitution_bd_full.json")
OUT_GRAPH = Path(r"d:\Project\Ada Kernel\StateMachineBD\evidence\full_constitution_audit.json")


PARTS_SPEC = [
    ("Part I", "THE REPUBLIC", 1, 7),
    ("Part II", "FUNDAMENTAL PRINCIPLES OF STATE POLICY", 8, 25),
    ("Part III", "FUNDAMENTAL RIGHTS", 26, 47),
    ("Part IV", "THE EXECUTIVE", 48, 64),
    ("Part V", "THE LEGISLATURE", 65, 93),
    ("Part VI", "THE JUDICIARY", 94, 117),
    ("Part VIA", "THE NATIONAL PARTY (OMITTED — 4th Amend 1975 / Repealed)", 117, 117),
    ("Part VII", "ELECTIONS", 118, 126),
    ("Part VIII", "THE COMPTROLLER AND AUDITOR-GENERAL", 127, 132),
    ("Part IX", "THE SERVICES OF BANGLADESH", 133, 141),
    ("Part IXA", "EMERGENCY PROVISIONS (2nd Amend 1973)", 141, 141),
    ("Part X", "AMENDMENT OF THE CONSTITUTION", 142, 142),
    ("Part XI", "MISCELLANEOUS", 143, 153),
]

SCHEDULES_OFFICIAL = [
    {"id": "First Schedule", "title": "Laws Effective Notwithstanding Other Provisions (Art. 47(2))", "articles": ["47"]},
    {"id": "Second Schedule", "title": "Election of President (Omitted by 4th Amendment, 1975)", "articles": ["48"]},
    {"id": "Third Schedule", "title": "Oaths and Affirmations (Art. 148)", "articles": ["148"]},
    {"id": "Fourth Schedule", "title": "Transitional and Temporary Provisions (Art. 150)", "articles": ["150"]},
    {"id": "Fifth Schedule", "title": "Historic Speech of 7th March, 1971 (Inserted by 15th Amendment, 2011; Art. 150(2))", "articles": ["150"]},
    {"id": "Sixth Schedule", "title": "Declaration of Independence of 26th March, 1971 (Inserted by 15th Amendment, 2011; Art. 150(2))", "articles": ["150"]},
    {"id": "Seventh Schedule", "title": "Proclamation of Independence of 10th April, 1971 (Inserted by 15th Amendment, 2011; Art. 150(2))", "articles": ["150"]},
]

AMENDMENTS_17 = [
    {"num": 1, "year": 1973, "date": "1973-07-15", "act": "Act XV of 1973", "articles_touched": ["47", "47A"], "summary": "Prosecution of war crimes / genocide (Art. 47(3), 47A)", "judicial_status": "Valid"},
    {"num": 2, "year": 1973, "date": "1973-09-22", "act": "Act XXIV of 1973", "articles_touched": ["26", "33", "63", "72", "141A", "141B", "141C", "142"], "summary": "Inserted Part IXA Emergency Provisions (141A-141C), preventive detention (Art. 33), exempted Art. 142 from Art. 26", "judicial_status": "Valid (amended by 15th)"},
    {"num": 3, "year": 1974, "date": "1974-11-28", "act": "Act LXXIV of 1974", "articles_touched": ["2"], "summary": "India-Bangladesh Land Boundary Agreement (Berubari / enclaves)", "judicial_status": "Valid"},
    {"num": 4, "year": 1975, "date": "1975-01-25", "act": "Act II of 1975", "articles_touched": ["11", "44", "48", "55", "56", "57", "58", "66", "70", "72", "73A", "80", "88", "95", "96", "98", "102", "109", "115", "116", "117A", "119", "122", "123", "124", "141A", "147", "148"], "summary": "Switched to Presidential one-party BAKSAL system (Part VIA); curtailed judiciary & writs", "judicial_status": "Mostly reversed (5th, 12th, 15th)"},
    {"num": 5, "year": 1979, "date": "1979-04-06", "act": "Act I of 1979", "articles_touched": ["6", "8", "9", "10", "12", "25", "38", "42", "96", "142", "150"], "summary": "Validated 1975-1979 Martial Law Proclamations; inserted Bismillah, Supreme Judicial Council (Art. 96), referendum in Art. 142(1A)", "judicial_status": "Declared VOID ab initio (SC Appellate Division, 2010)"},
    {"num": 6, "year": 1981, "date": "1981-07-10", "act": "Act XIV of 1981", "articles_touched": ["51", "66"], "summary": "Allowed sitting Vice-President to contest Presidential election", "judicial_status": "Superseded (12th Amend)"},
    {"num": 7, "year": 1986, "date": "1986-11-11", "act": "Act I of 1986", "articles_touched": ["96", "150"], "summary": "Validated 1982-1986 Martial Law Proclamations; raised SC judge retirement age 62->65", "judicial_status": "Declared VOID ab initio (SC Appellate Division, 2011)"},
    {"num": 8, "year": 1988, "date": "1988-06-09", "act": "Act XXX of 1988", "articles_touched": ["2A", "3", "5", "30", "100", "107"], "summary": "Inserted Art. 2A (Islam as State Religion); decentralized High Court Division benches (Art. 100)", "judicial_status": "Art. 100 bench split STRUCK DOWN (Anwar Hossain Chowdhury, 1989 — Basic Structure Doctrine)"},
    {"num": 9, "year": 1989, "date": "1989-07-11", "act": "Act XXXVIII of 1989", "articles_touched": ["49", "50", "51", "53", "54", "72", "119", "123", "124", "148"], "summary": "Direct Vice-President election & 2-term Presidential limit", "judicial_status": "Superseded (12th Amend)"},
    {"num": 10, "year": 1990, "date": "1990-06-23", "act": "Act XXXVIII of 1990", "articles_touched": ["65"], "summary": "Extended 30 reserved women seats in Parliament for 10 years (sunset extension #1)", "judicial_status": "Expired / extended"},
    {"num": 11, "year": 1991, "date": "1991-08-10", "act": "Act XXIV of 1991", "articles_touched": ["150"], "summary": "Ratified Acting President Justice Shahabuddin Ahmed's return to Chief Justice", "judicial_status": "Spent transitional provision"},
    {"num": 12, "year": 1991, "date": "1991-09-18", "act": "Act XXVIII of 1991", "articles_touched": ["48", "55", "56", "57", "58", "59", "60", "70", "72", "109", "119", "124", "141A", "142"], "summary": "Restored Parliamentary Westminster system via national referendum; entrenched Art. 48(3) & Art. 70", "judicial_status": "Valid"},
    {"num": 13, "year": 1996, "date": "1996-03-28", "act": "Act I of 1996", "articles_touched": ["58B", "58C", "58D", "58E", "61", "99", "123", "147", "152"], "summary": "Inserted Non-Party Caretaker Government (Chapter IIA, Art. 58B-58E) for 90-day election transition", "judicial_status": "Struck down 2011 -> REVIVED unanimously by Appellate Division (Nov 20, 2025)"},
    {"num": 14, "year": 2004, "date": "2004-05-17", "act": "Act XIV of 2004", "articles_touched": ["4A", "65", "96", "129", "139", "148"], "summary": "Raised reserved women seats 30->45 (10yr sunset); raised SC judge retirement age 65->67 (triggered 2006 Caretaker dispute!)", "judicial_status": "Valid (triggered 2006 Art. 58C crisis)"},
    {"num": 15, "year": 2011, "date": "2011-06-30", "act": "Act XIV of 2011", "articles_touched": ["2A", "4A", "6", "7A", "7B", "8", "9", "10", "12", "18A", "23A", "58B", "58C", "58D", "58E", "65", "70", "72", "118", "123", "141A", "142", "150"], "summary": "Inserted Art. 7A & 7B (Eternity Clause), abolished Caretaker & Art. 142 referendum, restored Secularism alongside Art. 2A, capped 141A at 120d, added 5th-7th Schedules", "judicial_status": "Partially STRUCK DOWN by HC (Dec 17, 2024: Caretaker & Referendum restored)"},
    {"num": 16, "year": 2014, "date": "2014-09-22", "act": "Act XIII of 2014", "articles_touched": ["96"], "summary": "Abolished Supreme Judicial Council; returned judge removal to 2/3 Parliament", "judicial_status": "Declared VOID; Review dismissed by Appellate Division (Oct 20, 2024 — SJC restored)"},
    {"num": 17, "year": 2018, "date": "2018-07-29", "act": "Act XXVII of 2018", "articles_touched": ["65"], "summary": "Extended 50 reserved women seats in Parliament for 25 more years (to 2043)", "judicial_status": "Valid (sunset extension #4)"},
]


def clean_text(raw: str) -> str:
    s = raw.replace("\ufeff", "").replace("ï¿½", "").replace("\u00a0", " ")
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    s = s.replace(r"\.", ".").replace(r"\[", "[").replace(r"\]", "]")
    s = s.replace(r"\*", "*").replace(r"\_", "_").replace(r"\-", "-")
    s = re.sub(r"\\+", " ", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n[ \t]+", "\n", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s


def classify_part(art_id: str) -> str:
    if art_id in ("141A", "141B", "141C"):
        return "Part IXA"
    if art_id == "117A":
        return "Part VIA"
    base = int(re.match(r"\d+", art_id).group(0))
    for pname, _, lo, hi in PARTS_SPEC:
        if pname in ("Part VIA", "Part IXA"):
            continue
        if lo <= base <= hi:
            return pname
    return "Part XI"


def classify_actor(text: str, part: str) -> str:
    t = text.lower()
    if part == "Part III":
        return "Citizen_Rights"
    if part == "Part II":
        return "State_Policy"
    if part == "Part IXA":
        return "President_PM_Emergency"
    if part == "Part VII":
        return "Election_Commission"
    if part == "Part VIII":
        return "Auditor_General"
    if part == "Part VI":
        return "Supreme_Court"
    if part == "Part X":
        return "Parliament_Constituent"
    if "prime minister" in t:
        return "Prime_Minister"
    if "president" in t:
        return "President"
    if "parliament" in t:
        return "Parliament"
    return "Republic"


def classify_modality(text: str, part: str, omitted: bool) -> str:
    if omitted:
        return "omitted"
    t = text.lower()
    if "shall not" in t or "no person shall" in t or "prohibited" in t or "void" in t:
        return "prohibition"
    if part == "Part III" and ("right" in t or "freedom" in t or "equal" in t):
        return "right"
    if "shall" in t:
        return "obligation"
    if "may" in t:
        return "power"
    return "structural"


def extract_full_constitution() -> dict[str, Any]:
    raw = json.loads(RAW_EN_PATH.read_text(encoding="utf-8"))["markdown"]
    clean = clean_text(raw)

    # Extract Preamble
    p_start = clean.find("PREAMBLE")
    p_end = clean.find("THE REPUBLIC", p_start)
    preamble_text = re.sub(r"\s+", " ", clean[p_start:p_end]).strip() if (p_start != -1 and p_end != -1) else ""

    # Start from Part I ("THE REPUBLIC") and stop at Footnotes ("1 Substituted" / end of Art. 153)
    body = clean[p_end:]
    art153_pos = body.find("153. (1)")
    # Footnotes start shortly after 153(3) ("the Bengali text shall prevail.")
    fn_marker = body.find("Bengali text shall prevail", art153_pos)
    if fn_marker != -1:
        end_body = body.find("\n\n", fn_marker)
        if end_body == -1:
            end_body = fn_marker + 80
        footnotes_raw = body[end_body:]
        body = body[:end_body]
    else:
        footnotes_raw = ""

    # Catch EVERY article header, including:
    #   "8. 11 [(1) ..."       (footnote number AFTER period!)
    #   "44 [70. A person..."  (footnote number BEFORE article!)
    #   "141A. (1) ..."        (lettered article!)
    #   "[OMITTED] 32 [58A..." (omitted articles!)
    #   "25. 20 [***] ..."
    pattern = re.compile(
        r"(?:\n|\s{2,}|\[\s*)(?:\d+\s*\[\s*)?(\d{1,3}[A-E]?)\.\s*(?=(?:\d+\s*\[\s*)?(?:\(1\)|\*|\[?OMITTED|[A-Z\[]))"
    )

    found: list[tuple[str, int, int]] = []
    seen = set()
    for m in pattern.finditer(body):
        num = m.group(1)
        base = int(re.match(r"\d+", num).group(0))
        if base < 1 or base > 153:
            continue
        if num in seen:
            continue
        # Ensure monotonic order (allow lettered suffixes of same base or small forward jumps)
        if found:
            prev_base = found[-1][2]
            if base < prev_base:
                continue
            if base - prev_base > 15:
                continue
        seen.add(num)
        found.append((num, m.start(), base))

    # Extract article titles (short heading line immediately before match)
    articles: list[dict[str, Any]] = []
    for i, (art_id, pos, base) in enumerate(found):
        end = found[i + 1][1] if i + 1 < len(found) else len(body)
        # Look backward up to 160 chars for heading
        pre = body[max(0, pos - 160):pos].strip().splitlines()
        title = pre[-1].strip() if pre else f"Article {art_id}"
        if len(title) > 95 or "." in title[:-1]:
            title = f"Article {art_id}"

        seg = body[pos:end].strip()
        lines = [ln.strip() for ln in seg.splitlines() if ln.strip()]
        # Trim trailing next-article heading if short line without period
        if i + 1 < len(found) and len(lines) > 1:
            last = lines[-1]
            if len(last) < 85 and not last.endswith((".", "]", ";", ")")):
                lines = lines[:-1]
        full_txt = re.sub(r"\s{2,}", " ", " ".join(lines)).strip()
        # Detect omitted articles like "92A. [Authorisation ... - omitted by ...]"
        omitted = bool(re.search(r"omitted by", full_txt, re.I)) and len(full_txt) < 260

        # Extract ALL internal cross-references, including multi-article lists:
        # e.g. "articles 36, 37, 38, 39, 40 and 42" or "article 56"
        ref_set = set()
        ref_list_pat = re.compile(r"\barticles?\s+(\d{1,3}[A-E]?(?:\s*(?:,|and|or)\s*\d{1,3}[A-E]?)*)", re.I)
        for m_ref in ref_list_pat.finditer(full_txt):
            for tok in re.findall(r"\d{1,3}[A-E]?", m_ref.group(1)):
                if tok != art_id and 1 <= int(re.match(r"\d+", tok).group(0)) <= 153:
                    ref_set.add(tok)
        refs = sorted(ref_set, key=lambda x: (int(re.match(r"\d+", x).group(0)), x))

        # Extract non-obstante ("Notwithstanding...") override targets (incl. lists)
        lower = full_txt.lower()
        overrides_all = bool(re.search(r"notwithstanding anything (?:contained )?in this constitution", lower))
        ov_set = set()
        for m_ov in re.finditer(r"notwithstanding anything[^.;:]{0,160}", lower):
            for m_ref in ref_list_pat.finditer(m_ov.group(0)):
                for tok in re.findall(r"\d{1,3}[A-E]?", m_ref.group(1)):
                    if tok != art_id and 1 <= int(re.match(r"\d+", tok).group(0)) <= 153:
                        ov_set.add(tok)
        override_targets = sorted(ov_set, key=lambda x: (int(re.match(r"\d+", x).group(0)), x))

        # Extract subordination ("Subject to...") targets (incl. lists)
        sb_set = set()
        for m_sb in re.finditer(r"subject to[^.;:]{0,160}", lower):
            for m_ref in ref_list_pat.finditer(m_sb.group(0)):
                for tok in re.findall(r"\d{1,3}[A-E]?", m_ref.group(1)):
                    if tok != art_id and 1 <= int(re.match(r"\d+", tok).group(0)) <= 153:
                        sb_set.add(tok)
        subject_to_targets = sorted(sb_set, key=lambda x: (int(re.match(r"\d+", x).group(0)), x))

        # Extract numeric day/year/seat thresholds
        days = re.findall(r"\b(seven|fifteen|thirty|sixty|ninety|one hundred(?: and)? twenty|\d+)\s+days?\b", lower)
        years = re.findall(r"\b(one|two|three|five|ten|fifteen|twenty-five|thirty-five|sixty-seven|\d+)\s+years?\b", lower)

        part = classify_part(art_id)
        articles.append(
            {
                "id": art_id,
                "base_num": base,
                "part": part,
                "title": title,
                "omitted": omitted,
                "actor": classify_actor(full_txt, part),
                "modality": classify_modality(full_txt, part, omitted),
                "word_count": len(full_txt.split()),
                "sha256": hashlib.sha256(full_txt.encode("utf-8")).hexdigest()[:16],
                "references": refs,
                "overrides_entire_constitution": overrides_all,
                "override_targets": override_targets,
                "subject_to_targets": subject_to_targets,
                "day_thresholds": days,
                "year_thresholds": years,
                "text": full_txt,
            }
        )

    # Verify 100% coverage of all 153 base articles!
    present_bases = {a["base_num"] for a in articles}
    missing = [n for n in range(1, 154) if n not in present_bases]
    assert not missing, f"INCOMPLETE EXTRACTION! Missing base articles: {missing}"

    # Graph-level audit across ALL 153+ Articles!
    art_map = {a["id"]: a for a in articles}
    all_ids = set(art_map.keys())
    omitted_ids = {a["id"] for a in articles if a["omitted"]}

    # 1. All mutual non-obstante override pairs (A overrides B AND B overrides A)
    mutual_overrides = []
    override_edges = []
    for a in articles:
        targets = set(a["override_targets"])
        if a["overrides_entire_constitution"]:
            # Overrides Constitution broadly; record explicit blanket override
            override_edges.append({"from": a["id"], "to": "ENTIRE_CONSTITUTION", "type": "blanket_non_obstante"})
        for tgt in targets:
            override_edges.append({"from": a["id"], "to": tgt, "type": "targeted_non_obstante"})

    for i, a in enumerate(articles):
        for b in articles[i + 1:]:
            a_ov_b = (b["id"] in a["override_targets"]) or a["overrides_entire_constitution"]
            b_ov_a = (a["id"] in b["override_targets"]) or b["overrides_entire_constitution"]
            # Flag either explicit mutual targeted override OR blanket vs explicit/blanket
            if a_ov_b and b_ov_a:
                if (b["id"] in a["override_targets"]) or (a["id"] in b["override_targets"]) or (
                    a["overrides_entire_constitution"] and b["overrides_entire_constitution"]
                ):
                    mutual_overrides.append(
                        {
                            "article_a": a["id"],
                            "article_b": b["id"],
                            "part_a": a["part"],
                            "part_b": b["part"],
                            "kind": "explicit_vs_blanket" if (b["id"] in a["override_targets"] or a["id"] in b["override_targets"]) else "blanket_vs_blanket",
                        }
                    )

    # 2. Dangling or Omitted cross-references inside enacted text!
    dangling_refs = []
    omitted_refs = []
    in_degree = defaultdict(int)
    for a in articles:
        for r in a["references"]:
            in_degree[r] += 1
            if r not in all_ids:
                dangling_refs.append({"from": a["id"], "part": a["part"], "missing_target": r})
            elif r in omitted_ids and not a["omitted"]:
                omitted_refs.append({"from": a["id"], "part": a["part"], "omitted_target": r})

    # 3. Most-referenced hub articles (constitutional load-bearing pillars)
    top_hubs = sorted(
        [{"article": k, "in_degree": v, "title": art_map[k]["title"] if k in art_map else "Omitted/External"} for k, v in in_degree.items()],
        key=lambda x: -x["in_degree"],
    )[:15]

    # 4. Part breakdown
    part_counts = defaultdict(lambda: {"total": 0, "active": 0, "omitted": 0, "words": 0})
    for a in articles:
        pc = part_counts[a["part"]]
        pc["total"] += 1
        pc["words"] += a["word_count"]
        if a["omitted"]:
            pc["omitted"] += 1
        else:
            pc["active"] += 1

    # 5. Count ALL official footnotes directly from the complete <li class="footnoteList"> list (exact match to 106 PDF footnotes!)
    idx_fn_html = raw.find("footnoteListAll")
    if idx_fn_html != -1:
        footnote_count = len(re.findall(r'<li class="footnoteList">', raw[idx_fn_html:]))
    else:
        footnote_count = len(re.findall(r"(?:^|\s)\d{1,3}\s+(?:Substituted|Inserted|Omitted|The words|Clause|Article|Proviso)", footnotes_raw))

    corpus = {
        "source": "Laws of Bangladesh — Act 367 (https://bdlaws.minlaw.gov.bd/act-details-367.html)",
        "coverage": {
            "base_articles_covered": len(present_bases),
            "base_articles_expected": 153,
            "coverage_pct": 100.0,
            "total_article_entries": len(articles),
            "active_articles": sum(1 for a in articles if not a["omitted"]),
            "omitted_articles": len(omitted_ids),
            "parts_count": len(part_counts),
            "schedules_count": len(SCHEDULES_OFFICIAL),
            "amendments_tracked": len(AMENDMENTS_17),
            "total_words": sum(a["word_count"] for a in articles) + len(preamble_text.split()),
            "statutory_footnotes_detected": footnote_count,
        },
        "preamble": {
            "text": preamble_text,
            "word_count": len(preamble_text.split()),
            "sha256": hashlib.sha256(preamble_text.encode("utf-8")).hexdigest()[:16],
        },
        "schedules": SCHEDULES_OFFICIAL,
        "amendments": AMENDMENTS_17,
        "articles": articles,
    }

    audit = {
        "coverage": corpus["coverage"],
        "part_summary": [{"part": k, **v} for k, v in part_counts.items()],
        "total_cross_references": sum(len(a["references"]) for a in articles),
        "blanket_non_obstante_articles": [a["id"] for a in articles if a["overrides_entire_constitution"]],
        "override_edges_count": len(override_edges),
        "mutual_non_obstante_collisions": mutual_overrides,
        "dangling_references_to_nonexistent_articles": dangling_refs,
        "live_references_to_omitted_articles": omitted_refs,
        "top_hub_articles": top_hubs,
        "art153_bilingual_note": {
            "article": "153(3)",
            "rule": "In the event of conflict between the Bengali and the English text, the Bengali text shall prevail.",
            "bdlaws_source": "https://bdlaws.minlaw.gov.bd/act-details-957.html",
            "bdlaws_act957_sha256": "effda078fc1d8472fa8f5df76aeb98fa65c1a03d14b1d886b19e69f4dd5ebc44",
            "art7A_3_bangla_verbatim": "(৩) এই অনুচ্ছেদে বর্ণিত অপরাধে দোষী ব্যক্তি প্রচলিত আইনে অন্যান্য অপরাধের জন্য নির্ধারিত দণ্ডের মধ্যে সর্বোচ্চ দণ্ডে দণ্ডিত হইবে।",
            "art7A_3_english_verbatim": "(3) Any person alleged to have committed the offence mentioned in this article shall be sentenced with the highest punishment prescribed for other offences by the existing laws.",
            "bdlaws_finding": "Decoded from official bdlaws Act 957 (UTF-16BE): authoritative Bengali Art. 7A(3) reads 'দোষী ব্যক্তি' (guilty/convicted person), NOT 'অভিযুক্ত ব্যক্তি' (alleged). Under Art. 153(3), the authoritative Bengali text prevails over the English portal's 'alleged' translation defect.",
        },
    }

    OUT_CORPUS.parent.mkdir(parents=True, exist_ok=True)
    OUT_GRAPH.parent.mkdir(parents=True, exist_ok=True)
    OUT_CORPUS.write_text(json.dumps(corpus, indent=2, ensure_ascii=False), encoding="utf-8")
    OUT_GRAPH.write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")

    print("=== 100% FULL BANGLADESH CONSTITUTION EXTRACTION & GRAPH AUDIT ===")
    print(f"Base Articles:  {len(present_bases)} / 153 (100.0% COMPLETE! 0 missing)")
    print(f"Total Entries:  {len(articles)} articles ({corpus['coverage']['active_articles']} active, {len(omitted_ids)} omitted) + Preamble + 7 Schedules")
    print(f"Total Words:    {corpus['coverage']['total_words']:,}")
    print(f"Cross-Refs:     {audit['total_cross_references']} directed article-to-article edges")
    print(f"Blanket 'Notwithstanding entire Constitution' Articles ({len(audit['blanket_non_obstante_articles'])}): {audit['blanket_non_obstante_articles']}")
    print(f"Mutual Non-Obstante Collisions ({len(mutual_overrides)}):")
    for mo in mutual_overrides[:12]:
        print(f"  Art. {mo['article_a']} ({mo['part_a']}) <-> Art. {mo['article_b']} ({mo['part_b']}) [{mo['kind']}]")
    print(f"Dangling Refs to Nonexistent/Repealed Articles ({len(dangling_refs)}): {dangling_refs[:10]}")
    print(f"Live Refs to [OMITTED] Articles ({len(omitted_refs)}): {omitted_refs[:10]}")
    print(f"Top 8 Constitutional Hub Articles: {[(h['article'], h['in_degree']) for h in top_hubs[:8]]}")


if __name__ == "__main__":
    extract_full_constitution()
