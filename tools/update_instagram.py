"""Add new @manutd.kor Instagram posts to data/club.json and save their photos.

It only ADDS posts newer than the newest one already on the site, and never changes
what you wrote by hand. To keep a post off the site, put its ID in "hiddenPosts".

Needs the IG_TOKEN secret. Two kinds work:
  - a system-user token from the Musckor business portfolio (never expires), used with
    the Instagram account ID below (IG_USER_ID) on graph.facebook.com
  - an older "Instagram Login" token (60 days), used on graph.instagram.com
Without a token the script does nothing and the site keeps working as before.

    IG_TOKEN=... python tools/update_instagram.py
"""
import json, os, re, subprocess, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLUB = ROOT / "data" / "club.json"
IMG = ROOT / "assets" / "ig"
IG_API = "https://graph.instagram.com"
FB_API = "https://graph.facebook.com/v23.0"
KST = timezone(timedelta(hours=9))
TOKEN = os.environ.get("IG_TOKEN", "").strip()
# @manutd.kor 의 인스타 계정 번호 (Meta 비즈니스 설정 › 계정 › Instagram 계정 에 보이는 ID)
IG_USER_ID = os.environ.get("IG_USER_ID", "").strip() or "17841432898439962"
API, ME = IG_API, "me"  # chosen in pick_api()


class ApiError(Exception):
    pass


def warn(msg):
    print(f"::warning::{msg}")


def get(path, **q):
    q["access_token"] = TOKEN
    url = f"{API}/{path}?{urllib.parse.urlencode(q)}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace").replace(TOKEN, "***") if TOKEN else ""
        raise ApiError(f"Instagram API 오류 {e.code}: {body[:300]}")


def pick_api():
    """Use the business-portfolio (system user) way when the account ID is known,
    otherwise the Instagram Login way. Falls back to the other if the first fails."""
    global API, ME
    ways = [(FB_API, IG_USER_ID), (IG_API, "me")] if IG_USER_ID else [(IG_API, "me")]
    errors = []
    for api, me in ways:
        API, ME = api, me
        try:
            return get(me, fields="username,followers_count,media_count")
        except ApiError as e:
            errors.append(str(e))
    raise SystemExit("\n".join(errors) + "\n토큰이 틀렸거나 취소됐을 수 있어요. README의 '인스타 토큰 다시 받기'를 따라 IG_TOKEN을 새로 넣어 주세요.")


def shortcode(m):
    found = re.search(r"/(?:p|reel|tv)/([^/?#]+)", m.get("permalink", ""))
    return found.group(1) if found else m["id"]


def category(cap):
    low = cap.lower()
    if "red devil connection" in low or "인터뷰" in cap:
        return "인터뷰"
    if "단체관람" in cap or "단관" in cap:
        return "단체관람"
    if any(k in cap for k in ("공지", "안내", "모집", "신청", "출범", "오픈")):
        return "공지"
    return "콘텐츠"


def split_caption(cap):
    lines = []
    tag = r"(?<!\w)[#@][\w가-힣._]+"
    for raw in cap.splitlines():
        if raw.strip() and not re.sub(tag, "", raw).strip():
            continue  # a line made only of hashtags/mentions
        line = re.sub(r"(?<!\w)#([\w가-힣_]+)", r"\1", raw)  # keep the word, drop the '#'
        line = re.sub(r"\s{2,}", " ", line).strip()
        if line or (lines and lines[-1]):
            lines.append(line)
    while lines and not lines[-1]:
        lines.pop()
    if not lines:
        return "새 게시물", ""
    title = lines[0]
    if len(title) > 40:
        title = title[:39].rstrip() + "…"
    text = "\n".join(lines[1:]).strip()
    if len(text) > 500:
        text = text[:499].rstrip() + "…"
    return title, text


def save_photo(url, code):
    """Save as webp (smaller) when Pillow is there, else keep the original jpg."""
    with urllib.request.urlopen(url, timeout=60) as r:
        data = r.read()
    IMG.mkdir(parents=True, exist_ok=True)
    try:
        from io import BytesIO
        from PIL import Image
        im = Image.open(BytesIO(data)).convert("RGB")
        im.thumbnail((900, 1400))
        im.save(IMG / f"{code}.webp", "WEBP", quality=82, method=6)
        return None
    except ImportError:
        (IMG / f"{code}.jpg").write_bytes(data)
        return f"{code}.jpg"


def short_count(n):
    """2865 -> "+2.8K", 12034 -> "+12K", 1250000 -> "+1.2M"; always rounded down."""
    for size, unit in ((1_000_000, "M"), (1_000, "K")):
        if n >= size:
            v = n * 10 // size / 10
            return f"+{v:.0f}{unit}" if v >= 10 or v == int(v) else f"+{v:.1f}{unit}"
    return f"+{n}"


