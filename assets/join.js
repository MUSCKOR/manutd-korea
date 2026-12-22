/* musc.kr membership application (/join).
   Kakao or Google login → the form → bank account to pay into → progress.
   Every rule is checked again in the database (supabase/003_membership.sql: membership_apply, membership_my, membership_cancel). */
(()=>{
const SUPA_URL='https://eaauksaeshuuvdocxgpq.supabase.co';
const SUPA_KEY='sb_publishable_w5uA06IK2FC5WTh02mLCEw_crOIQSFr';
const sb=supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const won=n=>(+n||0).toLocaleString('ko-KR')+'원';
const app=$('#japp');
const KP=d=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(d)))o[p.type]=p.value;return o};
const full=d=>{const a=KP(d);return `${a.year}.${a.month}.${a.day} ${a.hour}:${a.minute}`};
const errText=er=>{const m=String((er&&er.message)||er||'');
  if(/Failed to fetch|NetworkError|network|Load failed/i.test(m))return '인터넷 연결을 확인하고 다시 시도해 주세요.';
  if(/JWT|expired|invalid claim/i.test(m))return '로그인이 끝났어요. 새로고침해 주세요.';
  if(/mime|type.*not supported/i.test(m))return 'JPG, PNG, PDF 파일만 올릴 수 있어요.';
  if(/size|too large|413/i.test(m))return '파일이 너무 커요. 5MB 아래로 올려 주세요.';
  if(/permission denied|row-level security/i.test(m))return '올릴 수 없었어요. 새로고침하고 다시 로그인해 주세요.';
  if((er&&er.code)==='23505'||/duplicate key/i.test(m))return '이미 이번 시즌 신청서가 있어요. 화면을 새로 불러올게요.';
  return m||'잠시 후 다시 시도해 주세요.'};
let tt;const toast=(m,bad)=>{let t=$('#btoast');if(!t){document.body.insertAdjacentHTML('beforeend','<div class="btoast" id="btoast" role="status" aria-live="polite"></div>');t=$('#btoast')}
  t.textContent=m;t.className='btoast on'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.className='btoast',bad?5200:2600)};
const busy=(b,on,label)=>{if(!b)return;if(on){b.dataset.t=b.textContent;b.textContent=label||'잠시만요…';b.disabled=true}else{b.textContent=b.dataset.t||b.textContent;b.disabled=false}};
const copy=async(t,what)=>{try{await navigator.clipboard.writeText(t);toast(`${what}${(what.charCodeAt(what.length-1)-0xAC00)%28?'을':'를'} 복사했어요.`)}catch{toast('길게 눌러서 복사해 주세요.',1)}};
const I={
  kakao:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#000" d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.86 5.33 4.66 6.75-.2.73-.74 2.67-.85 3.08-.13.51.19.5.39.37.16-.11 2.55-1.73 3.58-2.43.72.1 1.46.16 2.22.16 5.52 0 10-3.58 10-8S17.52 3 12 3z"/></svg>',
  google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z"/></svg>'
};
let INFO={},MY={apps:[]},USER=null;
let PROOF_UP=null;  /* {file,path}: 증빙은 올라갔는데 신청서가 실패했을 때, 다시 보낼 땐 그 파일을 그대로 써요 */

/* 응원 선수 명단은 UNITED 운영 앱 「설정 › 응원 선수 명단」 한 곳에서만 고쳐요. 여기엔 적어 두지 않아요.
   못 받으면(느림 · 오류 · JSON 아님) null: 신청서는 직접 적는 칸으로 바뀌어요. */
