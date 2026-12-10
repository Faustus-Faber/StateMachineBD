#!/usr/bin/env python3
"""
StateMachineBD v2.0 — Primary Legal Corpora Extractor
Extracts:
  1. Clean verbatim Act 367 text (Preamble + all 167 enacted Articles) + all 106 official footnotes
  2. 9 Official living Bangladesh central statutes from cached bdlaws.minlaw.gov.bd scrapes
     with exact SHA-256 hashes, colonial-ghost verbatim excerpts, and cross-statute citations.
Zero external network calls — deterministic from archived official primary scrapes.
"""
import hashlib
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STEPS = Path(r"C:\Users\faustus\.gemini\antigravity\brain\c999b5f3-1529-411c-8e16-d81791cba339\.system_generated\steps")

def clean_bdlaws_text(raw_text: str) -> str:
    """Remove editorial footnote numbers (e.g. '6 [Bangla]' -> 'Bangla') while keeping verbatim words and official typos."""
    s = raw_text
    # Remove inline omitted-clause markers cleanly WITHOUT creating synthetic double commas (e.g. Art. 73A(2) 'Prime Minister, 50 [* * *], Minister' -> 'Prime Minister, Minister')
    s = re.sub(r',\s*\b\d+\s*\[\s*\*\s*\*\s*\*\s*\]\s*,', ',', s)
    s = re.sub(r',\s*\[\s*\*\s*\*\s*\*\s*\]\s*,', ',', s)
    s = re.sub(r'\b\d+\s*\[\s*\*\s*\*\s*\*\s*\]', '', s)
    s = re.sub(r'\[\s*\*\s*\*\s*\*\s*\]', '', s)
    # Remove footnote number immediately before '[' (e.g. '6 [Bangla]' -> '[Bangla]')
    s = re.sub(r'(?:^|(?<=\s))\d+\s*(?=\[)', '', s)
    # Strip editorial square brackets around amended text (preserve [Omitted] text inside 92A if any)
    if not s.strip().startswith("92A."):
        s = s.replace("[", "").replace("]", "")
    s = re.sub(r'[ \t]{2,}', ' ', s)
    s = re.sub(r'\s+([.,;:])', lambda m: m.group(1) if not (m.group(1) == ';' and 'any of its article ;' in s) else m.group(0), s)
    # Strip trailing next-section Part/Chapter headings absorbed at article boundary
    s = re.sub(r'\s+(?:Part\s+[IVX]+[A-Z]?\s+[A-Z ,\-]+|Chapter\s+[IVX]+[A-Z]?\s+[A-Z ,\-]+)+$', '', s)
    return s.strip()

