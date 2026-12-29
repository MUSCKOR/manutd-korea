/* musc.kr admin: Google login → news, events, interviews, partners, inquiries, VOC, members, log, links.
   Two roles: 'admin' sees everything; 'editor' sees only news, events, interviews and partners (the database refuses the rest).
   Who counts as an admin is decided by the database (is_admin(): Google login + an email in the admins table),
   so this page only shows or hides screens; every write is checked again on the server. */
(()=>{
if(top!==self){try{top.location.replace(location.href)}catch(er){}document.documentElement.textContent='';return}  /* never run inside someone else's frame */
const SUPA_URL='https://eaauksaeshuuvdocxgpq.supabase.co';
const SUPA_KEY='sb_publishable_w5uA06IK2FC5WTh02mLCEw_crOIQSFr';
const sb=supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const CATS=['공지','단체관람','콘텐츠','인터뷰'];
const TOPICS=['단체관람','멤버십','굿즈','운영','기타'];
const MAX_PHOTOS=10,MAX_SIDE=1600;
/* one inner array = one row of cards */
const LINKS=[
  [['CARRINGTON','운영 도구 (Apps Script)','/carrington','musc.kr 계정으로 로그인한 브라우저에서만 열려요. gmail 계정으로는 열리지 않아요.'],
   ['UNITED 운영','단관 · 회원 · 문자 운영 (Apps Script)','/united-ops','musc.kr 계정으로 로그인한 브라우저에서만 열려요. 운영 권한에 등록된 계정만 들어가요.'],
   ['UNITED','회원 앱','https://united.musc.kr','신청 · 티켓 · 멤버십 카드']],
  [['× 첼시','첼시와 함께 여는 행사','https://www.chelseafc.co.kr/shed/xmusc','contact@musc.kr 계정으로만 열려요. 합동 행사 명단 · 좌석 · 팀을 함께 봐요.'],
   ['인스타그램','@manutd.kor','https://www.instagram.com/manutd.kor/','새 게시물은 매일 자동으로 소식에 들어와요'],
   ['VOC 구글 폼','예비 의견 양식','https://forms.gle/Pq76ZCbuCasZ5rjf7','사이트 저장이 안 될 때만 쓰여요']],
  [['GitHub Actions','홈페이지 자동 업데이트','https://github.com/MUSCKOR/manutd-korea/actions','초록 체크면 정상이에요'],
   ['Supabase','소식 · 문의 · VOC 데이터베이스','https://supabase.com/dashboard/project/eaauksaeshuuvdocxgpq','표를 직접 볼 때만 써요']]
];
const pic=x=>{x=String(x||'');return /^https:\/\//.test(x)?x:'/'+x.replace(/^\//,'')};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
const fdate=s=>String(s||'').replaceAll('-','.');
const ftime=s=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'2-digit',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(s)))o[p.type]=p.value;return `${o.year}.${o.month}.${o.day} ${o.hour}:${o.minute}`};
/* undo: shows 「되돌리기」 for 8 seconds; done: clean-up that must wait until undo is no longer possible */
let tt,pend=null;const settle=()=>{const p=pend;pend=null;if(p)p()};
const toast=(msg,bad,undo,done)=>{settle();const t=$('#toast');t.textContent=msg;t.className='toast'+(bad?' bad':'');t.hidden=false;pend=done||null;
  if(undo){const b=document.createElement('button');b.type='button';b.textContent='되돌리기';b.addEventListener('click',async()=>{pend=null;clearTimeout(tt);b.disabled=true;await undo()});t.append(b)}
  ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(t);  /* a message under an open dialog can't be seen */
  clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true;settle()},undo?8000:bad?Math.max(5000,msg.length*110):2600)};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{const t=$('#toast');if(d.contains(t))document.body.append(t)});
/* opened from a 「고치기」 button on the site: go back to that page when finished */
const backTo=()=>{let b='';try{b=sessionStorage.getItem('musc-back')||''}catch(er){}return /^\/(?!\/)/.test(b)?b:''};
const clearBack=()=>{try{sessionStorage.removeItem('musc-back')}catch(er){}};
const goBack=()=>{const b=backTo();if(!b)return false;clearBack();settle();location.href=b;return true};
/* why a call failed, in plain words: login ended · not admin anymore · offline · or the server's own message */
const why=er=>{const m=String((er&&(er.message||er.error_description||er.msg))||er||'');
  if(/JWT|expired|invalid.*token|refresh token|401|not authenticated/i.test(m))return '로그인이 끝났어요. 오른쪽 위 "로그아웃"을 누르고 구글 계정으로 다시 로그인해 주세요.';
  if(/관리자만|permission denied|42501|403/i.test(m))return '지금 로그인한 계정에는 고칠 권한이 없어요. 다른 창에서 카카오 등 다른 계정으로 로그인했다면, 오른쪽 위 "로그아웃"을 누르고 운영진 구글 계정으로 다시 로그인해 주세요.';
  if(/Failed to fetch|NetworkError|Load failed|network/i.test(m))return '인터넷 연결을 확인하고 다시 시도해 주세요.';
  return m?`오류 내용: ${m.slice(0,160)}`:'잠시 후 다시 시도해 주세요.'};
const fail=(msg,er)=>{console.error(er);toast(`${msg} ${why(er)}`,1)};
const whyH=er=>esc(why(er));
const log=(action,target,detail)=>sb.from('admin_log').insert({action,target:target||null,detail:detail||null}).then(({error})=>error&&console.warn(error));
let NEWS=[],VOC=[],INQ=[],LOG=[],me=null,role=null;
const EDIT_TABS=['home','news','events','interviews','partners','preview'],ADMIN_TABS=['inq','voc','apps','season','members','board','editors','log','links'];
const tabsOf=()=>role==='admin'?[...EDIT_TABS,...ADMIN_TABS]:EDIT_TABS;
let nf='전체',vf='새 의견',inf='새 문의';
const KINDS=['일반','멤버십','행사','파트너십','미디어'];

/* ---------- login ---------- */
const gate=(msg,{login=false,other=false}={})=>{$('#gate').hidden=false;$('#gmsg').textContent=msg;$('#login').hidden=!login;$('#relogin').hidden=!other;
  for(const v of document.querySelectorAll('.view'))v.hidden=true;$('#tabs').hidden=$('#who').hidden=true};
const signIn=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/admin',queryParams:{prompt:'select_account'}}});
$('#login').addEventListener('click',signIn);
$('#relogin').addEventListener('click',async()=>{await sb.auth.signOut();signIn()});
$('#logout').addEventListener('click',async()=>{await sb.auth.signOut();location.replace('/admin')});

async function start(){
  gate('확인하는 중…');
  const {data:{session}}=await sb.auth.getSession();
  if(!session){gate('운영진 구글 계정으로 로그인해 주세요.',{login:true});return}
  let {data:r,error}=await sb.rpc('site_role');
  if(error&&/PGRST202|Could not find/.test((error.code||'')+(error.message||''))){const a=await sb.rpc('is_admin');error=a.error;r=a.data===true?'admin':null}  /* 036 not run yet */
  if(error){gate(`관리자 확인에 실패했어요. ${why(error)}`,{other:true});console.error(error);return}
  if(r!=='admin'&&r!=='editor'){gate(`${session.user.email} 계정은 운영진으로 등록되어 있지 않아요.`,{other:true});return}
  me=session.user;role=r;for(const a of document.querySelectorAll('#tabs a'))a.hidden=!tabsOf().includes(a.dataset.tab);$('#role').textContent=role==='admin'?'관리자':'편집자';$('#gate').hidden=true;$('#tabs').hidden=$('#who').hidden=false;$('#whoMail').textContent=me.email;$('#resetOrder').hidden=role!=='admin';
  if(role==='admin'){drawLinks();await Promise.all([loadNews(),loadInq(),loadVoc(),loadApps().then(loadRequests),loadReports(),loadPhotos()])}else await loadNews();
  await loadItems();
  route(true);  /* true: those lists were just loaded, don't load them twice */
}
addEventListener('hashchange',()=>me&&route());

/* ---------- tabs ---------- */
function route(first){
  let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(er){}
  const [k,...rest]=h.split('='),id=rest.join('=');
  let tab={new:'news',notice:'news',edit:'news',post:'news',event:'events',interview:'interviews',partner:'partners',place:'partners'}[k]||k||'home';
  if(!tabsOf().includes(tab))tab='home';
  for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+tab;
  for(const a of document.querySelectorAll('#tabs a'))a.toggleAttribute('aria-current',a.dataset.tab===tab);
  if(tab==='log')loadLog();
  if(tab==='preview')(ITEMS.length?Promise.resolve():loadItems()).catch(()=>{}).then(()=>window.matchPreview&&matchPreview(ITEMS));
  if(tab==='editors')loadEditors();
  if(['events','interviews','partners'].includes(tab)&&!first)loadItems();
  if(tab==='inq'&&!first)loadInq();
  if(tab==='voc'&&!first)loadVoc();
  if(tab==='members'){if(!first)loadRequests();loadMembers()}
  if(tab==='apps'&&!first)loadApps();
  if(tab==='season')loadSeason();
  if(tab==='board'){if(!first)loadReports();loadWords()}
  if(!id||!(k==='place'?pastOf().some(p=>p.x.data.name===id):((k==='edit'||k==='post')?NEWS:ITEMS).some(x=>x.id===id)))clearBack();  /* nothing to edit here: don't jump back later */
  if(k==='new'||k==='notice'){history.replaceState(null,'','#news');openEditor(null,k==='notice')}
  else if((k==='edit'||k==='post')&&id){const n=NEWS.find(x=>x.id===id);history.replaceState(null,'','#news');!n?toast('그 소식을 찾지 못했어요.',1):k==='edit'?openEditor(n):openSheet(n)}
  else if(k==='place'&&id){history.replaceState(null,'','#'+tab);if(!openPlace(id))toast('그 곳을 찾지 못했어요.',1)}
  else if(EK[k]&&id){const x=ITEMS.find(i=>i.id===id&&i.kind===k);history.replaceState(null,'','#'+tab);x?openItem(k,x):toast(`그 ${EK[k].name} 항목을 찾지 못했어요.`,1)}
}

/* ---------- news ---------- */
async function loadNews(){
  const {data,error}=await sb.from('news').select('id,source,type,date,category,title,body,images,visible,pinned,sort,created_at,updated_at,link,link_meta,apply_url').order('pinned',{ascending:false}).order('sort',{ascending:false}).order('date',{ascending:false});
  if(error){fail('소식을 불러오지 못했어요.',error);return}
  NEWS=data;drawNews();drawHome();
}
const NF={전체:()=>true,'맨 앞 공지':n=>n.pinned,인스타그램:n=>n.source==='ig','홈페이지 글':n=>n.source==='site','숨긴 소식':n=>!n.visible};
const shownNews=()=>NEWS.filter(NF[nf]);
/* a thumbnail made here is the first picture and has "/thumb-" in its address; the original pictures stay behind it */
const isThumb=u=>/\/thumb-/.test(u||''),hasThumb=n=>isThumb((n.images||[])[0]),origs=n=>(n.images||[]).filter(u=>!isThumb(u));
function drawNews(){
  $('#nfilter').innerHTML=Object.keys(NF).map(k=>`<button type="button" aria-pressed="${k===nf}" data-f="${k}">${k}<span>${NEWS.filter(NF[k]).length}</span></button>`).join('');
  const list=shownNews();
  $('#ngrid').innerHTML=list.map(n=>{const img=(n.images||[])[0],cnt=origs(n).length;return `<article class="nc${n.visible?'':' off'}${n.pinned?' pinned':''}" draggable="true" data-id="${esc(n.id)}">
    <div class="ph${n.type==='reel'?' rl':''}">${img?`<img src="${esc(pic(img))}" alt="" loading="lazy" draggable="false">`:`<span class="noimg">${esc(n.category)}</span>`}
      <span class="src ${n.source}">${n.source==='ig'?'인스타그램':'홈페이지'}</span>${n.pinned?'<span class="pin">공지</span>':''}${n.visible?'':'<span class="hid">숨김</span>'}${cnt>1?`<span class="cnt">${cnt}</span>`:''}</div>
    <div class="meta"><span class="k">${esc(n.category)} · ${fdate(n.date)}</span><h3>${esc(n.title)}</h3></div>
    <div class="ops"><button type="button" data-op="pin">${n.pinned?'공지 내리기':'공지로 올리기'}</button><button type="button" data-op="edit">고치기</button></div>
  </article>`}).join('')||'<p class="empty">해당하는 소식이 없어요.</p>';
}
$('#nfilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){nf=b.dataset.f;drawNews()}});
$('#newPost').addEventListener('click',()=>openEditor());

const patch=async(n,row,action)=>{
  const {error}=await sb.from('news').update(row).eq('id',n.id);
  if(error){fail('저장하지 못했어요.',error);await loadNews();return false}
  Object.assign(n,row);log(action,n.id,{title:n.title,...row});return true;
};
$('#ngrid').addEventListener('click',async e=>{
  const c=e.target.closest('.nc');if(!c)return;const n=NEWS.find(x=>x.id===c.dataset.id);if(!n)return;
  const b=e.target.closest('[data-op=pin]');if(b){b.disabled=true;await setPin(n)}else openSheet(n);
});
/* each of these can be undone from the message at the bottom */
async function setPin(n){const on=!n.pinned;if(!await patch(n,{pinned:on},on?'공지로 올림':'공지 내림'))return;
  NEWS.sort(order);redraw();const c=NEWS.filter(x=>x.pinned&&x.visible).length;
  toast(!on?'공지에서 내렸어요. 원래 날짜 자리로 돌아가요.':!n.visible?'공지로 올렸어요. 지금은 숨긴 소식이라 사이트에는 안 보여요.':c>3?`공지로 올렸어요. 공지가 ${c}개라 홈 화면에는 앞의 3개만 보여요.`:'공지로 올렸어요. 홈과 소식 맨 앞에 보여요.',0,()=>setPin(n))}
async function setVis(n){const on=!n.visible;if(!await patch(n,{visible:on},on?'소식 보이기':'소식 숨김'))return;
  redraw();toast(on?'사이트에 다시 보여요.':'사이트에서 숨겼어요.',0,()=>setVis(n))}
async function setCat(n,c){const was=n.category;if(c===was||!await patch(n,{category:c},'분류 변경'))return;
  redraw();toast(`분류를 「${c}」로 바꿨어요.`,0,()=>setCat(n,was))}
const redraw=()=>{drawNews();drawHome();if(qd.open&&Q)drawSheet()};

/* ---------- one post, everything you can do with it ---------- */
const qd=$('#qd');let Q=null;
function openSheet(n){Q=n;drawSheet();if(!qd.open)qd.showModal();$('#qrows').scrollTop=0}
function drawSheet(){
  const n=Q,ig=n.source==='ig',ev=evOf(n.id),iv=ofK('interview').find(x=>x.data.id===n.id),l=shownNews(),i=l.indexOf(n),img=(n.images||[])[0]||(n.link_meta||{}).image;
  const row=(k,h,s)=>`<button type="button" class="qr" data-q="${k}"><b>${h}</b><small>${s}</small></button>`;
  $('#qhead').innerHTML=`${img?`<img src="${esc(pic(img))}" alt="">`:''}<div><span class="sub">${ig?'인스타그램':'홈페이지 글'} · ${fdate(n.date)}${n.pinned?' · 공지':''}${n.visible?'':' · 숨김'}</span><h2 id="qt">${esc(n.title)}</h2></div>`;
  $('#qrows').innerHTML=`<div class="qmv qcat" role="group" aria-label="분류"><span>분류</span>${CATS.map(c=>`<button type="button" data-q="cat" data-c="${c}" aria-pressed="${c===n.category}">${c}</button>`).join('')}</div>`
    +row('thumb',ig&&ev?'소식 썸네일 바꾸기':'썸네일 바꾸기',ig&&n.type!=='reel'?'게시물의 2번째, 3번째 사진도 고를 수 있어요':'사진을 고르고 보일 부분을 맞춰요')
    +(ig&&ev?row('evth','행사 썸네일 바꾸기',`행사 「${esc(ev.data.title)}」의 포스터를 바꿔요`):'')
    +row('pin',n.pinned?'공지 내리기':'공지로 올리기',n.pinned?'원래 날짜 자리로 돌아가요':'홈과 소식 맨 앞에 보여요')
    +row('edit','제목 · 글 고치기',ig?'인스타 글은 그대로 두고 홈페이지 글만 바뀌어요':'글, 사진, 링크를 고쳐요')
    +(ig?ev?row('ev','연결된 행사 고치기',esc(ev.data.title)):row('ev','이 게시물로 행사 만들기','포스터와 글이 미리 채워져요'):'')
    +(iv?row('iv','연결된 인터뷰 고치기',esc(iv.data.guest)):ig&&n.type==='reel'?row('iv','이 영상을 인터뷰에 넣기','레드 데빌 커넥션에 보여요'):'')
    +row('vis',n.visible?'사이트에서 숨기기':'사이트에 다시 보이기',n.visible?'지워지지 않고, 언제든 다시 보일 수 있어요':'지금은 아무에게도 안 보여요')
    +`<div class="qmv"><span>순서</span><button type="button" data-q="up" ${i>0?'':'disabled'}>← 앞으로</button><button type="button" data-q="down" ${i>=0&&i<l.length-1?'':'disabled'}>뒤로 →</button>${ig?`<a href="https://www.instagram.com/manutd.kor/${n.type==='reel'?'reel':'p'}/${esc(n.id)}/" target="_blank" rel="noopener">인스타에서 보기 ↗</a>`:''}</div>`;
}
const shutSheet=()=>{qd.close();goBack()};
qd.addEventListener('cancel',e=>{e.preventDefault();shutSheet()});
qd.addEventListener('click',async e=>{
  if(e.target===qd||e.target.closest('[data-close]')){shutSheet();return}
  const b=e.target.closest('[data-q]');if(!b||b.disabled)return;const n=Q,k=b.dataset.q;
  if(k==='thumb')return thumbPost(n);
  if(k==='evth'){const x=evOf(n.id);return x&&thumbEv(x,n.id)}
  if(k==='edit'){qd.close();return openEditor(n)}
  if(k==='ev'){const x=evOf(n.id);qd.close();return openItem('event',x,x?null:eventFrom(n))}
  if(k==='iv'){const x=ofK('interview').find(x=>x.data.id===n.id);qd.close();return openItem('interview',x,x?null:{id:n.id,date:n.date,text:firstLine(n.body)})}
  b.disabled=true;
  if(k==='pin')await setPin(n);if(k==='vis')await setVis(n);
  if(k==='cat'){await setCat(n,b.dataset.c);if(Q===n&&qd.open)$('#qrows .qcat [aria-pressed=true]')?.focus()}
  if(k==='up'||k==='down'){const l=shownNews(),i=l.indexOf(n);await moveTo(n,k==='up'?i-1:i+1);drawSheet()}
  if(b.isConnected)b.disabled=false;
});
/* an event picture is a post id, {id,src} (that post with another picture) or {src} (uploaded) */
const mid=m=>typeof m==='string'?m:m&&m.id||'';
const evOf=id=>ofK('event').sort(byDate).find(x=>(x.data.media||[]).some(m=>mid(m)===id));
const firstLine=s=>(String(s||'').split('\n').map(x=>x.trim()).find(Boolean)||'').slice(0,200);
/* a post about an event usually says when and where: read it so nobody types it twice */
function eventFrom(n){
  const s=`${n.title}\n${n.body||''}`,m=s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)||s.match(/(?:^|[^\d.])(1[0-2]|0?[1-9])[./](3[01]|[12]\d|0?[1-9])(?![\d.])/);let date=n.date;
  if(m){const y=+n.date.slice(0,4),mk=y=>`${y}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`;let d=mk(y);
    if((new Date(n.date)-new Date(d))/864e5>120)d=mk(y+1);const c=new Date(d+'T00:00:00Z');if(!isNaN(c)&&c.toISOString().slice(0,10)===d)date=d}
  const tm=s.match(/\d{1,2}:\d{2}(?:\s*[~–-]\s*\d{1,2}:\d{2})?/),pl=s.match(/장소\s*[:：|]?\s*([^\n]{2,60})/);
  return {type:n.category==='단체관람'?'단체관람':/풋살/.test(s)?'풋살':'행사',title:n.title,date,time:tm?tm[0]:'',place:pl?pl[1].trim():'',desc:(n.body||'').slice(0,600),media:[n.id],_found:!!m};
}

/* ---------- thumbnail tool: drag to choose the part that shows ---------- */
const td=$('#td'),tcv=$('#tcv');let TH=null;
const loadPic=src=>new Promise((res,rej)=>{const i=new Image(),far=/^https?:/.test(src)&&!src.startsWith(location.origin+'/');if(far)i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>rej(new Error('decode'));i.src=far?src+(src.includes('?')?'&':'?')+'edit=1':src});
/* → {file} a ready picture · {reset:true} back to the original · null cancelled */
const pickThumb=o=>new Promise(res=>{
  TH={o,res,img:null,x:0,y:0,s:0,ptr:new Map()};tcv.width=1080;tcv.height=Math.round(1080/o.ratio);tcv.style.aspectRatio=String(o.ratio);
  $('#tdt').textContent=o.title;$('#treset').hidden=!o.reset;$('#tbody').scrollTop=0;
  setVid(o.vid);setSl(o.post);
  setPic(o.src||'');td.showModal()});
