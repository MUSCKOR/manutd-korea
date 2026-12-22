/* musc.kr members board.
   Reads go through the board_* views and writes through the board_* functions in Supabase (supabase/002_board.sql);
   the database checks every rule again, so this file only draws screens and shows its answers. */
(()=>{
const SUPA_URL='https://eaauksaeshuuvdocxgpq.supabase.co';
const SUPA_KEY='sb_publishable_w5uA06IK2FC5WTh02mLCEw_crOIQSFr';
const sb=supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const app=$('#bapp');
let TABFADE=null;addEventListener('resize',()=>TABFADE&&TABFADE(),{passive:true});   /* 한 번만 달아요 (목록을 그릴 때마다 늘지 않게) */
const BOARDS={notice:'공지',free:'자유',review:'단관 후기',away:'직관·원정',qna:'질문'};
const TABS=[['all','전체'],['notice','공지'],['free','자유'],['review','단관 후기'],['away','직관·원정'],['qna','질문'],['best','개념글']];
const PER=20,MAX_SIDE=1600;
const IMG_PREFIX=`${SUPA_URL}/storage/v1/object/public/board/`;
const AV_PREFIX=`${SUPA_URL}/storage/v1/object/public/avatar/`;
let ME=null,liveTimer=null,dirty=false,lastHash=location.hash,mustShown=false,NAV=0,outLater=false; /* outLater: 쓰던 글이 있을 때 로그인이 끝나면, 글쓰기 화면을 떠날 때 로그인 화면으로 */ /* NAV: 화면을 옮길 때마다 +1 → 늦게 온 응답이 새 화면을 덮지 않게 */

/* ---------- small helpers ---------- */
const KP=d=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(d)))o[p.type]=p.value;return o};
const when=d=>{const a=KP(d),b=KP(Date.now());return a.year+a.month+a.day===b.year+b.month+b.day?`${a.hour}:${a.minute}`:a.year===b.year?`${a.month}.${a.day}`:`${a.year.slice(2)}.${a.month}.${a.day}`};
const full=d=>{const a=KP(d);return `${a.year}.${a.month}.${a.day} ${a.hour}:${a.minute}`};
const day=d=>{const a=KP(d);return `${+a.month}월 ${+a.day}일`};
const errText=er=>{const m=String((er&&er.message)||er||'');
  if(/Failed to fetch|NetworkError|network|Load failed/i.test(m))return '인터넷 연결을 확인하고 다시 시도해 주세요.';
  if(/JWT|expired|invalid claim/i.test(m))return '로그인이 끝났어요. 새로고침해 주세요.';
  if(/permission denied|row-level security/i.test(m))return '이 작업을 할 수 있는 권한이 없어요.';
  return m||'잠시 후 다시 시도해 주세요.'};
let tt;const toast=(m,bad)=>{let t=$('#btoast');if(!t){document.body.insertAdjacentHTML('beforeend','<div class="btoast" id="btoast" role="status" aria-live="polite"></div>');t=$('#btoast')}
  t.textContent=m;t.className='btoast on'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.className='btoast',bad?5200:2600)};
const fail=er=>{console.error(er);toast(errText(er),1)};
/* nickname with tier colour and a small badge */
const BADGE={RED:'RED',BLACK:'BLACK',STAFF:'STAFF',EXPIRED:'만료'};
/* round profile photo, or the first letter of the nickname when there is none */
const av=(path,name,cls='')=>`<span class="bav${cls?' '+cls:''}" aria-hidden="true">${path?`<img src="${esc(AV_PREFIX+path)}" alt="" loading="lazy" decoding="async">`:esc([...(name||'?')][0])}</span>`;
const bk=b=>b?(BADGE[b]?String(b).toLowerCase():'x'):'';  /* 공개 파일에 이름이 없는 등급(본인에게만 보이는 등급)은 x */
const nick=(n,b)=>{const k=bk(b);return `<span class="nk${k?' t-'+k:''}">${esc(n||'알 수 없음')}${b?`<i class="bdg b-${k}">${BADGE[b]||esc(b)}</i>`:''}</span>`};
/* links in text: escape first, then turn bare https links into safe anchors */
const autolink=s=>esc(s).replace(/https?:\/\/[^\s<]+/g,u=>{const m=u.match(/^(.*?)([).,!?]*)$/);const h=m[1];return `<a href="${h}" target="_blank" rel="noopener nofollow ugc">${h}</a>${m[2]}`});
const I={
  lock:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  photo:'<svg class="ic" viewBox="0 0 24 24" aria-label="사진"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="m4 18 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" fill="currentColor"/></svg>',
  kakao:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#000" d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.86 5.33 4.66 6.75-.2.73-.74 2.67-.85 3.08-.13.51.19.5.39.37.16-.11 2.55-1.73 3.58-2.43.72.1 1.46.16 2.22.16 5.52 0 10-3.58 10-8S17.52 3 12 3z"/></svg>',
  google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z"/></svg>'
};
const go=h=>{if(location.hash===h)route();else location.hash=h};
const busy=(b,on,label)=>{if(!b)return;if(on){b.dataset.t=b.textContent;b.textContent=label||'잠시만요…';b.disabled=true}else{b.textContent=b.dataset.t||b.textContent;b.disabled=false}};

/* one small modal for confirms, reasons and choices: ask({title, text, input, choices, ok}) → value or null */
function ask({title,text='',input=null,choices=null,ok='확인',danger=false,cancel='취소'}){
  return new Promise(res=>{
    let d=$('#bask');if(!d){document.body.insertAdjacentHTML('beforeend','<dialog class="bask" id="bask"><form method="dialog"></form></dialog>');d=$('#bask')}
    const f=d.querySelector('form');
    f.innerHTML=`<h3>${esc(title)}</h3>${text?`<p>${text}</p>`:''}
      ${choices?`<div class="bchoice">${choices.map((c,i)=>`<label><input type="radio" name="c" value="${esc(c[0])}" ${i?'':'checked'}><span>${esc(c[1])}</span></label>`).join('')}</div>`:''}
      ${input!==null?`<textarea name="t" rows="3" maxlength="200" placeholder="${esc(input)}"></textarea>`:''}
      <div class="bask-a">${cancel?`<button class="btn sec2 sm" value="no" type="submit">${esc(cancel)}</button>`:''}<button class="btn sm${danger?' danger':''}" value="ok" type="submit">${esc(ok)}</button></div>`;
    d.onclose=()=>{if(d.returnValue!=='ok')return res(null);const c=f.querySelector('input[name=c]:checked'),t=f.querySelector('textarea');
      if(input!==null&&!choices)return res((t.value||'').trim());
      res(choices?{choice:c&&c.value,text:t?(t.value||'').trim():''}:true)};
    d.returnValue='';d.showModal();(f.querySelector('textarea')||f.querySelector('[value=ok]')).focus();
  });
}

/* ---------- login and the first-time steps ---------- */
/* 공유받은 글 주소(#/p/…)는 로그인하고 돌아와서도 열어 줘요 */
const signIn=provider=>{try{location.hash&&location.hash!=='#'?sessionStorage.setItem('musc_back',location.hash):sessionStorage.removeItem('musc_back')}catch(e){}return sb.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+'/board',...(provider==='google'?{queryParams:{prompt:'select_account'}}:{})}})};
const logout=async()=>{gset(0);await sb.auth.signOut();ME=null;location.replace('/board')};

