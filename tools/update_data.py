"""Pull Premier League standings and Manchester United fixtures/results from ESPN's
public JSON and write data/espn.json for the site.

It also writes data/h2h.json for musc.kr/match: past meetings (since 2001/02) with the teams United
still have to play. Teams with no match left are dropped, a new opponent is looked up once.

Run it on a schedule (cron, GitHub Actions, a serverless function) once the site is on
your own domain, so the page always reads a fresh data/espn.json.

    python tools/update_data.py
"""
import json, re, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

TEAM_ID = "360"  # Manchester United on ESPN
OUT = Path(__file__).resolve().parent.parent / "data" / "espn.json"
H2H = OUT.with_name("h2h.json")
BASE = "https://site.api.espn.com/apis"
HEAD = {"User-Agent": "Mozilla/5.0 (site data updater)"}

# 나무위키에 적힌 이름 (순위표처럼 FC는 빼고 짧게). 2026-12-23에 이번 시즌 문서에서 하나씩 확인했어요
KO = {
    # 프리미어리그
    "Arsenal": "아스날", "Aston Villa": "아스톤 빌라", "AFC Bournemouth": "본머스", "Bournemouth": "본머스",
    "Brentford": "브렌트포드", "Brighton & Hove Albion": "브라이튼", "Chelsea": "첼시", "Coventry City": "코번트리",
    "Crystal Palace": "크리스탈 팰리스", "Everton": "에버튼", "Fulham": "풀럼", "Hull City": "헐 시티",
    "Ipswich Town": "입스위치", "Leeds United": "리즈", "Liverpool": "리버풀", "Manchester City": "맨체스터 시티",
    "Manchester United": "맨체스터 유나이티드", "Newcastle United": "뉴캐슬", "Nottingham Forest": "노팅엄 포레스트",
    "Sunderland": "선덜랜드", "Tottenham Hotspur": "토트넘",
    # 챔피언십 · 리그 원 (컵 대회 상대)
    "Birmingham City": "버밍엄 시티", "Blackburn Rovers": "블랙번", "Bolton Wanderers": "볼턴", "Bristol City": "브리스톨 시티",
    "Burnley": "번리", "Cardiff City": "카디프 시티", "Charlton Athletic": "찰턴", "Derby County": "더비 카운티",
    "Lincoln City": "링컨 시티", "Middlesbrough": "미들즈브러", "Millwall": "밀월", "Norwich City": "노리치 시티",
    "Portsmouth": "포츠머스", "Preston North End": "프레스턴", "Queens Park Rangers": "퀸즈 파크 레인저스",
    "Sheffield United": "셰필드 유나이티드", "Southampton": "사우스햄튼", "Stoke City": "스토크 시티", "Swansea City": "스완지 시티",
    "Watford": "왓포드", "West Bromwich Albion": "웨스트 브롬위치", "West Ham United": "웨스트햄",
    "Wolverhampton Wanderers": "울버햄튼", "Wrexham": "렉섬",
    "AFC Wimbledon": "AFC 윔블던", "Barnsley": "반즐리", "Blackpool": "블랙풀", "Bradford City": "브래드포드 시티",
    "Bromley": "브롬리", "Burton Albion": "버턴 앨비언", "Cambridge United": "케임브리지 유나이티드", "Doncaster Rovers": "동커스터",
    "Huddersfield Town": "허더즈필드", "Leicester City": "레스터 시티", "Leyton Orient": "레이턴 오리엔트", "Luton Town": "루턴 타운",
    "Mansfield Town": "맨스필드 타운", "Milton Keynes Dons": "밀턴킨스 던스", "Notts County": "노츠 카운티",
    "Oxford United": "옥스퍼드 유나이티드", "Peterborough United": "피터버러", "Plymouth Argyle": "플리머스 아가일",
    "Reading": "레딩", "Sheffield Wednesday": "셰필드 웬즈데이", "Stevenage": "스티버니지", "Stockport County": "스톡포트 카운티",
    "Wigan Athletic": "위건", "Wycombe Wanderers": "위컴 원더러스",
    # 유럽
    "AC Milan": "AC 밀란", "AEK Athens": "AEK 아테네", "AS Roma": "AS 로마", "Ajax Amsterdam": "아약스",
    "Atlético Madrid": "아틀레티코 마드리드", "Barcelona": "바르셀로나", "Bayer Leverkusen": "레버쿠젠", "Bayern Munich": "바이에른 뮌헨",
    "Benfica": "벤피카", "Bodo/Glimt": "보되/글림트", "Borussia Dortmund": "도르트문트", "Celtic": "셀틱", "Club Brugge": "클뤼프 브뤼허",
    "Como": "코모", "FC Porto": "포르투", "Porto": "포르투", "Fenerbahce": "페네르바흐체", "Feyenoord Rotterdam": "페예노르트",
    "Galatasaray": "갈라타사라이", "Internazionale": "인테르", "Juventus": "유벤투스", "LASK Linz": "LASK", "Lens": "랑스", "Lille": "릴",
    "Napoli": "나폴리", "PSV Eindhoven": "PSV", "Paris Saint-Germain": "파리 생제르맹", "RB Leipzig": "라이프치히",
    "Real Betis": "레알 베티스", "Real Madrid": "레알 마드리드", "Sabah FK": "사바흐", "Shakhtar Donetsk": "샤흐타르",
    "Slavia Prague": "슬라비아 프라하", "Slovan Bratislava": "슬로반 브라티슬라바", "Sporting CP": "스포르팅 CP",
    "VfB Stuttgart": "슈투트가르트", "Viking FK": "비킹", "Villarreal": "비야레알",
    # 최근 5경기에 나오는 상대 (스페인 · 이탈리아 · 독일 1부 등)
    "Alavés": "알라베스", "Athletic Club": "아틀레틱 클루브", "Celta Vigo": "셀타 비고", "Deportivo": "데포르티보", "Elche": "엘체",
    "Espanyol": "에스파뇰", "Getafe": "헤타페", "Levante": "레반테", "Málaga": "말라가", "Osasuna": "오사수나",
    "Racing Santander": "라싱 산탄데르", "Rayo Vallecano": "라요 바예카노", "Real Sociedad": "레알 소시에다드", "Sevilla": "세비야", "Valencia": "발렌시아",
    "Atalanta": "아탈란타", "Bologna": "볼로냐", "Cagliari": "칼리아리", "Fiorentina": "피오렌티나", "Frosinone": "프로시노네", "Genoa": "제노아",
    "Lazio": "라치오", "Lecce": "레체", "Monza": "몬차", "Parma": "파르마", "Sassuolo": "사수올로", "Torino": "토리노", "Udinese": "우디네세", "Venezia": "베네치아",
    "1. FC Union Berlin": "우니온 베를린", "Borussia Mönchengladbach": "묀헨글라트바흐", "Eintracht Frankfurt": "프랑크푸르트", "FC Augsburg": "아우크스부르크",
    "FC Cologne": "쾰른", "Hamburg SV": "함부르크", "Mainz": "마인츠", "SC Freiburg": "프라이부르크", "SC Paderborn 07": "파더보른", "SV Elversberg": "엘버스베르크",
    "Schalke 04": "샬케 04", "TSG Hoffenheim": "호펜하임", "Werder Bremen": "브레멘",
    "AS Monaco": "모나코", "Antequera CF": "안테케라", "Fleetwood Town": "플릿우드 타운", "Panathinaikos": "파나티나이코스",
}
ABBR = {"Manchester United": "MUN", "Bayern Munich": "FCB", "Manchester City": "MCI", "Nottingham Forest": "NFO"}
COMP = {"English Premier League": "프리미어리그", "English FA Cup": "FA컵", "English Carabao Cup": "카라바오컵",
        "English League Cup": "카라바오컵", "UEFA Europa League": "유로파리그", "UEFA Conference League": "컨퍼런스리그",
        "UEFA Champions League": "챔피언스리그", "English FA Community Shield": "커뮤니티 실드",
        "UEFA Super Cup": "UEFA 슈퍼컵", "FIFA Club World Cup": "클럽 월드컵"}