const SQUAD_URL='https://script.google.com/macros/s/AKfycbz3JVUXkMdY5EzZX6WJ2Spi3DbJwO8EmpYUvwDtk2OZrxqdCjWuDGp3buAinwcyZnE/exec?api=squad';
let squadP=null;
const loadSquad=()=>squadP||(squadP=(async()=>{
  const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);
  try{const j=await(await fetch(SQUAD_URL,{signal:c.signal})).json(),seen=new Set();
    const list=(j&&j.ok===true&&Array.isArray(j.players)?j.players:[]).map(p=>({no:+(p&&p.no)||0,name:String(p&&p.name||'').trim()}))
      .filter(p=>p.name&&p.name.length<=30&&!seen.has(p.name)&&seen.add(p.name));   /* DB takes up to 30 letters */
    if(!list.length)throw new Error('empty squad');
    return {season:String(j.season||''),list}}
  catch(er){console.warn('squad',er);squadP=null;return null}
  finally{clearTimeout(t)}})());

const signIn=provider=>sb.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+'/join',...(provider==='google'?{queryParams:{prompt:'select_account'}}:{})}});
const logout=async()=>{await sb.auth.signOut();location.replace('/join')};
const who=()=>{const m=USER&&USER.user_metadata||{};return esc(USER&&(USER.email||m.name||m.full_name||m.nickname)||'로그인한 계정')};

/* ---------- screens ---------- */
function gateLogin(){
  app.innerHTML=`<div class="bgate"><div class="gcard2">
    <img src="/assets/logo-red.webp" alt="" width="72" height="72">
    <h2>로그인하고 신청해요</h2>
    <p>카카오나 구글로 로그인하면 신청서를 쓰고,<br>입금 계좌와 진행 상황을 언제든 다시 볼 수 있어요.</p>
    <div class="glog"><button class="kakao" type="button" data-p="kakao">${I.kakao}<span>카카오로 시작하기</span></button><button class="google" type="button" data-p="google">${I.google}<span>Google로 시작하기</span></button></div>
    <small>로그인하면 <a href="/terms">이용약관</a>과 <a href="/privacy">개인정보처리방침</a>에 동의한 것으로 봐요.</small>
    <a class="more" href="/membership">멤버십 먼저 알아보기 →</a>
  </div></div>`;
  app.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{busy(b,true,'이동하는 중…');signIn(b.dataset.p).then(({error})=>{if(error){busy(b,false);toast(errText(error),1)}})}));
}

function closed(){
  app.innerHTML=`<div class="bgate"><div class="gcard2">
    <img src="/assets/logo-red.webp" alt="" width="72" height="72">
    <h2>지금은 신청 기간이 아니에요</h2>
    <p>신청이 열리면 인스타그램으로 가장 먼저 알려 드려요.</p>
    <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><a class="btn" href="https://www.instagram.com/manutd.kor/" target="_blank" rel="noopener">인스타그램 보기</a><a class="btn sec2" href="/membership">멤버십 알아보기</a></div>
    ${pastList()}
    <small>${who()} · <button type="button" class="linkb" id="lo">로그아웃</button></small>
  </div></div>`;
  $('#lo').addEventListener('click',logout);
}