function gateLogin(){
  app.innerHTML=`<div class="bgate"><div class="gcard2">
    <img src="assets/logo-red.webp" alt="" width="72" height="72">
    <h2>회원 게시판</h2>
    <p>공식 서포터즈 멤버십 회원만 읽고 쓸 수 있어요.<br>처음이라면 로그인한 뒤 멤버십 번호로 회원 확인을 해 주세요.</p>
    <div class="glog"><button class="kakao" type="button" data-p="kakao">${I.kakao}<span>카카오로 시작하기</span></button><button class="google" type="button" data-p="google">${I.google}<span>Google로 시작하기</span></button></div>
    <small>로그인하면 <a href="/terms">이용약관</a>과 <a href="/privacy">개인정보처리방침</a>에 동의한 것으로 봐요.</small>
    <a class="more" href="/membership">아직 멤버가 아니라면 멤버십 알아보기 →</a>
  </div></div>`;
  app.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{busy(b,true,'이동하는 중…');signIn(b.dataset.p).then(({error})=>{if(error){busy(b,false);fail(error)}})}));
}

function step(n,title,body){
  return `<div class="bgate"><div class="gcard2 wide"><ol class="bsteps">${['멤버 확인','별명 정하기','게시판'].map((s,i)=>`<li class="${i<n?'done':i===n?'on':''}"><b>${i+1}</b>${s}</li>`).join('')}</ol><h2>${title}</h2>${body}</div></div>`;
}
/* 별명을 쓰는 동안 바로 확인: 쓸 수 있는지 / 이미 쓰고 있는지 (멈춘 뒤 0.4초) */
function nickLive(inp,m,same){let t=0,seq=0;
  inp.addEventListener('input',()=>{clearTimeout(t);const n=inp.value.trim(),my=++seq;
    if(n.length<4||(same&&n===same)){m.hidden=true;return}
    t=setTimeout(async()=>{const {data,error}=await sb.rpc('board_nick_check',{p_nick:n});if(my!==seq||error)return;
      m.className='cmsg '+(data?'err':'ok');m.textContent=data||'쓸 수 있는 별명이에요';m.hidden=false},400)})}
function gateNick(){
  app.innerHTML=step(1,'게시판에서 쓸 별명을 정해 주세요',`
    <form class="cform bform" id="nf" novalidate>
      <label><span class="row2">별명<small id="nc">0 / 8</small></span><input name="n" maxlength="8" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="예) 레드데빌07"></label>
      <p class="sub">4~8자 · 한글, 영문, 숫자 · 정한 뒤에도 30일에 2번까지 바꿀 수 있어요.</p>
      <p class="cmsg err" id="nm" hidden role="alert"></p>
      <div class="row2"><button class="btn" type="submit">이 별명으로 할게요</button><button class="btn sec2 sm" type="button" id="lo">로그아웃</button></div>
    </form>`);
  const f=$('#nf'),inp=f.n,m=$('#nm');
  inp.addEventListener('input',()=>{$('#nc').textContent=`${inp.value.length} / 8`;m.hidden=true});
  $('#lo').addEventListener('click',logout);
  nickLive(inp,m);
  f.addEventListener('submit',async e=>{e.preventDefault();const n=inp.value.trim();
    const bad=n.length<4||n.length>8?'별명은 4~8자로 지어 주세요':!/^[가-힣A-Za-z0-9]+$/.test(n)?'별명은 한글, 영문, 숫자만 쓸 수 있어요':'';
    if(bad){m.textContent=bad;m.hidden=false;inp.focus();return}
    const b=f.querySelector('[type=submit]');busy(b,true);
    const {error}=await sb.rpc('board_set_nickname',{p_nick:n});busy(b,false);
    if(error){m.className='cmsg err';m.textContent=errText(error);m.hidden=false;inp.focus();return}
    await loadMe();route();
  });
  inp.focus();
}
/* no membership yet: say plainly what a 일반 회원 can and can't do, and remember the choice (계정마다: 값은 그 계정 id) */
const GKEY='musc_general',gget=()=>{try{return !!(ME&&ME.id)&&localStorage.getItem(GKEY)===String(ME.id)}catch(e){return false}},gset=v=>{try{v&&ME&&ME.id?localStorage.setItem(GKEY,String(ME.id)):localStorage.removeItem(GKEY)}catch(e){}};
/* 일반 회원: 고르면 그걸로 끝 (홈으로). 다시 게시판에 오면 짧은 안내만 */
function gateGeneral(chose){
  gset(1);
  if(chose){location.replace('/');return}
  app.innerHTML=`<div class="bgate"><div class="gcard2 wide"><h2>${ME.member_name?`${esc(ME.member_name)}님은 `:''}일반 회원이에요</h2>
    <p class="lead2">회원 게시판은 멤버십 회원 전용이에요.</p>
    <div class="row2"><a class="btn" href="/">홈으로</a><a class="more" href="#" id="havemem">이미 멤버십이 있어요 →</a></div></div></div>`;
  $('#havemem').addEventListener('click',e=>{e.preventDefault();gset(0);gateMember()});
}
function gateMember(){
  const st=ME.request_status;
  if(location.hash==='#member'){gset(0);history.replaceState(null,'',location.pathname)}   /* 계정 창의 「멤버십이 있어요」 → 바로 확인 화면 */
  if(gget()&&st!=='pending')return gateGeneral();
  if(st==='pending'){
    app.innerHTML=step(0,'운영진이 확인하고 있어요',`
      <p class="lead2">UNITED 연결이 잠깐 어려워서 운영진이 대신 확인하고 있어요.<br>${ME.request_at?`${esc(full(ME.request_at))}에 신청했어요. `:''}보통 하루 안에 끝나요.</p>
      <p class="sub">확인이 끝나면 이 화면이 저절로 게시판으로 바뀌어요. 궁금한 점은 <a href="/contact">문의</a>로 남겨 주세요.</p>
      <div class="row2"><button class="btn" type="button" id="rf">다시 확인하기</button><button class="btn sec2 sm" type="button" id="lo">로그아웃</button></div>`);
    const again=async()=>{await loadMe().catch(()=>{});if(!ME||ME.reader||ME.request_status!=='pending'){route();return true}return false};
    liveTimer=setInterval(()=>{if(!document.hidden)again()},60000);
    $('#rf').addEventListener('click',async e=>{busy(e.target,true);const moved=await again();if(!moved){busy(e.target,false);toast('아직 확인 중이에요.')}});
    $('#lo').addEventListener('click',logout);return;
  }
  app.innerHTML=step(0,'멤버십 회원인지 확인할게요',`
    ${st==='rejected'?`<p class="cmsg err">지난 신청은 확인되지 않았어요${ME.request_note?`: ${esc(ME.request_note)}`:''}. 내용을 다시 확인해 주세요.</p>`:''}
    <form class="cform bform" id="mf" novalidate>
      <label>멤버십 번호 <small class="sub">카드에 있는 번호의 가운데 4자리</small>
        <span class="mno"><b aria-hidden="true">XXXX-</b><input name="no" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" placeholder="0000" aria-label="멤버십 번호 가운데 4자리" required><b aria-hidden="true">-XXXX</b></span></label>
      <label>생년월일<input name="bd" type="date" min="1920-01-01" max="${new Date(Date.now()+9*36e5).toISOString().slice(0,10)}" required></label>
      <p class="sub">UNITED에 등록한 멤버십 정보와 맞춰 보고, 맞으면 바로 등급이 정해져요. 생년월일은 확인에만 쓰고 저장하지 않아요. 확인되면 게시판에서 쓸 별명을 정해요.</p>
      <p class="cmsg err" id="mm" hidden role="alert"></p>
      <div class="row2"><button class="btn" type="submit">회원 확인하기</button><a class="more" href="#" id="nomem">멤버십이 없어요 · 일반 회원으로 →</a></div>
    </form>`);
  $('#nomem').addEventListener('click',e=>{e.preventDefault();gateGeneral(true)});
  const f=$('#mf'),m=$('#mm'),say=(t,good)=>{m.innerHTML=t;m.className='cmsg '+(good?'ok':'err');m.hidden=false};
  f.no.addEventListener('input',()=>{const v=f.no.value.replace(/\D/g,'').slice(0,4);if(v!==f.no.value)f.no.value=v;m.hidden=true});
  f.no.addEventListener('paste',e=>{const t=(e.clipboardData||window.clipboardData).getData('text').replace(/\D/g,'');if(t.length===12){e.preventDefault();f.no.value=t.slice(4,8)}});
  f.addEventListener('submit',async e=>{e.preventDefault();
    const no=f.no.value.trim(),bd=f.bd.value;
    if(!/^\d{4}$/.test(no)){say('멤버십 번호 가운데 4자리를 숫자로 넣어 주세요.');f.no.focus();return}
    if(!bd){say('생년월일을 골라 주세요.');f.bd.focus();return}
    const b=f.querySelector('[type=submit]');busy(b,true,'UNITED에서 확인하는 중…');
    const {data,error}=await sb.rpc('board_request_member',{p_no:no,p_name:ME.member_name||'',p_birth:bd});busy(b,false);
    if(error){say(esc(errText(error)));return}
    const s=data&&data.status;
    if(s==='approved'){toast(data.tier==='STAFF'?'멤버 확인이 끝났어요. 운영진으로 시작해요!':`멤버 확인이 끝났어요. ${data.tier} 회원으로 시작해요!`);await loadMe();route();return}
    if(s==='pending'){await loadMe();route();return}
    say({
      nomatch:'멤버십 번호와 생년월일이 맞지 않아요. 카드의 가운데 4자리와 UNITED에 등록한 생년월일을 다시 확인해 주세요.',
      register_first:'UNITED에서 멤버십 카드를 먼저 등록해 주세요. <a href="https://united.musc.kr/#membership" target="_blank" rel="noopener">UNITED 열기 ↗</a>',
      locked:'잠시 후 다시 시도해 주세요. (여러 번 틀려서 10분 동안 확인을 쉬어요)',
      taken:'이미 다른 계정에서 확인한 멤버십 번호예요. 본인 번호가 맞다면 <a href="/contact">문의</a>로 알려 주세요.',
      test:'테스트 회원 번호로 UNITED 연결이 잘 되는 걸 확인했어요. 테스트 번호로는 등급이 열리지 않아요.'
    }[s]||'잠시 후 다시 시도해 주세요.',s==='test');
  });
  f.no.focus();
}