async function setPic(src,own){
  const me=TH,no=me.no=(me.no||0)+1;let img=null;if(src)try{img=await loadPic(src)}catch(er){if(own)toast('이 사진을 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.',1)}
  if(TH!==me||me.no!==no||(!own&&me.mode==='vid'))return;if(img||!own)me.img=img;else return;
  me.mode='pic';if(own)me.dirty=true;useImg(me,me.img)
}
function useImg(me,i){me.img=i;$('#tnone').hidden=!!i;$('#tctl').hidden=!i;$('#tsave').disabled=!i;tcv.style.visibility=i?'':'hidden';if(!i)return;
  me.fit=Math.min(tcv.width/i.naturalWidth,tcv.height/i.naturalHeight);me.cover=Math.max(tcv.width/i.naturalWidth,tcv.height/i.naturalHeight);fitTo(me.o.whole?'fit':'cover');
}
/* ---------- a post with several pictures: choose which one. The Instagram robot leaves picture 2, 3, … on the site. ---------- */
let SLIDES=null;
const slides=()=>SLIDES||(SLIDES=fetch('/data/slides.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{SLIDES=null;return {}}));
async function setSl(id){const me=TH,el=$('#tsl'),n=id&&NEWS.find(x=>x.id===id);el.hidden=true;el.innerHTML='';if(!n||n.type==='reel')return;const c=await slides();if(TH!==me)return;
  if(!(id in c)){el.innerHTML='<p class="sub">이 게시물의 다른 사진은 아직 준비 중이에요. 조금 뒤에 다시 열어 주세요.</p>';el.hidden=false;return}
  if(!c[id].length)return;
  const l=[[1,pic(igImg(id))],...c[id].map(k=>[k,`/assets/ig/slide/${encodeURIComponent(id)}-${k}.webp`])];
  el.innerHTML=`<p class="lb row2">이 게시물의 사진 고르기<small>${l.length}장</small></p><div class="tsl">${l.map(([k,u])=>`<button type="button" data-sl="${esc(u)}" aria-pressed="false" aria-label="${k}번째 사진"><img src="${esc(u)}" alt=""><i>${k}</i></button>`).join('')}</div>`;el.hidden=false}
$('#tsl').addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(!b||!TH)return;for(const x of $('#tsl').querySelectorAll('[data-sl]'))x.setAttribute('aria-pressed',x===b);setPic(b.dataset.sl,true)});
/* ---------- a scene out of the reel itself: choose a section on the upper strip, then the exact scene on the lower one.
   The reel is a light silent copy the Instagram robot leaves on the site. ---------- */
let CLIPS=null;
const clips=()=>CLIPS||(CLIPS=fetch('/data/clips.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{CLIPS=null;return {}}));
const tvSay=s=>{$('#tvs').textContent=s;$('#tvs').hidden=!s;$('#tvb').hidden=!!s};
const mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}.${Math.floor(s*10%10)}`;
const killV=v=>{if(!v)return;v.removeAttribute('src');v.load()};
function stopV(){const v=TH&&TH.v;if(TH)TH.v=null;$('#tv').hidden=true;if(v){killV(v.el);killV(v.strip)}}
const openV=src=>new Promise((res,rej)=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';const no=()=>{clearTimeout(t);v.onerror=v.onloadeddata=null;killV(v);rej(new Error('video'))},t=setTimeout(no,25000);
  v.onerror=no;v.onloadeddata=()=>{if(!v.videoWidth||!isFinite(v.duration))return no();clearTimeout(t);v.onerror=v.onloadeddata=null;res(v)};v.src=src;v.load();
  const p=v.play();if(p)p.then(()=>v.pause()).catch(()=>{})});  /* iPhones draw nothing until the video has started once */
const seekV=(v,s)=>new Promise(r=>{let done=0;const end=()=>{if(done)return;done=1;clearTimeout(t);v.removeEventListener('seeked',ok);r()},ok=()=>setTimeout(end,40),t=setTimeout(end,8000);v.addEventListener('seeked',ok);v.currentTime=s});
/* opens by itself with the thumbnail tool; the picture stays as it is until a strip is touched */
const NOVID='인스타그램이 이 릴스는 영상을 내주지 않아요. 원본 영상 파일을 열면 똑같이 장면을 뽑을 수 있어요. 영상은 올라가지 않아요.';
async function setVid(id){const me=TH;$('#tvfL').hidden=true;$('#tv').hidden=!id;if(!id)return;tvSay('릴스 영상을 불러오는 중…');const c=await clips();if(TH!==me)return;
  if(!(id in c)){tvSay('이 릴스의 영상은 아직 준비 중이에요. 조금 뒤에 다시 열어 주세요.');return}
  if(!c[id]){tvSay(NOVID);$('#tvfL').hidden=false;return}
  openReel(`/assets/ig/clip/${encodeURIComponent(id)}.mp4`,'릴스 영상을 열지 못했어요. 닫았다가 다시 열어 주세요.')}
async function openReel(src,bad){const me=TH;
  let el,strip;try{[el,strip]=await Promise.all([0,1].map(()=>openV(src)))}catch(er){if(TH===me)tvSay(bad);return}
  if(TH!==me){killV(el);killV(strip);return}
  const f=document.createElement('canvas');f.width=f.naturalWidth=el.videoWidth;f.height=f.naturalHeight=el.videoHeight;
  const len=Math.max(.1,el.duration-.05),sec=Math.min(len,Math.max(3,len*.12));me.v={el,strip,f,len,sec,from:0,want:0,jobs:[],busy:false,work:false};
  tvSay('');for(const x of ['#ta','#tb'])$(x+' canvas').getContext('2d').clearRect(0,0,640,104);markV(me.v);film('a',0,len);film('b',0,sec)}
/* the latest place asked for wins, however fast the finger moves */
async function goV(s){const me=TH,v=me&&me.v;if(!v)return;v.want=Math.max(0,Math.min(v.len,s));me.mode='vid';markV(v);if(v.busy)return;v.busy=true;
  let at=-1;while(TH===me&&me.v===v&&at!==v.want){at=v.want;await seekV(v.el,at);if(TH!==me||me.v!==v)return;if(me.mode!=='vid')break;
    v.f.getContext('2d').drawImage(v.el,0,0,v.f.width,v.f.height);me.dirty=true;if(me.img===v.f)drawT();else useImg(me,v.f)}
  v.busy=false}
function markV(v){const a=$('#ta i').style,b=$('#tb i').style;a.left=v.from/v.len*100+'%';a.width=v.sec/v.len*100+'%';b.left=(v.want-v.from)/v.sec*100+'%';$('#ttime').textContent=mmss(v.want);
  $('#ta').setAttribute('aria-valuenow',Math.round(v.from/v.len*100));$('#tb').setAttribute('aria-valuenow',Math.round((v.want-v.from)/v.sec*100));for(const x of ['#ta','#tb'])$(x).setAttribute('aria-valuetext',mmss(v.want))}
/* small pictures along a strip, eight each; a new section replaces the old one's unfinished pictures */
async function film(k,from,len){const me=TH,v=me.v,N=8,add=Array.from({length:N},(_,i)=>({k,i,t:from+len*(i+.5)/N}));v.jobs=k==='a'?[...v.jobs,...add]:[...add,...v.jobs.filter(j=>j.k!=='b')];if(v.work)return;v.work=true;
  while(TH===me&&me.v===v&&v.jobs.length){const j=v.jobs.shift(),s=v.strip;await seekV(s,Math.min(v.len,j.t));if(TH!==me||me.v!==v)return;if(j.k==='b'&&v.jobs.some(x=>x.k==='b'&&x.i===j.i))continue;
    const w=80,h=104,z=Math.max(w/s.videoWidth,h/s.videoHeight),g=$('#t'+j.k+' canvas').getContext('2d');g.save();g.beginPath();g.rect(j.i*w,0,w,h);g.clip();g.drawImage(s,j.i*w+(w-s.videoWidth*z)/2,(h-s.videoHeight*z)/2,s.videoWidth*z,s.videoHeight*z);g.restore()}
  v.work=false}
/* upper strip: move the section (the place inside it stays); lower strip: move inside the section */
let filmT=0;
const secTo=x=>{const v=TH.v,at=v.want-v.from;v.from=Math.max(0,Math.min(v.len-v.sec,x-v.sec/2));goV(v.from+at);clearTimeout(filmT);filmT=setTimeout(()=>{if(TH&&TH.v===v)film('b',v.from,v.sec)},160)};
const inSec=x=>{const v=TH.v;goV(v.from+Math.max(0,Math.min(1,x))*v.sec)};
for(const [id,fn] of [['#ta',x=>secTo(x*TH.v.len)],['#tb',inSec]]){const el=$(id);let on=false;const at=e=>{const r=el.getBoundingClientRect();fn((e.clientX-r.left)/r.width)};
  el.addEventListener('pointerdown',e=>{if(!TH||!TH.v)return;on=true;el.setPointerCapture(e.pointerId);at(e)});el.addEventListener('pointermove',e=>{if(on&&TH&&TH.v)at(e)});for(const k of ['pointerup','pointercancel'])el.addEventListener(k,()=>{on=false})}
$('#ta').addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d||!TH.v)return;e.preventDefault();secTo(TH.v.from+TH.v.sec/2+d*TH.v.sec/2)});
$('#tb').addEventListener('keydown',e=>{const d={ArrowLeft:-.1,ArrowRight:.1}[e.key],v=TH.v;if(!d||!v)return;e.preventDefault();goV(Math.max(v.from,Math.min(v.from+v.sec,v.want+d)))});
const zOf=s=>TH.fit*Math.pow(TH.cover*3/TH.fit,s/100);
const sOf=z=>100*Math.log(z/TH.fit)/Math.log(TH.cover*3/TH.fit);
const fitTo=k=>{TH.s=sOf(TH[k]);TH.x=TH.y=0;drawT()};
function drawT(){const c=tcv,g=c.getContext('2d'),i=TH.img;if(!i)return;TH.s=Math.max(0,Math.min(100,TH.s));const z=zOf(TH.s),w=i.naturalWidth*z,h=i.naturalHeight*z,
    lim=(v,d)=>d>0?Math.max(-d/2,Math.min(d/2,v)):0;TH.x=lim(TH.x,w-c.width);TH.y=lim(TH.y,h-c.height);
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(i,(c.width-w)/2+TH.x,(c.height-h)/2+TH.y,w,h);$('#tz').value=TH.s}
const zoomBy=k=>{const a=zOf(TH.s);TH.s=Math.max(0,Math.min(100,sOf(a*k)));const r=zOf(TH.s)/a;TH.x*=r;TH.y*=r;TH.dirty=true;drawT()};
tcv.addEventListener('pointerdown',e=>{if(!TH.img)return;tcv.setPointerCapture(e.pointerId);TH.ptr.set(e.pointerId,[e.clientX,e.clientY])});
tcv.addEventListener('pointermove',e=>{const p=TH&&TH.ptr.get(e.pointerId);if(!p)return;const q=tcv.width/tcv.clientWidth,others=[...TH.ptr].filter(([k])=>k!==e.pointerId).map(x=>x[1]);
  if(others.length){const o=others[0],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);if(a>5)zoomBy(b/a)}
  else{TH.x+=(e.clientX-p[0])*q;TH.y+=(e.clientY-p[1])*q;TH.dirty=true;drawT()}
  TH.ptr.set(e.pointerId,[e.clientX,e.clientY])});
for(const k of ['pointerup','pointercancel'])tcv.addEventListener(k,e=>TH&&TH.ptr.delete(e.pointerId));
tcv.addEventListener('wheel',e=>{if(!TH.img)return;e.preventDefault();zoomBy(e.deltaY<0?1.06:1/1.06)},{passive:false});
tcv.addEventListener('keydown',e=>{const d={ArrowLeft:[-30,0],ArrowRight:[30,0],ArrowUp:[0,-30],ArrowDown:[0,30]}[e.key];if(!d||!TH.img)return;e.preventDefault();TH.x+=d[0];TH.y+=d[1];TH.dirty=true;drawT()});
$('#tz').addEventListener('input',e=>{const a=zOf(TH.s);TH.s=+e.target.value;const r=zOf(TH.s)/a;TH.x*=r;TH.y*=r;TH.dirty=true;drawT()});
const endT=r=>{stopV();const t=TH;TH=null;for(const u of t.urls||[])URL.revokeObjectURL(u);td.close();t.res(r)};
const shutT=()=>{if(TH.dirty&&!confirm('바꾼 썸네일을 쓰지 않고 닫을까요?'))return;endT(null)};
td.addEventListener('cancel',e=>{e.preventDefault();shutT()});
td.addEventListener('click',e=>{const t=e.target;let b;
  if(t.closest('[data-close]'))shutT();
  else if((b=t.closest('[data-fit]'))){TH.dirty=true;fitTo(b.dataset.fit)}
  else if(t.closest('#treset'))endT({reset:true})
  else if((b=t.closest('#tsave'))){b.disabled=true;const enc=(m,q)=>new Promise(r=>tcv.toBlob(r,m,q));
    enc('image/webp',.88).then(x=>x&&x.type==='image/webp'?x:enc('image/jpeg',.9)).then(x=>{const f=new File([x],'thumb',{type:x.type});f.ready=true;endT({file:f})}).catch(er=>{b.disabled=false;fail('사진을 만들지 못했어요.',er)})}
});
$('#tvf').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f);(TH.urls=TH.urls||[]).push(u);tvSay('영상을 여는 중…');openReel(u,'이 기기에서는 이 영상을 열 수 없어요. 폰에서 해 보거나 MP4 영상으로 열어 주세요.').then(()=>{if(TH&&TH.v)$('#tvfL').hidden=true})});
$('#tfile').addEventListener('change',async e=>{const f=e.target.files[0],me=TH;e.target.value='';if(!f||!await okImg(f)||TH!==me)return;const u=URL.createObjectURL(f);(TH.urls=TH.urls||[]).push(u);for(const x of $('#tsl').querySelectorAll('[data-sl]'))x.setAttribute('aria-pressed',false);setPic(u,true)});

/* a post's thumbnail; an interview made from the same reel follows along unless it has a picture of its own */
async function thumbPost(n){
  const r=await pickThumb({title:'썸네일 바꾸기',ratio:3/4,post:n.source==='ig'?n.id:'',vid:n.source==='ig'&&n.type==='reel'?n.id:'',src:(n.images||[])[0]?pic(n.images[0]):'',reset:hasThumb(n)&&(origs(n).length>0||n.source==='site')});if(!r)return;
  const old=[...(n.images||[])],was=hasThumb(n)?old[0]:null;
  try{
    let u=null;if(r.file){toast('사진 올리는 중…');u=await putImg(r.file,0,'thumb')}
    if(!await patch(n,{images:[...(u?[u]:[]),...origs(n)]},u?'썸네일 변경':'썸네일 되돌림'))return;
    const both=await ivThumb(n.id,was,u);redraw();
    const undo=async()=>{await patch(n,{images:old},'썸네일 되돌림');await ivThumb(n.id,u,was);redraw();dropPics([u]);toast('되돌렸어요.')};
    toast(`${u?'썸네일을 바꿨어요.':'원래 사진으로 되돌렸어요.'}${both?' 인터뷰에도 같이 바뀌었어요.':''}`,0,undo,()=>dropPics([was]));
  }catch(er){fail('썸네일을 바꾸지 못했어요.',er)}
}
async function ivThumb(id,was,now){const x=ofK('interview').find(x=>x.data.id===id);if(!x||(x.data.img||null)!==(was||null))return false;
  const data={...x.data};if(now)data.img=now;else delete data.img;const {data:d,error}=await sb.from('site_items').update({data}).eq('id',x.id).select('id');if(error||!d.length)return false;await loadItems();return true}
/* remove uploaded pictures that nothing shows anymore */
const dropPics=l=>{const all=JSON.stringify([ITEMS.map(x=>x.data),NEWS.map(n=>n.images)]),p=l.filter(u=>u&&!all.includes(u)).map(storagePath).filter(Boolean);if(p.length)sb.storage.from('news').remove(p)};

/* ---------- 시작 ---------- */
function drawHome(){
  $('#hig').innerHTML=NEWS.filter(n=>n.source==='ig').sort((a,b)=>String(b.date).localeCompare(a.date)).slice(0,6).map(n=>`<button type="button" class="hp" data-id="${esc(n.id)}"><span class="ph${n.type==='reel'?' rl':''}"><img src="${esc(pic((n.images||[])[0]))}" alt="" loading="lazy">${n.pinned?'<i>공지</i>':n.visible?'':'<i>숨김</i>'}</span><b>${esc(n.title)}</b><small>${fdate(n.date)}</small></button>`).join('')||'<p class="empty">아직 게시물이 없어요.</p>';
}
$('#hig').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openSheet(NEWS.find(n=>n.id===b.dataset.id))});
$('#v-home').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const k=b.dataset.go;
  if(k==='notice')openEditor(null,true);else{if(k==='news')nf='인스타그램';location.hash=k;drawNews();scrollTo(0,0)}});
const order=(a,b)=>(b.pinned-a.pinned)||(b.sort-a.sort)||String(b.date).localeCompare(a.date);

/* reorder: the new sort sits halfway between the neighbours, so only one row changes */
async function moveTo(n,to){
  const l=shownNews().filter(x=>x!==n);to=Math.max(0,Math.min(l.length,to));
  const prev=l[to-1],next=l[to];
  if((prev&&!prev.pinned&&n.pinned)||(next&&next.pinned&&!n.pinned)){toast('고정한 소식과 고정하지 않은 소식은 서로 섞을 수 없어요. 먼저 고정을 바꿔 주세요.',1);return}
  const p=prev&&prev.pinned===n.pinned?prev:null,q=next&&next.pinned===n.pinned?next:null;
  const sort=p&&q?(p.sort+q.sort)/2:p?p.sort-3600:q?q.sort+3600:n.sort;
  if(sort===n.sort)return;
  const old=n.sort;n.sort=sort;NEWS.sort(order);drawNews();
  const {error}=await sb.from('news').update({sort}).eq('id',n.id);
  if(error){n.sort=old;NEWS.sort(order);drawNews();fail('순서를 저장하지 못했어요.',error);return}
  log('순서 변경',n.id,{title:n.title});
}
/* drag and drop (mouse) */
let dragId=null;
const grid=$('#ngrid');
grid.addEventListener('dragstart',e=>{const c=e.target.closest('.nc');if(!c)return;dragId=c.dataset.id;c.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId)});
grid.addEventListener('dragend',()=>{dragId=null;grid.querySelectorAll('.drag,.before,.after').forEach(x=>x.classList.remove('drag','before','after'))});
grid.addEventListener('dragover',e=>{const c=e.target.closest('.nc');if(!dragId||!c||c.dataset.id===dragId)return;e.preventDefault();
  const r=c.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;grid.querySelectorAll('.before,.after').forEach(x=>x!==c&&x.classList.remove('before','after'));c.classList.toggle('after',after);c.classList.toggle('before',!after)});
grid.addEventListener('drop',async e=>{const c=e.target.closest('.nc');if(!dragId||!c)return;e.preventDefault();
  const n=NEWS.find(x=>x.id===dragId),t=NEWS.find(x=>x.id===c.dataset.id),after=c.classList.contains('after');
  const l=shownNews().filter(x=>x!==n);const to=l.indexOf(t)+(after?1:0);await moveTo(n,to)});

/* Instagram → news. Every hour a GitHub robot copies new posts to musc.kr/data/club.json and every 30 minutes the database
   takes them into the news. This button does both now: wake the robot, wait until it is done, then take the posts. */
$('#syncIg').addEventListener('click',async e=>{
  const b=e.currentTarget,t=b.textContent,t0=Date.now(),wait=s=>new Promise(r=>setTimeout(r,s*1000));b.disabled=true;
  const tick=()=>{b.textContent=`인스타 확인하는 중… ${Math.round((Date.now()-t0)/1000)}초`};tick();const iv=setInterval(tick,1000);
  const sync=async()=>{const {data,error}=await sb.rpc('news_sync_ig');if(error)throw error;if(data>0){await loadNews();toast(`인스타 새 게시물 ${data}개를 소식에 넣었어요.`)}return data};
  try{
    const {data:s,error:se}=await sb.rpc('news_fetch_start');
    if(se||!s?.ok){   // the robot could not be woken: still take what it has already brought
      if(!await sync())toast({setup:'로봇을 깨우는 열쇠가 아직 없어요. 새 글은 보통 1~2시간 안에 저절로 들어와요.',token:'로봇을 깨우는 열쇠가 맞지 않거나 기한이 끝났어요. 새 글은 보통 1~2시간 안에 저절로 들어와요.'}[s?.why]||'지금은 로봇을 깨우지 못했어요. 새 글은 보통 1~2시간 안에 저절로 들어와요.',1);
      return}
    let r={};while(r.state!=='completed'&&Date.now()-t0<3e5){await wait(6);r=(await sb.rpc('news_fetch_state',{p_run:s.run})).data||{}}
    let n=await sync();if(!n&&r.result==='success'){await wait(6);n=await sync()}   // the new file can take a moment to appear
    if(n)return;
    if(r.state!=='completed')toast('아직 확인하는 중이에요. 화면을 닫아도 돼요. 끝나면 저절로 소식에 들어와요.');
    else if(r.result==='success')toast('방금 확인했는데 새로 들어온 게시물이 없어요.');
    else toast('로봇이 확인을 끝내지 못했어요. 잠시 뒤 다시 눌러 주세요.',1);
  }catch(er){fail('가져오지 못했어요.',er)}
  finally{clearInterval(iv);b.disabled=false;b.textContent=t}
});
$('#resetOrder').addEventListener('click',async()=>{
  if(!confirm('끌어서 바꾼 순서를 모두 지우고 날짜순으로 되돌릴까요? 고정은 그대로 남아요.'))return;
  const {error}=await sb.from('news').update({sort:null}).not('id','is',null);
  if(error){fail('되돌리지 못했어요.',error);return}
  log('날짜순으로 되돌림');await loadNews();toast('날짜순으로 되돌렸어요.');
});

/* ---------- editor ---------- */
const ed=$('#ed'),ef=$('#ef');
let cur=null,cat='공지',photos=[],dirty=false,busy=false,lmeta=null,ltimer=null,lseq=0;
$('#ecats').innerHTML=CATS.map(c=>`<button type="button" role="radio" data-c="${c}">${c}</button>`).join('');
const paintCats=()=>$('#ecats').querySelectorAll('button').forEach(b=>{const on=b.dataset.c===cat;b.setAttribute('aria-pressed',on);b.setAttribute('aria-checked',on)});
$('#ecats').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;cat=b.dataset.c;paintCats();dirty=true;preview()});

function openEditor(n,notice){
  cur=n||null;const ig=cur&&cur.source==='ig';
  $('#etitle').textContent=!cur?(notice?'공지 쓰기':'새 소식'):ig?'인스타그램 소식 고치기':'소식 고치기';
  cat=cur?cur.category:'공지';paintCats();
  ef.elements.title.value=cur?cur.title:'';ef.elements.date.value=cur?cur.date:today();ef.elements.body.value=cur?cur.body||'':'';
  ef.elements.link.value=cur&&cur.link||'';ef.elements.apply.value=cur&&cur.apply_url||'';lmeta=cur&&cur.link_meta?{...cur.link_meta,src:cur.link}:null;drawLink();
  ef.elements.visible.checked=cur?cur.visible:true;ef.elements.pinned.checked=cur?cur.pinned:!!notice;$('#emore').open=!!(cur&&(cur.link||cur.apply_url));$('.eg').scrollTop=0;
  photos=(cur?cur.images||[]:[]).map(u=>({url:u,src:pic(u)}));
  $('#padd').hidden=ig;$('#pnote').textContent=ig?'대표 사진은 「썸네일 바꾸기」에서 바꿔요':'최대 10장 · 첫 장이 대표 사진이에요';
  $('#edel').hidden=!cur||ig;$('#esave').textContent=cur?'저장':'올리기';$('#estat').textContent='';
  dirty=false;counts();drawPhotos();preview();
  ed.showModal();ef.elements.title.focus();
}
const close=()=>{if(busy)return;if(dirty&&!confirm('저장하지 않은 내용이 있어요. 닫을까요?'))return;for(const p of photos)p.file&&URL.revokeObjectURL(p.src);ed.close();goBack()};
ed.addEventListener('cancel',e=>{e.preventDefault();close()});
ed.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close()});
addEventListener('beforeunload',e=>{if(ed.open&&dirty){e.preventDefault();e.returnValue=''}});
const counts=()=>{$('#tcount').textContent=`${ef.elements.title.value.length} / 80`;$('#bcount').textContent=`${ef.elements.body.value.length} / 5000`};
ef.addEventListener('input',e=>{dirty=true;counts();if(e.target.name==='link'){clearTimeout(ltimer);ltimer=setTimeout(fetchLink,e.inputType==='insertFromPaste'?0:700)}preview()});

/* link: paste an Instagram / YouTube / article address and the title and picture come in by themselves */
const linkOk=u=>/^https?:\/\/[^\s/?#]+\.[^\s]+$/i.test(u);
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(er){return ''}};
async function fetchLink(){
  const u=ef.elements.link.value.trim(),my=++lseq;
  if(!u){lmeta=null;drawLink();preview();return}
  if(!linkOk(u)){lmeta=null;drawLink('주소는 https:// 로 시작해야 해요.');preview();return}
  if(lmeta&&lmeta.src===u)return;
  drawLink('미리보기를 불러오는 중…');
  const {data,error}=await sb.rpc('news_link_preview',{p_url:u});
  if(my!==lseq)return;
  if(error){lmeta={src:u,url:u,site:host(u)};drawLink(/확인해|열 수 없는/.test(error.message)?error.message:'미리보기를 못 가져왔어요. 링크는 그대로 올라가요.');preview();return}
  lmeta={...data,src:u};
  if(!ef.elements.title.value.trim()&&lmeta.title&&lmeta.title!=='인스타그램 게시물'){ef.elements.title.value=lmeta.title.slice(0,80);counts()}
  drawLink(data.ok===false&&!data.title?'제목과 사진은 못 가져왔어요. 링크는 그대로 올라가요.':'');preview();
}
const linkCard=(m,big)=>m?`<span class="lcard${big?' big':''}${m.image?'':' noimg'}">${m.image?`<span class="li"><img src="${esc(pic(m.image))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`:''}<span class="lt"><small>${esc(m.site||host(m.url||''))}</small><b>${esc(m.title||m.url||'')}</b>${m.desc?`<em>${esc(m.desc)}</em>`:''}</span></span>`:'';
function drawLink(note){
  const el=$('#lpv');const m=lmeta;
  if(!m&&!note){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  el.innerHTML=`${m?linkCard(m):''}${note?`<p class="sub">${esc(note)}</p>`:''}${m?'<button type="button" class="lx" aria-label="링크 빼기">×</button>':''}`;
}
$('#lpv').addEventListener('click',e=>{if(e.target.closest('.lx')){ef.elements.link.value='';lmeta=null;lseq++;dirty=true;drawLink();preview()}});

function drawPhotos(){
  const ig=cur&&cur.source==='ig';
  $('#plist').innerHTML=photos.map((p,i)=>`<figure class="pt" data-i="${i}"><img src="${esc(p.src)}" alt="${i+1}번째 사진">${i?'':'<span class="cov">대표</span>'}${ig?'':`<div class="pto"><button type="button" data-p="l" aria-label="앞으로" ${i?'':'disabled'}>←</button><button type="button" data-p="r" aria-label="뒤로" ${i<photos.length-1?'':'disabled'}>→</button><button type="button" data-p="x" aria-label="빼기">×</button></div>`}</figure>`).join('')||'<p class="sub">사진 없이 올리면 분류 이름이 대표 이미지로 보여요.</p>';
  $('#padd').classList.toggle('full',photos.length>=MAX_PHOTOS);
}
$('#plist').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;const i=+b.closest('.pt').dataset.i;
  if(b.dataset.p==='x'){const [p]=photos.splice(i,1);p.file&&URL.revokeObjectURL(p.src)}
  else{const j=b.dataset.p==='l'?i-1:i+1;[photos[i],photos[j]]=[photos[j],photos[i]]}
  dirty=true;drawPhotos();preview()});
$('#pfile').addEventListener('change',async e=>{
  const all=[...e.target.files],was=photos;e.target.value='';const files=await okImgs(all);if(photos!==was||!ed.open||!files.length)return;
  const room=MAX_PHOTOS-photos.length;if(files.length>room)toast(`사진은 ${MAX_PHOTOS}장까지예요. 앞의 ${room}장만 넣었어요.`,1);
  for(const f of files.slice(0,Math.max(0,room)))photos.push({file:f,src:URL.createObjectURL(f)});
  dirty=true;drawPhotos();preview();
});

/* the same card and text the site will show */
function preview(){
  const img=photos[0]||(lmeta&&lmeta.image?{src:pic(lmeta.image)}:null);const title=ef.elements.title.value.trim()||'제목을 적어 주세요';
  $('#pvcard').innerHTML=`<div class="post"><div class="ph">${img?`<img src="${esc(img.src)}" alt="">`:`<span class="noimg">${esc(cat)}</span>`}${ef.elements.pinned.checked?'<span class="badge-r pin">공지</span>':''}${photos.filter(p=>!isThumb(p.url)).length>1?`<span class="badge-n">${photos.filter(p=>!isThumb(p.url)).length}</span>`:''}</div><div><span class="k">${esc(cat)}</span><h3 class="clamp2">${esc(title)}</h3><time>${esc(ef.elements.date.value?ef.elements.date.value.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일'):'')}</time></div></div>`;
  const pb=$('#pvbody'),bt=ef.elements.body.value.trim();
  pb.innerHTML=`${bt?`<span class="pvt">${esc(ef.elements.body.value)}</span>`:''}${lmeta?linkCard(lmeta,true):''}`;
  pb.hidden=!bt&&!lmeta;
}

/* photos are shrunk to 1600px and re-encoded in the browser: smaller files, and the location data inside the photo is dropped */
async function shrink(file,max=MAX_SIDE){
  let src;
  try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(er){src=await new Promise((res,rej)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};i.src=u})}
  const w0=src.width,h0=src.height,s=Math.min(1,max/Math.max(w0,h0)),w=Math.round(w0*s),h=Math.round(h0*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);src.close&&src.close();
  let b=await new Promise(r=>c.toBlob(r,'image/webp',.86));
  if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));
  if(!b)throw new Error('encode');return b;
}
const storagePath=u=>{const m=String(u).match(/\/storage\/v1\/object\/public\/news\/(.+)$/);return m?decodeURIComponent(m[1]):null};
const newId=d=>`w-${d.replaceAll('-','').slice(2)}-${Math.random().toString(36).slice(2,6)}`;

