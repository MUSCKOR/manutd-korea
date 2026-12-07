/**
 * musc.kr 문의 양식 → contact@musc.kr 로 메일 보내기
 *
 * 설치 (contact@musc.kr 계정으로, 한 번만):
 * 1. https://script.google.com → 새 프로젝트 → 이름 "musc.kr 문의"
 * 2. 기본 코드를 지우고 이 파일 내용을 통째로 붙여넣기 → 저장
 * 3. 오른쪽 위 [배포] → [새 배포] → 톱니바퀴 → "웹 앱"
 *      실행 사용자: 나 (contact@musc.kr)
 *      액세스 권한: 모든 사용자
 *    → [배포] → 권한 허용 → 나오는 "웹 앱 URL"(…/exec) 복사
 * 4. 홈페이지 저장소 data/club.json 의 "contact" → "endpoint" 에 그 주소를 붙여넣고 Commit
 *
 * 받은 메일에서 [답장]을 누르면 문의한 사람에게 바로 답장돼요.
 */
const TO = 'contact@musc.kr';
const KINDS = ['일반', '멤버십', '행사', '파트너십', '미디어'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return out_({ ok: true });                       // 로봇이 채우는 숨은 칸
  const clip = (v, n) => String(v || '').replace(/\r/g, '').trim().slice(0, n);
  const email = clip(p.email, 120), title = clip(p.title, 120), body = clip(p.body, 3000), name = clip(p.name, 40);
  const kind = KINDS.indexOf(p.kind) >= 0 ? p.kind : '일반';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !title || !body) return out_({ ok: false, error: 'invalid' });

  // 같은 이메일로 1분 안에 다시 보내는 것 막기, 하루 전체 200건까지
  const cache = CacheService.getScriptCache();
  if (cache.get('m:' + email)) return out_({ ok: false, error: 'wait' });
  const day = 'd:' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  const n = Number(cache.get(day) || 0);
  if (n >= 200) return out_({ ok: false, error: 'limit' });

  MailApp.sendEmail({
    to: TO,
    replyTo: email,
    name: 'musc.kr 문의',
    subject: `[홈페이지 문의 · ${kind}] ${title}`,
    body: `보낸 사람: ${name || '(이름 없음)'} <${email}>\n종류: ${kind}\n제목: ${title}\n\n${body}\n\n— musc.kr 문의 양식에서 보냄 (${Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm')})`
  });
  cache.put('m:' + email, '1', 60);
  cache.put(day, String(n + 1), 21600);
  return out_({ ok: true });
}

function doGet() {
  return out_({ ok: true, service: 'musc.kr contact' });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