const STEPS=['신청 완료','입금 확인','승인','카드 발급'],STEPS_FREE=['신청 완료','회비 없음','승인','카드 발급'];
const feeTxt=n=>+n>0?won(n):'무료';
const DONE={wait:1,paid:2,approved:3,issued:4};
function statusView(a){
  const n=DONE[a.status]||0,off=a.kind==='official',bank=MY.bank,free=!(+a.fee>0);
  const head={
    wait:['입금을 기다리고 있어요','아래 계좌로 회비를 보내 주세요. 입금을 확인하면 운영진이 승인하고 카드를 발급해 드려요.'],
    paid:free?['신청을 받았어요',(off?'이번 시즌 RED는 회비가 없어요. 구단 공식 멤버십 명단과 맞춰 본 뒤 승인해 드려요. 구단 명단은 매주 금요일 업데이트돼서 1주일 정도 걸려요.':'운영진이 곧 승인해 드려요.')]:['입금을 확인했어요',off?'구단 공식 멤버십 명단과 맞춰 본 뒤 승인해 드려요. 구단 명단은 매주 금요일 업데이트돼서 1주일 정도 걸려요.':'운영진이 곧 승인해 드려요.'],
    approved:['승인됐어요',free?'카드를 만들고 있어요. 다 되면 알려 드려요.':'카드를 만들고 있어요. 입금 확인 후 3일 안에 카드 발급이 진행돼요.'],
    issued:['카드가 발급됐어요',a.receive==='post'?'카드를 우편으로 보냈어요. 회원 앱 UNITED에서 모바일 카드도 볼 수 있어요.':'받는 날은 따로 안내해 드려요. 회원 앱 UNITED에서 모바일 카드도 볼 수 있어요.']
  }[a.status]||['신청서를 확인하고 있어요',''];
  app.innerHTML=`<div class="jwrap"><div class="jst">
    <ol class="jtrack" aria-label="진행 단계">${(free?STEPS_FREE:STEPS).map((s,i)=>`<li class="${i<n?'done':i===n?'on':''}"${i===n-1?' aria-current="step"':''}>${s}</li>`).join('')}</ol>
    <div><h2 style="font-size:clamp(26px,3.4vw,36px);font-weight:800;letter-spacing:-.03em">${head[0]}</h2><p class="sub" style="margin-top:8px;font-size:16px;line-height:1.7">${head[1]}</p></div>
    ${a.message?`<p class="cmsg ok">운영진: ${esc(a.message)}</p>`:''}
    ${a.status==='wait'&&bank?`<div class="jbank">
      <div class="jline"><span class="sub">${esc(bank.bank)} · 예금주 ${esc(bank.holder)}</span><button class="btn sec2 sm" type="button" data-copy="${esc(bank.account)}" data-what="계좌번호">계좌번호 복사</button></div>
      <div class="acc">${esc(bank.account)}</div>
      <div class="jline"><span class="amt">${won(a.fee)}</span><button class="btn sec2 sm" type="button" data-copy="${esc(a.fee)}" data-what="금액">금액 복사</button></div>
      <p class="sub">입금하는 분 이름은 신청서의 한글 이름 <b style="color:var(--ink)">${esc(a.name_ko)}</b>(으)로 해 주세요. 이름이 다르면 확인이 늦어질 수 있어요.</p>
    </div>`:''}
    ${a.status==='issued'&&a.member_no?`<div class="jbank"><span class="sub">내 멤버십 번호</span><div class="acc">${esc(a.member_no)}</div><p class="sub">회원 게시판에서는 이 번호의 가운데 4자리로 회원 확인을 해요.</p></div>`:''}
    <dl class="jrow">
      <dt>신청 유형</dt><dd>${off?'RED · 구단 공식 회원':'BLACK · 공식 서포터즈 멤버십'}</dd>
      <dt>이름</dt><dd>${esc(a.name_ko)} · ${esc(a.name_en)}</dd>
      <dt>응원하는 선수</dt><dd>${esc(a.player)}</dd>
      <dt>카드 받기</dt><dd>${a.receive==='post'?'우편':'대면 수령'}</dd>
      <dt>회비</dt><dd>${feeTxt(a.fee)}</dd>
      <dt>신청한 때</dt><dd>${full(a.created_at)}</dd>
    </dl>
    <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap">
      ${a.status==='issued'?`<a class="btn" href="https://united.musc.kr/?tab=membership" target="_blank" rel="noopener">UNITED에서 카드 보기 ↗</a><a class="btn sec2" href="/board">회원 게시판</a>`:''}
      ${a.status==='wait'?`<button class="btn sec2" type="button" id="cx">신청 취소</button>`:''}
      <a class="btn sec2" href="/contact">문의하기</a>
    </div>
  </div>
  <aside class="jside">
    <div class="jwho"><span>${who()}</span><button type="button" id="lo">로그아웃</button></div>
    <div class="jsum"><h3>${esc(a.season)} 시즌 멤버십</h3><dl><dt>${off?'RED':'BLACK'} 회비${a.receive==='post'?' + 우편':''}</dt><dd>${feeTxt(a.fee)}</dd></dl>
      <p style="color:#a1a1a6;font-size:13px;line-height:1.6">${free?'회비가 없는 신청이에요. 취소하려면 문의로 알려 주세요.':'입금 확인 후 3일 안에 카드 발급이 진행되고, 그 뒤에는 환불이 어려워요. 입금 전이라면 직접 취소할 수 있어요.'}</p></div>
    ${pastList(a.id)}
  </aside></div>`;
  app.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>copy(b.dataset.copy,b.dataset.what)));
  $('#lo').addEventListener('click',logout);
  const cx=$('#cx');cx&&cx.addEventListener('click',async()=>{if(!confirm('신청을 취소할까요? 취소한 뒤에 다시 신청할 수 있어요.'))return;
    busy(cx,true);const {error}=await sb.rpc('membership_cancel',{p_id:a.id});busy(cx,false);
    if(error){toast(errText(error),1);return}toast('신청을 취소했어요.');boot()});
}
function pastList(skip){
  const L={cancelled:'취소',rejected:'반려',wait:'입금 대기',paid:'입금 확인',approved:'승인',issued:'발급 완료'};
  /* 화면에 크게 보이는 신청(skip)만 빼고 모두: 신청 화면 · 닫힘 화면에서는 진행 중인 신청이 없으니 지난 신청만 남아요 */
  const old=(MY.apps||[]).filter(a=>a.id!==skip);
  if(!old.length)return '';
  return `<details class="jterms" style="width:100%"><summary>지난 신청 ${old.length}건</summary><ul>${old.map(a=>`<li>${esc(a.season)} · ${a.kind==='official'?'RED':'BLACK'} · ${L[a.status]||esc(a.status)} · ${full(a.created_at)}${a.message?` · ${esc(a.message)}`:''}</li>`).join('')}</ul></details>`;
}