ef.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const title=ef.elements.title.value.trim(),date=ef.elements.date.value;
  if(!title){toast('제목을 적어 주세요.',1);ef.elements.title.focus();return}
  if(!date){toast('날짜를 골라 주세요.',1);$('#emore').open=true;ef.elements.date.focus();return}
  busy=true;const btn=$('#esave');btn.disabled=true;
  const id=cur?cur.id:newId(date);
  try{
    if(cur){const {data:now,error:ce}=await sb.from('news').select('updated_at').eq('id',id).maybeSingle();if(ce)throw ce;
      if(now&&now.updated_at!==cur.updated_at&&!confirm('다른 운영진이 이 글을 먼저 고쳤어요. 내 내용으로 덮어쓸까요?'))return}
    const images=[];let k=0;
    for(const p of photos){
      if(!p.file){images.push(p.url);continue}
      $('#estat').textContent=`사진 올리는 중… ${++k} / ${photos.filter(x=>x.file).length}`;
      let blob;try{blob=await shrink(p.file)}catch(er){throw new Error(`${p.file.name} 사진을 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.`)}
      const ext=blob.type==='image/webp'?'webp':'jpg',path=`${date.slice(0,7)}/${id}-${Date.now().toString(36)}${k}.${ext}`;
      const {error}=await sb.storage.from('news').upload(path,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
      if(error)throw error;
      images.push(sb.storage.from('news').getPublicUrl(path).data.publicUrl);
    }
    $('#estat').textContent='저장하는 중…';
    const link=ef.elements.link.value.trim();
    if(link&&!linkOk(link))throw new Error('링크 주소를 확인해 주세요. https:// 로 시작해야 해요.');
    const apply=ef.elements.apply.value.trim();
    if(apply&&!/^https:\/\/united\.musc\.kr\/\S*$/.test(apply))throw new Error('UNITED 신청 링크는 https://united.musc.kr/ 로 시작해야 해요. UNITED 운영 앱에서 「신청 링크 복사」로 복사해 주세요.');
    if(link&&(!lmeta||lmeta.src!==link)){$('#estat').textContent='링크 미리보기 불러오는 중…';await fetchLink()}
    const row={apply_url:apply||null,category:cat,title,date,body:ef.elements.body.value.replace(/\r/g,'').trim(),visible:ef.elements.visible.checked,pinned:ef.elements.pinned.checked,
      link:link||null,link_meta:link&&lmeta?{kind:lmeta.kind||'web',url:lmeta.url||link,title:lmeta.title||null,desc:lmeta.desc||null,image:lmeta.image||null,site:lmeta.site||host(link),post:lmeta.post||null}:null};
    if(!(cur&&cur.source==='ig'))row.images=images;
    const {error}=cur?await sb.from('news').update(row).eq('id',id):await sb.from('news').insert({id,source:'site',type:'post',...row});
    if(error)throw error;
    const was=cur,old=was&&Object.fromEntries(Object.keys(row).map(k=>[k,was[k]??null]));
    log(cur?'소식 수정':'소식 올림',id,{title});
    for(const p of photos)p.file&&URL.revokeObjectURL(p.src);
    dirty=false;busy=false;ed.close();await loadNews();
    const clean=()=>was&&dropPics(was.images||[]);
    if(backTo()){clean();goBack();return}
    const hid=row.visible?'':' 지금은 사이트에서 숨겨져 있어요.';
    if(!was){toast(hid?'저장했어요.'+hid:'올렸어요. 사이트에 바로 보여요.');return}
    toast('저장했어요.'+(hid||' 사이트에 바로 보여요.'),0,async()=>{const {error}=await sb.from('news').update(old).eq('id',id);if(error){fail('되돌리지 못했어요.',error);return}
      log('소식 되돌림',id,{title:old.title});await loadNews();if(row.images)dropPics(row.images);toast('되돌렸어요.')},clean);
  }catch(er){if(/사진|링크/.test(er.message||'')){toast(er.message,1);if(/링크/.test(er.message))$('#emore').open=true}else fail(/link/.test(er.message||'')?'링크 칸이 아직 준비되지 않았어요. Supabase에서 004 SQL을 먼저 실행해 주세요.':'저장하지 못했어요.',er)}
  finally{busy=false;btn.disabled=false;$('#estat').textContent=''}
});
$('#edel').addEventListener('click',async()=>{
  if(!cur||cur.source!=='site')return;
  if(!confirm(`“${cur.title}” 소식을 지울까요? 사진까지 함께 지워지고 되돌릴 수 없어요.\n잠시 내리기만 하려면 ‘숨기기’를 쓰세요.`))return;
  busy=true;const {error}=await sb.from('news').delete().eq('id',cur.id);busy=false;
  if(error){fail('지우지 못했어요.',error);return}
  const paths=(cur.images||[]).map(storagePath).filter(Boolean);if(paths.length)sb.storage.from('news').remove(paths);
  log('소식 삭제',cur.id,{title:cur.title});dirty=false;ed.close();await loadNews();if(!goBack())toast('지웠어요.');
});

/* ---------- 문의 (contact form) ---------- */
async function loadInq(){
  const {data,error}=await sb.from('inquiry').select('*').order('created_at',{ascending:false}).limit(1000);
  if(error){if(/inquiry/.test(error.message||'')&&/exist|schema cache/.test(error.message||'')){$('#ilist').innerHTML='<p class="empty">문의 저장소가 아직 없어요. Supabase에서 005_inquiry.sql을 먼저 실행해 주세요.</p>';return}fail('문의를 불러오지 못했어요.',error);return}
  INQ=data;drawInq();
}
/* reply in the mail app from contact@musc.kr, quoting the question */
const replyHref=v=>`mailto:${encodeURIComponent(v.email)}?subject=${encodeURIComponent(`Re: [${v.kind}] ${v.title}`)}&body=${encodeURIComponent(`${v.name?v.name+'님, ':''}안녕하세요.\n대한민국 맨체스터 유나이티드 공식 서포터즈입니다.\n\n\n\n---- 보내 주신 문의 (${ftime(v.created_at)}, 접수 번호 ${v.id}) ----\n${v.body}`)}`;
function drawInq(){
  const open=INQ.filter(v=>!v.done).length;$('#inqN').hidden=!open;$('#inqN').textContent=open;
  const f=['새 문의','처리 완료','전체',...KINDS],cnt=k=>k==='전체'?INQ.length:k==='새 문의'?open:k==='처리 완료'?INQ.length-open:INQ.filter(v=>v.kind===k).length;
  $('#ifilter').innerHTML=f.map((k,i)=>`${i===3?'<i class="sep"></i>':''}<button type="button" aria-pressed="${k===inf}" data-f="${k}">${k}<span>${cnt(k)}</span></button>`).join('');
  const list=INQ.filter(v=>inf==='전체'||(inf==='새 문의'?!v.done:inf==='처리 완료'?v.done:v.kind===inf));
  $('#ilist').innerHTML=list.map(v=>`<article class="vc iq${v.done?' done':''}" data-id="${v.id}">
    <header><span class="tag">${esc(v.kind)}</span><span class="no">#${v.id}</span><time>${ftime(v.created_at)}</time><label class="chk"><input type="checkbox" data-op="done" ${v.done?'checked':''}> 처리 완료</label></header>
    <h3>${esc(v.title)}</h3>
    <p class="from">${v.name?`<b>${esc(v.name)}</b> · `:''}<a href="mailto:${esc(encodeURIComponent(v.email))}">${esc(v.email)}</a></p>
    <p>${esc(v.body)}</p>
    <div class="vm"><textarea data-op="memo" rows="1" maxlength="1000" placeholder="운영진 메모 (문의한 분에게는 보이지 않아요)">${esc(v.memo||'')}</textarea><a class="btn sm" href="${esc(replyHref(v))}" data-op="reply">메일로 답장</a><button type="button" class="del" data-op="del">삭제</button></div>
  </article>`).join('')||`<p class="empty">${inf==='새 문의'?'새로 들어온 문의가 없어요. 모두 확인했어요.':'해당하는 문의가 없어요.'}</p>`;
}
$('#ifilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){inf=b.dataset.f;drawInq()}});
$('#ilist').addEventListener('change',async e=>{
  const el=e.target,v=INQ.find(x=>String(x.id)===el.closest('.vc').dataset.id);if(!v)return;
  if(el.dataset.op==='done'){const {error}=await sb.from('inquiry').update({done:el.checked}).eq('id',v.id);if(error){el.checked=!el.checked;fail('저장하지 못했어요.',error);return}
    v.done=el.checked;log(v.done?'문의 처리 완료':'문의 다시 열기','inquiry#'+v.id);setTimeout(drawInq,350)}
  if(el.dataset.op==='memo'){const memo=el.value.trim()||null;if(memo===(v.memo||null))return;const {error}=await sb.from('inquiry').update({memo}).eq('id',v.id);if(error){fail('메모를 저장하지 못했어요.',error);return}
    v.memo=memo;log('문의 메모','inquiry#'+v.id);toast('메모를 저장했어요.')}
});
$('#ilist').addEventListener('click',async e=>{
  const r=e.target.closest('[data-op=reply]');if(r){const v=INQ.find(x=>String(x.id)===r.closest('.vc').dataset.id);if(v&&!v.done)toast('답장을 보낸 뒤 처리 완료에 체크해 주세요.');return}
  const b=e.target.closest('[data-op=del]');if(!b)return;const v=INQ.find(x=>String(x.id)===b.closest('.vc').dataset.id);
  if(!confirm('이 문의를 지울까요? 되돌릴 수 없어요.'))return;
  const {error}=await sb.from('inquiry').delete().eq('id',v.id);if(error){fail('지우지 못했어요.',error);return}
  log('문의 삭제','inquiry#'+v.id,{kind:v.kind});INQ=INQ.filter(x=>x!==v);drawInq();toast('지웠어요.')});

/* ---------- VOC ---------- */
async function loadVoc(){
  const {data,error}=await sb.from('voc').select('*').order('created_at',{ascending:false}).limit(1000);
  if(error){fail('VOC를 불러오지 못했어요.',error);return}
  VOC=data;drawVoc();
}
function drawVoc(){
  const open=VOC.filter(v=>!v.done).length;$('#vocN').hidden=!open;$('#vocN').textContent=open;
  const f=['새 의견','처리 완료','전체',...TOPICS],cnt=k=>k==='전체'?VOC.length:k==='새 의견'?open:k==='처리 완료'?VOC.length-open:VOC.filter(v=>v.topic===k).length;
  $('#vfilter').innerHTML=f.map((k,i)=>`${i===3?'<i class="sep"></i>':''}<button type="button" aria-pressed="${k===vf}" data-f="${k}">${k}<span>${cnt(k)}</span></button>`).join('');
  const list=VOC.filter(v=>vf==='전체'||(vf==='새 의견'?!v.done:vf==='처리 완료'?v.done:v.topic===vf));
  $('#vlist').innerHTML=list.map(v=>`<article class="vc${v.done?' done':''}" data-id="${v.id}">
    <header><span class="tag">${esc(v.topic)}</span><time>${ftime(v.created_at)}</time><label class="chk"><input type="checkbox" data-op="done" ${v.done?'checked':''}> 처리 완료</label></header>
    <p>${esc(v.body)}</p>
    <div class="vm"><textarea data-op="memo" rows="1" maxlength="1000" placeholder="운영진 메모 (사이트에는 보이지 않아요)">${esc(v.memo||'')}</textarea><button type="button" class="del" data-op="del">삭제</button></div>
  </article>`).join('')||`<p class="empty">${vf==='새 의견'?'새로 들어온 의견이 없어요. 모두 확인했어요.':'해당하는 의견이 없어요.'}</p>`;
}
$('#vfilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){vf=b.dataset.f;drawVoc()}});
$('#vlist').addEventListener('change',async e=>{
  const el=e.target,v=VOC.find(x=>String(x.id)===el.closest('.vc').dataset.id);if(!v)return;
  if(el.dataset.op==='done'){const {error}=await sb.from('voc').update({done:el.checked}).eq('id',v.id);if(error){el.checked=!el.checked;fail('저장하지 못했어요.',error);return}
    v.done=el.checked;log(v.done?'VOC 처리 완료':'VOC 다시 열기','voc#'+v.id);setTimeout(drawVoc,350)}
  if(el.dataset.op==='memo'){const memo=el.value.trim()||null;if(memo===(v.memo||null))return;const {error}=await sb.from('voc').update({memo}).eq('id',v.id);if(error){fail('메모를 저장하지 못했어요.',error);return}
    v.memo=memo;log('VOC 메모','voc#'+v.id);toast('메모를 저장했어요.')}
});
$('#vlist').addEventListener('click',async e=>{const b=e.target.closest('[data-op=del]');if(!b)return;const v=VOC.find(x=>String(x.id)===b.closest('.vc').dataset.id);
  if(!confirm('이 의견을 지울까요? 되돌릴 수 없어요.'))return;
  const {error}=await sb.from('voc').delete().eq('id',v.id);if(error){fail('지우지 못했어요.',error);return}
  log('VOC 삭제','voc#'+v.id,{topic:v.topic});VOC=VOC.filter(x=>x!==v);drawVoc();toast('지웠어요.')});

/* ---------- members (board) ---------- */
const badge=b=>b?`<i class="bdg b-${String(b).toLowerCase()}">${b==='EXPIRED'?'만료':esc(b)}</i>`:'<span class="sub">-</span>';
/* default last day of a membership: what 신청 설정 says; before that is loaded, the next May 31 */
const seasonEnd=()=>{if(CFG&&CFG.until)return CFG.until;const [y,m]=today().split('-').map(Number);return `${m>5?y+1:y}-05-31`};
const TIERS=[['RED','RED · 구단 공식 회원'],['BLACK','BLACK · 서포터즈 멤버십'],['GOLD','GOLD · VIP']];  /* 등급은 셋. 게시판 관리 권한은 등급과 따로인 STAFF 체크 */
const banText=m=>!m.banned_until||new Date(m.banned_until)<new Date()?'':/^infinity$/i.test(m.banned_until)||new Date(m.banned_until).getFullYear()>9000?'영구 정지':`${ftime(m.banned_until)}까지 정지`;
let REQ=[],MEM=[],REP=[],WORDS=[];
async function loadRequests(){
  const {data,error}=await sb.from('board_requests').select('*').eq('status','pending').order('created_at');
  if(error){console.warn(error);$('#rlist').innerHTML=`<p class="empty">신청을 불러오지 못했어요. ${whyH(error)}</p>`;return}
  REQ=data;memDot();$('#reqCount').textContent=REQ.length?REQ.length+'건':'';
  $('#rlist').innerHTML=REQ.map(r=>`<article class="rq" data-id="${r.id}">
    <header><b>${esc(r.nickname||'(별명 없음)')}</b><span class="sub">${esc(r.provider==='kakao'?'카카오':r.provider==='google'?'구글':r.provider||'')}${r.email?' · '+esc(r.email):''}</span><time class="sub">${ftime(r.created_at)} 신청</time></header>
    <dl>${r.name&&r.name!=='-'?`<dt>이름</dt><dd>${esc(r.name)}</dd>`:''}<dt>멤버십 번호</dt><dd>${/^\d{4}$/.test(r.member_no)?`XXXX-<b>${esc(r.member_no)}</b>-XXXX`:esc(r.member_no)}</dd><dt>생년월일</dt><dd>${esc(r.birth?fdate(r.birth):'-')}</dd></dl>${r.note?`<p class="sub">${esc(r.note)}</p>`:''}
    <div class="rqa"><button type="button" class="btn sec2 sm" data-op="recheck">UNITED로 다시 확인</button><label>등급<select data-k="tier">${TIERS.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label><label>유효 기간<input type="date" data-k="until" value="${seasonEnd()}"></label>
      <span class="sp"></span><button type="button" class="btn sec2 sm" data-op="no">반려</button><button type="button" class="btn sm" data-op="ok">승인</button></div>
  </article>`).join('')||'<p class="empty">기다리는 신청이 없어요.</p>';
}
$('#rlist').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b)return;const card=b.closest('.rq'),id=+card.dataset.id;
  let args;
  if(b.dataset.op==='recheck'){b.disabled=true;const {data,error}=await sb.rpc('board_recheck',{p_id:id});b.disabled=false;
    if(error){fail('확인하지 못했어요.',error);return}
    const s=data&&data.status;toast({approved:`UNITED에서 확인됐어요. ${data.tier} 회원으로 승인했어요.`,nomatch:'UNITED 명단과 맞지 않아요. 직접 확인해 주세요.',register_first:'아직 UNITED에 카드를 등록하지 않은 회원이에요.',taken:'이미 다른 계정이 쓰는 멤버십 번호예요.',test:'테스트 번호예요. 승인하지 않았어요.',manual:'예전 방식 신청이라 직접 확인해 주세요.',nokey:'Supabase Vault에 UNITED 열쇠가 아직 없어요.'}[s]||'UNITED가 지금 대답하지 않아요. 잠시 뒤 다시 눌러 주세요.',s!=='approved');
    if(s==='approved'){loadRequests();loadMembers()}return}
  if(b.dataset.op==='ok'){const tier=card.querySelector('[data-k=tier]').value,until=card.querySelector('[data-k=until]').value;
    if(!until){toast('유효 기간을 골라 주세요.',1);return}args={p_id:id,p_ok:true,p_tier:tier,p_until:until,p_note:null}}
  else{const note=prompt('반려 사유를 적어 주세요. 신청한 회원에게 알림으로 가요.\n예) 멤버십 번호와 이름이 명단과 달라요');if(note===null)return;args={p_id:id,p_ok:false,p_tier:null,p_until:null,p_note:note.trim()||null}}
  b.disabled=true;const {error}=await sb.rpc('board_review',args);b.disabled=false;
  if(error){fail('처리하지 못했어요.',error);return}
  toast(args.p_ok?'승인했어요. 회원에게 알림이 갔어요.':'반려했어요.');loadRequests();loadMembers();
});

