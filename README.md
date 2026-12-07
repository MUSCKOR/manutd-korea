# 대한민국 맨체스터 유나이티드 공식 서포터즈 홈페이지

맨체스터 유나이티드 공식 서포터즈 클럽 대한민국(MUSCKOR) 홈페이지예요. 주소: https://musc.kr
문의: contact@musc.kr

## 폴더 안에 뭐가 있나요

| 파일 / 폴더 | 하는 일 |
|---|---|
| `index.html` 외 `.html` 7개 | 페이지들: 홈(index), 경기(matches), 소식(news), 인터뷰(interviews), 행사(events), 멤버십(membership), 파트너(partners), 문의(contact) |
| `tools/contact-form.gs` | 문의 양식을 contact@musc.kr 메일로 보내 주는 구글 스크립트 (설치 방법은 파일 맨 위) |
| `assets/site.css`, `assets/site.js` | 모든 페이지가 같이 쓰는 디자인과 동작 |
| `data/club.json` | **여러분이 고치는 파일.** 인스타 게시물, 인터뷰, 단체관람·행사 기록, 파트너, OT 주소, 상단 숫자 |
| `data/espn.json` | 순위표·경기 일정 데이터. **로봇이 자동으로 고쳐요. 손대지 마세요.** |
| `assets/` | 로고, 사진, 영상 |
| `tools/update_data.py` | ESPN에서 순위·일정을 받아오는 프로그램 |
| `tools/update_instagram.py` | 인스타 새 게시물과 팔로워 수를 받아오는 프로그램 |
| `.github/workflows/site.yml` | 로봇(GitHub Actions)에게 주는 일정표 |

## 사이트가 굴러가는 방식

1. 4시간마다 GitHub 로봇이 일어나요.
2. ESPN에서 최신 순위·일정·결과를, 인스타그램에서 새 게시물을 받아 저장해요.
3. 바뀐 게 있으면 사이트를 다시 올려요. (1~2분)
4. 여러분이 파일을 고쳐서 저장(Commit)해도 똑같이 1~2분 뒤 사이트에 반영돼요.

**사람이 할 일: 없음.** 경기 결과·순위는 알아서 바뀌어요.

## 자주 하는 일

**지금 바로 순위를 새로 받고 싶을 때**
상단 **Actions** 탭 → 왼쪽 **사이트 업데이트** → 오른쪽 **Run workflow** → 초록 **Run workflow**

**인스타 게시물 하나 직접 추가하기**
1. 인스타 게시물 주소에서 ID를 찾아요. `instagram.com/p/`**`DgbrI2-TQd6`**`/` 의 굵은 부분이에요.
2. `assets/ig` 폴더 → **Add file → Upload files** → 사진을 올려요. 예: `1210공지.jpg` (jpg, png, webp 다 돼요)
3. `data/club.json` → 연필(✏️) → `"posts": [` 바로 아래 줄에 한 줄 추가하고 Commit:
   `{"id": "ID", "img": "1210공지.jpg", "type": "p", "date": "2026-12-10", "category": "공지", "title": "제목", "text": "본문"},`
   (릴스면 `"type": "reel"`, 분류는 `단체관람` / `공지` / `콘텐츠`)

**인스타 자동 연동**
- 4시간마다 로봇이 @manutd.kor의 새 게시물을 사진과 함께 `data/club.json` 맨 위에 추가해요. 홈에는 최신 4개, 소식 페이지에는 전부 보여요.
- 제목은 글 첫 줄, 분류는 글 내용(단체관람/공지/인터뷰/콘텐츠)으로 자동으로 정해져요. 마음에 안 들면 `club.json`에서 고치면 돼요. 로봇은 이미 있는 게시물을 다시 건드리지 않아요.
- 사이트에서 빼고 싶은 게시물은 ID를 `"hiddenPosts": ["ID"]`에 넣으세요. 다시 추가되지 않아요.
- 팔로워 숫자도 자동으로 바뀌어요. (+2.8K처럼 내림해서 표시)

**인스타 토큰 다시 받기 (Actions에 "토큰이 틀렸거나 취소됐을 수 있어요" 경고가 뜰 때)**
지금 토큰은 만료되지 않는 종류라 보통은 다시 받을 일이 없어요. 누가 취소했을 때만:
1. business.facebook.com/settings → 사용자 → 시스템 사용자 → musc-bot → 토큰 생성 (앱 musc-site · 만료 안 함 · 권한 instagram_basic)
2. 이 저장소 Settings → Secrets and variables → Actions → `IG_TOKEN` 연필 → 새 토큰 붙여넣기 → Update
인스타 계정 번호(17841432898439962)는 `tools/update_instagram.py` 안에 들어 있어요.

**행사 기록 추가하기 (행사 페이지)**
`data/club.json`의 `"events": [` 바로 아래에 새 행사를 추가해요. 쓸 수 있는 칸:
`date`(2026-12-20), `status`(upcoming 다가오는 / past 끝난), `type`(단체관람·행사), `title`, `opponent`(상대팀 한글 이름 → 경기 결과가 자동으로 붙어요), `time`, `place`, `guests`, `desc`(어땠는지 한두 줄), `photos`, `posts`(인스타 게시물 ID), `youtube`(`{"id": "영상ID", "start": 시작초}`), `apply`(신청 주소)
다가오는 행사는 행사 페이지 맨 위에 **신청하기** 버튼과 함께 나오고, 끝나면 `"past"`로 바꾸면 날짜별 기록으로 남아요.
행사 페이지 맨 위 숫자(단체관람 4회 등)는 `"stats"`에서 고쳐요.

**문의 양식 연결하기 (한 번만)**
`tools/contact-form.gs` 맨 위 설명대로 구글 스크립트를 만들고, 나온 주소를 `data/club.json` → `"contact"` → `"endpoint"`에 넣어요.
넣기 전에는 문의 버튼이 메일 앱을 열어요.

**파트너(스폰서·협력 업체) 추가하기**
1. 로고를 `assets/partners` 폴더에 올려요. (투명 배경 PNG나 SVG가 가장 예뻐요)
2. `data/club.json`의 `"partners": []` 안에 추가:
   `{"name": "회사 이름", "tier": "official", "logo": "assets/partners/logo.png", "url": "https://회사주소", "perk": "회원 10% 할인"}`
   tier: `main`(메인 스폰서) / `official`(공식 파트너) / `supplier`(협력 업체). perk을 쓰면 멤버십 페이지 회원 혜택에 나와요.
3. 홈 화면 파트너 띠와 파트너 페이지에 자동으로 나타나요. 행사에 함께했다면 그 행사의 `"with"`에도 이름을 넣어요.

**UNITED(회원 앱) 연결**
`data/club.json`의 `"portal"` → `"url": "https://united.musc.kr"`. 메뉴의 **UNITED** 버튼, 행사·멤버십 페이지 버튼이 이 주소로 가요.
united.musc.kr 은 별도 저장소(MUSCKOR/united)의 껍데기 페이지가 구글 스크립트 앱을 화면 가득 보여 주는 방식이에요.

**글자를 고치고 싶을 때**
고칠 `.html` 파일 클릭 → 오른쪽 위 연필(✏️) → 고치기 → 초록 **Commit changes...** → 다시 **Commit changes**

**잘 올라갔는지 확인**
**Actions** 탭에서 맨 위 줄이 초록 체크(✅)면 성공, 빨간 X(❌)면 실패예요.
실패해도 사이트는 이전 상태로 계속 떠 있어요.
