#!/usr/bin/env python3
"""Simpan dan baca checkpoint proyek studio animasi (Markdown + blok STATE JSON).

Penggunaan:
  python studio_core/checkpoint.py save <ckpt> <patch.json|-> [--no-latest]
  python studio_core/checkpoint.py save <ckpt> --json '{"tahap": 1}' [--no-latest]
  python studio_core/checkpoint.py show <ckpt|--latest> [--vo | --key <kunci>]

Patch berisi bagian state yang berubah saja. Dict digabung rekursif; list dan nilai
skalar diganti; kunci bernilai null dihapus. Untuk merevisi adegan tertentu tanpa
mengirim ulang seluruh naskah:
  {"ubah_adegan": {"3": {"vo": "..."}, "5": {"visual": "..."}}}
"""
import datetime
import json
import pathlib
import re
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

WORKSPACE_ROOT = pathlib.Path(__file__).resolve().parent.parent
LATEST_FILE = WORKSPACE_ROOT / "projects" / ".latest_checkpoint"
TAHAP = {
    0: "Belum mulai",
    1: "ACC 1 — Naskah & Pilihan Style",
    2: "ACC 2 — VO, Captions, Scene 3D & Storyboard",
    3: "Final Production — Audio Master & Render MP4",
}
BLOK = re.compile(r"<!-- STATE\n(.*?)\nSTATE -->", re.S)


def resolve_ckpt(arg: str, *, for_save: bool = False) -> pathlib.Path:
    """Resolve checkpoint path from `--latest`, directory path, or file path."""
    if arg == "--latest":
        if for_save:
            sys.exit("Argumen `--latest` hanya untuk `show`, bukan `save`.")
        if not LATEST_FILE.exists():
            sys.exit(
                "Belum ada checkpoint terbaru (projects/.latest_checkpoint tidak ditemukan)."
            )
        raw = LATEST_FILE.read_text(encoding="utf-8").strip()
        if not raw:
            sys.exit("File projects/.latest_checkpoint kosong.")
        p = pathlib.Path(raw)
        if not p.is_absolute():
            p = WORKSPACE_ROOT / p
        if not p.exists():
            sys.exit(f"File checkpoint terbaru tidak ditemukan: {p}")
        return p

    p = pathlib.Path(arg)
    if p.is_dir() or (not p.suffix and p.parent.name == "projects"):
        return p / "CHECKPOINT.md"
    return p


def load(path: pathlib.Path) -> dict:
    """Load embedded JSON state from a checkpoint file, or {} if missing."""
    if not path.exists():
        return {}
    m = BLOK.search(path.read_text(encoding="utf-8"))
    if not m:
        sys.exit(
            f"Blok STATE tidak ditemukan di {path}. File checkpoint rusak atau bukan checkpoint."
        )
    return json.loads(m.group(1))


def merge(a: dict, b: dict) -> dict:
    """Recursively merge dict `b` into `a` (null deletes key)."""
    for k, v in b.items():
        if v is None:
            a.pop(k, None)
        elif isinstance(v, dict) and isinstance(a.get(k), dict):
            merge(a[k], v)
        else:
            a[k] = v
    return a


def apply_scene_edits(st: dict, edits: dict) -> None:
    """Apply partial updates to `naskah.scenes` keyed by scene `no`."""
    sc = st.get("naskah", {}).get("scenes", [])
    for no, ch in edits.items():
        hit = [x for x in sc if str(x.get("no")) == str(no)]
        if not hit:
            sys.exit(f"Adegan {no} tidak ada di naskah.")
        merge(hit[0], ch)


def vo_text(st: dict) -> str:
    """Return concatenated VO lines across all scenes."""
    return "\n\n".join(
        s.get("vo", "").strip()
        for s in st.get("naskah", {}).get("scenes", [])
        if s.get("vo")
    )


def cell(x) -> str:
    """Escape cell value for Markdown table rendering."""
    return str(x if x not in (None, "") else "-").replace("|", "/").replace("\n", " ")