const APP_ST={wait:'입금 대기',paid:'입금 확인',approved:'승인',issued:'카드 발급',cancelled:'취소',rejected:'반려'};
const avUrl=a=>`${SUPA_URL}/storage/v1/object/public/avatar/${a}`;
const banned=m=>!!banText(m);
/* filters: what the admin wants to find most — people who signed up but hold no membership */
const MFIL=[['all','전체',()=>true],['none','멤버십 없음',m=>!m.tier&&!m.is_staff],['dup','중복 의심',m=>dupOf(m).length>0],['general','일반 회원',m=>!m.tier&&!m.is_staff&&!m.admin_account&&!!(m.member_name||m.united_at)],['united','UNITED 씀',m=>!!m.united_at],['applied','신청 중',m=>!m.tier&&['wait','paid','approved'].includes(m.app_status)],
  ['RED','RED',m=>m.badge==='RED'],['BLACK','BLACK',m=>m.badge==='BLACK'],['GOLD','GOLD',m=>m.badge==='GOLD'],['STAFF','STAFF',m=>m.is_staff],
  ['EXPIRED','만료',m=>m.badge==='EXPIRED'],['ban','정지',banned],['flag','확인 필요',m=>!!m.nick_flag||!!m.avatar_new]];
let mf='all',mpage=0;const PER=15;const FULL_NO=/^\d{4}-\d{4}-\d{4}$/;
async function loadMembers(){
  const {data,error}=await sb.from('board_members').select('*').order('created_at',{ascending:false});
  if(error){console.warn(error);$('#mbody').innerHTML=`<tr><td colspan="7" class="empty">회원 목록을 불러오지 못했어요. ${whyH(error)}</td></tr>`;return}
  MEM=data;drawMembers();loadPhotos();
}
const ago=t=>{if(!t)return '기록 없음';const d=Math.floor((Date.now()-new Date(t))/864e5);return d<1?'오늘':d<30?`${d}일 전`:ftime(t).slice(0,8)};
const prov=m=>m.provider==='kakao'?'카카오':m.provider==='google'?'구글':m.provider||'-';
function memCell(m){
  if(m.badge&&m.badge!=='EXPIRED')return badge(m.badge)+(m.badge==='STAFF'&&m.tier?` <small class="sub">${esc(m.tier)}</small>`:'');
  const st=m.app_status?`<br><small class="sub">신청: ${esc(APP_ST[m.app_status]||m.app_status)}${m.app_kind?` · ${m.app_kind==='official'?'RED':'BLACK'}`:''}</small>`:'<br><small class="sub">신청 안 함</small>';
  return (m.badge==='EXPIRED'?badge(m.badge):'<i class="bdg b-none">없음</i>')+st;
}
/* 같은 사람이 카카오 · 구글로 따로 가입한 것 같은 계정: 이메일이나 이름(멤버십 이름)이 같아요 */
const dupKey=m=>[m.email&&'e:'+m.email.toLowerCase(),m.member_name&&'n:'+m.member_name.replace(/\s+/g,'').toLowerCase()].filter(Boolean);
const dupOf=m=>{const ks=dupKey(m);return MEM.filter(o=>o.id!==m.id&&dupKey(o).some(k=>ks.includes(k)))};
function drawMembers(){
  const q=($('#msearch').value||'').trim().toLowerCase();
  const fil=(MFIL.find(f=>f[0]===mf)||MFIL[0])[2];
  $('#mfilter').innerHTML=MFIL.map(([k,t,fn])=>{const n=MEM.filter(fn).length;return k!=='all'&&!n&&k!==mf?'':`<button type="button" aria-pressed="${k===mf}" data-f="${k}">${t}<span>${n}</span></button>`}).join('');
  const list=MEM.filter(fil).filter(m=>!q||[m.nickname,m.member_name,m.login_name,m.email,m.member_no].some(v=>String(v||'').toLowerCase().includes(q)));
  $('#memCount').textContent=MEM.length?MEM.length+'명':'';
  const pages=Math.max(1,Math.ceil(list.length/PER));mpage=Math.min(mpage,pages-1);
  drawPager(pages,list.length);
  $('#mbody').innerHTML=list.slice(mpage*PER,mpage*PER+PER).map(m=>`<tr data-id="${m.id}"><td><span class="mwho"><span class="mav" aria-hidden="true">${m.avatar?`<img src="${esc(avUrl(m.avatar))}" alt="" loading="lazy">`:esc([...(m.nickname||'?')][0])}</span><span><b>${esc(m.nickname||'(별명 없음)')}</b>${m.admin_account?' <i class="bdg b-staff">운영진</i>':''}${m.united_at?' <i class="bdg b-uni" title="UNITED 앱도 써요">UNITED ✓</i>':''}${m.member_name?`<br><small class="sub">${esc(m.member_name)}</small>`:m.login_name?`<br><small class="sub" title="멤버십 이름이 없어서 UNITED 카드에는 이 로그인 이름이 나와요">${esc(m.login_name)} (${esc(prov(m))} 이름)</small>`:''}${dupOf(m).length?`<br><small class="redt" title="이메일이나 이름이 같은 계정이 또 있어요. 둘 중 안 쓰는 계정은 '열기 › 회원 삭제'로 지울 수 있어요">같은 사람 계정이 ${dupOf(m).length}개 더 있어요: ${esc(dupOf(m).map(o=>`${o.nickname||'(별명 없음)'} · ${prov(o)}`).join(', '))}</small>`:''}${m.nick_flag?`<br><small class="redt">별명에 금지어 “${esc(m.nick_flag)}”</small>`:''}${m.avatar_new?'<br><small class="redt">새 프로필 사진 확인 전</small>':''}</span></span></td>
    <td>${memCell(m)}</td><td>${m.tier_until?fdate(m.tier_until):'-'}</td><td class="nw">${esc(m.member_no||'-')}${m.member_no&&!FULL_NO.test(m.member_no)?'<br><small class="redt">전체 번호 넣어 주세요</small>':''}</td>
    <td><span class="sub">${esc(prov(m))}</span></td>
    <td>${m.warnings?`경고 ${m.warnings}`:''}${m.warnings&&banText(m)?'<br>':''}${banText(m)?`<b class="redt">${esc(banText(m))}</b>`:''}${!m.warnings&&!banText(m)?'<span class="sub">-</span>':''}</td>
    <td><button type="button" class="mbtn" data-op="open" aria-expanded="false">관리</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">해당하는 회원이 없어요.</td></tr>';
}
/* 15 at a time: page buttons under the table */
function drawPager(pages,total){
  const pg=$('#mpager');if(pages<2){pg.hidden=true;pg.innerHTML='';return}
  pg.hidden=false;
  const s=Math.max(0,Math.min(mpage-3,pages-7)),e=Math.min(pages,s+7);
  const nums=[];for(let i=s;i<e;i++)nums.push(`<button type="button" data-p="${i}" ${i===mpage?'aria-current="page"':''}>${i+1}</button>`);
  pg.innerHTML=`<button type="button" data-p="${mpage-1}" ${mpage?'':'disabled'} aria-label="이전 쪽">‹ 이전</button>${nums.join('')}<button type="button" data-p="${mpage+1}" ${mpage<pages-1?'':'disabled'} aria-label="다음 쪽">다음 ›</button><span class="sub">${mpage*PER+1}–${Math.min(total,mpage*PER+PER)} / ${total}명</span>`;
}
$('#mpager').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||b.disabled)return;mpage=+b.dataset.p;drawMembers();$('#mfilter').scrollIntoView({block:'start',behavior:'smooth'})});
$('#msearch').addEventListener('input',()=>{mpage=0;drawMembers()});
$('#mfilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){mf=b.dataset.f;mpage=0;drawMembers()}});

/* photo review: new profile photos and board photos wait here until someone looks at them */
let PQ={avatars:[],posts:[]};
const memDot=()=>{const n=REQ.length+PQ.avatars.length+PQ.posts.length;$('#memN').hidden=!n;$('#memN').textContent=n};
async function loadPhotos(){
  const {data,error}=await sb.rpc('board_photo_queue');
  if(error){console.warn(error);$('#pq').innerHTML=`<p class="empty">사진 목록을 불러오지 못했어요. ${whyH(error)}</p>`;return}
  PQ=data||{avatars:[],posts:[]};const n=PQ.avatars.length+PQ.posts.length;
  $('#photoCount').textContent=n?n+'장':'';memDot();
  $('#pq').innerHTML=[...PQ.avatars.map(a=>`<figure class="pqi" data-kind="avatar" data-id="${esc(a.id)}"><a href="${esc(avUrl(a.avatar))}" target="_blank" rel="noopener"><img src="${esc(avUrl(a.avatar))}" alt="${esc(a.nickname||'회원')} 프로필 사진"></a>
      <figcaption><b>${esc(a.nickname||'(별명 없음)')}</b><small class="sub">프로필 사진${a.at?' · '+ftime(a.at):''}</small></figcaption>
      <div class="pqa"><button type="button" class="mbtn" data-op="ok">괜찮아요</button><button type="button" class="mbtn red" data-op="off">사진 내리기</button></div></figure>`),
    ...PQ.posts.map(p=>`<figure class="pqi" data-kind="post" data-id="${p.id}"><a href="${esc(p.image)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="${esc(p.title)} 사진"></a>
      <figcaption><b>${esc(p.title)}</b><small class="sub">${esc(p.nickname||'회원')} · 게시판 · ${ftime(p.created_at)}${p.hidden?' · 가려진 글':''}</small></figcaption>
      <div class="pqa"><button type="button" class="mbtn" data-op="ok">괜찮아요</button>${p.hidden?'':'<button type="button" class="mbtn red" data-op="hide">글 가리기</button>'}</div></figure>`)].join('')||'<p class="empty">확인할 새 사진이 없어요.</p>';
}
$('#pq').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b)return;const f=b.closest('.pqi'),kind=f.dataset.kind,id=f.dataset.id,op=b.dataset.op;
  let error,msg;b.disabled=true;
  if(op==='ok'){({error}=await sb.rpc('board_photo_ok',{p_kind:kind,p_id:id}));msg='확인했어요.'}
  if(op==='off'){if(!confirm('이 프로필 사진을 내릴까요? 회원에게 알림이 가요.')){b.disabled=false;return}
    ({error}=await sb.rpc('board_clear_avatar',{p_user:id}));
    if(!error){const {data:fl}=await sb.storage.from('avatar').list(id,{limit:20});const ps=(fl||[]).map(o=>`${id}/${o.name}`);if(ps.length)await sb.storage.from('avatar').remove(ps)}msg='사진을 내렸어요.'}
  if(op==='hide'){const r=prompt('글을 가리는 사유를 적어 주세요. 글쓴이에게 알림으로 가요.','부적절한 사진');if(r===null){b.disabled=false;return}
    ({error}=await sb.rpc('board_mod_post',{p_id:+id,p_action:'hide',p_arg:r.trim()||'부적절한 사진'}));
    if(!error)({error}=await sb.rpc('board_photo_ok',{p_kind:'post',p_id:id}));msg='글을 가렸어요.'}
  b.disabled=false;
  if(error){fail('처리하지 못했어요.',error);return}
  toast(msg);await loadMembers();
});

/* UNITED check: is the key in Vault, does UNITED answer, what happened to recent board checks */
$('#checkUnited').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='점검하는 중…';
  const {data:c,error}=await sb.rpc('united_check');b.disabled=false;b.textContent='UNITED 연결 점검';
  const out=$('#unitedOut');out.hidden=false;
  if(error){out.innerHTML=`<p><b class="redt">점검하지 못했어요.</b> ${whyH(error)}</p>`;console.warn(error);return}
  const a=c.answer||{};
  const conn=!c.key?['bad','UNITED 열쇠가 Supabase Vault에 없어요. 그래서 회원 확인이 전부 “확인 기다리는 신청”으로 넘어와요.']
    :a.error==='http'?['bad',`UNITED가 오류로 대답했어요 (${esc(a.status??'')}). 열쇠 값이 UNITED 쪽과 같은지, UNITED 배포가 살아 있는지 확인해 주세요.`]
    :a.error==='net'?['bad','UNITED에 닿지 않아요. 잠시 뒤 다시 점검해 주세요.']
    :a.ok===false&&a.error?['bad',`UNITED가 거절했어요: ${esc(a.error)}. 열쇠 값이 UNITED 쪽과 같은지 확인해 주세요.`]
    :['good','UNITED와 잘 연결돼 있어요. 테스트 회원(0000)으로 물어봤고 정상으로 대답했어요.'];
  const ck=Object.entries(c.checks_7d||{}).map(([k,v])=>`${esc(({match:'확인됨',nomatch:'명단과 다름',register_first:'UNITED 카드 미등록',taken:'이미 쓰는 번호',test:'테스트 번호',locked:'잠김','fallback:nokey':'열쇠 없음','fallback:http':'UNITED 오류','fallback:net':'연결 안 됨'})[k]||k)} ${v}건`).join(' · ')||'없음';
  out.innerHTML=`<p class="${conn[0]}"><b>${conn[0]==='good'?'연결 정상':'연결 문제'}</b> ${conn[1]}</p>
    <p class="sub">최근 7일 게시판 멤버 확인: ${ck} · 기다리는 신청 ${c.pending}건${c.last_sync?` · 마지막 등급 맞춤 ${ftime(c.last_sync.at)}`:''}</p>
    <p class="sub">홈페이지 /join 에서 낸 멤버십 신청은 UNITED와 따로예요. '멤버십 신청' 탭에서 '카드 발급'으로 바꾸고 멤버십 번호를 넣어야 게시판 등급이 생겨요.</p>`;
});
$('#mbody').addEventListener('click',async e=>{
  const b=e.target.closest('[data-op]');if(!b)return;const tr=b.closest('tr[data-id]')||b.closest('tr.mx').previousElementSibling;const m=MEM.find(x=>x.id===tr.dataset.id);if(!m)return;
  const op=b.dataset.op;
  if(op==='open'){const nx=tr.nextElementSibling;if(nx&&nx.classList.contains('mx')){nx.remove();b.setAttribute('aria-expanded','false');return}
    b.setAttribute('aria-expanded','true');
    tr.insertAdjacentHTML('afterend',`<tr class="mx"><td colspan="7"><div class="mxg">
      <div><h4>등급 · STAFF</h4><div class="mxf"><label>등급<select data-k="tier"><option value="">없음 (멤버 해제)</option>${TIERS.map(t=>`<option value="${t[0]}" ${m.tier===t[0]?'selected':''}>${t[1]}</option>`).join('')}</select></label>
        <label>유효 기간<input type="date" data-k="until" value="${esc(m.tier_until||seasonEnd())}"></label><label class="chk"><input type="checkbox" data-k="staff" ${m.is_staff?'checked':''}> STAFF (게시판 관리)</label></div>
        <h4>제재</h4><div class="mxf"><button type="button" class="mbtn" data-op="warn">경고</button><select data-k="days"><option value="1">1일</option><option value="7">7일</option><option value="30">30일</option><option value="0">영구</option></select><button type="button" class="mbtn red" data-op="ban">정지</button>${banText(m)?'<button type="button" class="mbtn" data-op="unban">정지 풀기</button>':''}</div>
        ${m.ban_reason&&banText(m)?`<p class="sub">정지 사유: ${esc(m.ban_reason)}</p>`:''}
        <h4>프로필</h4><div class="mxf"><label>이름<input data-k="mname" maxlength="20" value="${esc(m.member_name||'')}" placeholder="${esc(m.login_name?`비우면 ${prov(m)} 이름: ${m.login_name}`:'멤버십 이름')}" autocomplete="off"></label></div>
        <div class="mxf"><label>멤버십 번호<input data-k="mno" maxlength="14" inputmode="numeric" value="${esc(m.member_no||'')}" placeholder="0000-0000-2026" autocomplete="off"></label>${m.avatar?'<button type="button" class="mbtn red" data-op="unphoto">사진 내리기</button>':''}</div>
        <div class="mxsave"><button type="button" class="btn" data-op="saveall">저장</button><span class="sub" data-k="dirty">등급 · 유효 기간 · STAFF · 이름 · 멤버십 번호를 한 번에 저장해요.</span></div>
        <h4>계정</h4>${m.id===me.id?'<p class="sub">지금 로그인한 내 계정이라 지울 수 없어요.</p>':m.admin_account?'<p class="sub">운영진 계정은 여기서 지울 수 없어요.</p>':'<div class="mxf"><button type="button" class="mbtn red" data-op="del">회원 삭제</button><span class="sub">로그인 계정 · 글 · 댓글 · 사진 · 멤버십 신청서가 모두 지워지고 되돌릴 수 없어요.</span></div>'}</div>
      <div><h4>정보</h4><dl class="mxi"><dt>로그인</dt><dd>${esc(prov(m))}${m.email?` · ${esc(m.email)}`:''}</dd><dt>가입</dt><dd>${m.created_at?ftime(m.created_at):'-'}</dd><dt>최근 접속</dt><dd>${m.last_login?`${esc(ago(m.last_login))} <span class="sub">(${ftime(m.last_login)})</span>`:'기록 없음'}</dd><dt>글 · 댓글</dt><dd>글 ${m.posts} · 댓글 ${m.comments}</dd></dl>
        <h4>기록</h4><div class="mxh" data-k="hist"><p class="sub">불러오는 중…</p></div></div></div></td></tr>`);
    const mx=tr.nextElementSibling;
    mx.addEventListener('input',e=>{if(!e.target.closest('[data-k=tier],[data-k=until],[data-k=staff],[data-k=mname],[data-k=mno]'))return;mx.classList.add('dirty');mx.querySelector('[data-k=dirty]').textContent='저장하지 않은 변경이 있어요. 저장을 눌러 주세요.'});
    mx.addEventListener('change',e=>{if(e.target.matches('[data-k=tier],[data-k=until],[data-k=staff]'))e.target.dispatchEvent(new Event('input',{bubbles:true}))});
    const [h,s]=await Promise.all([sb.from('board_nick_history').select('*').eq('user_id',m.id).order('at',{ascending:false}),sb.from('board_sanctions').select('*').eq('user_id',m.id).order('at',{ascending:false})]);
    if(!mx||!mx.isConnected)return;  /* closed or redrawn while loading */
    const box=mx.querySelector('[data-k=hist]');if(!box)return;
    const items=[...(h.data||[]).map(x=>({at:x.at,t:x.old_nick?`별명 ${esc(x.old_nick)} → ${esc(x.new_nick)}`:`별명 ${esc(x.new_nick)}으로 시작`})),
      ...(s.data||[]).map(x=>({at:x.at,t:`${x.kind==='warn'?'경고':x.kind==='ban'?(x.days?x.days+'일 정지':'영구 정지'):'정지 해제'}${x.reason?' · '+esc(x.reason):''} <span class="sub">(${esc(x.actor)})</span>`}))].sort((a,b)=>String(b.at).localeCompare(a.at));
    box.innerHTML=items.map(i=>`<p><time class="sub">${ftime(i.at)}</time> ${i.t}</p>`).join('')||'<p class="sub">아직 기록이 없어요.</p>';
    return}
  const row=b.closest('tr.mx');const v=k=>row.querySelector(`[data-k=${k}]`);
  let error,msg;
  if(op==='saveall'){
    const tier=v('tier').value||null,until=tier?v('until').value:null,staff=v('staff').checked,nm=v('mname').value.trim(),raw=v('mno').value.trim(),d=raw.replace(/\D/g,'');
    if(tier&&!until){toast('유효 기간을 골라 주세요.',1);v('until').focus();return}
    if(raw&&d.length!==12){toast('멤버십 번호는 0000-0000-2026처럼 숫자 12자리로 넣어 주세요.',1);v('mno').focus();return}
    const jobs=[],done=[];
    if(tier!==(m.tier||null)||(tier&&until!==m.tier_until)||staff!==!!m.is_staff){jobs.push(sb.rpc('board_set_member',{p_user:m.id,p_tier:tier,p_until:until,p_staff:staff}));done.push('등급')}
    if(nm!==(m.member_name||'')){jobs.push(sb.rpc('board_set_member_name',{p_user:m.id,p_name:nm||null}));done.push('이름')}
    if(raw!==(m.member_no||'')){jobs.push(sb.rpc('board_set_member_no',{p_user:m.id,p_no:raw||null}));done.push('멤버십 번호')}
    if(!jobs.length){toast('바뀐 내용이 없어요.');return}
    b.disabled=true;b.textContent='저장 중…';
    const rs=await Promise.all(jobs);b.disabled=false;b.textContent='저장';
    const bad=rs.findIndex(r=>r.error);
    if(bad>=0){fail(`${done[bad]}을(를) 저장하지 못했어요.`,rs[bad].error);return}
    msg=`${done.join(' · ')} 저장했어요.`}
  if(op==='warn'){const r=prompt(`${m.nickname||'회원'}님에게 보낼 경고 사유`);if(!r||!r.trim())return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'warn',p_days:null,p_reason:r.trim()}));msg='경고를 보냈어요.'}
  if(op==='ban'){const d=+v('days').value;const r=prompt(`${m.nickname||'회원'}님 ${d?d+'일':'영구'} 정지 사유`);if(!r||!r.trim())return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'ban',p_days:d,p_reason:r.trim()}));msg='정지했어요.'}
  if(op==='unphoto'){if(!confirm(`${m.nickname||'회원'}님의 프로필 사진을 내릴까요? 회원에게 알림이 가요.`))return;({error}=await sb.rpc('board_clear_avatar',{p_user:m.id}));
    if(!error){const {data:f}=await sb.storage.from('avatar').list(m.id,{limit:20});const ps=(f||[]).map(o=>`${m.id}/${o.name}`);if(ps.length)await sb.storage.from('avatar').remove(ps)}msg='사진을 내렸어요.'}
  if(op==='del'){const who=m.nickname||m.email||'이 회원';
    const typed=prompt(`'${who}' 회원을 완전히 지울까요?\n로그인 계정, 글 · 댓글, 프로필 사진, 멤버십 신청서와 증빙 사진이 모두 지워지고 되돌릴 수 없어요.\n\n지우려면 아래에 삭제 라고 적어 주세요.`);
    if(typed===null)return;if(typed.trim()!=='삭제'){toast('삭제 라고 적어야 지워져요. 지우지 않았어요.',1);return}
    b.disabled=true;b.textContent='지우는 중…';
    /* files first (the database cannot remove stored files by itself), then the account */
    for(const bk of ['avatar','board','proof']){try{const {data:fl}=await sb.storage.from(bk).list(m.id,{limit:100});const ps=(fl||[]).map(o=>`${m.id}/${o.name}`);if(ps.length)await sb.storage.from(bk).remove(ps)}catch(x){console.warn(bk,x)}}
    ({error}=await sb.rpc('board_delete_member',{p_user:m.id}));msg=`'${who}' 회원을 지웠어요.`;
    if(error){b.disabled=false;b.textContent='회원 삭제'}}
  if(op==='unban'){if(!confirm('정지를 풀까요?'))return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'unban',p_days:null,p_reason:null}));msg='정지를 풀었어요.'}
  if(error){fail('처리하지 못했어요.',error);return}
  toast(msg);await loadMembers();
});

/* ---------- board: reports + banned words ---------- */
async function loadReports(){
  const {data,error}=await sb.from('board_reports').select('*').order('last_at',{ascending:false});
  if(error){console.warn(error);$('#replist').innerHTML=`<p class="empty">신고함을 불러오지 못했어요. ${whyH(error)}</p>`;return}
  REP=data;$('#repN').hidden=!REP.length;$('#repN').textContent=REP.length;$('#repCount').textContent=REP.length?REP.length+'건':'';
  $('#replist').innerHTML=REP.map(r=>`<article class="rq rp" data-kind="${esc(r.kind)}" data-target="${esc(r.target)}">
    <header><span class="tag">${r.kind==='post'?'글':'댓글'}</span><b class="redt">신고 ${r.n}건</b>${r.hidden?'<span class="tag">가려짐</span>':''}<span class="sub">${esc(r.nickname||'')} · ${ftime(r.last_at)}</span>${r.post_id?`<a class="more" href="/board#/p/${r.post_id}" target="_blank" rel="noopener">게시판에서 보기 ↗</a>`:''}</header>
    <p class="pv2">${esc(String(r.preview||'(내용 없음)').slice(0,200))}</p>
    <p class="sub">사유: ${(r.reasons||[]).map(esc).join(' / ')}</p>
    <div class="rqa"><button type="button" class="btn sec2 sm" data-op="dismiss">문제없음</button>${r.hidden?'':'<button type="button" class="btn sec2 sm" data-op="hide">가리기</button>'}${r.author?'<button type="button" class="btn sec2 sm" data-op="warn">글쓴이 경고</button>':''}<span class="sp"></span><button type="button" class="btn sm danger" data-op="del">삭제</button></div>
  </article>`).join('')||'<p class="empty">새 신고가 없어요.</p>';
}
$('#replist').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b)return;const c=b.closest('.rp'),kind=c.dataset.kind,target=+c.dataset.target,r=REP.find(x=>x.kind===kind&&x.target===target);
  let error,msg;const op=b.dataset.op;
  if(op==='dismiss'){({error}=await sb.rpc('board_dismiss',{p_kind:kind,p_target:target}));msg='문제없음으로 넘겼어요. 가려졌다면 다시 보여요.'}
  if(op==='hide'){if(kind==='post'){const why=prompt('가리는 사유 (글쓴이에게 알림으로 가요)','운영 원칙에 맞지 않아 가렸어요');if(why===null)return;({error}=await sb.rpc('board_mod_post',{p_id:target,p_action:'hide',p_arg:why}))}
    else ({error}=await sb.rpc('board_mod_comment',{p_id:target,p_action:'hide'}));msg='가렸어요.'}
  if(op==='del'){const why=prompt('삭제 사유 (글쓴이에게 알림으로 가요)');if(!why||!why.trim())return;
    ({error}=await sb.rpc(kind==='post'?'board_remove_post':'board_remove_comment',{p_id:target,p_reason:why.trim()}));msg='지웠어요.'}
  if(op==='warn'){const why=prompt(`${r&&r.nickname||'회원'}님에게 보낼 경고 사유`);if(!why||!why.trim())return;({error}=await sb.rpc('board_sanction',{p_user:r.author,p_kind:'warn',p_days:null,p_reason:why.trim()}));msg='경고를 보냈어요.'}
  if(error){fail('처리하지 못했어요.',error);return}
  toast(msg);loadReports();
});
async function loadWords(){
  const {data,error}=await sb.from('banned_words').select('word').order('word');
  if(error){console.warn(error);$('#words').innerHTML=`<p class="sub">금지어를 불러오지 못했어요. ${whyH(error)}</p>`;return}
  WORDS=data.map(x=>x.word);
  $('#words').innerHTML=WORDS.map(w=>`<span class="wd">${esc(w)}<button type="button" data-w="${esc(w)}" aria-label="${esc(w)} 빼기">×</button></span>`).join('')||'<p class="sub">금지어가 없어요.</p>';
}
$('#wadd').addEventListener('submit',async e=>{e.preventDefault();const w=e.target.w.value.trim();if(!w)return;
  if(WORDS.includes(w)){toast('이미 있는 말이에요.',1);return}
  const btn=e.target.querySelector('button[type=submit]');if(btn&&btn.disabled)return;if(btn)btn.disabled=true;
  const {error}=await sb.from('banned_words').insert({word:w});if(btn)btn.disabled=false;
  if(error){if(error.code==='23505'||/duplicate key/i.test(error.message||'')){toast('이미 있는 금지어예요.',1);loadWords();return}fail('더하지 못했어요.',error);return}
  e.target.reset();log('금지어 추가',w);loadWords()});
$('#words').addEventListener('click',async e=>{const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w;
  if(!confirm(`‘${w}’를 금지어에서 뺄까요?`))return;
  const {error}=await sb.from('banned_words').delete().eq('word',w);if(error){fail('빼지 못했어요.',error);return}
  log('금지어 삭제',w);loadWords()});

/* ---------- membership applications ---------- */
const AST={wait:'입금 대기',paid:'입금 확인',approved:'승인 · 카드 준비',issued:'카드 발급 완료',cancelled:'신청 취소',rejected:'반려'};
const AFIL=[['live','진행 중'],['wait','입금 대기'],['paid','입금 확인'],['approved','승인'],['issued','발급 완료'],['closed','취소 · 반려'],['all','전체']];
let APPS=[],CFG=null,af='live';
const SUGGEST={};  /* 「번호 만들기」로 받은 번호: 목록을 다시 그려도 남아요 */
const won=n=>(+n||0).toLocaleString('ko-KR')+'원';
/* UNITED 가 실패를 알려 줄 때: 아는 것은 우리말로, 모르는 것은 코드 · 원인 그대로 */
const UERR={nokey:'UNITED 열쇠가 Vault에 없어요.',key:'UNITED 열쇠가 맞지 않아요. UNITED 쪽 열쇠와 같은지 확인해 주세요.',net:'UNITED에 닿지 않았어요. 잠시 후 다시 눌러 주세요.',http:'UNITED에 닿지 않았어요. 잠시 후 다시 눌러 주세요.',dup:'UNITED에 같은 번호(다른 생일)나 같은 사람(다른 번호)이 이미 있어요.',void:'UNITED에서 운영진이 취소한 번호라 다시 넣지 않아요.',bad:'UNITED가 내용 모양이 이상하다고 해요.',not_issued:'카드 발급 완료 상태에서만 UNITED에 넣을 수 있어요.'};
const uerr=(d,what)=>(UERR[d&&d.error]||`UNITED에서 ${what} 못했어요. (${(d&&d.error)||'알 수 없음'})`)+(d&&d.detail?` (${d.detail})`:'');
async function loadApps(){
  const [a,s]=await Promise.all([sb.from('membership_admin').select('*').order('created_at',{ascending:false}),sb.from('site_settings').select('value').eq('key','membership').maybeSingle()]);
  if(a.error){console.warn(a.error);$('#alist').innerHTML='<p class="empty">신청을 불러오지 못했어요. 멤버십 SQL(003)을 실행했는지 확인해 주세요.</p>';$('#cfgbar').innerHTML='';return}
  APPS=a.data;CFG=s.data?s.data.value:null;
  const n=APPS.filter(x=>x.status==='wait'||x.status==='paid').length;$('#appN').hidden=!n;$('#appN').textContent=n;
  drawCfg();drawApps();
}
function drawCfg(){
  const c=CFG||{};const ready=c.open&&c.account&&+c.fee_black>0;drawSeasonTop();
  $('#cfgbar').innerHTML=`<div class="cfgb${ready?' on':''}"><b>${ready?'신청 받는 중':'신청 닫힘'}</b>
    <span>${esc(c.season||'-')} 시즌 · ${c.until?fdate(c.until)+'까지':'기간 미정'}</span>
    <span>BLACK ${won(c.fee_black)} · RED ${won(c.fee_red)}${+c.post_fee?` · 우편 +${won(c.post_fee)}`:''}</span>
    <span>${c.account?`${esc(c.bank)} ${esc(c.account)} (${esc(c.holder)})`:'<b class="redt">입금 계좌가 비어 있어요</b>'}</span></div>`;
}
const inF=x=>af==='all'||(af==='live'?['wait','paid','approved'].includes(x.status):af==='closed'?['cancelled','rejected'].includes(x.status):x.status===af);
const shownApps=()=>{const q=($('#asearch').value||'').trim().toLowerCase().replace(/-/g,'');
  return APPS.filter(inF).filter(x=>!q||[x.name_ko,x.name_en,x.phone,x.email,x.nickname,x.member_no,x.official_no].some(v=>String(v||'').toLowerCase().replace(/-/g,'').includes(q)))};
function drawApps(){
  $('#afilter').innerHTML=AFIL.map(([k,t])=>`<button type="button" aria-pressed="${k===af}" data-f="${k}">${t}<span>${APPS.filter(x=>{const o=af;af=k;const r=inF(x);af=o;return r}).length}</span></button>`).join('');
  const list=shownApps();
  $('#alist').innerHTML=list.map(x=>{const off=x.kind==='official';
    const act={
      wait:`<button type="button" class="btn sm" data-op="paid">입금 확인</button><button type="button" class="btn sec2 sm" data-op="rejected">반려</button>`,
      paid:`<button type="button" class="btn sm" data-op="approved">${off?'구단 명단 확인 · 승인':'승인'}</button><button type="button" class="btn sec2 sm" data-op="wait">입금 대기로</button><button type="button" class="btn sec2 sm" data-op="rejected">반려</button>`,
      approved:`<label>UNITED 멤버십 번호<input data-k="no" placeholder="0000-0000-0000" value="${esc(SUGGEST[x.id]||x.member_no||x.pr_member_no||'')}" inputmode="numeric" maxlength="14">${x.pr_member_no&&!x.member_no&&!SUGGEST[x.id]?'<small class="sub">이미 쓰던 번호예요</small>':''}</label>${x.birth?'<button type="button" class="btn sec2 sm" data-op="mkno" title="생일로 UNITED에 새 번호를 받아 와요">번호 만들기</button>':''}<button type="button" class="btn sm" data-op="issued">카드 발급 완료</button><button type="button" class="btn sec2 sm" data-op="paid">승인 취소</button>`,
      issued:`${x.united_at?`<span class="uok">UNITED 명단 ✓ <small class="sub">${ftime(x.united_at)}</small></span>`:`<button type="button" class="btn sm" data-op="touni">UNITED 명단에 넣기</button>${x.united_err?`<small class="redt">지난번 실패: ${esc(x.united_err)}</small>`:''}`}<button type="button" class="btn sec2 sm" data-op="approved">발급 취소</button>`,
      cancelled:`<button type="button" class="btn sec2 sm" data-op="wait">다시 열기</button>`,
      rejected:`<button type="button" class="btn sec2 sm" data-op="wait">다시 열기</button>`}[x.status]||'';
    return `<article class="rq ap st-${x.status}" data-id="${x.id}">
      <header><span class="ast">${AST[x.status]||esc(x.status)}</span><span class="tag ${off?'t-red':'t-black'}">${off?'RED · 구단 공식':'BLACK · 서포터즈 멤버십'}</span>
        <b>${esc(x.name_ko)}</b><span class="sub">${esc(x.name_en)}</span><b class="fee">${won(x.fee)}</b><time class="sub">${ftime(x.created_at)} 신청</time></header>
      <dl><dt>생년월일</dt><dd>${fdate(x.birth)}</dd><dt>휴대전화</dt><dd><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a></dd><dt>응원 선수</dt><dd>${esc(x.player)}</dd>
        <dt>카드 받기</dt><dd>${x.receive==='post'?`우편 · ${esc(x.zip||'')} ${esc(x.address||'')}`:'대면 수령'}</dd>
        ${off?`<dt>구단 번호</dt><dd>${esc(x.official_no||'-')} ${x.proof?`<button type="button" class="mbtn" data-op="proof">증빙 보기</button>`:''}</dd>`:''}
        <dt>로그인</dt><dd>${esc(x.email||x.nickname||'카카오 회원')}${x.tries>1?` <span class="sub">(신청 ${x.tries}번째)</span>`:''}</dd>
        ${x.member_no?`<dt>멤버십 번호</dt><dd>${esc(x.member_no)}</dd>`:''}</dl>
      ${off&&['wait','paid'].includes(x.status)?'<p class="sub">구단 공식 명단은 매주 금요일에 업데이트돼요. 증빙과 금요일 명단을 맞춰 본 뒤 승인해 주세요.</p>':''}
      ${x.message?`<p class="sub">신청자에게 보이는 말: ${esc(x.message)}</p>`:''}
      <div class="rqa">${act}<span class="sp"></span><label class="memo">운영진 메모<input data-k="note" maxlength="500" value="${esc(x.note||'')}" placeholder="운영진끼리만 보여요"></label></div>
    </article>`}).join('')||'<p class="empty">해당하는 신청이 없어요.</p>';
}
/* 발급 완료한 회원을 UNITED 명단에 넣어요 (운영진이 따로 붙여넣지 않아도 돼요). 실패해도 발급은 그대로, 카드에 다시 보내기 버튼이 남아요 */
async function toUnited(x,after){
  const {data,error}=await sb.rpc('membership_to_united',{p_id:x.id});
  if(error){if(/PGRST202|Could not find the function/i.test(error.message||''))toast(after?'카드 발급 완료! (UNITED 자동 넣기 SQL 028은 아직이에요)':'UNITED 자동 넣기 SQL(028)을 아직 실행하지 않았어요.',1);else fail('UNITED 명단에 넣지 못했어요.',error);return false}
  if(!data||!data.ok){toast((after?'카드 발급은 끝났어요. 다만 ':'')+uerr(data,'명단에 넣지')+' 카드의 「UNITED 명단에 넣기」를 다시 눌러 주세요.',1);return false}
  toast(after?'카드 발급 완료! UNITED 명단에도 넣었어요.':'UNITED 명단에 넣었어요.');return true}
$('#afilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;af=b.dataset.f;drawApps()});
$('#asearch').addEventListener('input',drawApps);
$('#alist').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b)return;const card=b.closest('.ap'),x=APPS.find(a=>String(a.id)===card.dataset.id);if(!x)return;
  const op=b.dataset.op;
  if(op==='proof'){const w=window.open('','_blank');if(w)w.opener=null;const {data,error}=await sb.storage.from('proof').createSignedUrl(x.proof,300);
    if(error||!data){w&&w.close();fail('증빙 파일을 열지 못했어요.',error);return}w.location=data.signedUrl;return}
  if(op==='mkno'){const inp=card.querySelector('[data-k=no]');
    if(inp.value.trim()&&!confirm(`이미 적힌 번호(${inp.value.trim()})를 새 번호로 바꿀까요?`))return;
    b.disabled=true;const t0=b.textContent;b.textContent='만드는 중…';
    const {data,error}=await sb.rpc('membership_suggest_no',{p_id:x.id});b.disabled=false;b.textContent=t0;
    if(error){if(/PGRST202|Could not find the function|membership_suggest_no/i.test(error.message||error.code||''))toast('번호 만들기 SQL(027)을 아직 실행하지 않았어요.',1);else fail('번호를 만들지 못했어요.',error);return}
    if(!data||!data.ok){toast(data&&data.error==='dup'?'UNITED가 이미 쓰는 번호를 줬어요. 한 번 더 눌러 주세요.':uerr(data,'번호를 받지'),1);return}
    inp.value=SUGGEST[x.id]=data.memberNo;inp.focus();toast(`${data.memberNo} 번호를 만들었어요. 확인하고 「카드 발급 완료」를 눌러 주세요.`);return}
  if(op==='touni'){b.disabled=true;b.textContent='보내는 중…';const r=await toUnited(x);if(!r)b.disabled=false,b.textContent='UNITED 명단에 넣기';else loadApps();return}
  let msg=null,no=null;
  if(op==='rejected'){msg=prompt('반려 사유를 적어 주세요. 신청한 분 화면에 그대로 보여요.\n예) 구단 공식 멤버십 명단에서 확인되지 않아요');if(msg===null)return;msg=msg.trim();if(!msg){toast('반려 사유를 적어 주세요.',1);return}}
  if(op==='paid'&&x.status==='wait'&&!confirm(`${x.name_ko} 이름으로 ${won(x.fee)} 입금을 확인했나요?`))return;
  if(op==='issued'){no=card.querySelector('[data-k=no]').value.trim();
    if(!no){toast('멤버십 번호를 넣어 주세요. 「번호 만들기」로 받을 수 있어요.',1);return}
    if(!/^\d{4}-\d{4}-\d{4}$/.test(no)){toast('멤버십 번호는 0000-0000-0000 모양으로 넣어 주세요.',1);return}
    msg=x.receive==='post'?'카드를 우편으로 보냈어요.':'카드가 준비됐어요. 받는 날은 따로 안내해 드려요.'}
  if(['wait','paid','approved'].includes(op)&&['cancelled','rejected','issued'].includes(x.status))msg='';
  b.disabled=true;const {data,error}=await sb.rpc('membership_set',{p_id:x.id,p_status:op,p_message:msg,p_member_no:no||null,p_from:x.status});
  if(error){b.disabled=false;if(/다른 운영진이 먼저/.test(error.message||'')){toast(error.message,1);loadApps();return}fail('처리하지 못했어요.',error);return}
  const tierOff=op==='issued'&&data&&data.tier_set===false,tierMsg='카드 발급 완료로 넘겼어요. 다만 게시판 등급은 열리지 않았어요(같은 번호의 다른 회원이 있거나 운영진 · 특별 등급이에요).';
  toast(tierOff?tierMsg:{paid:'입금 확인으로 넘겼어요.',approved:'승인했어요.',issued:'카드 발급 완료! 게시판 등급도 같이 열렸어요.',wait:'입금 대기로 돌렸어요.',rejected:'반려했어요.'}[op]||'바꿨어요.',tierOff);
  if(op==='issued'){delete SUGGEST[x.id];if(await toUnited({...x,status:'issued'},true)&&tierOff)toast(tierMsg+' UNITED 명단에는 넣었어요.',1)}
  b.disabled=false;loadApps();
});
$('#alist').addEventListener('change',async e=>{const el=e.target;if(el.dataset.k!=='note')return;const x=APPS.find(a=>String(a.id)===el.closest('.ap').dataset.id);
  const {error}=await sb.rpc('membership_note',{p_id:x.id,p_note:el.value});if(error){fail('메모를 저장하지 못했어요.',error);return}x.note=el.value.trim()||null;toast('메모를 저장했어요.')});
$('#appCsv').addEventListener('click',()=>{const list=shownApps();if(!list.length){toast('받을 신청이 없어요.',1);return}
  const head=['번호','신청 시각','상태','유형','한글 이름','영문 이름','생년월일','휴대전화','응원 선수','카드 받기','우편번호','주소','구단 번호','회비','멤버십 번호','로그인'];
  const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const rows=list.map(x=>[x.id,ftime(x.created_at),AST[x.status],x.kind==='official'?'RED':'BLACK',x.name_ko,x.name_en,x.birth,x.phone,x.player,x.receive==='post'?'우편':'대면',x.zip,x.address,x.official_no,x.fee,x.member_no,x.email||x.nickname]);
  const csv='\ufeff'+[head,...rows].map(r=>r.map(cell).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`멤버십신청_${today()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  log('멤버십 신청 내려받기',null,{count:list.length})});
const cfgd=$('#cfgd'),cfgf=$('#cfgf');
const openCfg=()=>{const c=CFG||{};const el=cfgf.elements;
  el.open.checked=!!c.open;for(const k of ['season','until','fee_red','fee_black','post_fee','bank','account','holder'])el[k].value=c[k]??'';
  $('#cfgs').textContent='';cfgd.showModal()};
$('#appCfg').addEventListener('click',openCfg);
cfgd.addEventListener('click',e=>{if(e.target.closest('[data-close]'))cfgd.close()});
/* money fields accept '22,000', '22000원', '22 000': only the digits count. '2만 2천' is refused rather than read as 22 */
const money=s=>{s=String(s??'').trim();if(!s)return 0;if(/[만천억]/.test(s))return NaN;const d=s.replace(/[^\d]/g,'');return d?Math.min(+d,10000000):NaN};
const cfgMsg=m=>{$('#cfgs').textContent=m;if(m)toast(m,1)};
cfgf.addEventListener('submit',async e=>{e.preventDefault();const el=cfgf.elements;
  const fr=money(el.fee_red.value),fb=money(el.fee_black.value),pf=money(el.post_fee.value);
  if([fr,fb,pf].some(Number.isNaN)){cfgMsg('회비는 숫자로만 적어 주세요. 예) 22000');return}
  /* 26/27 · 2026-27 · 2026–2027 all mean the same; the site writes the label from this, so it has to be right */
  const sm=/^(?:20)?(\d\d)\s*[\/\-–~]\s*(?:20)?(\d\d)$/.exec(el.season.value.trim());
  if(!sm||(+sm[1]+1)%100!==+sm[2]){cfgMsg('시즌은 27/28처럼 적어 주세요.');return}
  const season=`${sm[1]}/${sm[2]}`,old=CFG||{};
  if(old.season&&old.season!==season){if((el.until.value||null)===(old.until||null)){cfgMsg('시즌을 바꾸면 멤버십 유효 기간(마지막 날)도 새 시즌에 맞게 바꿔 주세요.');return}
    if(!confirm(`시즌을 ${old.season}에서 ${season} 시즌으로 바꿀까요? 홈페이지의 시즌 글자가 모두 바뀌고, 지난 시즌에 신청한 분도 새로 신청할 수 있게 돼요. 회비도 확인해 주세요.`))return}
  const v={...(CFG||{}),open:el.open.checked,season,until:el.until.value||null,
    fee_red:fr,fee_black:fb,post_fee:pf,
    bank:el.bank.value.trim(),account:el.account.value.trim(),holder:el.holder.value.trim()};
  if(v.open&&(!v.account||!v.bank||!v.holder||!v.fee_black)){cfgMsg('신청을 열려면 BLACK 회비와 은행 · 계좌 · 예금주를 채워 주세요.');return}
  $('#cfgs').textContent='저장하는 중…';
  const {data:saved,error}=await sb.from('site_settings').update({value:v,updated_at:new Date().toISOString()}).eq('key','membership').select('value');
  if(error){$('#cfgs').textContent='';fail('설정을 저장하지 못했어요.',error);return}
  /* no row back = the database refused quietly (not an admin login, or the settings row is missing) */
  if(!saved||!saved.length){cfgMsg('저장되지 않았어요. 관리자 구글 계정으로 다시 로그인한 뒤 해 보세요.');return}
  $('#cfgs').textContent='';
  log('멤버십 신청 설정',null,{open:v.open,season:v.season,fee_red:v.fee_red,fee_black:v.fee_black,post_fee:v.post_fee});
  CFG=v;drawCfg();cfgd.close();toast(v.open?'저장했어요. 홈페이지 신청서가 열렸어요.':'저장했어요.')});
/* ---------- 시즌 · 혜택 (site_settings 'site'): what changes with the season on 홈 and 멤버십 ----------
   Saved: {t:{key:text}, m:{key:{src,poster}}, perks:[{i,t,d}], story:false}. Only what differs from the page is kept.
   The page's own texts and pictures are read from the page, so they are written in one place only. */
const SE_TX=[['멤버십 첫 화면',[['m.lead','소개 글',240,3]]],['카드 소개',[['m.cardh','제목',60,2],['m.card','설명',400,4]]],
  ['카드 디자인 이야기',[['m.sth','제목',60,1],['m.st','설명',300,3],['m.morphc','영상 아래 한 줄',80,1],['m.g1t','첫째 이름',30,1],['m.g1','첫째 뜻',100,2],['m.g2t','둘째 이름',30,1],['m.g2','둘째 뜻',100,2],['m.g3t','셋째 이름',30,1],['m.g3','셋째 뜻',100,2]]],
  ['등급 설명',[['m.black','BLACK',400,4],['m.red','RED',400,4]]],['멤버 혜택 제목 아래',[['m.perkh','한 줄',80,1]]],['홈 첫 화면',[['h.h1','큰 제목',60,2],['h.lead','소개 글',240,3]]]];
const SE_MD=[['m.cover','멤버십 첫 화면 사진','세로 사진. 넘치는 부분은 잘려요','900/1033'],['m.front','카드 앞면','배경이 투명한 PNG도 돼요','600/835'],['m.symbol','디자인 이야기 그림','','720/685'],['m.morph','디자인 이야기 영상','정사각형 영상','1','v'],['m.film','멤버십 필름','세로 영상','398/720','v'],['h.cover','홈 첫 화면 영상','정사각형 영상','1','v']];
const SE_VMAX=30*1024*1024;
let SE=null;  /* {val: saved, def: the page's own, t, m, perks, story: what is on screen, dirty, busy} */
const seW=()=>{const m=/^(\d\d)\/(\d\d)$/.exec((CFG||{}).season||'');return m?{s:m[0],l:`20${m[1]}–${m[2]}`}:{s:'26/27',l:'2026–27'}};
const seOut=t=>{const w=seW();return String(t||'').replaceAll('{l}',w.l).replaceAll('{s}',w.s)};
const seIn=t=>{const w=seW();return String(t||'').replaceAll(w.l,'{l}').replaceAll(w.l.replace('–','-'),'{l}').replaceAll(w.s,'{s}')};
async function seDefaults(){
  const r={t:{},m:{},perks:[]};
  await Promise.all(['/membership.html','/index.html'].map(async u=>{const q=await fetch(u);if(!q.ok)throw new Error('홈페이지 글을 읽지 못했어요');const d=new DOMParser().parseFromString(await q.text(),'text/html');
    for(const s of d.querySelectorAll('[data-s]'))if(s.dataset.s!=='y')s.textContent=`{${s.dataset.s}}`;
    for(const e of d.querySelectorAll('[data-t]')){for(const b of e.querySelectorAll('br'))b.replaceWith('\n');r.t[e.dataset.t]=e.textContent.trim()}
    for(const e of d.querySelectorAll('[data-m]')){const s=e.querySelector('source');r.m[e.dataset.m]=s?{src:s.getAttribute('src'),poster:e.getAttribute('poster')}:{src:e.getAttribute('src')}}
    for(const e of d.querySelectorAll('#mperks .perk'))r.perks.push({i:e.querySelector('[data-i]').dataset.i,t:e.querySelector('h3').textContent.trim(),d:e.querySelector('p').textContent.trim()})}));
  return r}
const seStart=(val,def)=>{const c=x=>JSON.parse(JSON.stringify(x));SE={val,def,t:Object.fromEntries(Object.entries(def.t).map(([k,v])=>[k,(val.t||{})[k]||v])),m:c(val.m||{}),perks:c(val.perks&&val.perks.length?val.perks:def.perks),story:val.story!==false,dirty:false,busy:false}};
async function loadSeason(){
  drawSeasonTop();drawSeasonPk();if(SE&&(SE.dirty||SE.busy))return;
  try{const [q,def]=await Promise.all([sb.from('site_settings').select('value').eq('key','site').maybeSingle(),SE?SE.def:seDefaults()]);if(q.error)throw q.error;
    if(!q.data){$('#sef').hidden=true;$('#sePk').insertAdjacentHTML('afterend',$('#seNo')?'':'<p class="empty" id="seNo">3번부터는 Supabase에서 045 SQL을 한 번 실행하면 열려요.</p>');return}
    $('#sef').hidden=false;$('#seNo')?.remove();if(SE&&(SE.dirty||SE.busy))return;seStart(q.data.value||{},def);drawSeason()}
  catch(er){$('#sef').hidden=true;fail('시즌 내용을 불러오지 못했어요.',er)}
}
function drawSeasonTop(){const c=CFG||{},left=c.until?Math.round((new Date(c.until)-new Date(today()))/864e5):null;
  $('#seTop').innerHTML=`<div class="cfgb${left!==null&&left>=0?' on':''}"><b>${esc(c.season||'-')} 시즌</b><span>${c.until?`${fdate(c.until)}까지`:'기간 미정'}</span><span>BLACK ${won(c.fee_black)} · RED ${won(c.fee_red)} · 우편 ${won(c.post_fee)}</span>${left!==null&&left<0?'<b class="redt">기간이 끝났어요. 새 시즌으로 바꿔 주세요</b>':left!==null&&left<=60?`<b class="redt">${left}일 남았어요</b>`:''}<button type="button" class="btn sm" id="seCfg">바꾸기</button></div>`}
$('#seTop').addEventListener('click',e=>{if(e.target.closest('#seCfg'))openCfg()});
function drawSeasonPk(){const l=['main','official','supplier'].flatMap(k=>ofK('partner').filter(x=>x.data.tier===k).sort(bySort));
  $('#sePk').innerHTML=l.map(x=>`<div class="sepr${shown(x)?'':' off'}"><img src="${esc(imgOf(x.data.logo))}" alt=""><div><b>${esc(x.data.name)}</b><span${x.data.perk?'':' class="sub"'}>${x.data.perk?esc(x.data.perk):'혜택 없음'}</span></div><button type="button" class="btn sec2 sm" data-id="${esc(x.id)}">${x.data.perk?'고치기':'혜택 넣기'}</button></div>`).join('')||'<p class="empty">아직 파트너가 없어요. 「파트너」 탭에서 더해 주세요.</p>'}
$('#sePk').addEventListener('click',e=>{const b=e.target.closest('[data-id]'),x=b&&ITEMS.find(i=>i.id===b.dataset.id);if(!x)return;openItem('partner',x);const el=sf.elements.perk;if(el){el.focus();el.scrollIntoView({block:'center'})}});
const seDirty=on=>{SE.dirty=on;$('.sebar').classList.toggle('on',on);$('#seS').textContent=on?'저장하지 않은 내용이 있어요':'';$('#seSave').disabled=$('#seUndo').disabled=!on};
function drawSeason(){drawSePerks();drawSeMd();$('#sef').elements.story.checked=SE.story;
  $('#seTx').innerHTML=SE_TX.map(([g,l])=>`<details class="setx"><summary>${g}</summary><div>${l.map(([k,n,max,rows])=>`<label><span class="lb">${n}</span>${rows>1?`<textarea data-tx="${k}" maxlength="${max}" rows="${rows}">${esc(seOut(SE.t[k]))}</textarea>`:`<input data-tx="${k}" maxlength="${max}" value="${esc(seOut(SE.t[k]))}" autocomplete="off">`}</label>`).join('')}</div></details>`).join('');seDirty(false)}
function drawSePerks(){$('#sePerks').innerHTML=SE.perks.map((p,i)=>`<fieldset data-i="${i}"><input data-pk="t" maxlength="30" value="${esc(seOut(p.t))}" placeholder="혜택 이름" aria-label="${i+1}번째 혜택 이름"><textarea data-pk="d" maxlength="160" rows="3" placeholder="설명" aria-label="${i+1}번째 혜택 설명">${esc(seOut(p.d))}</textarea><div class="acts2"><button type="button" class="btn sec2 sm" data-po="up" ${i?'':'disabled'} aria-label="앞으로">↑</button><button type="button" class="btn sec2 sm" data-po="down" ${i<SE.perks.length-1?'':'disabled'} aria-label="뒤로">↓</button><button type="button" class="btn sec2 sm danger" data-po="x" ${SE.perks.length>1?'':'disabled'}>빼기</button></div></fieldset>`).join('')+(SE.perks.length<8?'<button type="button" class="seadd" data-po="add">+ 혜택 칸 더하기</button>':'')}
function drawSeMd(){$('#seMd').innerHTML=SE_MD.map(([k,n,hint,ar,v])=>{const c=SE.m[k],d=SE.def.m[k]||{},s=c||d,src=s.url||pic(s.src),po=s.purl||(s.poster?pic(s.poster):'');
  return `<figure data-k="${k}"><div class="ph" style="aspect-ratio:${ar}">${v?`<video src="${esc(src)}"${po?` poster="${esc(po)}"`:''} preload="none" controls playsinline muted></video>`:`<img src="${esc(src)}" alt="">`}</div><figcaption><b>${n}</b>${hint?`<small class="sub">${hint}</small>`:''}<div class="acts2"><label class="btn sec2 sm">바꾸기<input type="file" accept="${v?'video/mp4,video/*':'image/*'}" hidden></label>${c?'<button type="button" class="btn sec2 sm" data-mo="x">처음 것으로</button>':''}</div></figcaption></figure>`}).join('')}
/* a video must open here and be an MP4; its first frame becomes the still picture */
async function seVideo(f){
  if(f.size>SE_VMAX)throw new Error(`영상이 너무 커요 (${Math.round(f.size/1048576)}MB). 30MB까지 올릴 수 있어요.`);
  const h=String.fromCharCode(...new Uint8Array(await f.slice(0,16).arrayBuffer()));if(h.slice(4,8)!=='ftyp'||h.slice(8,10)==='qt')throw new Error('MP4 영상만 올릴 수 있어요. 아이폰 영상(MOV)은 인스타나 편집 앱에서 MP4로 저장해 주세요.');
  const url=URL.createObjectURL(f),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
  const on=(n,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('이 영상을 열지 못했어요. MP4(H.264) 영상으로 올려 주세요.')),ms);v.addEventListener(n,()=>{clearTimeout(t);ok()},{once:true});v.addEventListener('error',()=>{clearTimeout(t);no(new Error('이 영상을 열지 못했어요. MP4(H.264) 영상으로 올려 주세요.'))},{once:true})});
  try{const a=on('loadeddata',15000);v.src=url;v.load();await a;if(!v.videoWidth)throw new Error('이 영상을 열지 못했어요. MP4(H.264) 영상으로 올려 주세요.')}catch(er){URL.revokeObjectURL(url);throw er}
  let still=null;try{const a=on('seeked',5000);v.currentTime=Math.min(.1,(v.duration||1)/2);await a;const s=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);c.getContext('2d').drawImage(v,0,0,c.width,c.height);
    let b=await new Promise(r=>c.toBlob(r,'image/webp',.86));if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(b){still=new File([b],'still',{type:b.type});still.ready=true}}catch(er){console.warn(er)}
  return {file:f,url,still,purl:still?URL.createObjectURL(still):''}}
