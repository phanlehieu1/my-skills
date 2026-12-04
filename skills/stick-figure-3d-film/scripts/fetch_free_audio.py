import argparse
import json
import re
import subprocess
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

UA = {"User-Agent": "MakeVideoStickFigure3D/1.0 (https://commons.wikimedia.org; educational)"}

INCOMPETECH_CATALOG = {
    "eastminster": "Eastminster.mp3",
    "eastern_thought": "Eastern Thought.mp3",
    "nu_flute": "Nu Flute.mp3",
    "ripples": "Ripples.mp3",
    "senbazuru": "Senbazuru.mp3",
    "crossing_chasm": "Crossing the Chasm.mp3",
    "cambodian_odyssey": "Cambodian Odyssey.mp3",
}

WIKIMEDIA_CATALOG = {
    "bonfire": "File:WWS Bonfireburning.ogg",
    "rain_thunder": "File:Rain and thunder (1).ogg",
    "thunder": "File:Thunder.ogg",
    "river": "File:Shallow small river with stony riverbed.ogg",
    "ocean": "File:Oceanwavescrushing.ogg",
    "gong": "File:Meditation Gong.ogg",
    "gong_short": "File:Gong or bell vibrant (short).ogg",
    "cannon": "File:01 Salute Cannon Reveille.ogg",
}


def download(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 4000:
        print(f"  [skip] {dest.name} ({dest.stat().st_size} B)")
        return
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        dest.write_bytes(r.read())
    print(f"  [dl  ] {dest.name} ({dest.stat().st_size} B)")


def fetch_bgm(out_dir: Path, keys: list[str], credits: list[str]):
    print("=== Downloading Incompetech CC BY 4.0 BGM ===")
    for k in keys:
        if k not in INCOMPETECH_CATALOG:
            print(f"  [warn] Unknown BGM key '{k}' (available: {', '.join(INCOMPETECH_CATALOG)})")
            continue
        remote = INCOMPETECH_CATALOG[k]
        url = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/" + urllib.parse.quote(remote)
        download(url, out_dir / f"bgm_{k}.mp3")
        credits.append(f'BGM "{remote[:-4]}" by Kevin MacLeod (incompetech.com) — CC BY 4.0')


def fetch_wikimedia_sfx(out_dir: Path, keys: list[str], credits: list[str]):
    titles = [WIKIMEDIA_CATALOG[k] for k in keys if k in WIKIMEDIA_CATALOG]
    if not titles:
        return
    print("=== Resolving & Downloading Wikimedia Commons SFX ===")
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "format": "json",
            "titles": "|".join(titles),
            "prop": "imageinfo",
            "iiprop": "url|extmetadata",
        }
    )
    req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + params, headers=UA)
    data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
    by_title = {}
    for pg in data.get("query", {}).get("pages", {}).values():
        ii = (pg.get("imageinfo") or [{}])[0]
        lic = ii.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "?")
        if ii.get("url"):
            by_title[pg["title"]] = (ii["url"].split("?")[0], lic)

    for k in keys:
        wm_title = WIKIMEDIA_CATALOG.get(k)
        if not wm_title or wm_title not in by_title:
            print(f"  [miss] {k}")
            continue
        url, lic = by_title[wm_title]
        download(url, out_dir / f"sfx_{k}.ogg")
        credits.append(f"SFX sfx_{k}.ogg: {wm_title} ({lic}) — Wikimedia Commons")
        time.sleep(0.35)


def fetch_oga_rpg_pack(out_dir: Path, credits: list[str]):
    print("=== Downloading OpenGameArt RPG Sound Pack (CC0) ===")
    req = urllib.request.Request("https://opengameart.org/content/rpg-sound-pack", headers=UA)
    html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")
    zips = re.findall(r'https://opengameart\.org/sites/default/files/[^"\']+\.zip', html)
    if not zips:
        print("  [warn] Could not locate zip link on OGA page.")
        return
    zpath = out_dir / "oga_rpg_pack.zip"
    download(zips[0], zpath)
    keep = ("sword-unsheathe", "wood-small", "cloth-heavy", "metal-ringing", "door")
    with zipfile.ZipFile(zpath) as zf:
        for name in zf.namelist():
            if "__MACOSX" in name or name.endswith("/") or not name.lower().endswith(".wav"):
                continue
            fname = Path(name).name
            if any(k in fname.lower() for k in keep):
                dest = out_dir / f"oga_{fname}"
                if not dest.exists():
                    dest.write_bytes(zf.read(name))
                    print(f"  [ext ] {dest.name}")
    credits.append("SFX oga_*.wav: RPG Sound Pack by artisticdude (opengameart.org) — CC0 Public Domain")


def main():
    parser = argparse.ArgumentParser(description="Fetch 100% free CC0/CC-BY BGM and real SFX (0 ElevenLabs credits).")
    parser.add_argument("--out-dir", required=True, help="Target directory (e.g., <project_dir>/output/sfx)")
    parser.add_argument("--bgm", default="eastminster,crossing_chasm,senbazuru", help="Comma-separated Incompetech keys")
    parser.add_argument("--sfx", default="bonfire,rain_thunder,thunder,river,ocean,gong,gong_short,cannon", help="Comma-separated Wikimedia SFX keys")
    parser.add_argument("--oga-rpg", action="store_true", help="Also extract sword/wood/cloth CC0 SFX from OpenGameArt RPG Pack")
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    credits = []

    bgm_keys = [x.strip() for x in args.bgm.split(",") if x.strip()]
    sfx_keys = [x.strip() for x in args.sfx.split(",") if x.strip()]

    if bgm_keys:
        fetch_bgm(out_dir, bgm_keys, credits)
    if sfx_keys:
        fetch_wikimedia_sfx(out_dir, sfx_keys, credits)
    if args.oga_rpg:
        fetch_oga_rpg_pack(out_dir, credits)

    credits_path = out_dir / "CREDITS_AUDIO.txt"
    credits_path.write_text("\n".join(credits) + "\n", encoding="utf-8")
    print(f"Wrote attributions -> {credits_path}")

    print("=== Asset Probe ===")
    for f in sorted(out_dir.glob("*")):
        if f.suffix.lower() not in (".mp3", ".ogg", ".wav"):
            continue
        p = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=channels,sample_rate", "-of", "compact", str(f)],
            capture_output=True,
            text=True,
        )
        print(f"  {f.name:28s} | {' '.join(p.stdout.split())}")


if __name__ == "__main__":
    main()