/* ---------- header: me + notifications ---------- */
async function loadMe(){
  const {data,error}=await sb.from('board_me').select('*').maybeSingle();
  if(error)throw error;
  /* 계정이 지워졌는데 로그인만 남은 경우: 로그아웃하고 다시 로그인하게 */
  if(!data){const {data:{session}}=await sb.auth.getSession();if(session){await sb.auth.signOut({scope:'local'}).catch(()=>{});toast('지워진 계정의 로그인이 남아 있어서 로그아웃했어요. 다시 로그인해 주세요.')}}
  ME=data;drawUser();
}
/* my name, tier and alerts live in the account button at the top of every page (site.js); it only needs to hear about changes */
function drawUser(){dispatchEvent(new CustomEvent('musc:me',{detail:{me:ME}}))}

/* banners for banned / expired members. 영구 정지는 banned_until 이 'infinity' 글자로 와요 */
const banUntil=b=>!b?0:/^infinity$/i.test(b)?Infinity:Date.parse(b);
function banners(){
  if(!ME)return '';const out=[];const bu=banUntil(ME.banned_until);
  if(bu>Date.now())out.push(`<div class="bban"><b>게시판 이용이 정지된 상태예요.</b> ${bu===Infinity||new Date(bu).getFullYear()>9000?'영구 정지예요.':`${esc(full(ME.banned_until))}까지 글과 댓글을 쓸 수 없어요.`}${ME.ban_reason?` 사유: ${esc(ME.ban_reason)}`:''} 읽기는 계속할 수 있어요.</div>`);
  else if(ME.badge==='EXPIRED')out.push(`<div class="bban grey"><b>멤버십 기간이 끝났어요.</b> 지금은 읽기만 할 수 있어요. <a href="/membership">멤버십 다시 가입하기 →</a></div>`);
  return out.join('');
}