/* ---------- the form ---------- */
function form(){
  const last=(MY.apps||[])[0];/* a rejected or cancelled one fills the form again */
  const v=k=>esc(last&&last[k]||'');
  const max=new Date(Date.now()+9*36e5).toISOString().slice(0,10);  /* today in Korea */
  app.innerHTML=`<div class="jwrap">
  <form class="cform jform" id="jf" novalidate>
    ${last&&last.status==='rejected'?`<p class="cmsg err">지난 신청은 반려됐어요${last.message?`: ${esc(last.message)}`:''}. 내용을 고쳐서 다시 신청해 주세요.</p>`:''}
    <fieldset class="jfs"><legend>신청 유형<small>카드 등급이 이걸로 정해져요.</small></legend>
      <div class="jkind" role="radiogroup">
        <label><input type="radio" name="kind" value="new" ${last&&last.kind==='official'?'':'checked'}><b><i class="k">BLACK</i>공식 서포터즈 멤버십</b><span>맨유를 응원한다면 누구나. 대한민국 공식 서포터즈와 함께하는 기본 멤버십으로, BLACK 카드를 받아요.</span></label>
        <label><input type="radio" name="kind" value="official" ${last&&last.kind==='official'?'checked':''}><b><i>RED</i>구단 공식 회원이라면</b><span>이미 맨유 구단 공식 멤버십(Official · Premium)에 가입했다면 증빙만 보여 주세요. ${+INFO.fee_red?'서포터즈와 함께하고':'회비 없이 서포터즈와 함께하고'} RED 카드를 받아요.</span></label>
      </div>
      <div id="offBox" hidden>
        <div class="jnote"><b>RED는 구단 공식 멤버십 증빙이 필요해요.</b><br>구단 명단은 매주 금요일에 업데이트돼서, 확인까지 1주일 정도 걸려요. 구단 멤버십 화면이나 메일을 캡처해서 올려 주세요.</div>
        <div style="display:grid;gap:16px;margin-top:16px">
          <label>구단 공식 멤버십 번호<input name="official_no" maxlength="40" autocomplete="off" placeholder="맨유 공식 멤버십 번호" value="${v('official_no')}"></label>
          <div><p style="font-size:14px;font-weight:600;margin-bottom:8px">증빙 파일 <small class="sub">JPG · PNG · PDF, 5MB까지</small></p>
            <div class="jfile"><label class="btn sec2 sm">파일 고르기<input type="file" id="proof" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf" hidden></label><span class="fn" id="pfn">아직 고르지 않았어요</span></div></div>
        </div>
      </div>
    </fieldset>

    <fieldset class="jfs"><legend>회원 정보</legend>
      <div class="two">
        <label>한글 이름<small>입금하는 분 이름과 같게 적어 주세요.</small><input name="name_ko" maxlength="20" autocomplete="name" placeholder="홍길동" value="${v('name_ko')}" required></label>
        <label>영문 이름<small>여권에 적힌 영문 이름과 같게 적어 주세요.</small><input name="name_en" maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="HONG GILDONG" value="${v('name_en')}" required></label>
      </div>
      <div class="two">
        <label>생년월일<input name="birth" type="date" min="1920-01-01" max="${max}" required></label>
        <label>휴대전화 번호<small>급한 연락이 필요할 때만 써요.</small><input name="phone" type="tel" inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="010-1234-5678" required></label>
      </div>
      <label id="plBox">가장 응원하는 선수<small>한 명을 골라 주세요. 멤버십 카드에 들어가요.</small><select name="player" disabled><option value="">선수 명단을 불러오는 중…</option></select></label>
    </fieldset>

    <fieldset class="jfs"><legend>카드 받는 방법</legend>
      <div class="jseg" role="radiogroup">
        <label><input type="radio" name="receive" value="meet" checked><b>대면 수령</b><span>배부 날짜는 따로 안내해 드려요.</span></label>
        <label><input type="radio" name="receive" value="post"><b>우편 수령</b><span id="postFeeTxt">적어 주신 주소로 보내 드려요.</span></label>
      </div>
      <div id="addrBox" hidden style="display:grid;gap:12px">
        <div class="jaddr"><label>우편번호<input name="zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="00000"></label><button class="btn sec2" type="button" id="findAddr">주소 찾기</button></div>
        <label>주소<small>동 · 호수까지 자세히 적어 주세요.</small><input name="address" maxlength="200" autocomplete="street-address" placeholder="도로명 주소, 동 · 호수"></label>
      </div>
    </fieldset>

    <fieldset class="jfs"><legend>주의 사항과 동의</legend>
      <div class="jterms">
        <details><summary>주의 사항</summary><ol>
          <li>서포터즈 멤버십과 맨체스터 유나이티드 구단 공식 멤버십은 별개예요. 서포터즈 멤버십은 국내에서 하는 서포터즈 활동과 혜택에만 쓸 수 있어요.</li>
          <li>구단 공식 멤버십 회원(RED)은 확인을 위해 구단 명단과 대조해요. 구단에 개인정보를 제공해야 하면 따로 동의를 받은 뒤 제공해요.</li>
          <li>서포터즈나 구단의 명예와 이미지를 크게 해치는 행동이 확인되면, 안내와 검토를 거쳐 멤버십 자격이 제한되거나 박탈될 수 있어요.</li>
          <li>입금 확인 후 3일 안에 카드 발급이 진행되고, 그 뒤에는 환불이 어려워요.</li>
        </ol></details>
        <details><summary>개인정보 수집 · 이용</summary><ul>
          <li>받는 정보: 이름(한글 · 영문), 생년월일, 휴대전화 번호, 응원하는 선수, 카드 받는 방법과 주소(우편 수령 때), 구단 멤버십 번호와 증빙(RED)</li>
          <li>쓰는 곳: 멤버십 가입과 회원 관리, 카드 제작 · 전달, 행사 · 혜택 안내</li>
          <li>보관: 멤버십 기간이 끝난 뒤 1년 (증빙 파일은 멤버십 기간이 끝나면 삭제)</li>
          <li>동의하지 않을 수 있지만, 그러면 멤버십에 가입할 수 없어요. <a href="/privacy" target="_blank">개인정보처리방침 전체 보기</a></li>
        </ul></details>
      </div>
      <label class="agree"><input type="checkbox" name="a1" required>주의 사항을 확인했어요.</label>
      <label class="agree"><input type="checkbox" name="a2" required>개인정보 수집 · 이용에 동의해요.</label>
    </fieldset>
    <p class="cmsg err" id="jm" hidden role="alert"></p>
    <button class="btn" type="submit" id="jsub" style="justify-self:start;min-width:200px">신청하고 입금 계좌 보기</button>
  </form>
  <aside class="jside">
    <div class="jwho"><span>${who()}</span><button type="button" id="lo">로그아웃</button></div>
    <div class="jsum" id="jsum"></div>
    ${pastList()}
  </aside></div>`;
  const f=$('#jf'),m=$('#jm'),plBox=$('#plBox');let proof=null;
  /* only this one field is redrawn, so what was typed elsewhere stays */
  loadSquad().then(q=>{const was=String(last&&last.player||'').trim();
    plBox.innerHTML=q?`가장 응원하는 선수<small>${q.season?`${esc(q.season)} 시즌 `:''}스쿼드에서 한 명을 골라 주세요. 멤버십 카드에 들어가요.</small><select name="player" required><option value="">선수를 골라 주세요</option>${q.list.map(p=>`<option value="${esc(p.name)}"${p.name===was.toUpperCase()||p.name===was?' selected':''}>${p.no?`${p.no}&nbsp; `:''}${esc(p.name)}</option>`).join('')}</select>`
      :`가장 응원하는 선수<small>한 명을 영문 이름으로 적어 주세요. 멤버십 카드에 들어가요.</small><input name="player" maxlength="30" autocomplete="off" spellcheck="false" placeholder="예) BRUNO FERNANDES" value="${v('player')}" required>`});
  $('#lo').addEventListener('click',logout);
  const sum=()=>{const off=f.elements.kind.value==='official',post=f.elements.receive.value==='post';
    const base=+(off?INFO.fee_red:INFO.fee_black)||0,pf=post?+INFO.post_fee||0:0;
    $('#offBox').hidden=!off;$('#addrBox').hidden=!post;
    $('#jsum').classList.toggle('red',off);$('#jsum').innerHTML=`<h3>${esc(INFO.season||'')} 시즌 멤버십</h3><dl><dt>${off?'RED':'BLACK'} 회비</dt><dd>${feeTxt(base)}</dd>${pf?`<dt>우편 배송비</dt><dd>${won(pf)}</dd>`:''}<dt class="tot">합계</dt><dd class="tot">${feeTxt(base+pf)}</dd></dl>
      <p class="jsn">${base+pf>0?'신청을 마치면 입금 계좌가 바로 보여요.':'입금할 금액이 없어요. 신청만 하면 돼요.'}${off?' RED는 구단 명단 확인까지 1주일 정도 걸려요.':''}</p>`;
    $('#jsub').textContent=base+pf>0?'신청하고 입금 계좌 보기':'신청하기'};
  if(+INFO.post_fee>0)$('#postFeeTxt').textContent=`배송비 ${won(INFO.post_fee)}이 더해져요.`;
  f.addEventListener('change',e=>{if(['kind','receive'].includes(e.target.name))sum();m.hidden=true});sum();
  f.elements.phone.addEventListener('input',e=>{const d=e.target.value.replace(/\D/g,'').slice(0,11);e.target.value=d.length<4?d:d.length<8?`${d.slice(0,3)}-${d.slice(3)}`:`${d.slice(0,3)}-${d.slice(3,d.length-4)}-${d.slice(-4)}`});
  f.elements.name_en.addEventListener('input',e=>{const p=e.target.selectionStart;e.target.value=e.target.value.toUpperCase();e.target.setSelectionRange(p,p)});
  $('#proof').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;
    const ok=/^image\//.test(file.type)||/\.(heic|heif)$/i.test(file.name)||file.type==='application/pdf';
    if(!ok){toast('사진이나 PDF 파일만 올릴 수 있어요.',1);e.target.value='';return}
    if(file.type==='application/pdf'&&file.size>5*1024*1024){toast('PDF는 5MB까지 올릴 수 있어요.',1);e.target.value='';return}
    if(file.size>30*1024*1024){toast('파일이 너무 커요.',1);e.target.value='';return}
    proof=file;PROOF_UP=null;$('#pfn').textContent=file.name});
  $('#findAddr').addEventListener('click',findAddr);
  f.addEventListener('submit',async e=>{e.preventDefault();m.hidden=true;
    const el=f.elements,off=el.kind.value==='official',post=el.receive.value==='post';
    const say=(t,inp)=>{m.textContent=t;m.hidden=false;if(inp){inp.focus();inp.scrollIntoView({block:'center',behavior:'smooth'})}};
    if(!/^[가-힣A-Za-z ]{1,20}$/.test(el.name_ko.value.trim()))return say('한글 이름을 확인해 주세요.',el.name_ko);
    if(!/^[A-Z][A-Z .'-]{1,49}$/.test(el.name_en.value.trim().replace(/\s+/g,' ')))return say('영문 이름은 여권과 같이 영문으로 적어 주세요.',el.name_en);
    if(!el.birth.value)return say('생년월일을 골라 주세요.',el.birth);
    if(!/^01[016789]\d{7,8}$/.test(el.phone.value.replace(/\D/g,'')))return say('휴대전화 번호를 확인해 주세요.',el.phone);
    if(el.player.disabled)return say('선수 명단을 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.',plBox);
    if(!el.player.value.trim())return say(`가장 응원하는 선수를 ${el.player.tagName==='SELECT'?'골라':'적어'} 주세요.`,el.player);
    if(post&&!/^\d{5}$/.test(el.zip.value.trim()))return say('우편번호 5자리를 넣어 주세요.',el.zip);
    if(post&&el.address.value.trim().length<6)return say('주소를 동 · 호수까지 적어 주세요.',el.address);
    if(off&&!el.official_no.value.trim())return say('구단 공식 멤버십 번호를 적어 주세요.',el.official_no);
    if(off&&!proof)return say('구단 공식 멤버십 증빙 파일을 올려 주세요.',$('#proof').closest('label'));
    if(!el.a1.checked||!el.a2.checked)return say('주의 사항 확인과 개인정보 동의에 체크해 주세요.',el.a1.checked?el.a2:el.a1);
    const b=$('#jsub');busy(b,true,'보내는 중…');let path=null;
    try{
      if(off&&PROOF_UP&&PROOF_UP.file===proof)path=PROOF_UP.path;
      else if(off){b.textContent='증빙 올리는 중…';
        const blob=proof.type==='application/pdf'?proof:await shrink(proof).catch(()=>{throw new Error('이 사진은 열 수 없어요. 캡처한 JPG나 PNG로 올려 주세요.')});
        if(!blob)throw new Error('이 사진은 열 수 없어요. 캡처한 JPG나 PNG로 올려 주세요.');
        const ext=blob.type==='application/pdf'?'pdf':blob.type==='image/png'?'png':'jpg';
        if(blob.size>5*1024*1024)throw new Error('파일이 너무 커요. 5MB 아래로 올려 주세요.');
        path=`${USER.id}/${Date.now().toString(36)}.${ext}`;
        const up=await sb.storage.from('proof').upload(path,blob,{contentType:blob.type,upsert:false});
        if(up.error){path=null;throw up.error}
        PROOF_UP={file:proof,path};
      }
      b.textContent='신청서 보내는 중…';
      const {data:res,error}=await sb.rpc('membership_apply',{p:{kind:el.kind.value,official_no:off?el.official_no.value:'',proof:path||'',
        name_ko:el.name_ko.value,name_en:el.name_en.value,birth:el.birth.value,phone:el.phone.value,player:el.player.value,
        receive:el.receive.value,zip:post?el.zip.value:'',address:post?el.address.value:'',agree:'true'}});
      if(error)throw error;
      PROOF_UP=null;
      toast(res&&+res.fee>0?'신청서를 받았어요. 아래 계좌로 입금해 주세요.':'신청서를 받았어요. 확인한 뒤 승인해 드려요.');await boot();scrollTo({top:0,behavior:'smooth'});
    }catch(er){console.error(er);const t=errText(er);say(t);
      if(/이미 이번 시즌 신청서/.test(t)){toast(t,1);boot()}}   /* 다른 창에서 이미 냈어요: 그 신청을 보여 줘요 */
    finally{const bb=$('#jsub');if(bb)busy(bb,false)}
  });
}

/* photos: shrink to 2000px JPEG in the browser (also drops location data) */
async function shrink(file){
  const bmp=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=e=>{URL.revokeObjectURL(u);rej(e)};i.src=u}));
  const w=bmp.width,h=bmp.height,s=Math.min(1,2000/Math.max(w,h));
  const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);bmp.close&&bmp.close();
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.88));
}

