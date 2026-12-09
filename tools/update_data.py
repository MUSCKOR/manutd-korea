"""Pull Premier League standings and Manchester United fixtures/results from ESPN's
public JSON and write data/espn.json for the site.

Run it on a schedule (cron, GitHub Actions, a serverless function) once the site is on
your own domain, so the page always reads a fresh data/espn.json.

    python tools/update_data.py
"""
import json, urllib.request
from datetime import datetime, timezone
from pathlib import Path

TEAM_ID = "360"  # Manchester United on ESPN
OUT = Path(__file__).resolve().parent.parent / "data" / "espn.json"
BASE = "https://site.api.espn.com/apis"
HEAD = {"User-Agent": "Mozilla/5.0 (site data updater)"}

KO = {
    "Arsenal": "아스널", "Manchester City": "맨체스터 시티", "Liverpool": "리버풀", "Chelsea": "첼시",
    "Aston Villa": "애스턴 빌라", "Tottenham Hotspur": "토트넘", "Newcastle United": "뉴캐슬",
    "Brighton & Hove Albion": "브라이턴", "Brentford": "브렌트퍼드", "AFC Bournemouth": "본머스",
    "Bournemouth": "본머스", "Fulham": "풀럼", "Crystal Palace": "크리스털 팰리스", "Everton": "에버턴",
    "Nottingham Forest": "노팅엄 포리스트", "West Ham United": "웨스트햄", "Wolverhampton Wanderers": "울버햄튼",
    "Leeds United": "리즈", "Sunderland": "선덜랜드", "Burnley": "번리", "Ipswich Town": "입스위치",
    "Hull City": "헐 시티", "Coventry City": "코번트리", "Middlesbrough": "미들즈브러",
    "Sheffield United": "셰필드 유나이티드", "Leicester City": "레스터", "Southampton": "사우샘프턴",
    "Norwich City": "노리치", "West Bromwich Albion": "웨스트브롬", "Stoke City": "스토크",
    "Watford": "왓퍼드", "Millwall": "밀월", "Bristol City": "브리스톨 시티", "Swansea City": "스완지",
    "Manchester United": "맨체스터 유나이티드",
    "Sabah FK": "사바흐", "Atlético Madrid": "아틀레티코 마드리드", "Como": "코모", "AS Roma": "AS 로마",
    "Sporting CP": "스포르팅", "RB Leipzig": "라이프치히", "Bayern Munich": "바이에른 뮌헨", "Villarreal": "비야레알",
    "Real Madrid": "레알 마드리드", "Barcelona": "바르셀로나", "Paris Saint-Germain": "파리 생제르맹",
    "Internazionale": "인테르", "AC Milan": "AC 밀란", "Juventus": "유벤투스", "Napoli": "나폴리",
    "Borussia Dortmund": "도르트문트", "Bayer Leverkusen": "레버쿠젠", "Benfica": "벤피카", "Porto": "포르투",
    "Ajax Amsterdam": "아약스", "PSV Eindhoven": "PSV", "Celtic": "셀틱", "Galatasaray": "갈라타사라이",
}
ABBR = {"Manchester United": "MUN", "Bayern Munich": "FCB", "Manchester City": "MCI", "Nottingham Forest": "NFO"}
COMP = {"English Premier League": "프리미어리그", "English FA Cup": "FA컵", "English Carabao Cup": "카라바오컵",
        "English League Cup": "카라바오컵", "UEFA Europa League": "유로파리그", "UEFA Conference League": "컨퍼런스리그",
        "UEFA Champions League": "챔피언스리그"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEAD), timeout=30) as r:
        return json.load(r)


def ko(name):
    return KO.get(name, name)


def standings():
    s = get(f"{BASE}/v2/sports/soccer/eng.1/standings")
    group = s["children"][0]
    rows = []
    for e in group["standings"]["entries"]:
        st = {x["abbreviation"]: x["displayValue"] for x in e["stats"]}
        note = e.get("note") or {}
        rows.append({
            "rank": int(st["R"]), "id": e["team"]["id"], "name": e["team"]["displayName"],
            "ko": ko(e["team"]["displayName"]), "abbr": ABBR.get(e["team"]["displayName"], e["team"]["abbreviation"]),
            "p": int(st["GP"]), "w": int(st["W"]), "d": int(st["D"]), "l": int(st["L"]),
            "gf": int(st["F"]), "ga": int(st["A"]), "gd": int(st["GD"].replace("+", "")), "pts": int(st["P"]),
            "zone": note.get("description", ""), "zoneColor": note.get("color", ""),
        })
    rows.sort(key=lambda r: r["rank"])
    return {"season": group["name"], "rows": rows}


def event(x):
    c = x["competitions"][0]
    teams = c["competitors"]
    me = next(t for t in teams if t["team"]["id"] == TEAM_ID)
    op = next(t for t in teams if t["team"]["id"] != TEAM_ID)
    sc = lambda t: (t.get("score") or {}).get("displayValue") if isinstance(t.get("score"), dict) else t.get("score")
    done = c.get("status", {}).get("type", {}).get("completed", False)
    res = None
    if done:
        a, b = int(sc(me) or 0), int(sc(op) or 0)
        res = "W" if a > b else "L" if a < b else "D"
    league = (x.get("league") or {}).get("name") or (x.get("season") or {}).get("displayName", "")
    return {
        "id": x["id"], "date": x["date"], "home": me.get("homeAway") == "home",
        "opp": op["team"]["displayName"], "oppId": op["team"]["id"], "oppKo": ko(op["team"]["displayName"]),
        "oppAbbr": ABBR.get(op["team"]["displayName"], op["team"]["abbreviation"]),
        "venue": (c.get("venue") or {}).get("fullName", ""), "comp": COMP.get(league, league or "프리미어리그"),
        "gf": int(sc(me)) if done else None, "ga": int(sc(op)) if done else None, "res": res, "done": done,
    }


LEAGUES = ["eng.1", "eng.fa", "eng.league_cup", "uefa.champions", "uefa.europa", "uefa.europa.conf"]


def schedule():
    found = []
    for lg in LEAGUES:
        for q in ("", "?fixture=true"):
            try:
                found += [event(x) for x in get(f"{BASE}/site/v2/sports/soccer/{lg}/teams/{TEAM_ID}/schedule{q}").get("events", [])]
            except Exception:
                pass  # no matches in that competition, or the endpoint is unavailable
    seen, out = set(), []
    for e in sorted(found, key=lambda e: e["date"]):
        if e["id"] not in seen:
            seen.add(e["id"]); out.append(e)
    return out


def main():
    data = {"updated": datetime.now(timezone.utc).isoformat(timespec="minutes"), "source": "ESPN",
            "teamId": TEAM_ID, "standings": standings(), "matches": schedule()}
    if not data["standings"]["rows"]:
        raise SystemExit("ESPN 순위가 비어 있어서 지난 파일을 그대로 둬요.")
    try:  # nothing changed → keep the old file, so the robot makes no commit and no redeploy
        old = json.loads(OUT.read_text(encoding="utf-8"))
        if all(old.get(k) == data[k] for k in ("standings", "matches")):
            print("순위 · 일정 변화 없음 — 파일 그대로")
            return
    except (OSError, ValueError):
        pass
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    played = [m for m in data["matches"] if m["done"]]
    print(f"standings {len(data['standings']['rows'])}, played {len(played)}, upcoming {len(data['matches']) - len(played)} -> {OUT}")


if __name__ == "__main__":
    main()
