#!/usr/bin/env python3
"""Reusable word-level caption extractor writing <project>/data/captions.json via faster-whisper."""
from __future__ import annotations

import argparse
import json
import re
from difflib import SequenceMatcher

from faster_whisper import WhisperModel

from server_util import load_project_json, resolve_project_dir


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9\-/]", "", w.lower())


def apply_token_merges(words: list[dict], token_merges: list[dict]) -> list[dict]:
    if not token_merges:
        return words
    merged: list[dict] = []
    i = 0
    while i < len(words):
        matched_rule = None
        for rule in token_merges:
            seq = [norm(x) for x in rule.get("match", [])]
            n = len(seq)
            if n > 0 and i + n <= len(words):
                if all(norm(words[i + k]["text"]) == seq[k] for k in range(n)):
                    matched_rule = rule
                    break
        if matched_rule:
            n = len(matched_rule["match"])
            merged.append(
                {
                    "text": matched_rule["replace"],
                    "start": words[i]["start"],
                    "end": words[i + n - 1]["end"],
                    "metadata": {"kind": matched_rule.get("kind", "science")},
                }
            )
            i += n
        else:
            merged.append(words[i])
            i += 1
    return merged


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    args = ap.parse_args()

    project_dir = resolve_project_dir(args.project)
    proj = load_project_json(project_dir)
    timestamps_json = project_dir / "01_script_audio" / "audio_lock_timestamps.json"
    out_json = project_dir / "data" / "captions.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)

    lock = json.loads(timestamps_json.read_text(encoding="utf-8-sig"))
    rules = proj.get("caption_rules", {})
    science_words = {norm(w) for w in rules.get("science_words", [])}
    emphasis_words = {norm(w) for w in rules.get("emphasis_words", [])}
    token_merges = rules.get("token_merges", [])

    def classify_word(tok: str) -> str:
        n = norm(tok)
        if n in science_words:
            return "science"
        if n in emphasis_words:
            return "emphasis"
        return "normal"

    print("Loading faster-whisper small for word alignment...")
    model = WhisperModel("small", device="cpu", compute_type="int8")

    all_words: list[dict] = []
    for seg in lock["segments"]:
        seg_start = float(seg["start_sec"])
        seg_dur = float(seg["duration_sec"])
        wav_path = seg["wav_path"]
        script_tokens = seg["text"].split()

        w_segs, _ = model.transcribe(wav_path, language="id", word_timestamps=True)
        whisper_words: list[dict] = []
        for ws in w_segs:
            for ww in ws.words or []:
                whisper_words.append(
                    {
                        "text": ww.word.strip(),
                        "norm": norm(ww.word),
                        "start": max(0.0, float(ww.start)),
                        "end": max(float(ww.start) + 0.04, float(ww.end)),
                    }
                )

        s_norms = [norm(t) for t in script_tokens]
        w_norms = [w["norm"] for w in whisper_words]
        matcher = SequenceMatcher(None, s_norms, w_norms)
        matched_times: list[tuple[float, float] | None] = [None] * len(script_tokens)

        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == "equal" or (tag == "replace" and (i2 - i1) == (j2 - j1)):
                for k in range(i2 - i1):
                    ww = whisper_words[j1 + k]
                    matched_times[i1 + k] = (ww["start"], ww["end"])
            elif tag == "replace" and (j2 - j1) > 0:
                t0 = whisper_words[j1]["start"]
                t1 = whisper_words[j2 - 1]["end"]
                span = max(0.08, t1 - t0)
                n_tok = max(1, i2 - i1)
                for k in range(n_tok):
                    matched_times[i1 + k] = (t0 + (k / n_tok) * span, t0 + ((k + 1) / n_tok) * span)

        last_t = 0.0
        for idx, _tok in enumerate(script_tokens):
            if matched_times[idx] is not None:
                _a, b = matched_times[idx]  # type: ignore[misc]
                last_t = max(last_t, b)
                continue
            next_t = seg_dur
            run_end = idx + 1
            while run_end < len(script_tokens) and matched_times[run_end] is None:
                run_end += 1
            if run_end < len(script_tokens) and matched_times[run_end] is not None:
                next_t = matched_times[run_end][0]  # type: ignore[index]
            count = run_end - idx
            step = max(0.06, (next_t - last_t) / max(1, count))
            for k in range(count):
                matched_times[idx + k] = (last_t + k * step, last_t + (k + 1) * step)
            last_t = next_t

        seg_words: list[dict] = []
        for tok, (t0, t1) in zip(script_tokens, matched_times):  # type: ignore[arg-type]
            abs_s = round(seg_start + max(0.0, t0), 3)
            abs_e = round(seg_start + min(seg_dur, max(t0 + 0.05, t1)), 3)
            seg_words.append(
                {
                    "text": tok,
                    "start": abs_s,
                    "end": abs_e,
                    "metadata": {"kind": classify_word(tok)},
                }
            )
        all_words.extend(apply_token_merges(seg_words, token_merges))

    for i, w in enumerate(all_words):
        if i > 0 and w["start"] < all_words[i - 1]["end"]:
            w["start"] = round(all_words[i - 1]["end"] + 0.002, 3)
        if w["end"] <= w["start"]:
            w["end"] = round(w["start"] + 0.05, 3)

    cues: list[dict] = []
    cur: list[dict] = []
    for w in all_words:
        cur.append(w)
        char_len = sum(len(x["text"]) + 1 for x in cur)
        ends_sentence = w["text"].endswith((".", "?", "!", ","))
        if len(cur) >= 4 or char_len >= 24 or (ends_sentence and len(cur) >= 2):
            cues.append({"start": cur[0]["start"], "end": cur[-1]["end"], "words": cur})
            cur = []
    if cur:
        cues.append({"start": cur[0]["start"], "end": cur[-1]["end"], "words": cur})

    for i, c in enumerate(cues):
        if i + 1 < len(cues):
            gap = cues[i + 1]["start"] - c["end"]
            if gap > 0.01:
                c["end"] = round(min(c["end"] + 0.12, cues[i + 1]["start"] - 0.005), 3)
            elif gap < 0.005:
                c["end"] = round(max(c["words"][-1]["end"], cues[i + 1]["start"] - 0.002), 3)
        if c["end"] < c["words"][-1]["end"]:
            c["end"] = c["words"][-1]["end"]

    out_json.write_text(json.dumps({"cues": cues}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(cues)} cues ({len(all_words)} words) to {out_json}")


if __name__ == "__main__":
    main()