EURO = {"챔피언스리그": "uefa.champions", "유로파리그": "uefa.europa", "컨퍼런스리그": "uefa.europa.conf"}
ROUNDS = [(r"league phase", "리그 페이즈"), (r"group", "조별리그"), (r"play-?offs?", "16강 플레이오프"), (r"quarter", "8강"),
          (r"semi", "4강"), (r"^final", "결승"), (r"round of (\d+)", r"\1강"), (r"qualif", "예선"),
          (r"(?:round |^)(\d)(?:st|nd|rd|th)?", r"\1라운드")]
ORDINAL = {"first": "1", "second": "2", "third": "3", "fourth": "4", "fifth": "5", "sixth": "6"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEAD), timeout=30) as r:
        return json.load(r)


def ko(name):
    return KO.get(name, name)


def round_ko(x, comp):
    """ "Third Round", "3rd Round" and "Round 3" all mean 3라운드 """
    if comp == "프리미어리그":
        return ""
    st = x.get("seasonType") or {}
    t = re.sub(r"^\d{4}(/\d\d)?\s*", "", (st.get("abbreviation") or st.get("name") or "").lower())
    for k, v in ORDINAL.items():
        t = t.replace(k, v)
    for pat, name in ROUNDS:
        m = re.search(pat, t)
        if m:
            name = m.expand(name)
            return "8강" if (comp, name) in (("FA컵", "6라운드"), ("카라바오컵", "5라운드")) else name
    return ""