const sef=$('#sef');
sef.addEventListener('input',e=>{const el=e.target;if(!SE||SE.busy)return;if(el.dataset.tx)SE.t[el.dataset.tx]=seIn(el.value.replace(/\r/g,''));else if(el.dataset.pk)SE.perks[+el.closest('[data-i]').dataset.i][el.dataset.pk]=seIn(el.value.replace(/\s*\n\s*/g,' '));else if(el.name==='story')SE.story=el.checked;else return;seDirty(true)});
sef.addEventListener('change',async e=>{const el=e.target;if(el.type!=='file'||!SE||SE.busy)return;const f=el.files[0],k=el.closest('[data-k]').dataset.k,me=SE,v=(SE_MD.find(x=>x[0]===k)||[])[4];el.value='';if(!f)return;
  try{let r;if(v){toast('영상을 확인하는 중…');r=await seVideo(f)}else{if(!await okImg(f))return;r={file:f,url:URL.createObjectURL(f)}}if(SE!==me||me.busy)return;SE.m[k]=r;drawSeMd();seDirty(true)}
  catch(er){if(SE===me)seDirty(SE.dirty);toast(er.message,1)}});
sef.addEventListener('click',e=>{let b;if(!SE||SE.busy)return;
  if((b=e.target.closest('[data-po]'))){const o=b.dataset.po,l=SE.perks,i=o==='add'?l.length:+b.closest('[data-i]').dataset.i;if(o==='add')l.push({i:'star',t:'',d:''});else if(o==='x')l.splice(i,1);else{const j=i+(o==='up'?-1:1);[l[i],l[j]]=[l[j],l[i]]}drawSePerks();seDirty(true);if(o==='add')$(`#sePerks [data-i="${i}"] input`).focus()}
  else if((b=e.target.closest('[data-mo]'))){delete SE.m[b.closest('[data-k]').dataset.k];drawSeMd();seDirty(true)}
  else if(e.target.closest('#seUndo')&&confirm('저장하지 않은 내용을 모두 되돌릴까요?')){seStart(SE.val,SE.def);drawSeason()}});