def dump(d):
    """Keep club.json easy to edit by hand: one post per line."""
    out, items = ["{"], list(d.items())
    for i, (k, v) in enumerate(items):
        end = "," if i < len(items) - 1 else ""
        key = json.dumps(k, ensure_ascii=False)
        if isinstance(v, list) and v and all(isinstance(x, dict) for x in v):
            out.append(f" {key}: [")
            for j, x in enumerate(v):
                line = json.dumps(x, ensure_ascii=False)
                if len(line) > 300:  # long entries (events, partners) stay readable
                    kv = [f'   {json.dumps(a, ensure_ascii=False)}: {json.dumps(b, ensure_ascii=False)}' for a, b in x.items()]
                    line = "{\n" + ",\n".join(kv) + "\n  }"
                out.append(f"  {line}{',' if j < len(v) - 1 else ''}")
            out.append(f" ]{end}")
        else:
            out.append(f" {key}: {json.dumps(v, ensure_ascii=False, indent=1).replace(chr(10), chr(10) + ' ')}{end}")
        if end:
            out.append("")
    return "\n".join(out + ["}", ""])


def refresh_token():
    """Once a week, extend the token's 60-day life. If Instagram hands back a different
    token and a GH_PAT secret exists, store it as the new IG_TOKEN."""
    now = datetime.now(timezone.utc)
    if os.environ.get("IG_REFRESH") != "1" and not (now.weekday() == 0 and now.hour < 4):
        return
    new = get("refresh_access_token", grant_type="ig_refresh_token").get("access_token", "")
    days = "약 60일"
    if new and new != TOKEN:
        pat, repo = os.environ.get("GH_PAT", ""), os.environ.get("GITHUB_REPOSITORY", "")
        if pat and repo:
            subprocess.run(["gh", "secret", "set", "IG_TOKEN", "--body", new, "--repo", repo],
                           check=True, env={**os.environ, "GH_TOKEN": pat})
            print(f"인스타 토큰을 새로 받아 저장했어요 ({days} 유효).")
        else:
            warn("인스타가 새 토큰을 줬지만 GH_PAT이 없어 저장하지 못했어요. 60일 안에 IG_TOKEN을 새로 넣어 주세요.")
    else:
        print(f"인스타 토큰 유효기간을 연장했어요 ({days}).")


def main():
    if not TOKEN:
        print("IG_TOKEN이 없어서 인스타 연동은 건너뛰어요.")
        return
    club = json.loads(CLUB.read_text(encoding="utf-8"))
    posts = club.setdefault("posts", [])
    club.setdefault("hiddenPosts", [])
    interviews = club.get("interviews", [])
    known = {p["id"] for p in posts} | {r["id"] for r in interviews} | set(club["hiddenPosts"])

    changed = False
    me = pick_api()
    if "followers_count" in me:
        for f in club.get("facts", []):
            if "팔로워" in f.get("small", ""):
                big = short_count(me["followers_count"])
                if f.get("big") != big:
                    f["big"], changed = big, True

    # every post on the account, page by page (the admin page decides what shows on the site)
    page = get(f"{ME}/media", fields="id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp", limit=50)
    media = list(page.get("data", []))
    for _ in range(40):
        nxt = (page.get("paging") or {}).get("next")
        if not nxt or len(media) >= 2000:
            break
        try:  # the next-page link carries the token, so never print it
            with urllib.request.urlopen(nxt, timeout=60) as r:
                page = json.loads(r.read().decode("utf-8"))
        except Exception:
            warn("지난 게시물을 다 받지 못했어요. 다음 실행 때 이어서 받아요.")
            break
        media += page.get("data", [])
    added = []
    for m in sorted(media, key=lambda m: m["timestamp"]):
        code = shortcode(m)
        date = datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z").astimezone(KST).strftime("%Y-%m-%d")
        if code in known:
            continue
        url = m.get("thumbnail_url") if m.get("media_type") == "VIDEO" else m.get("media_url")
        if not url:
            continue
        cap = m.get("caption") or ""
        title, text = split_caption(cap)
        post = {"id": code}
        img = save_photo(url, code)
        if img:
            post["img"] = img
        reel = m.get("media_type") == "VIDEO" or m.get("media_product_type") == "REELS"
        post.update({"type": "reel" if reel else "p", "date": date, "category": category(cap), "title": title, "text": text})
        posts.insert(0, post)
        known.add(code)
        added.append(f"{date} {title}")
        changed = True

    if changed:
        CLUB.write_text(dump(club), encoding="utf-8")
    print(f"@{me.get('username', '?')} 팔로워 {me.get('followers_count', '?')}, 새 게시물 {len(added)}개")
    for a in added:
        print("  +", a)
    if API != IG_API:  # system-user tokens never expire
        return
    try:
        refresh_token()
    except ApiError as e:  # a token younger than 24 hours cannot be refreshed yet
        warn(f"토큰 연장은 다음에 다시 시도해요: {str(e)[:120]}")


if __name__ == "__main__":
    main()