/* ---------- router ---------- */
function parseHash(){const h=location.hash.replace(/^#\/?/,'');const [path,qs]=h.split('?');return {parts:path.split('/').filter(Boolean),params:new URLSearchParams(qs||'')}}
addEventListener('hashchange',()=>{
  if(dirty&&!confirm('저장하지 않은 내용이 있어요. 나갈까요?')){history.replaceState(null,'',lastHash);return}
  dirty=false;lastHash=location.hash;route();
});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function route(){
  clearInterval(liveTimer);liveTimer=null;NAV++;dirty=false;lastHash=location.hash;
  if(outLater){outLater=false;ME=null}
  if(!ME)return gateLogin();
  if(!ME.reader)return gateMember();   /* 멤버십 먼저: 없으면 바로 일반 회원, 별명 단계는 멤버만 */
  if(!ME.nickname)return gateNick();
  const {parts,params}=parseHash();
  window.scrollTo({top:0});
  if(parts[0]==='p'&&+parts[1])return viewPost(+parts[1]);
  if(parts[0]==='write')return editor(null,params.get('b'));
  if(parts[0]==='edit'&&+parts[1])return editor(+parts[1]);
  if(parts[0]==='me')return mePage();
  return list(parts[0]==='b'&&parts[1]?parts[1]:'all',params);
}

/* my card: beside the list on wide screens, a slim strip above it on phones */
function meCard(tab){
  const k=bk(ME.badge);
  const tierTxt=ME.badge==='STAFF'?'운영진':ME.tier?`${ME.tier}${ME.badge==='EXPIRED'?' · 만료':''}`:'';
  const until=ME.tier_until?String(ME.tier_until).replaceAll('-','.')+'까지':'';
  return `<div class="bmc${k?' t-'+k:''}">
    <a class="bmc-who" href="#/me" aria-label="내 정보 보기">${av(ME.avatar,ME.nickname)}
      <span class="bmc-t">${nick(ME.nickname,ME.badge)}<small>${esc([tierTxt,until].filter(Boolean).join(' · ')||'멤버')}</small></span></a>
    ${ME.writer?`<a class="btn sm bwrite" href="#/write${BOARDS[tab]?`?b=${tab}`:''}">글쓰기</a>`:`<span class="sub bmc-no">${ME.badge==='EXPIRED'?'읽기만 할 수 있어요':'지금은 글을 쓸 수 없어요'}</span>`}
    <nav class="bmc-l"><a href="#/me">내 정보</a><a href="#/me">내가 쓴 글</a>${ME.unread?`<button type="button" data-noti>알림 ${ME.unread>99?'99+':ME.unread}</button>`:''}</nav>
  </div>`;
}

/* ---------- list ---------- */
async function list(tab,params){
  const my=NAV;
  if(!TABS.some(t=>t[0]===tab))tab='all';
  const q=(params.get('q')||'').replace(/[%_*,()\\]/g,' ').trim(),page=Math.max(1,parseInt(params.get('page'))||1);
  app.innerHTML=`<div class="blay"><aside class="bside" aria-label="내 정보">${meCard(tab)}</aside><div class="bmain"><div class="btop">
      <div class="chips btabs" role="tablist" aria-label="게시판">${TABS.map(([k,l])=>`<button type="button" role="tab" data-t="${k}" aria-pressed="${k===tab}" aria-selected="${k===tab}">${l}</button>`).join('')}</div>
      <div class="bbar"><form class="bsearch" role="search"><input type="search" name="q" value="${esc(q)}" placeholder="제목으로 찾기" aria-label="제목 검색" maxlength="40"><button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></form>
      </div>
    </div>${banners()}<div id="blive"></div>
    <div class="blist" id="blist" aria-busy="true"><div class="bskel"></div><div class="bskel"></div><div class="bskel"></div></div><nav class="pager" id="bpager" aria-label="페이지" hidden></nav></div></div>`;
  const nb=app.querySelector('[data-noti]');nb&&nb.addEventListener('click',e=>{e.stopPropagation();dispatchEvent(new Event('musc:acct-open'))});
  {const tb=app.querySelector('.btabs'),on=tb.querySelector('[aria-pressed=true]');
    const fade=()=>tb.classList.toggle('more',tb.scrollLeft+tb.clientWidth<tb.scrollWidth-4);
    if(on&&on.offsetLeft+on.offsetWidth>tb.clientWidth)tb.scrollLeft=on.offsetLeft-(tb.clientWidth-on.offsetWidth)/2;
    tb.addEventListener('scroll',fade,{passive:true});TABFADE=fade;fade()}
  app.querySelector('.btabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)go(b.dataset.t==='all'?'#/':`#/b/${b.dataset.t}`)});
  app.querySelector('.bsearch').addEventListener('submit',e=>{e.preventDefault();const v=e.target.q.value.trim();go(`#/${tab==='all'?'':`b/${tab}`}${v?`?q=${encodeURIComponent(v)}`:''}`)});

  let qy=sb.from('board_posts').select('id,board,title,secret,pinned,must_read,locked,live,hidden,views,up,comments,best,created_at,image,nickname,badge,mine',{count:'exact'});
  if(BOARDS[tab])qy=qy.eq('board',tab);
  if(tab==='best')qy=qy.eq('best',true);
  if(q)qy=qy.ilike('title',`%${q}%`);
  if(tab!=='best'&&!q)qy=qy.order('pinned',{ascending:false});
  qy=qy.order('id',{ascending:false}).range((page-1)*PER,page*PER-1);
  const [r,live]=await Promise.all([qy,page===1?sb.from('board_posts').select('id,title,comments').eq('live',true).order('id',{ascending:false}).limit(1):Promise.resolve({data:[]})]);
  const L=$('#blist');if(!L||my!==NAV)return;L.removeAttribute('aria-busy');
  if(r.error){L.innerHTML=`<p class="empty">${esc(errText(r.error))}</p>`;return}
  const lv=(live.data||[])[0];
  if(lv)$('#blive').innerHTML=`<a class="blive" href="#/p/${lv.id}"><span class="lv">LIVE</span><b>${esc(lv.title||'라이브 스레드')}</b><span class="sub">댓글 ${lv.comments} · 함께 보기 →</span></a>`;
  const rows=r.data||[];
  L.innerHTML=rows.length?`<div class="bhead" aria-hidden="true"><span>분류</span><span>제목</span><span>글쓴이</span><span>날짜</span><span>조회</span><span>추천</span></div>`+rows.map(row).join('')
    :`<p class="empty bempty">${q?`‘${esc(q)}’에 맞는 글이 없어요.`:tab==='best'?'아직 개념글이 없어요. 추천 10개를 받으면 여기에 모여요.':'아직 글이 없어요. 첫 글을 남겨 주세요.'}</p>`;
  const pages=Math.max(1,Math.ceil((r.count||0)/PER));
  const pg=$('#bpager');
  if(pages>1){const base=`#/${tab==='all'?'':`b/${tab}`}`,href=n=>`${base}?${new URLSearchParams({...(q?{q}:{}),...(n>1?{page:n}:{})})}`;
    const from=Math.max(1,Math.min(page-4,pages-9)),to=Math.min(pages,from+9),nums=[];for(let i=from;i<=to;i++)nums.push(`<button type="button" data-h="${href(i)}"${i===page?' aria-current="page"':''} aria-label="${i}페이지">${i}</button>`);
    pg.innerHTML=`<button type="button" data-h="${href(page-1)}" ${page>1?'':'disabled'} aria-label="이전 페이지">‹</button>${nums.join('')}<button type="button" data-h="${href(page+1)}" ${page<pages?'':'disabled'} aria-label="다음 페이지">›</button>`;
    pg.hidden=false;pg.onclick=e=>{const b=e.target.closest('[data-h]');if(b&&!b.disabled)go(b.dataset.h)}}
  if(!mustShown)mustRead();
}
const row=p=>`<a class="brow${p.pinned?' pin':''}${p.hidden?' hid':''}" href="#/p/${p.id}">
  <span class="bb">${p.live?'<span class="lv sm">LIVE</span>':p.pinned?`<b>${p.board==='notice'?'공지':'고정'}</b>`:esc(BOARDS[p.board]||'')}</span>
  <span class="bt">${p.pinned||p.live?`<span class="mtag">${p.live?'LIVE':p.board==='notice'?'공지':'고정'}</span>`:''}<span class="tt">${p.title===null?`${I.lock}<em>비밀글이에요</em>`:`${esc(p.title)}${p.secret?I.lock:''}`}</span>${p.image?I.photo:''}${p.comments?`<b class="bc">${p.comments}</b>`:''}${p.best?'<i class="bbest">개념</i>':''}${p.hidden?'<i class="bhid">가림</i>':''}</span>
  <span class="bnk">${nick(p.nickname,p.badge)}</span><time class="bd" datetime="${esc(p.created_at)}">${when(p.created_at)}</time><span class="bv"><i>조회</i>${p.views}</span><span class="bu"><i>추천</i>${p.up}</span></a>`;

/* must-read notices pop up once per notice */
async function mustRead(){
  mustShown=true;
  const seen=JSON.parse(localStorage.getItem('musc-board-read')||'[]');
  const {data}=await sb.from('board_posts').select('id,title,body').eq('must_read',true).order('id',{ascending:false}).limit(3);
  const n=(data||[]).find(x=>!seen.includes(x.id));if(!n)return;
  const okd=await ask({title:`필독 · ${n.title||'공지'}`,text:`<span class="bmust">${autolink((n.body||'').slice(0,600))}${(n.body||'').length>600?'…':''}</span>`,ok:'확인했어요',cancel:'전체 보기'});
  localStorage.setItem('musc-board-read',JSON.stringify([...seen,n.id].slice(-50)));
  if(okd===null&&$('#bask').returnValue==='no')go(`#/p/${n.id}`);   /* 「전체 보기」만 글로 가요. Esc는 닫기만 */
}

/* ---------- one post ---------- */
async function viewPost(id){
  clearInterval(liveTimer);liveTimer=null;const my=NAV;
  app.innerHTML='<div class="bskel tall"></div>';
  const [pr,cr]=await Promise.all([sb.from('board_posts').select('*').eq('id',id).maybeSingle(),loadComments(id)]);
  if(my!==NAV)return;
  if(pr.error){app.innerHTML=`<p class="empty">${esc(errText(pr.error))}</p>`;return}
  const p=pr.data;
  if(!p){app.innerHTML=`<div class="bgone"><p>글을 찾을 수 없어요. 지워졌거나 볼 수 없는 글이에요.</p><a class="more" href="#/">목록으로 →</a></div>`;return}
  if(!sessionStorage.getItem('bv'+id)){sessionStorage.setItem('bv'+id,'1');sb.rpc('board_view',{p_id:id}).then(()=>{})}
  const locked=p.title===null;
  const canVote=ME.writer&&!p.mine;
  app.innerHTML=`${banners()}<article class="bpost">
    <a class="bback" href="#/${BOARDS[p.board]?`b/${p.board}`:''}">← ${esc(BOARDS[p.board]||'목록')}</a>
    <div class="bflags"><span class="bb2">${esc(BOARDS[p.board]||'')}</span>${p.live?'<span class="lv">LIVE</span>':''}${p.pinned?'<span class="fl">고정</span>':''}${p.must_read?'<span class="fl red">필독</span>':''}${p.best?'<span class="fl best">개념글</span>':''}${p.secret?`<span class="fl">${I.lock}비밀글</span>`:''}${p.locked?'<span class="fl">댓글 잠금</span>':''}</div>
    <h2>${locked?'비밀글이에요':esc(p.title)}</h2>
    <div class="bmeta">${av(p.avatar,p.nickname,'sm')}${nick(p.nickname,p.badge)}<span>${esc(full(p.created_at))}${p.edited_at?' · 수정됨':''}</span><span>조회 ${p.views}</span></div>
    ${p.hidden?`<div class="bban grey"><b>가려진 글이에요.</b> ${esc(p.hidden_reason||'')} 글쓴이와 운영진에게만 보여요.</div>`:''}
    ${locked?'<p class="bbody sub">글쓴이와 운영진만 볼 수 있는 글이에요.</p>':`<div class="bbody">${autolink(p.body)}</div>${p.image&&p.image.startsWith(IMG_PREFIX)?`<a class="bimg" href="${esc(p.image)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="첨부 사진" loading="lazy"></a>`:''}`}
    ${locked?'':`<div class="bacts">
      <button class="bvote${p.voted?' on':''}" type="button" id="bvote" ${canVote?'':'disabled'} aria-pressed="${!!p.voted}" title="${p.mine?'내 글은 추천할 수 없어요':!ME.writer?'지금은 추천할 수 없어요':'추천'}">${I.heart}<span>추천</span><b>${p.up}</b></button>
      <span class="sp"></span>
      ${p.mine?`<a class="btn sec2 sm" href="#/edit/${p.id}">수정</a><button class="btn sec2 sm" type="button" data-a="del">삭제</button>`:'<button class="btn sec2 sm" type="button" data-a="report">신고</button>'}
      ${ME.staff?'<button class="btn sec2 sm staffb" type="button" data-a="staff" aria-expanded="false">운영</button>':''}
    </div>
    ${ME.staff?`<div class="bstaff" id="bstaff" hidden>
      <button type="button" data-m="${p.pinned?'unpin':'pin'}">${p.pinned?'고정 풀기':'맨 위에 고정'}</button>
      <button type="button" data-m="${p.must_read?'unmust':'must'}">${p.must_read?'필독 풀기':'필독 공지로'}</button>
      <button type="button" data-m="${p.locked?'unlock':'lock'}">${p.locked?'댓글 잠금 풀기':'댓글 잠그기'}</button>
      <button type="button" data-m="${p.live?'unlive':'live'}">${p.live?'라이브 끄기':'라이브 스레드로'}</button>
      <button type="button" data-m="${p.hidden?'unhide':'hide'}">${p.hidden?'가림 풀기':'가리기'}</button>
      <button type="button" data-m="move">게시판 옮기기</button>
      <button type="button" data-m="remove" class="red">사유와 함께 삭제</button>
      ${p.author&&!p.mine?'<span class="sep"></span><button type="button" data-s="warn">글쓴이 경고</button><button type="button" data-s="ban" class="red">글쓴이 정지</button>':''}
    </div>`:''}`}
  </article>
  <section class="bcmts" id="bcmts" ${locked?'hidden':''}>
    <h3>댓글 <span id="ccount">${p.comments}</span></h3>
    <div class="clist" id="clist"></div>
    ${commentBox(p)}
  </section>`;
  drawComments(p,cr);
  const acts=app.querySelector('.bacts');
  acts&&acts.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='bvote'){busy(b,true,'…');const {data,error}=await sb.rpc('board_vote',{p_id:id});b.disabled=false;
      if(error){b.innerHTML=`${I.heart}<span>추천</span><b>${p.up}</b>`;fail(error);return}
      const v=(Array.isArray(data)?data[0]:data)||{};p.up=v.up;p.voted=v.voted;b.classList.toggle('on',!!v.voted);b.setAttribute('aria-pressed',!!v.voted);b.innerHTML=`${I.heart}<span>추천</span><b>${v.up}</b>`;
      if(v.voted&&v.up===10)toast('추천 10개! 개념글이 되었어요.');return}
    if(b.dataset.a==='del'){if(!await ask({title:'이 글을 지울까요?',text:'댓글도 함께 보이지 않게 되고 되돌릴 수 없어요.',ok:'지우기',danger:true}))return;
      const {error}=await sb.rpc('board_remove_post',{p_id:id});if(error){fail(error);return}
      if(p.image&&p.image.startsWith(IMG_PREFIX+ME.id+'/'))sb.storage.from('board').remove([p.image.slice(IMG_PREFIX.length)]);
      toast('지웠어요.');go(`#/b/${p.board}`);return}
    if(b.dataset.a==='report'){report('post',id);return}
    if(b.dataset.a==='staff'){const s=$('#bstaff');s.hidden=!s.hidden;b.setAttribute('aria-expanded',!s.hidden);return}
  });
  const st=$('#bstaff');
  st&&st.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.s){sanction(p.author,p.nickname,b.dataset.s);return}
    const m=b.dataset.m;let arg=null;
    if(m==='remove'){const r=await ask({title:'사유와 함께 삭제',text:'글쓴이에게 사유가 알림으로 가요.',input:'예) 광고 · 도배',ok:'삭제',danger:true});if(r===null)return;if(!r){toast('사유를 적어 주세요.',1);return}
      const {error}=await sb.rpc('board_remove_post',{p_id:id,p_reason:r});if(error){fail(error);return}toast('지웠어요.');go(`#/b/${p.board}`);return}
    if(m==='hide'){arg=await ask({title:'이 글을 가릴까요?',text:'글쓴이와 운영진에게만 보이게 돼요. 사유는 글쓴이에게 알림으로 가요.',input:'가리는 사유',ok:'가리기'});if(arg===null)return}
    if(m==='move'){const r=await ask({title:'어느 게시판으로 옮길까요?',choices:Object.entries(BOARDS).filter(([k])=>k!==p.board),ok:'옮기기'});if(!r)return;arg=r.choice}
    busy(b,true);const {error}=await sb.rpc('board_mod_post',{p_id:id,p_action:m,p_arg:arg});busy(b,false);
    if(error){fail(error);return}toast('반영했어요.');viewPost(id);
  });
  bindComments(p);
  /* 라이브 스레드: 10초마다 새 댓글만 받아 붙이고, 1분마다 한 번 전체를 다시 받아 가림 · 삭제를 반영 */
  let tick=0;
  if(p.live)liveTimer=setInterval(async()=>{if(document.hidden||my!==NAV)return;
    const L=$('#clist');if(!L)return;const prev=L._data||[];
    if(++tick%6===0){const c=await loadComments(id);if(!c.error&&my===NAV)drawComments(p,c);return}
    const last=prev.reduce((m,c)=>Math.max(m,c.id),0);
    const r=await sb.from('board_comments').select('*').eq('post_id',id).gt('id',last).order('id');
    if(!r.error&&r.data&&r.data.length&&my===NAV)drawComments(p,{data:prev.concat(r.data)})},10000);
}
const loadComments=id=>sb.from('board_comments').select('*').eq('post_id',id).order('id');
function commentBox(p){
  const why=!ME.writer?(banUntil(ME.banned_until)>Date.now()?'이용 정지 중이라 댓글을 쓸 수 없어요.':ME.badge==='EXPIRED'?'멤버십 기간이 끝나 댓글을 쓸 수 없어요.':'지금은 댓글을 쓸 수 없어요.'):p.locked&&!ME.staff?'댓글이 잠긴 글이에요.':'';
  if(why)return `<p class="cnone">${why}</p>`;
  return `<form class="cbox" id="cbox" data-parent=""><div class="cre" id="cre" hidden></div><textarea name="b" maxlength="1000" rows="3" placeholder="따뜻한 응원과 의견을 남겨 주세요." required></textarea><div class="row2"><small class="sub" id="ccn">0 / 1000</small><button class="btn sm" type="submit">등록</button></div></form>`;
}
/* 댓글 추천: 하트 + 숫자. 내 댓글 · 가려진 댓글은 누를 수 없어요 */
const cvote=c=>{const can=ME.writer&&!c.mine&&!c.hidden&&c.body!==null,n=c.up||0;return `<button type="button" class="cv${c.voted?' on':''}" data-c="vote" ${can?'':'disabled'} aria-pressed="${!!c.voted}" title="${c.mine?'내 댓글은 추천할 수 없어요':'추천'}">${I.heart}<b>${n||''}</b><span class="sr">추천</span></button>`};
function drawComments(p,res){
  const L=$('#clist');if(!L)return;
  if(res.error){L.innerHTML=`<p class="sub">${esc(errText(res.error))}</p>`;return}
  const all=res.data||[],top=all.filter(c=>!c.parent_id),byParent=new Map();
  for(const c of all)if(c.parent_id){if(!byParent.has(c.parent_id))byParent.set(c.parent_id,[]);byParent.get(c.parent_id).push(c)}
  const kids=pid=>byParent.get(pid)||[];
  const one=(c,re)=>`<div class="cm${re?' re':''}${c.hidden?' chid':''}" data-id="${c.id}">
    <div class="cmh">${c.deleted?'<span class="nk gone">삭제됨</span>':av(c.avatar,c.nickname,'xs')+nick(c.nickname,c.badge)}${!c.deleted&&c.nickname===p.nickname&&p.nickname?'<i class="op">글쓴이</i>':''}<time>${esc(when(c.created_at))}</time></div>
    <p>${c.deleted?'<em>삭제된 댓글이에요</em>':c.body===null?'<em>가려진 댓글이에요</em>':autolink(c.body)}</p>
    ${c.hidden&&c.body!==null?'<small class="sub">가려진 댓글이에요. 글쓴이와 운영진에게만 보여요.</small>':''}
    ${c.deleted?'':`<div class="cma">${cvote(c)}${ME.writer&&(!p.locked||ME.staff)?'<button type="button" data-c="reply">답글</button>':''}${c.mine?'<button type="button" data-c="del">삭제</button>':'<button type="button" data-c="report">신고</button>'}${ME.staff&&!c.mine?`<button type="button" data-c="${c.hidden?'unhide':'hide'}">${c.hidden?'가림 풀기':'가리기'}</button><button type="button" data-c="sdel">삭제</button>${c.author?'<button type="button" data-c="ban">정지</button>':''}`:''}</div>`}
  </div>`;
  L.innerHTML=top.map(c=>one(c,false)+kids(c.id).map(k=>one(k,true)).join('')).join('')||'<p class="sub cempty">첫 댓글을 남겨 주세요.</p>';
  const n=all.filter(c=>!c.deleted).length;const cc=$('#ccount');if(cc)cc.textContent=n;
  L._data=all;
}
function bindComments(p){
  const L=$('#clist'),box=$('#cbox');
  if(box){
    const ta=box.b;ta.addEventListener('input',()=>{$('#ccn').textContent=`${ta.value.length} / 1000`});
    box.addEventListener('submit',async e=>{e.preventDefault();const body=ta.value.trim();if(!body){ta.focus();return}
      const b=box.querySelector('[type=submit]');busy(b,true,'등록 중…');
      const args={p_post:p.id,p_body:body};if(box.dataset.parent)args.p_parent=+box.dataset.parent;
      const {error}=await sb.rpc('board_comment',args);busy(b,false);
      if(error){fail(error);return}
      ta.value='';$('#ccn').textContent='0 / 1000';box.dataset.parent='';$('#cre').hidden=true;
      const c=await loadComments(p.id);drawComments(p,c);
      const last=[...L.querySelectorAll('.cm')].pop();last&&last.scrollIntoView({block:'nearest',behavior:'smooth'});
    });
  }
  L.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;const cid=+b.closest('.cm').dataset.id,c=(L._data||[]).find(x=>x.id===cid);if(!c)return;
    const act=b.dataset.c;
    if(act==='reply'&&box){box.dataset.parent=cid;const r=$('#cre');r.hidden=false;r.innerHTML=`<span>${esc(c.nickname)}님에게 답글</span><button type="button" aria-label="답글 취소">×</button>`;r.querySelector('button').onclick=()=>{box.dataset.parent='';r.hidden=true};box.b.focus();box.scrollIntoView({block:'center',behavior:'smooth'});return}
    if(act==='vote'){b.disabled=true;const {data,error}=await sb.rpc('board_comment_vote',{p_id:cid});b.disabled=false;
      if(error){fail(error);return}
      const v=(Array.isArray(data)?data[0]:data)||{};c.up=v.up;c.voted=v.voted;b.classList.toggle('on',!!v.voted);b.setAttribute('aria-pressed',!!v.voted);b.querySelector('b').textContent=v.up||'';return}
    if(act==='report'){report('comment',cid);return}
    if(act==='ban'){sanction(c.author,c.nickname,'ban');return}
    let error;
    if(act==='del'){if(!await ask({title:'댓글을 지울까요?',ok:'지우기',danger:true}))return;({error}=await sb.rpc('board_remove_comment',{p_id:cid}))}
    else if(act==='sdel'){const r=await ask({title:'사유와 함께 댓글 삭제',text:'댓글 쓴 사람에게 사유가 알림으로 가요.',input:'삭제 사유',ok:'삭제',danger:true});if(r===null)return;if(!r){toast('사유를 적어 주세요.',1);return}({error}=await sb.rpc('board_remove_comment',{p_id:cid,p_reason:r}))}
    else if(act==='hide'||act==='unhide'){({error}=await sb.rpc('board_mod_comment',{p_id:cid,p_action:act}))}
    if(error){fail(error);return}
    drawComments(p,await loadComments(p.id));
  });
}
async function report(kind,target){
  const r=await ask({title:kind==='post'?'이 글을 신고할까요?':'이 댓글을 신고할까요?',text:'운영진이 확인해요. 서로 다른 회원 3명이 신고하면 잠시 가려져요.',
    choices:[['욕설·비하','욕설 · 비하'],['광고·도배','광고 · 도배'],['개인정보 노출','개인정보 노출'],['기타','기타']],input:'자세한 내용 (선택)',ok:'신고하기',danger:true});
  if(!r)return;
  const {error}=await sb.rpc('board_report',{p_kind:kind,p_target:target,p_reason:[r.choice,r.text].filter(Boolean).join(' · ')});
  if(error){fail(error);return}toast('신고를 받았어요. 운영진이 확인할게요.');
}
async function sanction(user,name,kind){
  if(!user){toast('회원 정보를 찾지 못했어요.',1);return}
  let days=null;
  if(kind==='ban'){const r=await ask({title:`${name||'회원'}님 이용 정지`,choices:[['1','1일'],['7','7일'],['30','30일'],['0','영구']],input:'정지 사유 (회원에게 알림으로 가요)',ok:'정지',danger:true});
    if(!r)return;if(!r.text){toast('사유를 적어 주세요.',1);return}days=+r.choice;
    const {error}=await sb.rpc('board_sanction',{p_user:user,p_kind:'ban',p_days:days,p_reason:r.text});if(error){fail(error);return}toast('정지했어요.');return}
  const reason=await ask({title:`${name||'회원'}님에게 경고`,text:'경고는 회원에게 알림으로 가고 기록이 남아요.',input:'경고 사유',ok:'경고 보내기',danger:true});
  if(reason===null)return;if(!reason){toast('사유를 적어 주세요.',1);return}
  const {error}=await sb.rpc('board_sanction',{p_user:user,p_kind:'warn',p_days:null,p_reason:reason});if(error){fail(error);return}toast('경고를 보냈어요.');
}