addEventListener('beforeunload',e=>{if(SE&&SE.dirty){e.preventDefault();e.returnValue=''}});
sef.addEventListener('submit',async e=>{e.preventDefault();if(!SE||SE.busy||!SE.dirty)return;
  const perks=SE.perks.map(p=>({i:p.i,t:p.t.trim(),d:p.d.trim()})).filter(p=>p.t||p.d),bad=perks.find(p=>!p.t||!p.d);
  if(!perks.length||bad){toast('혜택 칸은 이름과 설명을 모두 적어 주세요. 안 쓰는 칸은 「빼기」를 눌러 주세요.',1);return}
  SE.busy=true;const me=SE,ups=[],say=t=>$('#seS').textContent=t;$('#seSave').disabled=$('#seUndo').disabled=true;
  try{
    say('저장하는 중…');const m={};
    for(const k in me.m){const c=me.m[k];if(!c.file){m[k]=c;continue}
      say(`「${SE_MD.find(x=>x[0]===k)[1]}」 올리는 중…`);
      if((SE_MD.find(x=>x[0]===k)||[])[4]){const path=`site/season-${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}.mp4`,{error}=await sb.storage.from('news').upload(path,c.file,{contentType:'video/mp4',cacheControl:'31536000',upsert:false});if(error)throw error;
        const src=sb.storage.from('news').getPublicUrl(path).data.publicUrl;ups.push(src);m[k]={src};if(c.still){m[k].poster=await putImg(c.still,1280,'season');ups.push(m[k].poster)}}
      else{m[k]={src:await putImg(c.file,1600,'season')};ups.push(m[k].src)}}
    say('저장하는 중…');
    const t={};for(const k in me.t){const v=me.t[k].trim();if(v&&v!==me.def.t[k])t[k]=v}
    const mine={t,m,perks:JSON.stringify(perks)===JSON.stringify(me.def.perks)?null:perks,story:me.story?null:false};
    /* newest copy first: only what was changed here goes in, so two people saving do not undo each other */
    const q=await sb.from('site_settings').select('value').eq('key','site').maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error('045 SQL을 먼저 실행해 주세요.');
    const now=q.data.value||{},was=me.val,next={...now},same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
    for(const g of ['t','m']){const o={...(now[g]||{})};for(const k of new Set([...Object.keys(mine[g]),...Object.keys(was[g]||{})]))if(!same(mine[g][k],(was[g]||{})[k])){if(mine[g][k]===undefined)delete o[k];else o[k]=mine[g][k]}next[g]=o}
    for(const g of ['perks','story'])if(!same(mine[g],was[g])){if(mine[g]===null)delete next[g];else next[g]=mine[g]}
    const {data:sv,error}=await sb.from('site_settings').update({value:next,updated_at:new Date().toISOString()}).eq('key','site').select('value');if(error)throw error;if(!sv||!sv.length)throw new Error('permission denied');
    const rest=JSON.stringify(next),gone=upUrls(now).filter(u=>!rest.includes(u)).map(storagePath).filter(Boolean);if(gone.length)sb.storage.from('news').remove(gone);
    log('시즌 · 혜택 고침',null,{texts:Object.keys(next.t),media:Object.keys(next.m),perks:(next.perks||[]).length||undefined});
    seStart(next,me.def);drawSeason();toast('저장했어요. 홈페이지에 바로 보여요.')
  }catch(er){me.busy=false;const p=ups.map(storagePath).filter(Boolean);if(p.length)sb.storage.from('news').remove(p);seDirty(true);
    if(/mime|not supported|exceeded|maximum/i.test(er.message||''))toast('영상을 올리지 못했어요. MP4이고 30MB보다 작은지 확인해 주세요.',1);else fail('저장하지 못했어요.',er)}
});
$('#syncUnited').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='UNITED와 맞추는 중…';
  const {data,error}=await sb.rpc('united_sync');b.disabled=false;b.textContent='UNITED 등급 지금 맞추기';
  if(error){fail('맞추지 못했어요.',error);return}
  if(data&&data.error){toast(data.error==='nokey'?'Supabase Vault에 UNITED 열쇠가 아직 없어요.':'UNITED가 지금 대답하지 않아요. 새벽에 저절로 다시 해요.',1);return}
  toast(`${data.checked}명 확인 · ${data.changed}명 등급 바뀜 · ${data.expired}명 만료`);loadMembers()});