/* address search (Kakao postcode service), loaded only when asked */
function findAddr(){
  const run=()=>{let d=$('#addrDlg');
    if(!d){document.body.insertAdjacentHTML('beforeend','<dialog class="bask" id="addrDlg" style="width:min(520px,94vw);padding:0"><div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px"><b>주소 찾기</b><button type="button" class="btn sec2 sm" data-x>닫기</button></div><div id="addrBoxIn" style="height:min(70vh,520px)"></div></dialog>');
      d=$('#addrDlg');d.querySelector('[data-x]').addEventListener('click',()=>d.close())}
    d.showModal();
    new daum.Postcode({width:'100%',height:'100%',oncomplete:r=>{const f=$('#jf');if(!f)return;
      f.elements.zip.value=r.zonecode;f.elements.address.value=(r.roadAddress||r.jibunAddress)+(r.buildingName?` (${r.buildingName})`:'')+', ';
      d.close();f.elements.address.focus();const v=f.elements.address.value;f.elements.address.setSelectionRange(v.length,v.length)}}).embed($('#addrBoxIn'));
  };
  if(window.daum&&daum.Postcode)return run();
  const s=document.createElement('script');s.src='https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  s.onload=run;s.onerror=()=>toast('주소 찾기를 열지 못했어요. 직접 적어 주세요.',1);document.head.appendChild(s);
}

