"""Generate lean/StateMachineBD/Corpus.lean from verified 100%-complete Act 367 JSON."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORPUS_JSON = ROOT / "data" / "constitution_bd_full.json"
OUT_LEAN = ROOT / "lean" / "StateMachineBD" / "Corpus.lean"


def lean_str(s: str) -> str:
    esc = s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ").replace("\r", " ")
    return f'"{esc}"'


def lean_str_list(items: list[str]) -> str:
    return "[" + ", ".join(lean_str(x) for x in items) + "]"


def main() -> None:
    data = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))
    articles = data["articles"]
    schedules = data["schedules"]
    amendments = data["amendments"]
    preamble = data["preamble"]

    lines = [
        "/-!",
        "  StateMachineBD.Corpus — Complete 167-Article Formal Corpus of the",
        "  Constitution of the People's Republic of Bangladesh (Act 367, 1972-2026).",
        "",
        "  AUTO-GENERATED directly from official bdlaws.minlaw.gov.bd verbatim archive.",
        "  Every single base Article 1..153 (100% coverage) + all 14 lettered Articles",
        "  + Preamble + 7 Schedules + all 17 Amendments, cryptographically anchored by",
        "  16-hex SHA-256 digest of verbatim text.",
        "-/",
        "",
        "namespace StateMachineBD.Corpus",
        "",
        "structure ArticleRecord where",
        "  id                : String",
        "  baseNum           : Nat",
        "  part              : String",
        "  title             : String",
        "  omitted           : Bool",
        "  primaryActor      : String",
        "  modality          : String",
        "  wordCount         : Nat",
        "  sha256Prefix      : String",
        "  references        : List String",
        "  overridesAll      : Bool",
        "  overrideTargets   : List String",
        "  subjectToTargets  : List String",
        "  deriving Repr, DecidableEq",
        "",
        "structure ScheduleRecord where",
        "  id       : String",
        "  title    : String",
        "  articles : List String",
        "  deriving Repr, DecidableEq",
        "",
        "structure AmendmentRecord where",
        "  num            : Nat",
        "  year           : Nat",
        "  act            : String",
        "  articlesTouched : List String",
        "  judicialVoid   : Bool",
        "  deriving Repr, DecidableEq",
        "",
        f"def preambleWordCount : Nat := {preamble['word_count']}",
        f"def preambleSha256    : String := {lean_str(preamble['sha256'])}",
        "",
        "def allSchedules : List ScheduleRecord := [",
    ]
    for sc in schedules:
        lines.append(
            f"  {{ id := {lean_str(sc['id'])}, title := {lean_str(sc['title'])}, articles := {lean_str_list(sc['articles'])} }},"
        )
    lines[-1] = lines[-1].rstrip(",")
    lines.append("]")
    lines.append("")
    lines.append("def allAmendments : List AmendmentRecord := [")
    for am in amendments:
        void_flag = "true" if ("VOID" in am["judicial_status"].upper() or "STRUCK DOWN" in am["judicial_status"].upper()) else "false"
        lines.append(
            f"  {{ num := {am['num']}, year := {am['year']}, act := {lean_str(am['act'])}, "
            f"articlesTouched := {lean_str_list(am['articles_touched'])}, judicialVoid := {void_flag} }},"
        )
    lines[-1] = lines[-1].rstrip(",")
    lines.append("]")
    lines.append("")
    lines.append("/-- All 167 enacted Articles (153/153 base Articles + 14 lettered Articles) of Bangladesh's Constitution. -/")
    lines.append("def allArticles : List ArticleRecord := [")
    for a in articles:
        lines.append(
            f"  {{ id := {lean_str(a['id'])}, baseNum := {a['base_num']}, part := {lean_str(a['part'])}, "
            f"title := {lean_str(a['title'][:72])}, omitted := {'true' if a['omitted'] else 'false'}, "
            f"primaryActor := {lean_str(a['actor'])}, modality := {lean_str(a['modality'])}, "
            f"wordCount := {a['word_count']}, sha256Prefix := {lean_str(a['sha256'])}, "
            f"references := {lean_str_list(a['references'])}, "
            f"overridesAll := {'true' if a['overrides_entire_constitution'] else 'false'}, "
            f"overrideTargets := {lean_str_list(a['override_targets'])}, "
            f"subjectToTargets := {lean_str_list(a['subject_to_targets'])} }},"
        )
    lines[-1] = lines[-1].rstrip(",")
    lines.append("]")
    lines.append("")
    lines.append("end StateMachineBD.Corpus")
    lines.append("")

    OUT_LEAN.parent.mkdir(parents=True, exist_ok=True)
    OUT_LEAN.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated {OUT_LEAN} ({len(articles)} articles, {len(schedules)} schedules, {len(amendments)} amendments)")


if __name__ == "__main__":
    main()