def render(st: dict) -> str:
    """Render checkpoint state dict as readable Markdown + embedded STATE block."""
    k = st.get("keputusan", {})
    t = st.get("tahap", 0)
    sub = st.get("sub_tahap")
    pid = st.get("project_id") or k.get("project_id")

    tahap_line = f"**Tahap selesai:** {t} dari 3 ({TAHAP.get(t, '?')})"
    if sub:
        tahap_line += f" — Sub-tahap: `{sub}`"

    out = [
        f"# CHECKPOINT: {st.get('judul', 'Proyek video')}",
        "",
    ]
    if pid:
        out.append(f"**Project ID:** `{pid}`  ")
    out.append(f"{tahap_line}  ")
    if st.get("status_acc"):
        out.append(f"**Status ACC:** {st['status_acc']}  ")
    out.extend([
        f"**Diperbarui:** {st.get('diperbarui', '-')}  ",
        f"**Langkah berikutnya:** {st.get('next', '-')}",
        "",
    ])

    cmd_resume = f"lanjutkan proyek {pid}" if pid else "lanjutkan proyek"
    out.append(
        f'> Cara melanjutkan di chat baru: cukup ketik **"{cmd_resume}"** '
        "(agen hanya membaca file checkpoint ini, tanpa memindai ulang file proyek lain)."
    )

    known_keys = [
        ("Project ID", "project_id"),
        ("Niche", "niche"),
        ("Topik", "topik"),
        ("Rasio", "rasio"),
        ("Durasi target", "durasi_target"),
        ("Style preset", "style_preset"),
        ("Voice", "voice"),
        ("Speed", "speed"),
        ("Outro", "outro"),
        ("Caption", "caption"),
    ]
    seen_keys = {key for _, key in known_keys}
    decision_lines = []
    for label, key in known_keys:
        v = k.get(key, st.get("vo", {}).get(key))
        if v is not None and v != "":
            decision_lines.append(f"- {label}: { {True: 'ya', False: 'tidak'}.get(v, v) }")
    for extra_key, extra_val in k.items():
        if extra_key not in seen_keys and extra_val is not None and extra_val != "":
            decision_lines.append(f"- {extra_key}: { {True: 'ya', False: 'tidak'}.get(extra_val, extra_val) }")
    if st.get("audio", {}).get("duration"):
        decision_lines.append(f"- Durasi final VO: {float(st['audio']['duration']):.2f} dtk")
    if decision_lines:
        out += ["", "## Keputusan", ""] + decision_lines

    sc = st.get("naskah", {}).get("scenes", [])
    if sc:
        tm = {str(x.get("no")): x for x in st.get("timing", []) if "no" in x}
        has_teks = any(s.get("teks") for s in sc)
        if has_teks:
            out += [
                "",
                "## Naskah",
                "",
                "| No | Bagian | Waktu | VO | Teks layar | Visual 3D |",
                "|---|---|---|---|---|---|",
            ]
        else:
            out += [
                "",
                "## Naskah",
                "",
                "| No | Bagian | Waktu | VO | Visual 3D |",
                "|---|---|---|---|---|",
            ]
        for s in sc:
            w = tm.get(str(s.get("no")))
            if w and "start" in w and "dur" in w:
                waktu = f"{w['start']:.1f}-{w['start'] + w['dur']:.1f} dtk"
            else:
                waktu = s.get("waktu", "-")
            visual = s.get("visual") or s.get("visual_3d")
            if has_teks:
                row = (s.get("no"), s.get("bagian"), waktu, s.get("vo"), s.get("teks"), visual)
                out.append("| %s | %s | %s | %s | %s | %s |" % tuple(map(cell, row)))
            else:
                row = (s.get("no"), s.get("bagian"), waktu, s.get("vo"), visual)
                out.append("| %s | %s | %s | %s | %s |" % tuple(map(cell, row)))

    n = st.get("naskah", {})
    if n.get("cek_fakta"):
        out += [
            "",
            "## Cek fakta",
            "",
            "| Kalimat di naskah | Fakta di sumber | Status |",
            "|---|---|---|",
        ]
        out += [
            "| %s | %s | %s |"
            % tuple(map(cell, (c.get("kalimat"), c.get("fakta"), c.get("status"))))
            for c in n["cek_fakta"]
        ]

    f = st.get("files", {})
    if f:
        out += ["", "## File proyek", ""] + [f"- {a}: `{b}`" for a, b in f.items()]

    if st.get("catatan"):
        out += ["", "## Catatan", ""] + [f"- {c}" for c in st["catatan"]]

    out += [
        "",
        "<!-- Jangan ubah blok di bawah ini. Isinya dibaca agen untuk melanjutkan proyek. -->",
        "<!-- STATE",
        json.dumps(st, ensure_ascii=False, indent=1),
        "STATE -->",
        "",
    ]
    return "\n".join(out)


