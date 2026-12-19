"""Read the recorded prompts and verify the distribution without a model or network."""

import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "frontend/public/coling"
VIDEO = MEDIA / "StackPlanner-COLING-EN.mp4"


def check(case):
    checksums = dict(line.split()[::-1] for line in (MEDIA / "SHA256SUMS").read_text().splitlines())
    for path in (VIDEO, VIDEO.with_suffix(".srt")):
        if hashlib.sha256(path.read_bytes()).hexdigest() != checksums[path.name]:
            raise ValueError(f"Checksum mismatch for {path.name}")

    recorded = [
        ("origin", None, "V1"),
        ("read_only", "V1", None),
        ("revision", "V1", "V2"),
        ("revision", "V1", "V3"),
        ("revision", "V1", "V4"),
    ]
    turns = case["turns"]
    if [(t["mode"], t["base"], t["result"]) for t in turns] != recorded:
        raise ValueError("The version history differs from the recorded session")
    for n, turn in enumerate(turns, 1):
        if turn["turn"] != n or not turn["prompt"].strip():
            raise ValueError(f"Missing or misplaced prompt at turn {n}")
    if turns[1]["sources"] != {"S104": 22, "S111": 25}:
        raise ValueError("Unexpected reference mapping for the read-only answer")
    if len({t["report_sha256"] for t in turns if t["result"]}) != 4:
        raise ValueError("Expected four distinct report fingerprints")
    for skill in case["skills"].values():
        if not (ROOT / "skills/public" / skill / "SKILL.md").is_file():
            raise ValueError(f"Missing skill {skill}")
    for name in ("writing", "verification", "revision"):
        if not (ROOT / "assets" / f"{name}.png").is_file():
            raise ValueError(f"Missing screenshot {name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--turn", type=int, choices=range(1, 6), help="print only the requested prompt")
    group.add_argument("--check", action="store_true", help="verify media, version history and supporting files")
    args = parser.parse_args()
    case = json.loads((ROOT / "examples/coling.json").read_text(encoding="utf-8"))
    if args.turn:
        print(case["turns"][args.turn - 1]["prompt"])
        return
    try:
        check(case)
    except (OSError, KeyError, ValueError) as exc:
        parser.error(str(exc))
    if args.check:
        print("Verified the video, subtitles, five-turn case, screenshots and role skills.")
        return
    print(case["title"])
    print(VIDEO.as_uri())
    for turn in case["turns"]:
        source = turn["base"] or "New report"
        result = turn["result"] or "Read-only answer (V1 unchanged)"
        print(f"\nTurn {turn['turn']}   {source} → {result}\n{turn['prompt']}")
    print("\nSeparate handoff at 01:30   18 active records → 16")


if __name__ == "__main__":
    main()
