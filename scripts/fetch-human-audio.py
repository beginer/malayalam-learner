#!/usr/bin/env python3
"""
scripts/fetch-human-audio.py
Downloads CC-licensed pre-recorded human Malayalam pronunciations from
Wikimedia Commons with polite rate-limiting, batched API queries, and
HTTP 429 backoff.

Usage:
  python3 scripts/fetch-human-audio.py
"""

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "MalayalamLearnerApp/1.0 (https://github.com; educational project)"}


def fetch_with_backoff(url, retries=4):
    delay = 2.0
    for attempt in range(retries):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < retries - 1:
                retry_after = e.headers.get("Retry-After")
                wait = float(retry_after) if retry_after and retry_after.isdigit() else delay
                print(f"  Rate limited (429), waiting {wait:.1f}s...")
                time.sleep(wait)
                delay *= 2
                continue
            raise


def api_get(params):
    time.sleep(0.35)
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    return json.loads(fetch_with_backoff(url).decode("utf-8"))


def list_category_files(category, max_pages=4):
    files = []
    cmcontinue = None
    for _ in range(max_pages):
        params = {
            "action": "query",
            "list": "categorymembers",
            "cmtitle": category,
            "cmtype": "file",
            "cmlimit": 500,
        }
        if cmcontinue:
            params["cmcontinue"] = cmcontinue
        data = api_get(params)
        members = data.get("query", {}).get("categorymembers", [])
        files.extend(m["title"] for m in members)
        cmcontinue = data.get("continue", {}).get("cmcontinue")
        if not cmcontinue:
            break
    return files


def search_audio_for(ml_text):
    data = api_get({
        "action": "query",
        "list": "search",
        "srnamespace": 6,  # File: namespace
        "srsearch": f'"{ml_text}" intitle:{ml_text}',
        "srlimit": 10,
    })
    return [m["title"] for m in data.get("query", {}).get("search", [])]


def get_file_urls_batch(titles):
    """Fetch imageinfo URLs in batches of up to 50 titles per API call."""
    urls = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        data = api_get({
            "action": "query",
            "titles": "|".join(batch),
            "prop": "imageinfo",
            "iiprop": "url",
        })
        for page in data.get("query", {}).get("pages", {}).values():
            title = page.get("title")
            info = page.get("imageinfo", [])
            if title and info:
                urls[title] = info[0].get("url")
    return urls


def extract_malayalam(filename):
    matches = re.findall(r"[\u0D00-\u0D7F]+", filename)
    return matches[0] if matches else None


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)

    with open("data/letters.json", encoding="utf-8") as f:
        letters = json.load(f)
    with open("data/vocabulary.json", encoding="utf-8") as f:
        vocab = json.load(f)

    target_letters = {ch: info["audio_key"] for ch, info in letters.items() if info.get("audio_key")}
    target_words = {w["ml"]: w["audio_key"] for w in vocab if w.get("audio_key")}

    os.makedirs("audio/letters", exist_ok=True)
    os.makedirs("audio/words", exist_ok=True)

    # 1. Scan Category:Malayalam_pronunciation (small, bounded)
    candidates = []
    print("Scanning Category:Malayalam_pronunciation...")
    try:
        found = list_category_files("Category:Malayalam_pronunciation", max_pages=3)
        print(f"  Found {len(found)} files")
        candidates.extend(found)
    except Exception as e:
        print(f"  Warning: {e}")

    # 2. Targeted search for Lesson 1-5 words + letters
    lesson_targets = list(target_words.keys()) + ["പ", "റ", "ന", "ത", "ല", "വ"]
    print(f"Searching Commons for {len(lesson_targets)} Lesson 1-5 letters & words...")
    for item in lesson_targets:
        try:
            candidates.extend(search_audio_for(item))
        except Exception as e:
            print(f"  Search skipped for {item}: {e}")

    # Match unique targets
    matched = {}  # title -> dest_path
    seen_targets = set()
    for title in candidates:
        ml = extract_malayalam(title)
        if not ml or ml in seen_targets:
            continue
        ext = os.path.splitext(title)[1].lower().lstrip(".")
        if ext not in ("ogg", "oga", "mp3", "wav"):
            continue
        out_ext = "ogg" if ext == "oga" else ext

        if ml in target_letters:
            matched[title] = f"audio/letters/{target_letters[ml]}.{out_ext}"
            seen_targets.add(ml)
        elif ml in target_words:
            matched[title] = f"audio/words/{target_words[ml]}.{out_ext}"
            seen_targets.add(ml)

    if not matched:
        print("No matching human audio files found.")
        return

    print(f"Resolving URLs for {len(matched)} matched files...")
    url_map = get_file_urls_batch(list(matched.keys()))

    downloaded = 0
    for title, dest in matched.items():
        url = url_map.get(title)
        if not url:
            continue
        if os.path.exists(dest) and os.path.getsize(dest) > 0:
            print(f"  skip  {dest} (already exists)")
            continue
        time.sleep(0.5)
        try:
            data = fetch_with_backoff(url)
            with open(dest, "wb") as f:
                f.write(data)
            downloaded += 1
            print(f"  ok    {dest}  <- {title}")
        except Exception as e:
            print(f"  FAIL  {dest}: {e}")

    print(f"\nDone! Downloaded {downloaded} human audio files.")


if __name__ == "__main__":
    main()