/* ---------- write / edit ---------- */
const decode=async file=>{
  try{return await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(er){return new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};i.src=u})}
};
async function shrink(file){
  const src=await decode(file);
  const s=Math.min(1,MAX_SIDE/Math.max(src.width,src.height)),w=Math.round(src.width*s),h=Math.round(src.height*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);src.close&&src.close();
  let b=await new Promise(r=>c.toBlob(r,'image/webp',.85));
  if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
  if(!b)throw new Error('encode');
  if(b.size>3*1024*1024)b=await new Promise(r=>c.toBlob(r,'image/jpeg',.7));
  return b;
}
async function editor(id,board){
  const my=NAV;
  if(!ME.writer){app.innerHTML=`${banners()}<div class="bgone"><p>지금은 글을 쓸 수 없어요.</p><a class="more" href="#/">목록으로 →</a></div>`;return}
  let p=null;
  if(id){const {data,error}=await sb.from('board_posts').select('*').eq('id',id).maybeSingle();if(my!==NAV)return;
    if(error||!data||!data.mine){app.innerHTML=`<div class="bgone"><p>내가 쓴 글만 고칠 수 있어요.</p><a class="more" href="#/">목록으로 →</a></div>`;return}p=data}
  const choices=Object.entries(BOARDS).filter(([k])=>k!=='notice'||ME.staff);
  if(!p&&!choices.some(([k])=>k===board))board='free';
  let photo=p&&p.image?{url:p.image}:null;
  app.innerHTML=`<form class="cform bed" id="bed" novalidate>
    <div class="bed-h"><a class="bback" href="${p?`#/p/${p.id}`:'#/'}">← ${p?'글로 돌아가기':'목록'}</a><h2>${p?'글 고치기':'새 글 쓰기'}</h2><p class="bwho">${av(ME.avatar,ME.nickname,'sm')}${nick(ME.nickname,ME.badge)}<span class="sub">이름으로 올라가요</span></p></div>
    <label>게시판<select name="bd" ${p?'disabled':''}>${choices.map(([k,l])=>`<option value="${k}" ${(p?p.board:board)===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <label><span class="row2">제목<small id="etc">0 / 60</small></span><input name="t" maxlength="60" required autocomplete="off" value="${esc(p?p.title:'')}"></label>
    <label><span class="row2">내용<small id="ebc">0 / 10000</small></span><textarea name="b" maxlength="10000" required placeholder="휴대폰 번호는 자동으로 가려져요. 서로 존중하는 글을 부탁드려요.">${esc(p?p.body:'')}</textarea></label>
    <div class="bph1"><p class="lb2">사진 <small>한 장까지 · 사진 속 위치 정보는 지우고 올려요</small></p><div id="ephoto"></div></div>
    <label class="agree"><input type="checkbox" name="s" ${p&&p.secret?'checked':''}>비밀글 · 나와 운영진만 볼 수 있어요</label>
    <p class="cmsg err" id="em" hidden role="alert"></p>
    <div class="row2"><span class="sub" id="est"></span><div class="acts"><a class="btn sec2" href="${p?`#/p/${p.id}`:'#/'}">취소</a><button class="btn" type="submit">${p?'저장':'올리기'}</button></div></div>
  </form>`;
  const f=$('#bed'),m=$('#em');
  const cnt=()=>{$('#etc').textContent=`${f.t.value.length} / 60`;$('#ebc').textContent=`${f.b.value.length} / 10000`};cnt();
  f.addEventListener('input',()=>{dirty=true;cnt();m.hidden=true});
  const drawPhoto=()=>{const el=$('#ephoto');
    el.innerHTML=photo?`<figure class="eph"><img src="${esc(photo.src||photo.url)}" alt="첨부할 사진"><div><label class="btn sec2 sm">바꾸기<input type="file" accept="image/*" hidden></label><button class="btn sec2 sm" type="button" data-x>빼기</button></div></figure>`
      :`<label class="eadd"><input type="file" accept="image/*" hidden><span>＋ 사진 고르기</span></label>`;
    el.querySelector('input').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;
      if(!/^image\//.test(file.type)&&!/\.(heic|heif)$/i.test(file.name)){toast('사진 파일만 올릴 수 있어요.',1);return}
      if(file.size>30*1024*1024){toast('사진이 너무 커요 (30MB까지).',1);return}
      if(photo&&photo.src)URL.revokeObjectURL(photo.src);photo={file,src:URL.createObjectURL(file)};dirty=true;drawPhoto()});
    const x=el.querySelector('[data-x]');x&&x.addEventListener('click',()=>{if(photo&&photo.src)URL.revokeObjectURL(photo.src);photo=null;dirty=true;drawPhoto()})};
  drawPhoto();
  f.addEventListener('submit',async e=>{e.preventDefault();
    const title=f.t.value.trim(),body=f.b.value.trim();
    if(!title){m.textContent='제목을 적어 주세요.';m.hidden=false;f.t.focus();return}
    if(!body){m.textContent='내용을 적어 주세요.';m.hidden=false;f.b.focus();return}
    const b=f.querySelector('[type=submit]');busy(b,true,'올리는 중…');
    let url=photo?photo.url||null:null,uploaded=null;
    try{
      if(photo&&photo.file){$('#est').textContent='사진 줄이는 중…';
        let blob;try{blob=await shrink(photo.file)}catch(er){throw new Error('이 사진은 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.')}
        const ext=blob.type==='image/webp'?'webp':'jpg';uploaded=`${ME.id}/${Date.now().toString(36)}.${ext}`;
        $('#est').textContent='사진 올리는 중…';
        const up=await sb.storage.from('board').upload(uploaded,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
        if(up.error){uploaded=null;throw up.error}
        url=sb.storage.from('board').getPublicUrl(uploaded).data.publicUrl;
      }
      $('#est').textContent='저장하는 중…';
      const args={p_title:title,p_body:body,p_image:url,p_secret:f.s.checked};
      const r=p?await sb.rpc('board_edit',{p_id:p.id,...args}):await sb.rpc('board_write',{p_board:f.bd.value,...args});
      if(r.error)throw r.error;
      if(p&&p.image&&p.image!==url&&p.image.startsWith(IMG_PREFIX+ME.id+'/'))sb.storage.from('board').remove([p.image.slice(IMG_PREFIX.length)]);
      if(photo&&photo.src)URL.revokeObjectURL(photo.src);
      dirty=false;toast(p?'고쳤어요.':'글을 올렸어요.');go(`#/p/${p?p.id:r.data}`);
    }catch(er){
      if(uploaded)sb.storage.from('board').remove([uploaded]);
      m.textContent=errText(er);m.hidden=false;
    }finally{busy(b,false);const s=$('#est');if(s)s.textContent=''}
  });
  f.t.focus();
}

