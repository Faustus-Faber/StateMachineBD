"""Extract clean verbatim articles from official bdlaws.minlaw.gov.bd act-367 scrape."""
import html
import json
import re
import sys
from pathlib import Path

RAW_PATH = Path(
    r"C:\Users\faustus\.gemini\antigravity\brain\c999b5f3-1529-411c-8e16-d81791cba339\.system_generated\steps\154\output.txt"
)
OUT_PATH = Path(r"d:\Project\Ada Kernel\StateMachineBD\data\constitution_bd_verbatim.json")


def clean_markdown(raw: str) -> str:
    s = raw.replace("\ufeff", "").replace("ï¿½", "").replace("\u00a0", " ")
    # Remove HTML tags
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    # Unescape markdown punctuation
    s = s.replace(r"\.", ".").replace(r"\[", "[").replace(r"\]", "]")
    s = s.replace(r"\*", "*").replace(r"\_", "_").replace(r"\-", "-")
    s = re.sub(r"\\+", " ", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n[ \t]+", "\n", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s


def extract_articles(clean: str) -> dict[str, dict]:
    # Find start of Part I / Preamble
    start = clean.find("THE REPUBLIC")
    if start == -1:
        start = 0
    # Stop before footnotes section if present
    body = clean[start:]

    # Match article headers like "\n7B. " or "  48. (1)" or "141A. (1)"
    # Use known ordered constitutional article list to extract cleanly
    target_articles = [
        "1", "2", "2A", "3", "6", "7", "7A", "7B", "8", "12",
        "26", "27", "36", "37", "38", "39", "40", "42", "44",
        "48", "49", "50", "51", "52", "53", "54",
        "55", "56", "57", "58",
        "65", "66", "67", "70", "72", "75", "80", "81",
        "93", "94", "95", "96", "102", "105", "118",
        "141A", "141B", "141C", "142", "150", "152", "153",
    ]
    # Match article starts even when preceded by amendment footnote numbers e.g. "44 [70. A person"
    pattern = re.compile(r"(?:\n|\s{2,}|\[\s*)(?:\d+\s*\[\s*)?(\d+[A-C]?)\.\s*(?=\[?\(1\)|\[?[A-Z])")
    matches = list(pattern.finditer(body))

    # Keep the first valid occurrence in ascending order of expected article numbers
    found: list[tuple[str, int]] = []
    seen = set()
    for m in matches:
        num = m.group(1)
        # Skip footnote numbers (which start after article 153)
        pos = m.start()
        if num in seen:
            continue
        # Basic sanity: Article number integer <= 153
        base_num = int(re.match(r"\d+", num).group(0))
        if base_num < 1 or base_num > 153:
            continue
        # Ensure rough monotonic progression
        if found:
            prev_base = int(re.match(r"\d+", found[-1][0]).group(0))
            if base_num < prev_base:
                continue
            if base_num - prev_base > 20:
                continue
        seen.add(num)
        found.append((num, pos))

    articles: dict[str, dict] = {}
    for i, (num, pos) in enumerate(found):
        end = found[i + 1][1] if i + 1 < len(found) else min(len(body), pos + 4000)
        text = body[pos:end].strip()
        # Trim trailing heading of next article (last short line without period)
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        if len(lines) > 1 and len(lines[-1]) < 80 and not lines[-1].endswith((".", "]", ";")):
            lines = lines[:-1]
        cleaned_text = " ".join(lines)
        cleaned_text = re.sub(r"\s{2,}", " ", cleaned_text)
        articles[num] = {
            "article": num,
            "source": "https://bdlaws.minlaw.gov.bd/act-details-367.html",
            "text": cleaned_text[:3500],
        }
    return articles


def main() -> None:
    raw = json.loads(RAW_PATH.read_text(encoding="utf-8"))["markdown"]
    clean = clean_markdown(raw)
    articles = extract_articles(clean)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(
            {
                "source": "Laws of Bangladesh (bdlaws.minlaw.gov.bd/act-details-367.html)",
                "article_count": len(articles),
                "articles": articles,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"Extracted {len(articles)} articles -> {OUT_PATH}")
    key = ["7", "7B", "48", "55", "56", "57", "65", "70", "72", "80", "93", "95", "96", "102", "141A", "141B", "141C", "142", "153"]
    for k in key:
        if k in articles:
            txt = articles[k]["text"]
            print(f"\n[Art. {k}] {txt[:420]}")
        else:
            print(f"\n[Art. {k}] MISSING!")


if __name__ == "__main__":
    main()