def standings(lg="eng.1"):
    s = get(f"{BASE}/v2/sports/soccer/{lg}/standings")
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
    comp = COMP.get(league, league or "프리미어리그")
    return {
        "id": x["id"], "date": x["date"], "home": me.get("homeAway") == "home",
        "opp": op["team"]["displayName"], "oppId": op["team"]["id"], "oppKo": ko(op["team"]["displayName"]),
        "oppAbbr": ABBR.get(op["team"]["displayName"], op["team"]["abbreviation"]),
        "venue": (c.get("venue") or {}).get("fullName", ""), "comp": comp,
        "round": round_ko(x, comp), "neutral": bool(c.get("neutralSite")),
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


# ---------- head to head ----------
# all-time league record: home P W D L, away P W D L. Wikipedia, "Manchester United F.C. league record by
# opponent" (CC BY-SA), after 2025-26. Results after THROUGH are added by the robot: never edit this by hand.
THROUGH = "2026-05-24"
LEAGUE = {
    "349": [9, 5, 2, 2, 9, 4, 3, 2],  # AFC Bournemouth
    "359": [107, 59, 30, 18, 107, 27, 20, 60],  # Arsenal
    "362": [90, 61, 17, 12, 90, 32, 24, 34],  # Aston Villa
    "397": [16, 13, 2, 1, 16, 6, 7, 3],  # Barnsley
    "392": [47, 30, 8, 9, 47, 13, 19, 15],  # Birmingham City
    "365": [49, 28, 11, 10, 49, 17, 14, 18],  # Blackburn Rovers
    "346": [41, 27, 8, 6, 41, 18, 9, 14],  # Blackpool
    "358": [59, 33, 10, 16, 59, 19, 15, 25],  # Bolton Wanderers
    "337": [10, 7, 1, 2, 10, 3, 2, 5],  # Brentford
    "331": [13, 9, 1, 3, 13, 6, 1, 6],  # Brighton & Hove Albion
    "333": [17, 9, 3, 5, 17, 5, 7, 5],  # Bristol City
    "379": [61, 35, 12, 14, 61, 23, 11, 27],  # Burnley
    "347": [15, 6, 6, 3, 15, 9, 2, 4],  # Cardiff City
    "372": [28, 20, 5, 3, 28, 15, 6, 7],  # Charlton Athletic
    "363": [84, 35, 30, 19, 84, 32, 24, 28],  # Chelsea
    "388": [37, 23, 8, 6, 37, 16, 8, 13],  # Coventry City
    "396": [5, 4, 0, 1, 5, 4, 1, 0],  # Crewe Alexandra
    "384": [29, 20, 3, 6, 29, 14, 9, 6],  # Crystal Palace
    "374": [45, 24, 10, 11, 45, 12, 17, 16],  # Derby County
    "368": [97, 55, 25, 17, 97, 32, 22, 43],  # Everton
    "370": [40, 32, 5, 3, 40, 18, 12, 10],  # Fulham
    "386": [21, 13, 3, 5, 21, 4, 5, 12],  # Grimsby Town
    "335": [23, 13, 9, 1, 23, 7, 7, 9],  # Huddersfield Town
    "306": [13, 11, 2, 0, 13, 6, 3, 4],  # Hull City
    "373": [26, 17, 4, 5, 26, 8, 6, 12],  # Ipswich Town
    "357": [50, 23, 18, 9, 50, 18, 17, 15],  # Leeds United
    "375": [66, 44, 15, 7, 66, 23, 16, 27],  # Leicester City
    "364": [93, 45, 29, 19, 93, 26, 24, 43],  # Liverpool
    "301": [20, 19, 0, 1, 20, 10, 7, 3],  # Luton Town
    "382": [87, 36, 28, 23, 87, 32, 25, 30],  # Manchester City
    "369": [52, 31, 10, 11, 52, 22, 12, 18],  # Middlesbrough
    "391": [6, 5, 1, 0, 6, 3, 2, 1],  # Millwall
    "361": [86, 53, 22, 11, 86, 31, 19, 36],  # Newcastle United
    "353": [1, 1, 0, 0, 1, 0, 1, 0],  # Northampton Town
    "381": [31, 21, 6, 4, 31, 17, 6, 8],  # Norwich City
    "393": [52, 31, 11, 10, 52, 17, 13, 22],  # Nottingham Forest
    "385": [29, 20, 3, 6, 29, 8, 10, 11],  # Portsmouth
    "394": [33, 15, 11, 7, 33, 11, 9, 13],  # Preston North End
    "334": [22, 18, 3, 1, 22, 10, 7, 5],  # Queens Park Rangers
    "338": [3, 2, 1, 0, 3, 2, 1, 0],  # Reading
    "398": [47, 29, 6, 12, 47, 15, 10, 22],  # Sheffield United
    "376": [57, 35, 13, 9, 57, 23, 18, 16],  # Southampton
    "336": [45, 26, 14, 5, 45, 13, 15, 17],  # Stoke City
    "366": [65, 39, 14, 12, 65, 22, 16, 27],  # Sunderland
    "318": [15, 11, 3, 1, 15, 4, 3, 8],  # Swansea City
    "367": [89, 59, 15, 15, 89, 28, 31, 30],  # Tottenham Hotspur
    "395": [14, 11, 3, 0, 14, 7, 2, 5],  # Watford
    "383": [63, 33, 16, 14, 63, 22, 14, 27],  # West Bromwich Albion
    "371": [70, 47, 10, 13, 70, 18, 21, 31],  # West Ham United
    "350": [8, 8, 0, 0, 8, 7, 0, 1],  # Wigan Athletic
    "380": [52, 33, 8, 11, 52, 17, 10, 25],  # Wolverhampton Wanderers
}
FIRST_SEASON = 2001
ROUND_FIX = {"557045": "3라운드", "557914": "4라운드", "558872": "8강"}  # ESPN left these blank


def row(x):
    """one finished competitive match: [date, competition, round, H/A/N, for, against, shootout] and the opponent, or None"""
    c = x["competitions"][0]
    comp = COMP.get((x.get("league") or {}).get("name"))
    if not comp or not c.get("status", {}).get("type", {}).get("completed"):
        return None
    me = next(t for t in c["competitors"] if t["team"]["id"] == TEAM_ID)
    op = next(t for t in c["competitors"] if t["team"]["id"] != TEAM_ID)
    if not isinstance(me.get("score"), dict) or not isinstance(op.get("score"), dict):
        return None
    n = lambda t, k: t["score"].get(k)
    pk = f'{int(n(me, "shootoutScore"))}-{int(n(op, "shootoutScore"))}' if n(me, "shootoutScore") is not None and n(op, "shootoutScore") is not None else ""
    rd = round_ko(x, comp) or ROUND_FIX.get(x["id"], "")
    neutral = (c.get("neutralSite") or rd == "결승" or (comp, rd) == ("FA컵", "4강") or comp in ("커뮤니티 실드", "UEFA 슈퍼컵", "클럽 월드컵")
               or (comp == "유로파리그" and "2020-08-10" <= x["date"][:10] <= "2020-08-17"))
    side = "N" if neutral else "H" if me.get("homeAway") == "home" else "A"
    return op["team"]["id"], [x["date"], comp, rd, side, int(n(me, "value")), int(n(op, "value")), pk]


def results(season=None):
    """{opponent: rows} for one season. ESPN lists the 2009/10 league twice; the copies numbered 678… have wrong scores."""
    out = {}
    q = f"?season={season}" if season else ""
    for x in get(f"{BASE}/site/v2/sports/soccer/all/teams/{TEAM_ID}/schedule{q}").get("events", []):
        r = None if season == 2009 and x["id"].startswith("678") else row(x)
        if r:
            out.setdefault(r[0], []).append(r[1])
    return out


def res(r):
    return "W" if r[4] > r[5] else "L" if r[4] < r[5] else "D"


def form(team):
    """a team's last five matches in any competition, friendlies left out"""
    out = []
    for x in get(f"{BASE}/site/v2/sports/soccer/all/teams/{team}/schedule").get("events", []):
        c = x["competitions"][0]
        if not c.get("status", {}).get("type", {}).get("completed") or re.search("friendl", (x.get("league") or {}).get("name", ""), re.I):
            continue
        me = next(t for t in c["competitors"] if t["team"]["id"] == team)
        op = next(t for t in c["competitors"] if t["team"]["id"] != team)
        if isinstance(me.get("score"), dict) and isinstance(op.get("score"), dict):
            a, b = int(me["score"]["value"]), int(op["score"]["value"])
            out.append([x["date"], "W" if a > b else "L" if a < b else "D", a, b, ko(op["team"]["displayName"]), me.get("homeAway") == "home"])
    return sorted(out)[-5:]


TITLES = {"FA컵": "List_of_FA_Cup_finals", "카라바오컵": "List_of_EFL_Cup_finals",
          "챔피언스리그": "Template:UEFA_Champions_League_performance_by_club"}
ALIAS = {"Internazionale": "inter milan", "AC Milan": "milan", "Ajax Amsterdam": "ajax", "AFC Bournemouth": "bournemouth", "AS Roma": "roma"}


def plain(name):
    return re.sub(r"\s+", " ", re.sub(r"\b(a\.?f\.?c\.?|f\.?c\.?)(?!\w)", "", name.lower().replace("&", "and"))).strip()


def titles(names):
    """how often each club won a cup, from Wikipedia: {competition: {team id: wins}}"""
    out = {}
    for comp, page in TITLES.items():
        q = urllib.parse.urlencode({"action": "parse", "page": page, "prop": "wikitext", "format": "json", "formatversion": 2, "redirects": 1})
        text = get("https://en.wikipedia.org/w/api.php?" + q)["parse"]["wikitext"]
        wins = {}
        for part in re.split(r"\n\|-[^\n]*", text):
            m = re.search(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\][^\n]*\n\|(?:[^|\n]*\|)?\s*(\d{1,2})\s*\n", part)
            if m:
                wins.setdefault(plain(m[1]), int(m[2]))
        if not wins.get("manchester united"):
            raise ValueError(f"{comp}: 우승 표를 읽지 못했어요")
        out[comp] = {i: wins[k] for i, n in names.items() for k in [plain(ALIAS.get(n, n))] if k in wins}
    return out


def head_to_head(matches):
    try:
        old = json.loads(H2H.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        old = {}
    left = [m for m in matches if not m["done"]]
    names = {m["oppId"]: m["opp"] for m in left}
    known = {i: t["m"] for i, t in old.get("teams", {}).items()}
    now = results()
    seasons = []
    if any(i not in known for i in names):  # a cup draw or a new season: look the past up once
        y = datetime.now(timezone.utc)
        seasons = [results(s) for s in range(FIRST_SEASON, y.year + (y.month > 6))]
    teams = {}
    for i in names:
        days = {}
        for r in known.get(i) or [r for s in seasons for r in s.get(i, [])]:
            days[r[0][:10]] = r
        for r in now.get(i, []):
            days[r[0][:10]] = r
        l = [days[k] for k in sorted(days)]
        t = {"m": l}
        if i in LEAGUE:
            t["lg"] = list(LEAGUE[i])
            for r in l:
                if r[1] == "프리미어리그" and r[0][:10] > THROUGH:
                    k = 4 if r[3] == "A" else 0
                    t["lg"][k] += 1
                    t["lg"][k + 1 + "WDL".index(res(r))] += 1
        teams[i] = t
    out = {"since": "2001/02", "teams": teams, "form": {}, "euro": {}}
    for i in list(dict.fromkeys([TEAM_ID] + [m["oppId"] for m in left]))[:13]:
        try:
            out["form"][i] = form(i)
        except Exception:
            if i in old.get("form", {}):
                out["form"][i] = old["form"][i]
    for comp in EURO:
        if any(m["comp"] == comp for m in left):
            try:
                s = standings(EURO[comp])
                out["euro"][comp] = {"n": len(s["rows"]), "rows": [r for r in s["rows"] if r["id"] == TEAM_ID or r["id"] in names]}
            except Exception:
                if comp in old.get("euro", {}):
                    out["euro"][comp] = old["euro"][comp]
    # cup wins change once a year: look again every 20 days, or when a new opponent has appeared
    today = datetime.now(timezone.utc).date()
    ids = sorted([TEAM_ID, *names])
    out.update({k: old[k] for k in ("titles", "titlesAt", "titlesFor") if k in old})
    if out.get("titlesFor") != ids or out.get("titlesAt", "") < str(today - timedelta(days=20)):
        try:
            out.update(titles=titles({**names, TEAM_ID: "Manchester United"}), titlesAt=str(today), titlesFor=ids)
        except Exception as er:
            print("컵 우승 횟수는 지난 값을 그대로 써요:", er)
    for m in left:  # the one line under "다음 경기" on the home page
        m["last5"] = "".join(res(r) for r in teams[m["oppId"]]["m"])[-5:]
    if out != old:
        H2H.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"상대 전적: 남은 상대 {len(teams)}팀")


def main():
    data = {"updated": datetime.now(timezone.utc).isoformat(timespec="minutes"), "source": "ESPN",
            "teamId": TEAM_ID, "standings": standings(), "matches": schedule()}
    if not data["standings"]["rows"]:
        raise SystemExit("ESPN 순위가 비어 있어서 지난 파일을 그대로 둬요.")
    try:  # the match page is extra: whatever happens here, standings and fixtures still go out
        head_to_head(data["matches"])
    except Exception as er:
        print("상대 전적은 지난 파일을 그대로 써요:", repr(er))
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