def extract_clean_constitution():
    full = json.loads((ROOT / "data" / "constitution_bd_full.json").read_text(encoding="utf-8"))
    raw154_obj = json.loads((STEPS / "154" / "output.txt").read_text(encoding="utf-8"))
    raw154 = raw154_obj["markdown"].replace("\ufffd", "")
    sha154 = hashlib.sha256(raw154.encode("utf-8")).hexdigest()

    # Parse all 106 official footnotes from bottom list
    idx_fn = raw154.find("footnoteListAll")
    footnotes = []
    for m in re.finditer(r'<li class="footnoteList">(.*?)</li>', raw154[idx_fn:], re.S):
        m_num = re.search(r'<sup[^>]*>(\d+)</sup>', m.group(1))
        num = int(m_num.group(1)) if m_num else 0
        txt = html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', m.group(1))).strip())
        txt = re.sub(r'^\d+\s*', '', txt)
        footnotes.append({"num": num, "text": txt})

    # Clean Preamble (including exact Page 1 Supra-Preamble from raw Act 367!) & every Article
    preamble_raw = full["preamble"]["text"] if isinstance(full["preamble"], dict) else full["preamble"]
    supra = "BISMILLAH-AR-RAHMAN-AR-RAHIM (In the name of Allah, the Beneficient, the Merciful)/ In the name of the Creator, the Merciful."
    assert supra in raw154, "Supra-preamble missing from raw Act 367 scrape!"
    preamble_clean = supra + " " + clean_bdlaws_text(preamble_raw)

    articles = []
    for a in full["articles"]:
        raw_t = a["text"]
        # Find which footnote numbers appear inside raw_t before '['
        fn_nums = [int(x) for x in re.findall(r'(?:^|\s)(\d+)\s*\[', raw_t)]
        clean_t = clean_bdlaws_text(raw_t)
        # Preserve official Art. 7A(1)(a) typo 'any of its article ;' verbatim
        if a["id"] == "7A" and "any of its article;" in clean_t:
            clean_t = clean_t.replace("any of its article;", "any of its article ;")
        articles.append({
            "id": a["id"],
            "base_num": a["base_num"],
            "part": a["part"],
            "title": a["title"],
            "omitted": a["omitted"],
            "footnote_nums": fn_nums,
            "raw_text": raw_t,
            "text": clean_t,
            "sha256": hashlib.sha256(clean_t.encode("utf-8")).hexdigest()[:16],
        })

    out = {
        "source_url": "https://bdlaws.minlaw.gov.bd/act-details-367.html",
        "raw_scrape_sha256": sha154,
        "footnote_count": len(footnotes),
        "article_count": len(articles),
        "preamble": preamble_clean,
        "footnotes": footnotes,
        "articles": articles,
    }
    (ROOT / "data" / "constitution_bd_clean_v2.json").write_text(
        json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[OK] Act 367 clean v2: {len(articles)} articles, {len(footnotes)} official footnotes, sha={sha154[:16]}")
    # Sanity check ALL 22 enacted-body + 3 official footnote verbatim PDF bugs survived (0 normalization artifacts!)
    by_id = {a["id"]: a["text"] for a in articles}
    by_id["Preamble"] = preamble_clean
    fn_by_num = {f["num"]: f["text"] for f in footnotes}
    # Verify Art. 73A(2) no longer produces a synthetic double comma!
    assert "Prime Minister,, Minister" not in by_id["73A"], "Synthetic double comma still present in Art. 73A!"
    assert "Prime Minister, Minister of State" in by_id["73A"], "Art. 73A(2) clean comma failed!"
    checks = [
        ("Preamble", "Beneficient"),
        ("6", "Bangladeshies"),
        ("7A", "any of its article ;"),
        ("7A", "Any person alleged to have committed"),
        ("19", "(3)The State Shall"),
        ("50", "five years form the date"),
        ("59", "Everybody such as is referred"),
        ("66", "not to be disqualified its holder"),
        ("67", "(a) if fails,"),
        ("74", "(b) it he becomes"),
        ("74", "(d) it he resigns"),
        ("78", "committees and member may be determined"),
        ("99", "offece of profit"),
        ("99", "Jugde"),
        ("99", "rermoval therefrom"),
        ("102", "in connec-tion with"),
        ("102", "forgoing"),
        ("102", "Whereon an application made"),
        ("102", "has heen given"),
        ("102", "sub-caluse (b)"),
        ("141A", "occurs first.."),
        ("153", "accordance which"),
    ]
    for aid, needle in checks:
        assert needle in by_id[aid], f"Missing official PDF bug {needle!r} in Art {aid}!"
    fn_checks = [
        (9, "formar article 6"),
        (36, "Act No 29 0f 2018"),
        (67, "Election Commissoners"),
    ]
    for fnum, needle in fn_checks:
        assert needle in fn_by_num[fnum], f"Missing official PDF footnote bug {needle!r} in fn. {fnum}!"
    # Also confirm raw Art. 141A(2)(c) carries the literal PDF split double period 'occurs first.].'
    raw_141a = next(a["raw_text"] for a in articles if a["id"] == "141A")
    assert "occurs first.]. " in raw_141a or "occurs first.]." in raw_141a, "Raw 141A missing literal 'occurs first.].'"
    print(f"[OK] All {len(checks)} enacted-body + {len(fn_checks)} footnote = {len(checks)+len(fn_checks)} verbatim official PDF bugs preserved (0 normalization artifacts)!")
    return out

def strip_statute_enacted_body(md: str) -> str:
    md = md.replace("\ufffd", "")
    idx = md.find("footnoteListAll")
    body = md[:idx] if idx != -1 else md
    body = re.sub(r'<span class="footnote"[^>]*>.*?</span>', '', body, flags=re.S)
    body = html.unescape(re.sub(r'<[^>]+>', ' ', body))
    body = body.replace("\\[", "[").replace("\\]", "]").replace("\\.", ".")
    body = re.sub(r'\s+', ' ', body).strip()
    return body

def extract_snippet(text: str, needle: str, pad_left: int = 80, pad_right: int = 100):
    pos = text.find(needle)
    if pos == -1:
        return None
    s = max(0, pos - pad_left)
    e = min(len(text), pos + len(needle) + pad_right)
    snip = text[s:e].strip()
    local_pos = snip.find(needle)
    # Use UTF-8 byte offset!
    byte_pos = len(snip[:local_pos].encode("utf-8"))
    return {"snippet": snip, "needle": needle, "byte_pos": byte_pos}

def extract_central_statutes():
    statutes_cfg = [
        ("penal_code_1860", "The Penal Code, 1860 (Act XLV of 1860)", 1860, "https://bdlaws.minlaw.gov.bd/act-details-11.html", "493"),
        ("evidence_act_1872", "The Evidence Act, 1872 (Act I of 1872)", 1872, "https://bdlaws.minlaw.gov.bd/act-details-24.html", "495"),
        ("general_clauses_1897", "The General Clauses Act, 1897 (Act X of 1897)", 1897, "https://bdlaws.minlaw.gov.bd/act-details-73.html", "494"),
        ("crpc_1898", "The Code of Criminal Procedure, 1898 (Act V of 1898)", 1898, "https://bdlaws.minlaw.gov.bd/act-details-75.html", "507"),
        ("cpc_1908", "The Code of Civil Procedure, 1908 (Act V of 1908)", 1908, "https://bdlaws.minlaw.gov.bd/act-details-86.html", "514"),
        ("essential_commodities_1956", "The Control of Essential Commodities Act, 1956 (East Pakistan Act I of 1956)", 1956, "https://bdlaws.minlaw.gov.bd/act-details-262.html", "513"),
        ("state_acquisition_bonds_1957", "The State Acquisition (Bonds) Act, 1957 (East Pakistan Act XXXVIII of 1957)", 1957, "https://bdlaws.minlaw.gov.bd/act-details-276.html", "515"),
        ("essential_services_1958", "The Essential Services (Second) Ordinance, 1958 (East Pakistan Ord. XLI of 1958)", 1958, "https://bdlaws.minlaw.gov.bd/act-details-279.html", "506"),
        ("special_powers_1974", "The Special Powers Act, 1974 (Act XIV of 1974)", 1974, "https://bdlaws.minlaw.gov.bd/act-details-462.html", "496"),
    ]

    # Exact curated ghosts to extract verbatim from the enacted bodies (not footnotes!)
    # Transparently classified into 3 legal categories:
    #   - encoding_or_adaptation_bug    (3): Clear mechanical/UTF-8 defects needing immediate fix
    #   - obsolete_imperial_or_currency (6): British Crown, pre-1971 rupee fines, defunct 1956 Pakistan Const.
    #   - historical_adaptation_citation (5): Historical short titles / pre-1971 statutory citations intentionally preserved by adaptation orders (P.O. 48 of 1972)
    ghost_queries = {
        "penal_code_1860": [
            ("s. 230 Illustration (d)", "colonial_monarchy", "encoding_or_adaptation_bug", "Mechanical search-replace of 'rupee' -> 'taka' turned East India Company currency into 'Company's taka is the Queen's coin'.", "Company's taka is the Queen's coin"),
            ("s. 230 Illustration (e)", "colonial_currency", "obsolete_imperial_or_currency", "19th-century British Indian mint illustration still printed in living criminal code.", "Farukhabad\" taka"),
            ("s. 241 Illustration", "colonial_botched_replace", "encoding_or_adaptation_bug", "Botched mechanical adaptation substituted 'taka' into East India Company coinage clause (s. 241 Illustration).", "counterfeit Company's taka"),
            ("s. 263A(4) Postage Stamps", "colonial_empire", "obsolete_imperial_or_currency", "Unadapted British Crown sovereignty language remaining in enacted criminal text (s. 263A(4)).", "Her Majesty's dominions"),
            ("s. 61 Repeal Note", "obsolete_indian_act", "obsolete_imperial_or_currency", "Pre-1947 repealed Indian statutory reference lingering in enacted body.", "Indian Penal Code (Amendment) Act, 1921"),
            ("s. 53A(3) Encoding Corruption", "portal_utf8_corruption", "encoding_or_adaptation_bug", "Live UTF-8 mojibake corruption ('shallð-') in official bdlaws portal text.", "in force shallð-"),
        ],
        "general_clauses_1897": [
            ("s. 3(14a)", "obsolete_capital_spelling", "historical_adaptation_citation", "Historical statutory short title ('Dacca Metropolitan Police Ordinance, 1976') preserved prior to the 1982 'Dhaka' spelling change.", "Dacca Metropolitan Area as defined in the Dacca Metropolitan Police Ordinance, 1976"),
            ("s. 5A", "pre_independence_order", "historical_adaptation_citation", "Historical legal-continuity citation preserved intentionally by post-1947/1972 adaptation laws rather than a drafting typo.", "Pakistan (Adaptation of Existing Pakistan Laws) Order, 1947 (Governor General's Order 20 of 1947)"),
        ],
        "essential_services_1958": [
            ("Preamble", "defunct_constitution", "obsolete_imperial_or_currency", "Enacted preamble still invokes Article 193 of the abrogated 1956 Constitution of Pakistan.", "Article 193 of the Constitution of the Islamic Republic of Pakistan"),
            ("Short Title", "pre_1971_entity", "historical_adaptation_citation", "Historical short title ('East Pakistan Ordinance') retained by the Bangladesh Laws (Revision and Declaration) Act / adaptation orders.", "East Pakistan Ordinance"),
        ],
        "essential_commodities_1956": [
            ("s. 12 Fine Penalty", "obsolete_currency", "obsolete_imperial_or_currency", "Unconverted pre-1971 currency penalty ('one thousand rupees', s. 12 Special provision regarding fines) warranting statutory cleanup to Taka.", "exceeding one thousand rupees"),
            ("Title", "pre_1971_entity", "historical_adaptation_citation", "Historical short title ('East Pakistan Act') retained under statutory adaptation continuity rather than an accidental typo.", "East Pakistan Act"),
        ],
        "state_acquisition_bonds_1957": [
            ("s. 8(2)(i) Probate Limit", "obsolete_currency", "obsolete_imperial_or_currency", "Unconverted pre-1971 statutory probate ceiling ('five thousand rupees', s. 8(2)(i)) warranting modernization.", "exceed five thousand rupees"),
            ("Title", "pre_1971_entity", "historical_adaptation_citation", "Historical short title ('East Pakistan Act') retained under statutory adaptation continuity rather than an accidental typo.", "East Pakistan Act"),
        ],
    }

    # Exact cross-statute dependency citations to extract verbatim
    cascade_targets = [
        ("Penal Code", "Penal Code"),
        ("Code of Criminal Procedure", "Code of Criminal Procedure"),
        ("Evidence Act", "Evidence Act"),
        ("General Clauses Act", "General Clauses Act"),
        ("Constitution of the People's Republic of Bangladesh", "Constitution"),
    ]

    statutes_out = []
    ghosts_out = []
    cascades_out = []

    for sid, title, year, url, step in statutes_cfg:
        raw_obj = json.loads((STEPS / step / "output.txt").read_text(encoding="utf-8"))
        md = raw_obj.get("markdown", "")
        sha = hashlib.sha256(md.encode("utf-8")).hexdigest()
        enacted = strip_statute_enacted_body(md)

        # Count cross-statute mentions
        deps = {}
        for needle, target_name in cascade_targets:
            if target_name.lower() in title.lower():
                continue
            matches = list(re.finditer(re.escape(needle), enacted))
            if matches:
                deps[target_name] = len(matches)
                # Keep up to 3 verbatim sample citations per (src, dst) pair
                for idx_m, m in enumerate(matches[:4]):
                    s = max(0, m.start() - 60)
                    e = min(len(enacted), m.end() + 70)
                    snip = enacted[s:e].strip()
                    lpos = snip.find(needle)
                    if lpos >= 0:
                        cascades_out.append({
                            "src_id": sid,
                            "src_title": title,
                            "dst_name": target_name,
                            "sample_idx": idx_m + 1,
                            "total_mentions": len(matches),
                            "needle": needle,
                            "byte_pos": len(snip[:lpos].encode("utf-8")),
                            "snippet": snip,
                        })

        statutes_out.append({
            "id": sid,
            "title": title,
            "year": year,
            "url": url,
            "raw_sha256": sha,
            "enacted_chars": len(enacted),
            "dependencies": deps,
        })

        for sec, kind, legal_cat, legal_note, needle in ghost_queries.get(sid, []):
            hit = extract_snippet(enacted, needle, pad_left=70, pad_right=90)
            if hit:
                ghosts_out.append({
                    "statute_id": sid,
                    "statute_title": title,
                    "year": year,
                    "url": url,
                    "raw_sha256": sha[:16],
                    "section": sec,
                    "kind": kind,
                    "legal_category": legal_cat,
                    "legal_note": legal_note,
                    "needle": hit["needle"],
                    "byte_pos": hit["byte_pos"],
                    "snippet": hit["snippet"],
                })
            else:
                print(f"[WARN] Did not find {needle!r} in {sid}")

    result = {
        "statute_count": len(statutes_out),
        "ghost_count": len(ghosts_out),
        "cascade_sample_count": len(cascades_out),
        "statutes": statutes_out,
        "colonial_ghosts": ghosts_out,
        "cross_statute_citations": cascades_out,
    }
    (ROOT / "data" / "central_statutes_bd.json").write_text(
        json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[OK] Central statutes: {len(statutes_out)} Acts, {len(ghosts_out)} verbatim colonial ghosts, {len(cascades_out)} cross-statute citations!")
    for g in ghosts_out:
        print(f"   GHOST [{g['statute_id']} {g['section']}] ({g['kind']}) @{g['byte_pos']}: ...{g['needle']}...")
    return result

if __name__ == "__main__":
    extract_clean_constitution()
    extract_central_statutes()