/* ---------- me ---------- */
async function mePage(){
  const my=NAV;
  const tier=ME.badge==='STAFF'?'운영진':ME.tier?`${ME.tier}${ME.badge==='EXPIRED'?' (만료)':''}`:'-';
  const banned=banUntil(ME.banned_until)>Date.now(),avx=ME.avatar?'<button class="btn sec2 sm" type="button" id="avx">사진 지우기</button>':'';
  app.innerHTML=`${banners()}<div class="bme-g">
    <section class="card bmecard">
      <a class="bback" href="#/">← 게시판</a>
      <div class="bphoto">${av(ME.avatar,ME.nickname,'xl')}<div>
        <div class="bmen">${nick(ME.nickname,ME.badge)}</div>
        ${ME.writer?`<div class="row2"><label class="btn sec2 sm" for="avf">${ME.avatar?'사진 바꾸기':'사진 올리기'}</label><input type="file" id="avf" accept="image/jpeg,image/png,image/webp,image/heic" hidden>${avx}</div>
        <p class="sub" id="avm">정사각형으로 맞춰 올려요 · 하루 3번까지${ME.avatar_today?` (오늘 ${ME.avatar_today}번 바꿈)`:''}</p>`:`${ME.avatar?`<div class="row2">${avx}</div>`:''}<p class="sub">${banned?'이용 정지 중에는 프로필 사진을 올릴 수 없어요.':'멤버십이 유효한 회원은 프로필 사진을 올릴 수 있어요.'}</p>`}
      </div></div>
      <dl class="bdl">${ME.member_name?`<dt>이름</dt><dd>${esc(ME.member_name)}</dd>`:''}<dt>등급</dt><dd>${esc(tier)}</dd><dt>유효 기간</dt><dd>${ME.tier_until?esc(String(ME.tier_until).replaceAll('-','.'))+'까지':'-'}</dd><dt>멤버십 번호</dt><dd>${esc(ME.member_no||'-')}</dd>${ME.warnings?`<dt>경고</dt><dd>${ME.warnings}회</dd>`:''}</dl>
      <form class="cform bform" id="nf2" novalidate>
        <label><span class="row2">별명 바꾸기<small id="nc2">${ME.nickname.length} / 8</small></span><input name="n" maxlength="8" value="${esc(ME.nickname)}" autocomplete="off"></label>
        <p class="sub" id="nq">4~8자 · 한글, 영문, 숫자</p>
        <p class="cmsg err" id="nm2" hidden role="alert"></p>
        <div class="row2"><button class="btn sm" type="submit">별명 저장</button><button class="btn sec2 sm" type="button" id="lo">로그아웃</button></div>
      </form>
      <p class="sub bout">탈퇴는 회원 앱 <a href="https://united.musc.kr" target="_blank" rel="noopener">UNITED</a> › 내 정보에서 할 수 있어요.</p>
    </section>
    <section class="bmine"><h3>내가 쓴 글</h3><div class="blist" id="mylist"><div class="bskel"></div></div></section>
  </div>`;
  $('#lo').addEventListener('click',logout);
  bindAvatar();
  const f=$('#nf2');
  f.n.addEventListener('input',()=>{$('#nc2').textContent=`${f.n.value.length} / 8`;$('#nm2').hidden=true});
  nickLive(f.n,$('#nm2'),ME.nickname);
  /* 30일에 2번: 남은 횟수는 서버가 세요. 못 받아 오면 횟수 안내만 빠지고, 저장할 때 서버가 알려 줘요 */
  let left=null;
  sb.rpc('board_nick_quota').then(({data:k})=>{if(!k||k.left==null||!f.isConnected)return;left=k.left;
    $('#nq').textContent=left?`4~8자 · 한글, 영문, 숫자 · 30일에 2번까지 바꿀 수 있어요 (${left}번 남음)`:`별명은 30일에 2번까지 바꿀 수 있어요. ${day(k.next)}부터 다시 바꿀 수 있어요.`;
    if(!left)f.n.disabled=f.querySelector('[type=submit]').disabled=true});
  f.addEventListener('submit',async e=>{e.preventDefault();const n=f.n.value.trim();if(n===ME.nickname)return;
    if(!await ask({title:`‘${n}’(으)로 바꿀까요?`,text:left===2?'이번에 바꾸면 30일 안에 1번 더 바꿀 수 있어요.':left===1?'바꾸면 2번을 모두 써서, 당분간 다시 바꿀 수 없어요.':'별명은 30일에 2번까지 바꿀 수 있어요.',ok:'바꾸기'}))return;
    const b=f.querySelector('[type=submit]');busy(b,true);const {error}=await sb.rpc('board_set_nickname',{p_nick:n});busy(b,false);
    if(error){$('#nm2').className='cmsg err';$('#nm2').textContent=errText(error);$('#nm2').hidden=false;return}
    await loadMe();toast('별명을 바꿨어요.');mePage()});
  const {data,error}=await sb.from('board_posts').select('id,board,title,secret,pinned,must_read,locked,live,hidden,views,up,comments,best,created_at,image,nickname,badge,mine').eq('mine',true).order('id',{ascending:false}).limit(30);
  const ml=$('#mylist');if(!ml||my!==NAV)return;
  ml.innerHTML=error?`<p class="empty">${esc(errText(error))}</p>`:(data||[]).map(row).join('')||'<p class="empty bempty">아직 쓴 글이 없어요.</p>';
}