/* ---------- start ---------- */
async function boot(){
  if(!app.innerHTML.trim()||app.querySelector('.bskel'))app.innerHTML='<div class="bskel tall"></div>';
  const [{data:{session}},info]=await Promise.all([sb.auth.getSession().then(r=>{if(r.data.session)loadSquad();return r}),sb.rpc('membership_info')]);
  INFO=info.data||{};if(info.data&&window.siteInfo)siteInfo(info.data);USER=session&&session.user;
  if(info.error)console.warn(info.error);
  dispatchEvent(new CustomEvent('musc:me',{detail:{}}));   /* the account button at the top reads the fresh login */
  if(!USER)return gateLogin();
  const {data,error}=await sb.rpc('membership_my');
  if(error){app.innerHTML=`<p class="empty">${esc(errText(error))}</p>`;return}
  MY=data||{apps:[]};
  /* 아직 끝나지 않은 신청은 시즌과 상관없이 먼저 보여요. 없으면 이번 시즌 신청 */
  const apps=MY.apps||[],cur=apps.find(a=>['wait','paid','approved'].includes(a.status))||apps.find(a=>a.season===INFO.season&&!['cancelled','rejected'].includes(a.status));
  if(cur)return statusView(cur);
  if(!INFO.open)return closed();
  form();
  if(location.hash==='#my')history.replaceState(null,'',location.pathname);
}
/* one start at a time: after the Kakao/Google redirect SIGNED_IN fires while the first start is still running */
let starting=null;
const start=()=>starting||(starting=boot().catch(er=>{console.error(er);app.innerHTML=`<p class="empty">${esc(errText(er))}</p>`}).finally(()=>{starting=null}));
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN'&&!USER)setTimeout(()=>{if(!USER)start()})});
start();
})();