def _update_latest_pointer(ckpt_path: pathlib.Path) -> None:
    resolved = ckpt_path.resolve()
    try:
        rel = resolved.relative_to(WORKSPACE_ROOT.resolve()).as_posix()
    except ValueError:
        rel = resolved.as_posix()
    LATEST_FILE.parent.mkdir(parents=True, exist_ok=True)
    LATEST_FILE.write_text(rel + "\n", encoding="utf-8")


def _load_patch(args: list[str]) -> dict:
    if "--json" in args:
        idx = args.index("--json")
        if idx + 1 >= len(args):
            sys.exit("Flag `--json` membutuhkan string JSON.")
        return json.loads(args[idx + 1])
    patch_arg = args[2]
    if patch_arg == "-":
        return json.loads(sys.stdin.read())
    return json.loads(pathlib.Path(patch_arg).read_text(encoding="utf-8"))


def main() -> None:
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == "save":
        ckpt_path = resolve_ckpt(a[1], for_save=True)
        patch = _load_patch(a)
        edits = patch.pop("ubah_adegan", None)
        st = merge(load(ckpt_path), patch)
        if edits:
            apply_scene_edits(st, edits)
        st["diperbarui"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        ckpt_path.parent.mkdir(parents=True, exist_ok=True)
        ckpt_path.write_text(render(st), encoding="utf-8")
        if "--no-latest" not in a:
            _update_latest_pointer(ckpt_path)
        t = st.get("tahap", 0)
        sub = st.get("sub_tahap")
        sub_info = f", sub: {sub}" if sub else ""
        print(f"Checkpoint tersimpan: {ckpt_path} (tahap {t}/3{sub_info})")
    elif len(a) >= 2 and a[0] == "show":
        ckpt_path = resolve_ckpt(a[1])
        st = load(ckpt_path)
        if not st:
            sys.exit(f"File tidak ada: {ckpt_path}")
        if "--vo" in a:
            print(vo_text(st))
        elif "--key" in a:
            idx = a.index("--key")
            if idx + 1 >= len(a):
                sys.exit("Flag `--key` membutuhkan nama kunci.")
            print(json.dumps(st.get(a[idx + 1]), ensure_ascii=False, indent=1))
        else:
            t = st.get("tahap", 0)
            sub = st.get("sub_tahap") or "-"
            print(
                f"Checkpoint: {ckpt_path} | Tahap: {t}/3 ({TAHAP.get(t, '?')}) | "
                f"Sub-tahap: {sub} | Berikutnya: {st.get('next', '-')}"
            )
            print(
                json.dumps(
                    {x: st[x] for x in st if x != "naskah"},
                    ensure_ascii=False,
                    indent=1,
                )
            )
            sc_len = len(st.get("naskah", {}).get("scenes", []))
            print(
                f"Naskah: {sc_len} adegan "
                "(pakai `--key naskah` atau `--vo` jika butuh isi naskah)"
            )
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