/* profile photo: one 256px square per member (about 20KB), up to 3 changes a day; older files are cleared */
async function avatarBlob(file){
  const src=await decode(file),s=Math.min(src.width,src.height),c=document.createElement('canvas');c.width=c.height=256;
  const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,(src.width-s)/2,(src.height-s)/2,s,s,0,0,256,256);
  let b=await new Promise(r=>c.toBlob(r,'image/webp',.86));
  if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
  if(!b)throw new Error('encode');return b;
}
async function clearOldAvatars(keep){
  const {data}=await sb.storage.from('avatar').list(ME.id,{limit:20});
  const old=(data||[]).map(o=>`${ME.id}/${o.name}`).filter(n=>n!==keep);
  if(old.length)await sb.storage.from('avatar').remove(old);
}
function bindAvatar(){
  const inp=$('#avf'),x=$('#avx'),m=$('#avm');if(!inp&&!x)return;
  const say=(t,bad)=>{m.textContent=t;m.classList.toggle('err',!!bad)};
  const done=async t=>{await loadMe();toast(t);mePage()};
  inp&&inp.addEventListener('change',async()=>{
    const file=inp.files[0];inp.value='';if(!file)return;
    if(file.size>25*1024*1024){say('25MB보다 작은 사진을 골라 주세요.',1);return}
    if((ME.avatar_today||0)>=3){say('사진은 하루에 3번까지 바꿀 수 있어요. 내일 다시 시도해 주세요.',1);return}
    say('사진 올리는 중…');let name=null;inp.disabled=true;
    try{
      let b;try{b=await avatarBlob(file)}catch(er){throw new Error('이 사진은 열 수 없어요. JPG나 PNG로 골라 주세요.')}
      name=`${ME.id}/${Date.now()}.${b.type==='image/webp'?'webp':'jpg'}`;
      const up=await sb.storage.from('avatar').upload(name,b,{contentType:b.type,cacheControl:'31536000',upsert:false});
      if(up.error){name=null;throw up.error}
      const {error}=await sb.rpc('board_set_avatar',{p_name:name});if(error)throw error;
      await clearOldAvatars(name).catch(()=>{});
      await done('프로필 사진을 바꿨어요.');
    }catch(er){if(name)sb.storage.from('avatar').remove([name]);say(errText(er),1)}
    finally{inp.disabled=false}
  });
  x&&x.addEventListener('click',async()=>{
    if(!await ask({title:'프로필 사진을 지울까요?',text:'별명 첫 글자로 돌아가요.',ok:'지우기',danger:true}))return;
    const {error}=await sb.rpc('board_set_avatar',{p_name:null});if(error){fail(error);return}
    await clearOldAvatars(null).catch(()=>{});await done('사진을 지웠어요.');
  });
}

