/**
 * musc.kr 문의 · VOC 양식 → contact@musc.kr 로 메일 보내기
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
 * - 문의: contact@musc.kr 로 메일이 오고, [답장]을 누르면 문의한 사람에게 바로 가요.
 *         문의한 사람에게는 "잘 받았어요" 자동 답장이 가요 (접수 번호 포함).
 * - VOC(의견): 이름 · 이메일 없이 익명으로 와요. 자동 답장은 없어요.
 */
const TO = 'contact@musc.kr';
const CLUB = '대한민국 맨체스터 유나이티드 공식 서포터즈';
const KINDS = ['일반', '멤버십', '행사', '파트너십', '미디어'];
const VOC_TOPICS = ['단체관람', '멤버십', '굿즈', '운영', '기타'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return out_({ ok: true });                       // 로봇이 채우는 숨은 칸
  const clip = (v, n) => String(v || '').replace(/\r/g, '').trim().slice(0, n);
  const cache = CacheService.getScriptCache();
  const now = new Date();
  const stamp = Utilities.formatDate(now, 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  const day = 'd:' + Utilities.formatDate(now, 'Asia/Seoul', 'yyyyMMdd');
  const n = Number(cache.get(day) || 0);
  if (n >= 200) return out_({ ok: false, error: 'limit' });       // 하루 전체 200건까지

  if (p.form === 'voc') {
    const body = clip(p.body, 2000);
    const topic = VOC_TOPICS.indexOf(p.topic) >= 0 ? p.topic : '기타';
    if (body.length < 5) return out_({ ok: false, error: 'invalid' });
    MailApp.sendEmail({
      to: TO, name: 'musc.kr VOC',
      subject: `[VOC · ${topic}] ${body.split('\n')[0].slice(0, 40)}`,
      body: `분야: ${topic}\n\n${body}\n\n— musc.kr 의견 보내기에서 익명으로 보냄 (${stamp})`
    });
    cache.put(day, String(n + 1), 21600);
    return out_({ ok: true });
  }

  const email = clip(p.email, 120), title = clip(p.title, 120), body = clip(p.body, 3000), name = clip(p.name, 40);
  const kind = KINDS.indexOf(p.kind) >= 0 ? p.kind : '일반';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !title || !body) return out_({ ok: false, error: 'invalid' });
  if (cache.get('m:' + email)) return out_({ ok: false, error: 'wait' }); // 같은 이메일 1분에 한 번

  const no = 'MUSC-' + Utilities.formatDate(now, 'Asia/Seoul', 'yyMMdd') + '-' + String(1000 + Math.floor(Math.random() * 9000));
  MailApp.sendEmail({
    to: TO, replyTo: email, name: 'musc.kr 문의',
    subject: `[홈페이지 문의 · ${kind}] ${title}`,
    body: `접수 번호: ${no}\n보낸 사람: ${name || '(이름 없음)'} <${email}>\n종류: ${kind}\n제목: ${title}\n\n${body}\n\n— musc.kr 문의 양식에서 보냄 (${stamp})`
  });

  // 자동 답장: 남이 쓴 글을 되돌려 보내지 않도록 제목 · 내용은 넣지 않음
  MailApp.sendEmail({
    to: email, replyTo: TO, name: CLUB,
    subject: `[${CLUB}] 문의가 접수되었습니다 (${no})`,
    body:
      `안녕하세요${name ? ', ' + name + '님' : ''}.\n` +
      `${CLUB}입니다.\n\n` +
      `남겨 주신 문의가 잘 접수되었습니다.\n` +
      `내용을 꼼꼼히 확인한 뒤, 영업일 기준 2~3일 안에 이 메일 주소로 답변드리겠습니다.\n\n` +
      `· 접수 번호: ${no}\n` +
      `· 문의 종류: ${kind}\n` +
      `· 접수 시각: ${stamp}\n\n` +
      `더 전하실 내용이 있으시면 이 메일에 그대로 회신해 주세요.\n` +
      `관심 가져 주셔서 진심으로 감사합니다.\n\n` +
      `Glory Glory Man United!\n\n` +
      `${CLUB}\n` +
      `contact@musc.kr · https://musc.kr\n\n` +
      `※ 이 메일은 musc.kr 문의 양식에서 자동으로 발송되었습니다. 문의하신 적이 없다면 이 메일은 무시하셔도 됩니다.`
  });

  cache.put('m:' + email, '1', 60);
  cache.put(day, String(n + 1), 21600);
  return out_({ ok: true, no: no });
}

function doGet() {
  return out_({ ok: true, service: 'musc.kr contact' });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