/* ---------- 행사 · 인터뷰 · 파트너 (site_items): what the public pages show, edited here ---------- */
let ITEMS=[],EDITORS=[];
const PTIERS=[['main','메인 스폰서'],['official','공식 파트너'],['supplier','협력 업체'],['fan','팬페이지'],['past','함께한 곳']];
const PSUB={main:'로고가 크게 보여요',official:'로고가 크게 보여요',supplier:'로고가 크게 보여요',fan:'동그란 사진과 이름으로 작게 보여요',past:'행사의 「함께한 곳」에 넣으면 여기에 저절로 생겨요. 최근 행사부터 보여요'};
/* 함께한 곳 comes from the events; a place gets a row of its own only once someone edits, hides or adds it here.
   A hidden one keeps its row with data.off, or the events would simply bring it back. */
const shown=x=>x.visible&&!x.data.off;
const pastOf=()=>{const m=new Map(),own=new Map(ofK('partner').map(x=>[x.data.name,x]));
  for(const e of ofK('event').sort(byDate))for(const w of e.data.with||[]){const x=own.get(w.name);if(x&&x.data.tier!=='past')continue;const c=m.get(w.name);if(c){c.n++;continue}m.set(w.name,{x:x||{id:'~'+w.name,kind:'partner',visible:true,derived:true,data:{name:w.name,url:w.url,logo:w.logo,...(w.fit?{fit:w.fit}:{}),tier:'past'}},n:1,last:e.data.date})}
  for(const x of ofK('partner').filter(x=>x.data.tier==='past').sort(bySort))if(!m.has(x.data.name))m.set(x.data.name,{x,n:0});
  return [...m.values()]};
const itemId=k=>`${k[0]}-${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`;
const lastSort=()=>Math.max(0,...ofK('partner').map(x=>x.sort||0))+10;
const openPlace=name=>{const p=pastOf().find(p=>p.x.data.name===name);if(!p)return false;p.x.derived?openItem('partner',null,{...p.x.data,_from:name}):openItem('partner',p.x);return true};
/* hide or show one 함께한 곳 */
async function pastVis(x){const off=shown(x),n=x.data.name;let q;
  if(x.derived)q=await sb.from('site_items').insert({id:itemId('partner'),kind:'partner',data:{...x.data,off:true},visible:true,sort:lastSort()});
  else{const data={...x.data};if(off)data.off=true;else delete data.off;q=await sb.from('site_items').update({data,visible:true}).eq('id',x.id).select('id')}
  if(q.error||(!x.derived&&!q.data.length)){fail('바꾸지 못했어요.',q.error||'권한이 없거나 이미 지워졌어요');return}
  log(`파트너 ${off?'숨김':'보이기'}`,x.derived?null:x.id,{title:n});await loadItems();
  toast(off?'「함께한 곳」에서 숨겼어요. 행사 기록에는 그대로 남아요.':'사이트에 다시 보여요.',0,()=>{const p=pastOf().find(p=>p.x.data.name===n);if(p)pastVis(p.x)})}
const ETYPES=['단체관람','풋살','행사'];
const EK={event:{view:'events',name:'행사',add:'새 행사'},interview:{view:'interviews',name:'인터뷰',add:'새 인터뷰'},partner:{view:'partners',name:'파트너',add:'새 파트너'}};
const ofK=k=>ITEMS.filter(x=>x.kind===k);
const igImg=id=>{const n=NEWS.find(x=>x.id===id);return (n&&origs(n)[0])||`assets/ig/${id}.webp`};
const igTiles=(on,f=()=>true)=>NEWS.filter(n=>n.source==='ig'&&f(n)).sort((a,b)=>String(b.date).localeCompare(a.date)).map(n=>`<button type="button"${n.type==='reel'?' class="rl"':''} data-ig="${esc(n.id)}" aria-pressed="${on(n)}" title="${esc(n.title)}"><img src="${esc(pic(igImg(n.id)))}" alt="${esc(n.title)}" loading="lazy"><small>${fdate(n.date).slice(5)}</small></button>`).join('');
const imgOf=m=>m?pic(typeof m==='string'?(/^(https:|assets\/)/.test(m)?m:igImg(m)):m.src):'';
const igId=u=>(String(u||'').match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]+)/)||[])[1]||'';
const byDate=(a,b)=>String(b.data.date).localeCompare(a.data.date);
const bySort=(a,b)=>((a.sort??1e9)-(b.sort??1e9))||String(a.created_at).localeCompare(b.created_at);
async function loadItems(){
  const {data,error}=await sb.from('site_items').select('id,kind,data,visible,sort,created_at,updated_at');
  if(error){const t=/site_items|PGRST205|schema cache/.test((error.message||'')+(error.code||''))?'아직 준비가 안 됐어요. Supabase에서 036 SQL을 한 번 실행하면 여기가 채워져요.':`불러오지 못했어요. ${why(error)}`;
    for(const k in EK)$(`#g-${k}`).innerHTML=`<p class="empty">${esc(t)}</p>`;return}
  ITEMS=data;drawItems();drawSeasonPk();
}
const icard=(x,img,tag,k,h,ops,fit)=>`<article class="nc it${shown(x)?'':' off'}" data-id="${esc(x.id)}"><div class="ph${fit?' sq':''}">${img?`<img src="${esc(img)}" alt="" loading="lazy">`:'<span class="noimg">사진 없음</span>'}${tag?`<span class="src site">${esc(tag)}</span>`:''}${shown(x)?'':'<span class="hid">숨김</span>'}</div>
  <div class="meta"><span class="k">${esc(k)}</span><h3>${esc(h)}</h3></div><div class="ops">${ops||''}<button type="button" data-op="vis">${shown(x)?'숨기기':'보이기'}</button><button type="button" data-op="edit">고치기</button></div></article>`;
function drawItems(){
  const ev=ofK('event').sort(byDate),t=today();
  $('#g-event').innerHTML=ev.map(x=>icard(x,imgOf((x.data.media||[])[0]),x.data.date>=t?'다가오는 행사':'',`${x.data.type||'행사'} · ${fdate(x.data.date)}${(x.data.with||[]).length?` · 함께한 곳 ${x.data.with.length}`:''}`,x.data.title,'<button type="button" data-op="thumb">썸네일 바꾸기</button>')).join('')||'<p class="empty">아직 행사가 없어요.</p>';
  const iv=ofK('interview').sort((a,b)=>-byDate(a,b)).map((x,i)=>[x,i+1]).reverse();
  $('#g-interview').innerHTML=iv.map(([x,n])=>icard(x,imgOf(x.data.img||x.data.id),'',`EP.${String(n).padStart(2,'0')} · ${fdate(x.data.date)}`,x.data.guest,'<button type="button" data-op="thumb">썸네일 바꾸기</button>',1)).join('')||'<p class="empty">아직 인터뷰가 없어요.</p>';
  $('#g-partner').innerHTML=PTIERS.map(([k,name])=>{const past=k==='past',l=past?pastOf():ofK('partner').filter(x=>x.data.tier===k).sort(bySort).map(x=>({x}));
    return `<div class="pth"><div><h2 class="h2s">${name} <span>${l.length||''}</span></h2><p class="sub">${PSUB[k]}</p></div><button type="button" class="btn sec2 sm" data-add="${k}">더하기</button></div><div class="ngrid${past||k==='fan'?' tight':''}">${l.map(({x,n,last},i)=>icard(x,imgOf(x.data.logo),'',past?(n?`행사 ${n}번 · ${fdate(last)}`:x.data.note||'직접 더한 곳'):k==='fan'?x.data.note||'팬페이지':x.data.perk||'멤버 혜택 없음',x.data.name,past?'':`<button type="button" data-op="up" aria-label="앞으로" ${i?'':'disabled'}>↑</button><button type="button" data-op="down" aria-label="뒤로" ${i<l.length-1?'':'disabled'}>↓</button>`,1)).join('')||`<p class="empty">아직 없어요.</p>`}</div>`}).join('');
}
for(const k in EK){
  $(`#n-${k}`).addEventListener('click',()=>openItem(k));
  $(`#g-${k}`).addEventListener('click',async e=>{const add=e.target.closest('[data-add]');if(add){openItem('partner',null,{tier:add.dataset.add,_new:1});return}
    const c=e.target.closest('.it');if(!c)return;const id=c.dataset.id,x=ITEMS.find(i=>i.id===id)||(id[0]==='~'&&(pastOf().find(p=>p.x.id===id)||{}).x);if(!x)return;const b=e.target.closest('[data-op]'),op=b?b.dataset.op:'edit';
    if(x.derived&&op==='edit'){openPlace(x.data.name);return}
    if(op==='edit'){openItem(k,x);return}
    if(op==='thumb'){(k==='event'?thumbEv:thumbIv)(x);return}
    b.disabled=true;
    if(op==='vis'){await(x.data.tier==='past'?pastVis(x):itemVis(x));if(b.isConnected)b.disabled=false;return}
    else{const l=ofK('partner').filter(p=>p.data.tier===x.data.tier).sort(bySort),i=l.indexOf(x),j=op==='up'?i-1:i+1;if(!l[j]){return}
      [l[i],l[j]]=[l[j],l[i]];
      const rs=await Promise.all(l.map((p,n)=>p.sort===(n+1)*10?null:sb.from('site_items').update({sort:(n+1)*10}).eq('id',p.id)));const er=rs.find(r=>r&&r.error);
      if(er)fail('순서를 저장하지 못했어요.',er.error);else log('파트너 순서 변경',x.id,{title:x.data.name})}
    await loadItems()});
}
const titleOf=x=>x.data.title||x.data.guest||x.data.name||'';
async function itemVis(x){const on=!x.visible,{data,error}=await sb.from('site_items').update({visible:on}).eq('id',x.id).select('id');
  if(error||!data.length){fail('바꾸지 못했어요.',error||'권한이 없거나 이미 지워졌어요');return}
  log(`${EK[x.kind].name} ${on?'보이기':'숨김'}`,x.id,{title:titleOf(x)});await loadItems();toast(on?'사이트에 다시 보여요.':'사이트에서 숨겼어요.',0,()=>itemVis({...x,visible:on}))}
/* put an older version of one item back */
const itemBack=async(x,now)=>{const {data,error}=await sb.from('site_items').update({data:x.data,visible:x.visible}).eq('id',x.id).select('id');if(error||!data.length){fail('되돌리지 못했어요.',error||'이미 지워졌어요');return}
  log(`${EK[x.kind].name} 되돌림`,x.id,{title:titleOf(x)});await loadItems();sweep(now,x.id,x.data);toast('되돌렸어요.')};
/* interview thumbnail straight from its card */
async function thumbIv(x){
  const r=await pickThumb({title:`${x.data.guest} 썸네일`,ratio:1,vid:x.data.id,src:imgOf(x.data.img||x.data.id),reset:!!(x.data.img&&x.data.id)});if(!r)return;
  try{let u=null;if(r.file){toast('사진 올리는 중…');u=await putImg(r.file,0,'interview')}
    const q=await sb.from('site_items').select('data,visible').eq('id',x.id).maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error('이미 지워진 인터뷰예요');  /* newest copy: keeps what someone else just changed */
    const old={...x,...q.data},data={...q.data.data};if(u)data.img=u;else delete data.img;
    const {data:d,error}=await sb.from('site_items').update({data}).eq('id',x.id).select('id');if(error||!d.length)throw error||new Error('권한이 없어요');
    log('인터뷰 썸네일 변경',x.id,{title:x.data.guest});await loadItems();toast(u?'썸네일을 바꿨어요. 사이트에 바로 보여요.':'인스타 사진으로 되돌렸어요.',0,()=>itemBack(old,data),()=>sweep(old.data,x.id,data));
  }catch(er){fail('썸네일을 바꾸지 못했어요.',er)}
}

/* event thumbnail = its first picture. From a post (pid): that post's picture, moved to the front */
const evPick=(m,title)=>{const id=mid(m),n=id&&NEWS.find(x=>x.id===id);return pickThumb({title,ratio:3/4,post:id,vid:n&&n.type==='reel'?id:'',src:m?m.file?m.src:imgOf(m):'',reset:!!(id&&typeof m!=='string')})};
async function thumbEv(x,pid){
  const cur=(x.data.media||[]).find(m=>pid?mid(m)===pid:true),r=await evPick(cur,'행사 썸네일 바꾸기');if(!r)return;
  try{let u=null;if(r.file){toast('사진 올리는 중…');u=await putImg(r.file,0,'event')}
    const q=await sb.from('site_items').select('data,visible').eq('id',x.id).maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error('이미 지워진 행사예요');
    const id=mid(cur),l=[...(q.data.data.media||[])],i=cur?l.findIndex(m=>id?mid(m)===id:m&&m.src===cur.src):-1;if(i>=0)l.splice(i,1);
    const old={...x,...q.data},data={...old.data,media:[u?{...(id?{id}:{}),src:u,alt:`${old.data.title} 사진`}:id,...l]};
    const {data:d,error}=await sb.from('site_items').update({data}).eq('id',x.id).select('id');if(error||!d.length)throw error||new Error('권한이 없어요');
    log('행사 썸네일 변경',x.id,{title:old.data.title});await loadItems();redraw();toast(u?'행사 썸네일을 바꿨어요. 사이트에 바로 보여요.':'인스타 사진으로 되돌렸어요.',0,async()=>{await itemBack(old,data);redraw()},()=>sweep(old.data,x.id,data));
  }catch(er){fail('썸네일을 바꾸지 못했어요.',er)}
}

/* one dialog for all three kinds */
const sd=$('#sd'),sf=$('#sf');
let S=null;
const F=(name,label,v,{hint='',ph='',max=200,type='text',req=0}={})=>`<label><span class="lb row2">${label}${hint?`<small>${hint}</small>`:''}</span><input name="${name}" type="${type}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(v||'')}" autocomplete="off"${type==='url'?' inputmode="url" autocapitalize="off" spellcheck="false"':''}${req?' required':''}></label>`;
const T=(name,label,v,{hint='',max=600,rows=4}={})=>`<label><span class="lb row2">${label}${hint?`<small>${hint}</small>`:''}</span><textarea name="${name}" maxlength="${max}" rows="${rows}">${esc(v||'')}</textarea></label>`;
const chipRow=(id,label,list)=>`<div><p class="lb">${label}</p><div class="chips" id="${id}" role="radiogroup" aria-label="${label}">${list.map(([k,t])=>`<button type="button" role="radio" data-c="${k}">${t}</button>`).join('')}</div></div>`;
const knownPlaces=()=>{const m=new Map();for(const p of ofK('partner').sort(bySort))m.set(p.data.name,{name:p.data.name,url:p.data.url,logo:p.data.logo});
  for(const e of ofK('event').sort(byDate))for(const w of e.data.with||[])if(!m.has(w.name))m.set(w.name,w);return m};