/* ---------- start ---------- */
async function boot(){
  app.innerHTML='<div class="bskel tall"></div>';
  try{
    const {data:{session}}=await sb.auth.getSession();
    if(!session){gateLogin();return}
    const h=await sb.rpc('board_hello');if(h.error)throw h.error;
    await loadMe();
    if(!ME){gateLogin();return}
    let back=null;try{back=sessionStorage.getItem('musc_back');sessionStorage.removeItem('musc_back')}catch(e){}
    if(back&&ME.reader&&location.hash!==back){location.hash=back;return}   /* hashchange 가 그 글을 열어요 */
    route();
  }catch(er){console.error(er);
    /* 지워진 계정: 이 브라우저의 로그인도 지우고 처음 화면으로 */
    if(er&&(er.code==='42501'||/지워진 계정/.test(er.message||''))){ME=null;await sb.auth.signOut({scope:'local'}).catch(()=>{});toast(errText(er),1);gateLogin();return}
    app.innerHTML=`<div class="bgone"><p>${esc(errText(er))}</p><div class="row2"><button class="btn sm" type="button" onclick="location.reload()">새로고침</button><button class="btn sec2 sm" type="button" id="lo">로그아웃</button></div></div>`;
    $('#lo').addEventListener('click',logout)}
}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN')outLater=false;
  if(ev==='SIGNED_OUT'&&ME){
    if(dirty){outLater=true;toast('로그인이 끝났어요. 쓰던 글은 그대로 있어요. 다시 로그인한 뒤 올려 주세요.',1);return}   /* 쓰던 글은 지우지 않아요 */
    ME=null;gateLogin()}});
boot();
})();
