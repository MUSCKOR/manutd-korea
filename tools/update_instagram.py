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
import json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLUB = ROOT / "data" / "club.json"
IMG = ROOT / "assets" / "ig"
CLIP = IMG / "clip"                 # small silent copies of the reels, only used to pick a thumbnail in /admin
CLIPS = ROOT / "data" / "clips.json"  # {reel id: seconds}; 0 = Instagram does not hand out this video
SLIDE = IMG / "slide"               # picture 2, 3, … of posts with several pictures, for the thumbnail tool in /admin
SLIDES = ROOT / "data" / "slides.json"  # {post id: [2, 3, …]}; [] = the post has only one picture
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


def ffmpeg():
    exe = shutil.which("ffmpeg")
    if not exe and os.environ.get("GITHUB_ACTIONS"):
        subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "imageio-ffmpeg"], check=True, timeout=180)
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
    return exe


def save_clip(exe, url, code):
    """The whole reel as a light silent mp4 (720 wide at most, about 12 MB at most). Returns its length in seconds."""
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp) / "src.mp4", Path(tmp) / "out.mp4"
        with urllib.request.urlopen(url, timeout=120) as r, open(src, "wb") as f:
            shutil.copyfileobj(r, f)
        info = subprocess.run([exe, "-hide_banner", "-i", str(src)], capture_output=True, text=True, errors="replace").stderr
        d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
        if not d:
            raise ValueError("영상 길이를 읽지 못했어요")
        secs = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3])
        rate = int(min(900, 12 * 8000 / max(secs, 1)))
        subprocess.run([exe, "-y", "-loglevel", "error", "-i", str(src), "-an", "-vf", "scale='min(720,iw)':-2",
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-maxrate", f"{rate}k", "-bufsize", f"{rate * 2}k",
                        "-g", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], check=True, timeout=300)
        CLIP.mkdir(parents=True, exist_ok=True)
        shutil.move(str(out), CLIP / f"{code}.mp4")
        return round(secs, 1)


def make_clips(club):
    """Reels and interviews that have no copy yet. Whatever is left over is done on the next run."""
    clips = json.loads(CLIPS.read_text(encoding="utf-8")) if CLIPS.exists() else {}
    want = {p["id"] for p in club.get("posts", []) if p.get("type") == "reel"} | {r["id"] for r in club.get("interviews", []) if r.get("id")}
    want = {c for c in want if c not in clips}
    if not want:
        return
    exe = ffmpeg()
    if not exe:
        return
    start, after, made = time.time(), None, 0
    for _ in range(40):
        q = {"fields": "id,media_type,media_url,permalink", "limit": 50}
        if after:
            q["after"] = after
        page = get(f"{ME}/media", **q)
        for m in page.get("data", []):
            code = shortcode(m)
            if code not in want:
                continue
            if time.time() - start > 420:
                break
            want.discard(code)
            if not m.get("media_url"):  # e.g. a reel with licensed music
                clips[code] = 0
                continue
            try:
                clips[code] = save_clip(exe, m["media_url"], code)
                made += 1
            except Exception as e:  # tried again next time; the address is never printed
                warn(f"릴스 {code} 의 장면 고르기용 영상을 만들지 못했어요 ({type(e).__name__}).")
        paging = page.get("paging") or {}
        after = (paging.get("cursors") or {}).get("after") if paging.get("next") else None
        if not want or time.time() - start > 420:
            break
        if not after:  # seen the whole account: these posts are gone, stop looking for them
            clips.update({c: 0 for c in want})
            break
    if clips:
        CLIPS.write_text(json.dumps(dict(sorted(clips.items())), ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"장면 고르기용 영상 {made}개를 만들었어요.")


def make_slides(club):
    """The second and later pictures of posts that have several. Whatever is left over is done on the next run."""
    from io import BytesIO
    from PIL import Image
    slides = json.loads(SLIDES.read_text(encoding="utf-8")) if SLIDES.exists() else {}
    want = {p["id"] for p in club.get("posts", []) if p.get("type") != "reel" and p["id"] not in slides}
    if not want:
        return
    start, after, made, seen_all = time.time(), None, 0, False
    for _ in range(40):
        q = {"fields": "id,media_type,permalink,children{media_type,media_url,thumbnail_url}", "limit": 25}
        if after:
            q["after"] = after
        page = get(f"{ME}/media", **q)
        for m in page.get("data", []):
            code = shortcode(m)
            if code not in want or time.time() - start > 240:
                continue
            want.discard(code)
            have = []
            try:
                for n, c in enumerate((m.get("children") or {}).get("data", []), 1):
                    url = c.get("thumbnail_url") if c.get("media_type") == "VIDEO" else c.get("media_url")
                    if n == 1 or not url:  # the first picture is on the site already
                        continue
                    with urllib.request.urlopen(url, timeout=60) as r:
                        im = Image.open(BytesIO(r.read())).convert("RGB")
                    im.thumbnail((1080, 1920))
                    SLIDE.mkdir(parents=True, exist_ok=True)
                    im.save(SLIDE / f"{code}-{n}.webp", "WEBP", quality=82, method=6)
                    have.append(n)
                    made += 1
                slides[code] = have
            except Exception as e:  # tried again next time; the address is never printed
                warn(f"게시물 {code} 의 나머지 사진을 받지 못했어요 ({type(e).__name__}).")
        paging = page.get("paging") or {}
        after = (paging.get("cursors") or {}).get("after") if paging.get("next") else None
        if not want or time.time() - start > 240:
            break
        if not after:  # seen the whole account: these posts are gone, stop looking for them
            seen_all = True
            break
    if seen_all:
        slides.update({c: [] for c in want})
    if slides:
        SLIDES.write_text(json.dumps(dict(sorted(slides.items())), ensure_ascii=False).replace("], ", "],\n") + "\n", encoding="utf-8")
    print(f"여러 장 게시물의 나머지 사진 {made}장을 받았어요.")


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
    me = pick_api()  # (팔로워 수는 이제 사이트 어디에도 안 보여서 club.json 에 쓰지 않아요 → 쓸데없는 저장 · 재배포 없음)

    # newest first, page by page — stop at the first page that reaches posts we already have
    # (older ones are on the site already; no need to download the whole account every 4 hours)
    page = get(f"{ME}/media", fields="id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp", limit=25)
    media = list(page.get("data", []))
    for _ in range(40):
        nxt = (page.get("paging") or {}).get("next")
        if not nxt or len(media) >= 2000 or any(shortcode(m) in known for m in page.get("data", [])):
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
    try:
        make_slides(club)
    except Exception as e:  # never let this stop the posts
        warn(f"나머지 사진은 다음에 다시 시도해요 ({type(e).__name__}).")
    try:
        make_clips(club)
    except Exception as e:  # never let this stop the posts
        warn(f"장면 고르기용 영상은 다음에 다시 시도해요 ({type(e).__name__}).")
    if API != IG_API:  # system-user tokens never expire
        return
    try:
        refresh_token()
    except ApiError as e:  # a token younger than 24 hours cannot be refreshed yet
        warn(f"토큰 연장은 다음에 다시 시도해요: {str(e)[:120]}")


if __name__ == "__main__":
    main()