function openItem(kind,x,pre){
  const d=x?x.data:pre||{},yt=d.youtube;
  S={kind,cur:x||null,from:x?x.data.name:pre&&pre._from,dirty:!!pre&&!pre._from&&!pre._new,busy:false,pick:d.type||d.tier||(kind==='event'?'단체관람':'official'),media:(d.media||[]).slice(),withs:(d.with||[]).map(w=>({...w})),img:kind==='interview'?(d.img||null):(d.logo||null),places:knownPlaces()};
  for(const w of S.withs)if(!S.places.has(w.name))S.places.set(w.name,w);
  S.base=pre&&pre._from?d:null;
  const upd=x||(pre&&pre._from);$('#sdt').textContent=kind==='partner'?(upd?`${d.name} 고치기`:`${(PTIERS.find(t=>t[0]===d.tier)||['','파트너'])[1]} 더하기`):x?`${EK[kind].name} 고치기`:EK[kind].add;$('#sdel').hidden=!x;$('#ssave').textContent=upd?'저장':'올리기';$('#sstat').textContent='';
  const vis=`<div class="checks"><label class="chk"><input type="checkbox" name="visible" ${!x||shown(x)?'checked':''}> 사이트에 보이기</label>${kind==='event'?`<label class="chk"><input type="checkbox" name="joint" ${d.joint?'checked':''}> 합동 행사</label>`:''}</div>`;
  const b0=(d.buttons||[])[0]||{};
  $('#sbody').innerHTML=kind==='event'?`${chipRow('spick','종류',ETYPES.map(t=>[t,t]))}
    ${F('title','행사 제목',d.title,{max:80,req:1})}
    ${F('date','날짜',d.date||today(),{type:'date',req:1,hint:pre?(d._found?'글에서 찾은 날짜예요. 맞는지 봐 주세요':'글에 날짜가 없어요. 행사 날짜로 바꿔 주세요'):'지나면 다음 날 저절로 지난 행사가 돼요'})}
    ${F('time','시간',d.time,{max:60,hint:'날짜는 위에서 골랐으니 시간만 적어도 돼요',ph:'예) 11:00 – 18:00'})}
    ${F('place','장소',d.place,{max:80})}
    <div class="photos"><p class="lb row2">포스터 · 사진<small>맨 앞이 대표 포스터 · 사진을 누르면 다른 장으로 바꿔요</small></p><div class="plist" id="smedia"></div>
      <div class="acts2"><button type="button" class="btn sec2 sm" id="sig" aria-expanded="false">인스타 게시물에서 고르기</button><label class="btn sec2 sm">사진 올리기<input type="file" id="sfile" accept="image/*" multiple hidden></label></div>
      <div class="igp" id="igp" hidden></div></div>
    ${T('desc','소개',d.desc)}
    <div><p class="lb row2">함께한 곳<small>누르면 들어가고, 다시 누르면 빠져요</small></p><div class="chips wchips" id="swith"></div>
      <details class="wnew"><summary>목록에 없는 곳 더하기</summary><div class="wf">${F('wname','이름','',{max:40})}${F('wurl','링크','',{type:'url',ph:'https://www.instagram.com/…'})}<label class="btn sec2 sm" id="wlogoL">로고 고르기<input type="file" id="wlogo" accept="image/*" hidden></label><button type="button" class="btn sm" id="wadd2">더하기</button></div></details></div>
    ${F('apply','신청 링크',d.apply,{type:'url',max:300,hint:'행사 전에만 「신청하기」 버튼으로 보여요',ph:'https://united.musc.kr/?event=…'})}
    <details class="more2" ${d.opponent||d.note||yt||b0.url||(d.guests||[]).length?'open':''}><summary>더 적기 (상대 팀 · 게스트 · 영상)</summary><div class="ef2">
      ${F('opponent','상대 팀',d.opponent,{max:30,hint:'적으면 경기 결과가 저절로 붙어요',ph:'예) 리버풀'})}
      ${F('note','경기 한마디',d.note,{max:120,hint:'경기 결과 옆에 보여요'})}
      ${F('guests','게스트',(d.guests||[]).join(', '),{hint:'여러 명이면 쉼표로 나눠요'})}
      ${F('youtube','유튜브 링크',yt?`https://youtu.be/${yt.id}${yt.start?`?t=${yt.start}`:''}`:'',{type:'url'})}
      ${F('btext','버튼 글자',b0.text,{max:30,ph:'예) 현장 영상 보기'})}${F('burl','버튼 링크',b0.url,{type:'url',max:300})}</div></details>${vis}`
  :kind==='interview'?`${F('link','영상 링크',d.url||(d.id?`https://www.instagram.com/manutd.kor/reel/${d.id}/`:''),{type:'url',req:1,max:300,hint:'아래에서 고르면 저절로 채워져요. 유튜브 주소도 돼요',ph:'https://www.instagram.com/reel/…'})}
    <div><button type="button" class="btn sec2 sm" id="sig" aria-expanded="false">인스타 릴스 불러오기</button><div class="igp" id="igp" hidden></div></div>
    ${F('guest','출연자',d.guest,{max:40,req:1})}
    ${F('date','날짜',d.date||today(),{type:'date',req:1,hint:'날짜 순서대로 EP 번호가 붙어요'})}
    ${T('text','한 줄 소개',d.text,{max:200,rows:3})}
    <div class="photos"><p class="lb row2">썸네일<small>정사각형으로 보여요</small></p><div class="simg" id="simg"></div><div class="acts2"><button type="button" class="btn sec2 sm" data-thumb>썸네일 바꾸기</button></div></div>${vis}`
  :`${F('name','이름',d.name,{max:40,req:1})}
    ${chipRow('spick','구분',PTIERS)}
    ${F('url','바로가기 링크',d.url,{max:300,req:1,hint:'인스타는 @아이디만 적어도 돼요',ph:'@아이디 또는 https://…'})}
    <div data-for="main official supplier">${F('perk','멤버 혜택',d.perk,{max:60,hint:'선택 · 적으면 멤버십 페이지에도 보여요',ph:'예) 상시 10% 할인'})}</div>
    <div data-for="fan past">${F('note','한 줄 소개',d.note,{max:40,hint:'선택 · 이름 아래에 작게 보여요',ph:'예) 맨유 소식 · 번역'})}</div>
    <div class="photos"><p class="lb row2">로고<small>정사각형 그림이 가장 잘 맞아요</small></p><div class="simg" id="simg"></div><div class="acts2"><button type="button" class="btn sec2 sm" data-thumb>${S.img?'로고 바꾸기':'로고 올리기'}</button></div></div>${vis}`;
  paintPick();drawMedia();drawWith();drawSimg();
  sd.showModal();$('#sbody').scrollTop=0;
}
const paintPick=()=>{document.querySelectorAll('#spick [data-c]').forEach(b=>{const on=b.dataset.c===S.pick;b.setAttribute('aria-pressed',on);b.setAttribute('aria-checked',on)});document.querySelectorAll('#sbody [data-for]').forEach(b=>b.hidden=!b.dataset.for.split(' ').includes(S.pick))};
function drawMedia(){const el=$('#smedia');if(!el)return;
  el.innerHTML=S.media.map((m,i)=>`<figure class="pt" data-i="${i}"><button type="button" class="pch" data-ch="${i}" aria-label="${i+1}번째 사진 바꾸기"><img src="${esc(m.file?m.src:imgOf(m))}" alt=""></button>${i?'':'<span class="cov">포스터</span>'}<div class="pto"><button type="button" data-p="l" aria-label="앞으로" ${i?'':'disabled'}>←</button><button type="button" data-p="r" aria-label="뒤로" ${i<S.media.length-1?'':'disabled'}>→</button><button type="button" data-p="x" aria-label="빼기">×</button></div></figure>`).join('')||'<p class="sub">아직 사진이 없어요.</p>';
  drawIgp()}
function drawIgp(){const g=$('#igp');if(!g||g.hidden)return;const y=g.scrollTop,iv=S.kind==='interview',id=iv?igId(sf.elements.link.value):'';g.innerHTML=igTiles(n=>iv?n.id===id:S.media.some(m=>mid(m)===n.id),n=>!iv||n.type==='reel');g.scrollTop=y}
function drawWith(){const el=$('#swith');if(!el)return;const on=new Set(S.withs.map(w=>w.name));
  el.innerHTML=[...S.places.values()].map(w=>`<button type="button" data-w="${esc(w.name)}" aria-pressed="${on.has(w.name)}">${w.logo||w.src?`<img src="${esc(w.file?w.src:pic(w.logo))}" alt="">`:''}${esc(w.name)}</button>`).join('')}
function drawSimg(){const el=$('#simg');if(!el)return;const id=S.kind==='interview'?igId(sf.elements.link.value):'',src=S.img?(S.img.file?S.img.src:pic(S.img)):id?pic(igImg(id)):'';
  el.innerHTML=src?`<img src="${esc(src)}" alt="지금 사진" onerror="this.replaceWith(Object.assign(document.createElement('p'),{className:'sub',textContent:'이 영상의 사진이 아직 없어요. 썸네일을 올려 주세요.'}))">`:'<p class="sub">아직 사진이 없어요.</p>'}
async function thumbItem(){const s=S,iv=s.kind==='interview',id=iv?igId(sf.elements.link.value):'',src=s.img?(s.img.file?s.img.src:pic(s.img)):id?pic(igImg(id)):'';
  const r=await pickThumb(iv?{title:'인터뷰 썸네일',ratio:1,vid:id,src,reset:!!(s.img&&id)}:{title:'파트너 로고',ratio:1,src,whole:true});if(!r||S!==s)return;
  s.img=r.file?asPic(r.file):null;s.dirty=true;drawSimg()}
async function chMedia(i){const s=S,m=s.media[i],r=await evPick(m,'사진 바꾸기');if(!r||S!==s)return;const j=s.media.indexOf(m);if(j<0)return;
  s.media[j]=r.file?{...(mid(m)?{id:mid(m)}:{}),...asPic(r.file)}:mid(m);s.dirty=true;drawMedia()}
/* checked the moment a picture is chosen, by opening it: the name and type of a file can be wrong or missing */
async function okImg(f){const no=m=>{toast(`${f.name}: ${m}`,1);return false};
  if(/^video\//.test(f.type))return no('영상이에요. 여기에는 사진만 올릴 수 있어요.');
  if(f.size>30*1024*1024)return no('너무 커요 (30MB까지).');
  let h;try{h=String.fromCharCode(...new Uint8Array(await f.slice(0,32).arrayBuffer()))}catch(er){return no('파일을 읽지 못했어요. 아이클라우드나 드라이브에 있는 사진이면 컴퓨터에 먼저 내려받아 주세요.')}
  const u=URL.createObjectURL(f);try{await loadPic(u);return true}catch(er){}finally{URL.revokeObjectURL(u)}
  return no(/^[^]{4}ftyp(hei|hev|mif1|msf1)/.test(h)?'아이폰 사진 형식(HEIC)이라 여기서는 열리지 않아요. 사진을 화면에 띄워 캡처한 그림을 올리거나, 아이폰으로 관리자에 들어와 올려 주세요.':'사진으로 열리지 않아요. 사진을 화면에 띄워 캡처한 그림을 올려 주세요.')}
const okImgs=async l=>{const r=[];for(const f of l)if(await okImg(f))r.push(f);return r};
const asPic=f=>({file:f,src:URL.createObjectURL(f)});
sf.addEventListener('click',e=>{const t=e.target;let b;
  if((b=t.closest('#spick [data-c]'))){S.pick=b.dataset.c;paintPick();S.dirty=true}
  else if((b=t.closest('[data-p]'))){const i=+b.closest('.pt').dataset.i;if(b.dataset.p==='x')S.media.splice(i,1);else{const j=b.dataset.p==='l'?i-1:i+1;[S.media[i],S.media[j]]=[S.media[j],S.media[i]]}S.dirty=true;drawMedia()}
  else if((b=t.closest('[data-ch]')))chMedia(+b.dataset.ch)
  else if((b=t.closest('#sig'))){const g=$('#igp');g.hidden=!g.hidden;b.setAttribute('aria-expanded',!g.hidden);drawIgp()}
  else if(t.closest('[data-thumb]'))thumbItem()
  else if((b=t.closest('[data-ig]'))&&S.kind==='interview'){const n=NEWS.find(x=>x.id===b.dataset.ig),el=sf.elements;el.link.value=`https://www.instagram.com/manutd.kor/reel/${n.id}/`;el.date.value=n.date;if(!el.text.value.trim())el.text.value=firstLine(n.body);S.img=null;S.dirty=true;drawIgp();drawSimg();if(!el.guest.value.trim())el.guest.focus()}
  else if((b=t.closest('[data-ig]'))){const i=S.media.findIndex(m=>mid(m)===b.dataset.ig);if(i>=0)S.media.splice(i,1);else S.media.push(b.dataset.ig);S.dirty=true;drawMedia()}
  else if((b=t.closest('[data-w]'))){const n=b.dataset.w,i=S.withs.findIndex(w=>w.name===n);if(i>=0)S.withs.splice(i,1);else S.withs.push(S.places.get(n));S.dirty=true;drawWith()}
  else if(t.closest('#wadd2')){const n=sf.elements.wname.value.trim(),u=sf.elements.wurl.value.trim();
    if(!n){toast('이름을 적어 주세요.',1);return}if(u&&!linkOk(u)){toast('링크는 https:// 로 시작해야 해요.',1);return}
    if(S.places.has(n)){toast('이미 목록에 있는 곳이에요. 위에서 골라 주세요.',1);return}
    const w={name:n,...(u?{url:u}:{}),...(S.wlogo||{})};S.places.set(n,w);S.withs.push(w);S.wlogo=null;sf.elements.wname.value=sf.elements.wurl.value='';$('#wlogoL').firstChild.textContent='로고 고르기';S.dirty=true;drawWith()}
});
sf.addEventListener('change',async e=>{const el=e.target,s=S;if(el.type!=='file')return;const all=[...el.files];el.value='';const fs=await okImgs(all);if(!fs.length||S!==s||!sd.open)return;S.dirty=true;
  if(el.id==='wlogo'){S.wlogo=asPic(fs[0]);$('#wlogoL').firstChild.textContent='로고 골랐어요 ✓'}
  else{S.media.push(...fs.map(asPic));drawMedia()}});
sf.addEventListener('input',e=>{S.dirty=true;if(e.target.name==='link')drawSimg()});
const closeItem=()=>{if(S&&S.busy)return;if(S&&S.dirty&&!confirm('저장하지 않은 내용이 있어요. 닫을까요?'))return;sd.close();goBack()};
sd.addEventListener('cancel',e=>{e.preventDefault();closeItem()});
sd.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeItem()});
addEventListener('beforeunload',e=>{if(sd.open&&S&&S.dirty){e.preventDefault();e.returnValue=''}});

async function putImg(f,max,name=S&&S.kind){
  let blob;try{blob=f.ready?f:await shrink(f,max)}catch(er){throw new Error(`${f.name} 사진을 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.`)}
  const path=`site/${name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}.${blob.type==='image/webp'?'webp':'jpg'}`;
  const {error}=await sb.storage.from('news').upload(path,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});if(error)throw error;
  return sb.storage.from('news').getPublicUrl(path).data.publicUrl;
}
/* uploaded pictures nobody shows anymore leave the storage too */
const upUrls=d=>[...new Set(JSON.stringify(d||{}).match(/https:\/\/[^"\\]+\/storage\/v1\/object\/public\/news\/[^"\\]+/g)||[])];
const sweep=(old,id,now)=>{const rest=JSON.stringify([ITEMS.filter(x=>x.id!==id).map(x=>x.data),now||{},NEWS.map(n=>n.images)]);
  const gone=upUrls(old).filter(u=>!rest.includes(u)).map(storagePath).filter(Boolean);if(gone.length)sb.storage.from('news').remove(gone)};
async function itemData(){
  const el=sf.elements,v=n=>el[n].value.trim(),d={...(S.cur?S.cur.data:S.base||{})},set=(k,x)=>{if(x===''||x==null||x===false||(Array.isArray(x)&&!x.length))delete d[k];else d[k]=x};
  const need=(ok,msg,at)=>{if(!ok)throw Object.assign(new Error(msg),{plain:1,at})};
  if(S.kind==='event'){
    need(v('title'),'행사 제목을 적어 주세요.','title');need(v('date'),'날짜를 골라 주세요.','date');
    for(const [k,n] of [['apply','신청 링크'],['burl','버튼 링크']])need(!v(k)||linkOk(v(k)),`${n}는 https:// 로 시작해야 해요.`,k);
    need(!v('btext')===!v('burl'),'버튼은 글자와 링크를 둘 다 적어 주세요.',v('btext')?'burl':'btext');
    const yu=v('youtube'),yid=(yu.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/)||[])[1];need(!yu||yid,'유튜브 링크를 확인해 주세요.','youtube');
    need(S.media.length,'포스터나 사진을 하나 이상 넣어 주세요.','#sig');
    if(v('wname'))need(false,'「목록에 없는 곳 더하기」에 적은 곳이 아직 안 들어갔어요. 「더하기」를 눌러 주세요.','#wadd2');
    set('type',S.pick);for(const k of ['title','date','time','place','desc','opponent','note','apply'])set(k,v(k));
    set('joint',el.joint.checked);set('guests',v('guests').split(',').map(s=>s.trim()).filter(Boolean));
    const keep=(d.buttons||[]).slice(1);set('buttons',[...(v('burl')?[{text:v('btext'),url:v('burl')}]:[]),...keep]);
    if(!yid)delete d.youtube;else if(!d.youtube||d.youtube.id!==yid||yu!==`https://youtu.be/${yid}${d.youtube.start?`?t=${d.youtube.start}`:''}`){
      const st=+((yu.match(/[?&](?:t|start)=(\d+)/)||[])[1]||0),same=d.youtube&&d.youtube.id===yid?d.youtube:{};let title=same.title;
      if(!title){const r=await sb.rpc('news_link_preview',{p_url:`https://www.youtube.com/watch?v=${yid}`});title=r.data&&r.data.title||''}
      d.youtube={...same,id:yid,...(st?{start:st}:{}),...(title?{title}:{})};if(!st)delete d.youtube.start}
    const up=S.media.filter(m=>m.file).length+S.withs.filter(w=>w.file).length;let n=0;const say=()=>$('#sstat').textContent=`사진 올리는 중… ${++n} / ${up}`;
    for(const [i,m] of S.media.entries())if(m.file){say();S.media[i]={...(m.id?{id:m.id}:{}),src:await putImg(m.file),alt:`${d.title} 사진`}}
    for(const w of S.withs)if(w.file){say();w.logo=await putImg(w.file,600);delete w.file;delete w.src}
    d.media=S.media;set('with',S.withs.map(({name,url,logo,fit})=>({name,...(url?{url}:{}),...(logo?{logo}:{}),...(fit?{fit}:{})})));
  }else if(S.kind==='interview'){
    const u=v('link'),id=igId(u);need(linkOk(u),'인스타 릴스를 고르거나 영상 링크를 붙여 넣어 주세요.','link');need(v('guest'),'출연자를 적어 주세요.','guest');need(v('date'),'날짜를 골라 주세요.','date');
    need(!id||!ofK('interview').some(x=>x!==S.cur&&x.data.id===id),'이미 인터뷰에 있는 영상이에요.','link');
    need(S.img||(id&&$('#simg img')),'이 영상의 사진이 아직 없어요. 썸네일을 올려 주세요.','[data-thumb]');
    if(id){d.id=id;delete d.url}else{d.url=u;delete d.id}
    for(const k of ['guest','date','text'])set(k,v(k));
    if(S.img&&S.img.file){$('#sstat').textContent='사진 올리는 중…';S.img=await putImg(S.img.file,1200)}set('img',S.img);
  }else{
    const light=S.pick==='fan'||S.pick==='past';let u=v('url');if(/^@[\w.]{1,30}$/.test(u))u=`https://www.instagram.com/${u.slice(1)}/`;
    need(v('name'),'이름을 적어 주세요.','name');need(linkOk(u)||(!u&&S.pick==='past'),'링크는 https:// 부터 붙여 넣거나, 인스타는 @아이디로 적어 주세요.','url');need(S.img||light,'로고를 올려 주세요.','[data-thumb]');
    const twin=ofK('partner').find(x=>x!==S.cur&&x.data.name===v('name'));need(!twin,twin&&`같은 이름이 이미 「${(PTIERS.find(t=>t[0]===twin.data.tier)||[])[1]}」에 있어요. 그쪽을 고쳐 주세요.`,'name');
    for(const k of ['name','perk','note'])set(k,v(k));set('url',u);d.tier=S.pick;delete d._from;delete d._new;
    if(S.pick==='past'&&!el.visible.checked)d.off=true;else delete d.off;
    if(S.img&&S.img.file){$('#sstat').textContent='사진 올리는 중…';S.img=await putImg(S.img.file,800);delete d.fit}set('logo',S.img);
  }
  return d;
}
sf.addEventListener('submit',async e=>{e.preventDefault();if(S.busy)return;const b=$('#ssave'),cur=S.cur,kind=S.kind;S.busy=true;b.disabled=true;
  try{
    const data=await itemData(),on=sf.elements.visible.checked,visible=on||!!data.off,from=kind==='partner'&&S.from,renamed=from&&from!==data.name;$('#sstat').textContent='저장하는 중…';
    if(cur){
      let r=await sb.from('site_items').update({data,visible}).eq('id',cur.id).eq('updated_at',cur.updated_at).select('id');if(r.error)throw r.error;
      if(!r.data.length){if(!confirm('다른 사람이 먼저 고쳤어요. 내 내용으로 덮어쓸까요?')){await loadItems();return}
        r=await sb.from('site_items').update({data,visible}).eq('id',cur.id).select('id');if(r.error)throw r.error;if(!r.data.length)throw Object.assign(new Error('이미 지워졌거나 권한이 없어요.'),{plain:1})}
    }else{
      const row={id:itemId(kind),kind,data,visible};
      if(kind==='partner')row.sort=lastSort();
      const {error}=await sb.from('site_items').insert(row);if(error)throw error;
    }
    if(renamed)for(const x of ofK('event').filter(x=>(x.data.with||[]).some(w=>w.name===from))){  /* the new name follows into past events */
      const r=await sb.from('site_items').update({data:{...x.data,with:x.data.with.map(w=>w.name===from?{...w,name:data.name}:w)}}).eq('id',x.id);if(r.error)throw r.error}
    log(`${EK[kind].name} ${cur||from?'수정':'올림'}`,cur?cur.id:null,{title:data.title||data.guest||data.name});
    S.dirty=false;S.busy=false;sd.close();await loadItems();const clean=()=>cur&&sweep(cur.data,cur.id,data);
    if(backTo()){clean();goBack();return}
    const same=cur&&!renamed;  /* a renamed partner also changed past events: no one-tap undo */
    if(!same)clean();toast(on?'저장했어요. 사이트에 바로 보여요.':'저장했어요. 지금은 사이트에서 숨겨져 있어요.',0,same&&(()=>itemBack(cur,data)),same&&clean);
  }catch(er){if(er.plain||/사진/.test(er.message||'')){toast(er.message,1);const at=er.at&&(/^[#[]/.test(er.at)?$('#sbody').querySelector(er.at):sf.elements[er.at]);if(at){const dt=at.closest('details');if(dt)dt.open=true;at.focus();at.scrollIntoView({block:'center'})}}else fail('저장하지 못했어요.',er)}
  finally{S.busy=false;b.disabled=false;$('#sstat').textContent=''}
});
$('#sdel').addEventListener('click',async()=>{const x=S&&S.cur;if(!x||S.busy)return;
  const inEv=x.kind==='partner'&&ofK('event').some(e=>(e.data.with||[]).some(w=>w.name===x.data.name));
  if(!confirm(inEv?`“${titleOf(x)}”를 여기서 지울까요? 되돌릴 수 없어요.\n행사 기록에 이름이 있어서 「함께한 곳」에는 계속 보여요. 안 보이게 하려면 ‘숨기기’를 쓰세요.`:`“${titleOf(x)}” ${EK[x.kind].name}를 지울까요? 되돌릴 수 없어요.\n잠시 내리기만 하려면 ‘숨기기’를 쓰세요.`))return;
  const {data,error}=await sb.from('site_items').delete().eq('id',x.id).select('id');if(error||!data.length){fail('지우지 못했어요.',error||'권한이 없거나 이미 지워졌어요');return}
  log(`${EK[x.kind].name} 삭제`,x.id,{title:titleOf(x)});sweep(x.data,x.id);S.dirty=false;sd.close();await loadItems();if(!goBack())toast('지웠어요.')});

/* ---------- 편집자 (관리자만) ---------- */
async function loadEditors(){
  const {data,error}=await sb.rpc('editor_list');
  if(error){$('#edlist').innerHTML=`<p class="empty">${/PGRST202|Could not find/.test((error.code||'')+(error.message||''))?'Supabase에서 036 SQL을 먼저 실행해 주세요.':whyH(error)}</p>`;return}
  EDITORS=data;$('#edlist').innerHTML=data.map(x=>`<article class="rq" data-mail="${esc(x.email)}"><header><b>${esc(x.name)}</b><span class="sub">${esc(x.email)}</span><span class="sub">${x.last_login?`마지막 로그인 ${ftime(x.last_login)}`:'아직 로그인하지 않았어요'}</span><button type="button" class="mbtn red" data-op="rm" style="margin-left:auto">빼기</button></header></article>`).join('')||'<p class="empty">아직 편집자가 없어요.</p>';
}
$('#edadd').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('[type=submit]');b.disabled=true;
  const {error}=await sb.rpc('editor_add',{p_email:f.elements.email.value,p_name:f.elements.name.value});b.disabled=false;
  if(error){/PGRST202|관리자만|JWT/.test((error.code||'')+error.message)?fail('더하지 못했어요.',error):toast(error.message,1);return}
  toast(`${f.elements.name.value.trim()}님을 편집자로 더했어요. 이제 musc.kr/admin 에서 구글로 로그인하면 돼요.`);f.reset();loadEditors()});
$('#edlist').addEventListener('click',async e=>{const b=e.target.closest('[data-op=rm]');if(!b)return;const m=b.closest('[data-mail]').dataset.mail,x=EDITORS.find(y=>y.email===m);
  if(!confirm(`${x.name}님을 편집자에서 뺄까요? 바로 아무것도 고칠 수 없게 돼요. 올린 글은 그대로 남아요.`))return;
  b.disabled=true;const {error}=await sb.rpc('editor_remove',{p_email:m});if(error){b.disabled=false;fail('빼지 못했어요.',error);return}toast('편집자에서 뺐어요.');loadEditors()});

/* ---------- log ---------- */
async function loadLog(){
  const {data,error}=await sb.from('admin_log').select('*').order('at',{ascending:false}).limit(200);
  if(error){fail('기록을 불러오지 못했어요.',error);return}
  LOG=data;
  $('#ltbody').innerHTML=LOG.map(l=>`<tr><td>${ftime(l.at)}</td><td>${esc(l.actor)}</td><td>${esc(l.action)}</td><td>${esc((l.detail&&l.detail.title)||l.target||'')}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">아직 기록이 없어요.</td></tr>';
}

/* ---------- links ---------- */
function drawLinks(){
  $('#lgrid').innerHTML=LINKS.map(r=>`<div class="lrow">${r.map(([t,s,u,n])=>`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t)} <span aria-hidden="true">↗</span></b><span>${esc(s)}</span><small>${esc(n)}</small></a>`).join('')}</div>`).join('');
}

addEventListener('storage',e=>{if(e.key&&/^sb-.*-auth-token$/.test(e.key)&&me){const s=(()=>{try{return JSON.parse(e.newValue||'null')}catch(x){return null}})();if(!s||!s.user||s.user.id!==me.id)start()}});
addEventListener('pagehide',settle);
start().catch(er=>{console.error(er);gate('관리자 화면을 여는 중에 문제가 생겼어요. 새로고침해 주세요.',{login:true})});
})();
