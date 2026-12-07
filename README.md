# 맨유 코리아 홈페이지

맨체스터 유나이티드 공식 서포터즈 클럽 대한민국 홈페이지예요.

## 폴더 안에 뭐가 있나요

| 파일 / 폴더 | 하는 일 |
|---|---|
| `index.html` | 홈페이지 본체 (디자인) |
| `data/club.json` | **여러분이 고치는 파일.** 인스타 게시물, 인터뷰, 단체관람 안내, 상단 숫자 |
| `data/espn.json` | 순위표·경기 일정 데이터. **로봇이 자동으로 고쳐요. 손대지 마세요.** |
| `assets/` | 로고와 인스타 사진 |
| `tools/update_data.py` | ESPN에서 순위·일정을 받아오는 프로그램 |
| `.github/workflows/site.yml` | 로봇(GitHub Actions)에게 주는 일정표 |

## 사이트가 굴러가는 방식

1. 4시간마다 GitHub 로봇이 일어나요.
2. ESPN에 접속해서 최신 순위·일정·결과를 받아 `data/espn.json`에 저장해요.
3. 바뀐 게 있으면 사이트를 다시 올려요. (1~2분)
4. 여러분이 파일을 고쳐서 저장(Commit)해도 똑같이 1~2분 뒤 사이트에 반영돼요.

**사람이 할 일: 없음.** 경기 결과·순위는 알아서 바뀌어요.

## 자주 하는 일

**지금 바로 순위를 새로 받고 싶을 때**
상단 **Actions** 탭 → 왼쪽 **사이트 업데이트** → 오른쪽 **Run workflow** → 초록 **Run workflow**

**인스타 게시물 하나 추가하기**
1. 인스타 게시물 주소에서 ID를 찾아요. `instagram.com/p/`**`DgbrI2-TQd6`**`/` 의 굵은 부분이에요.
2. `assets/ig` 폴더 → **Add file → Upload files** → 사진을 올려요. 예: `1210공지.jpg` (jpg, png, webp 다 돼요)
3. `data/club.json` → 연필(✏️) → `"posts": [` 바로 아래 줄에 한 줄 추가하고 Commit:
   `{"id": "ID", "img": "1210공지.jpg", "type": "p", "date": "2026-12-10", "category": "공지", "title": "제목", "text": "본문"},`
   (릴스면 `"type": "reel"`, 분류는 `단체관람` / `공지` / `콘텐츠`)

**인스타 자동 연동**
- 4시간마다 로봇이 @manutd.kor의 새 게시물을 사진과 함께 `data/club.json` 맨 위에 추가해요. 사이트에는 최신 12개가 보여요.
- 제목은 글 첫 줄, 분류는 글 내용(단체관람/공지/인터뷰/콘텐츠)으로 자동으로 정해져요. 마음에 안 들면 `club.json`에서 고치면 돼요. 로봇은 이미 있는 게시물을 다시 건드리지 않아요.
- 사이트에서 빼고 싶은 게시물은 ID를 `"hiddenPosts": ["ID"]`에 넣으세요. 다시 추가되지 않아요.
- 팔로워 숫자도 자동으로 바뀌어요.

**인스타 토큰 다시 받기 (Actions에 "토큰이 만료" 경고가 뜰 때)**
1. developers.facebook.com → 내 앱 → Instagram → API 설정 → 토큰 생성
2. 이 저장소 Settings → Secrets and variables → Actions → `IG_TOKEN` 연필 → 새 토큰 붙여넣기 → Update

**다음 단체관람 공지하기**
`data/club.json`의 `"viewing"` 부분에서 `"status": "upcoming"`으로 바꾸고 제목·일시·장소·포스터 ID·버튼 주소를 고쳐요.
경기 카드의 버튼도 자동으로 "단체관람 안내 보기"로 바뀌어요.

**글자를 고치고 싶을 때**
`index.html` 클릭 → 오른쪽 위 연필(✏️) → 고치기 → 초록 **Commit changes...** → 다시 **Commit changes**

**잘 올라갔는지 확인**
**Actions** 탭에서 맨 위 줄이 초록 체크(✅)면 성공, 빨간 X(❌)면 실패예요.
실패해도 사이트는 이전 상태로 계속 떠 있어요.
