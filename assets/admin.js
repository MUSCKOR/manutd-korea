/* musc.kr admin: Google login → news, VOC, admin log, links.
   Who counts as an admin is decided by the database (is_admin(): Google login + an email in the admins table),
   so this page only shows or hides screens; every write is checked again on the server. */
(()=>{
const SUPA_URL='https://eaauksaeshuuvdocxgpq.supabase.co';
const SUPA_KEY='sb_publishable_w5uA06IK2FC5WTh02mLCEw_crOIQSFr';
const sb=supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const CATS=['공지','단체관람','콘텐츠','인터뷰'];
const TOPICS=['단체관람','멤버십','굿즈','운영','기타'];
const MAX_PHOTOS=10,MAX_SIDE=1600;
const LINKS=[
  ['CARRINGTON','운영 도구 (Apps Script)','https://script.google.com/a/macros/musc.kr/s/AKfycbxNwReO29I7MsXtC7rXnYPIU2Xp8qtacyTHdaIINEGHkvG8nLfizp0n_3T0w8B6rczv/exec','musc.kr 계정으로 로그인한 브라우저에서만 열려요. gmail 계정으로는 열리지 않아요.'],
  ['UNITED','회원 앱','https://united.musc.kr','신청 · 티켓 · 멤버십 카드'],
  ['인스타그램','@manutd.kor','https://www.instagram.com/manutd.kor/','새 게시물은 매일 자동으로 소식에 들어와요'],
  ['GitHub Actions','홈페이지 자동 업데이트','https://github.com/MUSCKOR/manutd-korea/actions','초록 체크면 정상이에요'],
  ['Supabase','소식 · VOC 데이터베이스','https://supabase.com/dashboard/project/eaauksaeshuuvdocxgpq','표를 직접 볼 때만 써요'],
  ['VOC 구글 폼','예비 의견 양식','https://forms.gle/Pq76ZCbuCasZ5rjf7','사이트 저장이 안 될 때만 쓰여요']
];
const pic=x=>{x=String(x||'');return /^https:\/\//.test(x)?x:'/'+x.replace(/^\//,'')};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
const fdate=s=>String(s||'').replaceAll('-','.');
const ftime=s=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'2-digit',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(s)))o[p.type]=p.value;return `${o.year}.${o.month}.${o.day} ${o.hour}:${o.minute}`};
let tt;const toast=(msg,bad)=>{const t=$('#toast');t.textContent=msg;t.className='toast'+(bad?' bad':'');t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,bad?5000:2600)};
const fail=(msg,er)=>{console.error(er);toast(msg+(er&&/JWT|expired|401|permission/i.test(er.message||'')?' 다시 로그인해 주세요.':''),1)};
const log=(action,target,detail)=>sb.from('admin_log').insert({action,target:target||null,detail:detail||null}).then(({error})=>error&&console.warn(error));
let NEWS=[],VOC=[],LOG=[],me=null;
let nf='전체',vf='새 의견';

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
  const {data:ok,error}=await sb.rpc('is_admin');
  if(error){gate('관리자 확인에 실패했어요. 잠시 후 다시 시도해 주세요.',{other:true});console.error(error);return}
  if(ok!==true){gate(`${session.user.email} 계정은 관리자로 등록되어 있지 않아요.`,{other:true});return}
  me=session.user;$('#gate').hidden=true;$('#tabs').hidden=$('#who').hidden=false;$('#whoMail').textContent=me.email;
  drawLinks();
  await Promise.all([loadNews(),loadVoc(),loadRequests(),loadReports()]);
  route();
}
addEventListener('hashchange',()=>me&&route());

/* ---------- tabs ---------- */
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  let tab=h.split('=')[0]||'news';if(tab==='new'||tab==='edit')tab='news';
  if(!['news','voc','members','board','log','links'].includes(tab))tab='news';
  for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+tab;
  for(const a of document.querySelectorAll('#tabs a'))a.toggleAttribute('aria-current',a.dataset.tab===tab);
  if(tab==='log')loadLog();
  if(tab==='members'){loadRequests();loadMembers()}
  if(tab==='board'){loadReports();loadWords()}
  if(h==='new'){history.replaceState(null,'','#news');openEditor()}
  else if(h.startsWith('edit=')){const n=NEWS.find(x=>x.id===h.slice(5));history.replaceState(null,'','#news');n?openEditor(n):toast('그 소식을 찾지 못했어요.',1)}
}

/* ---------- news ---------- */
async function loadNews(){
  const {data,error}=await sb.from('news').select('*').order('pinned',{ascending:false}).order('sort',{ascending:false}).order('date',{ascending:false});
  if(error){fail('소식을 불러오지 못했어요.',error);return}
  NEWS=data;drawNews();
}
const shownNews=()=>NEWS.filter(n=>nf==='전체'||(nf==='보이는 소식'?n.visible:nf==='숨긴 소식'?!n.visible:n.source===(nf==='홈페이지 글'?'site':'ig')));
function drawNews(){
  const f=['전체','보이는 소식','숨긴 소식','홈페이지 글','인스타그램'],cnt={전체:NEWS.length,'보이는 소식':NEWS.filter(n=>n.visible).length,'숨긴 소식':NEWS.filter(n=>!n.visible).length,'홈페이지 글':NEWS.filter(n=>n.source==='site').length,인스타그램:NEWS.filter(n=>n.source==='ig').length};
  $('#nfilter').innerHTML=f.map(k=>`<button type="button" aria-pressed="${k===nf}" data-f="${k}">${k}<span>${cnt[k]}</span></button>`).join('');
  const list=shownNews();
  $('#ngrid').innerHTML=list.map((n,i)=>{const img=(n.images||[])[0];return `<article class="nc${n.visible?'':' off'}${n.pinned?' pinned':''}" draggable="true" data-id="${esc(n.id)}">
    <div class="ph">${img?`<img src="${esc(pic(img))}" alt="" loading="lazy" draggable="false">`:`<span class="noimg">${esc(n.category)}</span>`}
      <span class="src ${n.source}">${n.source==='ig'?'인스타그램':'홈페이지'}</span>${n.pinned?'<span class="pin">고정</span>':''}${n.visible?'':'<span class="hid">숨김</span>'}${(n.images||[]).length>1?`<span class="cnt">${n.images.length}</span>`:''}</div>
    <div class="meta"><span class="k">${esc(n.category)} · ${fdate(n.date)}</span><h3>${esc(n.title)}</h3></div>
    <div class="ops"><button type="button" data-op="up" aria-label="앞으로" ${i?'':'disabled'}>↑</button><button type="button" data-op="down" aria-label="뒤로" ${i<list.length-1?'':'disabled'}>↓</button><button type="button" data-op="vis">${n.visible?'숨기기':'보이기'}</button><button type="button" data-op="pin">${n.pinned?'고정 해제':'고정'}</button><button type="button" data-op="edit">수정</button></div>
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
  const b=e.target.closest('[data-op]');if(!b)return;const n=NEWS.find(x=>x.id===b.closest('.nc').dataset.id);if(!n)return;
  const op=b.dataset.op;
  if(op==='edit'){openEditor(n);return}
  if(op==='up'||op==='down'){const l=shownNews(),i=l.indexOf(n);await moveTo(n,op==='up'?i-1:i+1);return}
  b.disabled=true;
  if(op==='vis'&&await patch(n,{visible:!n.visible},n.visible?'소식 숨김':'소식 보이기'))toast(n.visible?'사이트에 다시 보여요.':'사이트에서 숨겼어요.');
  if(op==='pin'&&await patch(n,{pinned:!n.pinned},n.pinned?'고정 해제':'소식 고정')){NEWS.sort(order);toast(n.pinned?'맨 앞에 고정했어요.':'고정을 풀었어요.')}
  drawNews();
});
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

/* Instagram → news: the database pulls musc.kr/data/club.json every hour; this button does it now */
$('#syncIg').addEventListener('click',async e=>{
  const b=e.currentTarget;b.disabled=true;const t=b.textContent;b.textContent='가져오는 중…';
  const {data,error}=await sb.rpc('news_sync_ig');b.disabled=false;b.textContent=t;
  if(error){fail('가져오지 못했어요.',error);return}
  if(data>0){await loadNews();toast(`인스타 새 게시물 ${data}개를 소식에 넣었어요.`)}
  else toast('새로 가져올 게시물이 없어요. 인스타에 막 올렸다면 홈페이지 자동 업데이트(최대 1시간)를 기다려 주세요.');
});
$('#resetOrder').addEventListener('click',async()=>{
  if(!confirm('끌어서 바꾼 순서를 모두 지우고 날짜순으로 되돌릴까요? 고정은 그대로 남아요.'))return;
  const {error}=await sb.from('news').update({sort:null}).not('id','is',null);
  if(error){fail('되돌리지 못했어요.',error);return}
  log('날짜순으로 되돌림');await loadNews();toast('날짜순으로 되돌렸어요.');
});

/* ---------- editor ---------- */
const ed=$('#ed'),ef=$('#ef');
let cur=null,cat='공지',photos=[],dirty=false,busy=false;
$('#ecats').innerHTML=CATS.map(c=>`<button type="button" role="radio" data-c="${c}">${c}</button>`).join('');
const paintCats=()=>$('#ecats').querySelectorAll('button').forEach(b=>{const on=b.dataset.c===cat;b.setAttribute('aria-pressed',on);b.setAttribute('aria-checked',on)});
$('#ecats').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;cat=b.dataset.c;paintCats();dirty=true;preview()});

function openEditor(n){
  cur=n||null;const ig=cur&&cur.source==='ig';
  $('#etitle').textContent=!cur?'새 소식':ig?'인스타그램 소식 고치기':'소식 고치기';
  cat=cur?cur.category:'공지';paintCats();
  ef.elements.title.value=cur?cur.title:'';ef.elements.date.value=cur?cur.date:today();ef.elements.body.value=cur?cur.body||'':'';
  ef.elements.visible.checked=cur?cur.visible:true;ef.elements.pinned.checked=cur?cur.pinned:false;
  photos=(cur?cur.images||[]:[]).map(u=>({url:u,src:pic(u)}));
  $('#padd').hidden=ig;$('#pnote').textContent=ig?'인스타그램 사진은 바꿀 수 없어요':'최대 10장 · 첫 장이 대표 사진이에요';
  $('#edel').hidden=!cur||ig;$('#esave').textContent=cur?'저장':'올리기';$('#estat').textContent='';
  dirty=false;counts();drawPhotos();preview();
  ed.showModal();ef.elements.title.focus();
}
const close=()=>{if(busy)return;if(dirty&&!confirm('저장하지 않은 내용이 있어요. 닫을까요?'))return;for(const p of photos)p.file&&URL.revokeObjectURL(p.src);ed.close()};
ed.addEventListener('cancel',e=>{e.preventDefault();close()});
ed.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close()});
addEventListener('beforeunload',e=>{if(ed.open&&dirty){e.preventDefault();e.returnValue=''}});
const counts=()=>{$('#tcount').textContent=`${ef.elements.title.value.length} / 80`;$('#bcount').textContent=`${ef.elements.body.value.length} / 5000`};
ef.addEventListener('input',()=>{dirty=true;counts();preview()});

function drawPhotos(){
  const ig=cur&&cur.source==='ig';
  $('#plist').innerHTML=photos.map((p,i)=>`<figure class="pt" data-i="${i}"><img src="${esc(p.src)}" alt="${i+1}번째 사진">${i?'':'<span class="cov">대표</span>'}${ig?'':`<div class="pto"><button type="button" data-p="l" aria-label="앞으로" ${i?'':'disabled'}>←</button><button type="button" data-p="r" aria-label="뒤로" ${i<photos.length-1?'':'disabled'}>→</button><button type="button" data-p="x" aria-label="빼기">×</button></div>`}</figure>`).join('')||'<p class="sub">사진 없이 올리면 분류 이름이 대표 이미지로 보여요.</p>';
  $('#padd').classList.toggle('full',photos.length>=MAX_PHOTOS);
}
$('#plist').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;const i=+b.closest('.pt').dataset.i;
  if(b.dataset.p==='x'){const [p]=photos.splice(i,1);p.file&&URL.revokeObjectURL(p.src)}
  else{const j=b.dataset.p==='l'?i-1:i+1;[photos[i],photos[j]]=[photos[j],photos[i]]}
  dirty=true;drawPhotos();preview()});
$('#pfile').addEventListener('change',e=>{
  const files=[...e.target.files];e.target.value='';
  const room=MAX_PHOTOS-photos.length;if(files.length>room)toast(`사진은 ${MAX_PHOTOS}장까지예요. 앞의 ${room}장만 넣었어요.`,1);
  for(const f of files.slice(0,Math.max(0,room))){
    if(!/^image\//.test(f.type)&&!/\.(heic|heif)$/i.test(f.name)){toast(`${f.name}: 사진 파일이 아니에요.`,1);continue}
    if(f.size>30*1024*1024){toast(`${f.name}: 너무 커요 (30MB까지).`,1);continue}
    photos.push({file:f,src:URL.createObjectURL(f)});
  }
  dirty=true;drawPhotos();preview();
});

/* the same card and text the site will show */
function preview(){
  const img=photos[0];const title=ef.elements.title.value.trim()||'제목을 적어 주세요';
  $('#pvcard').innerHTML=`<div class="post"><div class="ph">${img?`<img src="${esc(img.src)}" alt="">`:`<span class="noimg">${esc(cat)}</span>`}${ef.elements.pinned.checked?'<span class="badge-r pin">고정</span>':''}${photos.length>1?`<span class="badge-n">${photos.length}</span>`:''}</div><div><span class="k">${esc(cat)}</span><h3 class="clamp2">${esc(title)}</h3><time>${esc(ef.elements.date.value?ef.elements.date.value.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일'):'')}</time></div></div>`;
  $('#pvbody').textContent=ef.elements.body.value||'';
  $('#pvbody').hidden=!ef.elements.body.value.trim();
}

/* photos are shrunk to 1600px and re-encoded in the browser: smaller files, and the location data inside the photo is dropped */
async function shrink(file){
  let src;
  try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(er){src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('decode'));i.src=URL.createObjectURL(file)})}
  const w0=src.width,h0=src.height,s=Math.min(1,MAX_SIDE/Math.max(w0,h0)),w=Math.round(w0*s),h=Math.round(h0*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);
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
  if(!date){toast('날짜를 골라 주세요.',1);ef.elements.date.focus();return}
  busy=true;const btn=$('#esave');btn.disabled=true;
  const id=cur?cur.id:newId(date);
  try{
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
    const row={category:cat,title,date,body:ef.elements.body.value.replace(/\r/g,'').trim(),visible:ef.elements.visible.checked,pinned:ef.elements.pinned.checked};
    if(!(cur&&cur.source==='ig'))row.images=images;
    const {error}=cur?await sb.from('news').update(row).eq('id',id):await sb.from('news').insert({id,source:'site',type:'post',...row});
    if(error)throw error;
    if(cur&&cur.source==='site'){const gone=(cur.images||[]).filter(u=>!images.includes(u)).map(storagePath).filter(Boolean);if(gone.length)sb.storage.from('news').remove(gone)}
    log(cur?'소식 수정':'소식 올림',id,{title});
    for(const p of photos)p.file&&URL.revokeObjectURL(p.src);
    dirty=false;busy=false;ed.close();await loadNews();toast(cur?'저장했어요.':'소식을 올렸어요. 사이트에 바로 보여요.');
  }catch(er){fail(er.message&&/사진/.test(er.message)?er.message:'저장하지 못했어요.',er)}
  finally{busy=false;btn.disabled=false;$('#estat').textContent=''}
});
$('#edel').addEventListener('click',async()=>{
  if(!cur||cur.source!=='site')return;
  if(!confirm(`“${cur.title}” 소식을 지울까요? 사진까지 함께 지워지고 되돌릴 수 없어요.\n잠시 내리기만 하려면 ‘숨기기’를 쓰세요.`))return;
  busy=true;const {error}=await sb.from('news').delete().eq('id',cur.id);busy=false;
  if(error){fail('지우지 못했어요.',error);return}
  const paths=(cur.images||[]).map(storagePath).filter(Boolean);if(paths.length)sb.storage.from('news').remove(paths);
  log('소식 삭제',cur.id,{title:cur.title});dirty=false;ed.close();await loadNews();toast('지웠어요.');
});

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
const SEASON_END='2027-06-30';
const banText=m=>!m.banned_until||new Date(m.banned_until)<new Date()?'':/^infinity$/i.test(m.banned_until)||new Date(m.banned_until).getFullYear()>9000?'영구 정지':`${ftime(m.banned_until)}까지 정지`;
let REQ=[],MEM=[],REP=[],WORDS=[];
async function loadRequests(){
  const {data,error}=await sb.from('board_requests').select('*').eq('status','pending').order('created_at');
  if(error){console.warn(error);$('#rlist').innerHTML=`<p class="empty">신청을 불러오지 못했어요. 게시판 SQL(002)을 실행했는지 확인해 주세요.</p>`;return}
  REQ=data;$('#memN').hidden=!REQ.length;$('#memN').textContent=REQ.length;$('#reqCount').textContent=REQ.length?REQ.length+'건':'';
  $('#rlist').innerHTML=REQ.map(r=>`<article class="rq" data-id="${r.id}">
    <header><b>${esc(r.nickname||'(별명 없음)')}</b><span class="sub">${esc(r.provider==='kakao'?'카카오':r.provider==='google'?'구글':r.provider||'')}${r.email?' · '+esc(r.email):''}</span><time class="sub">${ftime(r.created_at)} 신청</time></header>
    <dl><dt>이름</dt><dd>${esc(r.name)}</dd><dt>멤버십 번호</dt><dd>${esc(r.member_no)}</dd><dt>생년월일</dt><dd>${esc(r.birth?fdate(r.birth):'-')}</dd></dl>
    <div class="rqa"><label>등급<select data-k="tier"><option>RED</option><option>BLACK</option><option>GOLD</option></select></label><label>유효 기간<input type="date" data-k="until" value="${SEASON_END}"></label>
      <span class="sp"></span><button type="button" class="btn sec2 sm" data-op="no">반려</button><button type="button" class="btn sm" data-op="ok">승인</button></div>
  </article>`).join('')||'<p class="empty">기다리는 신청이 없어요.</p>';
}
$('#rlist').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b)return;const card=b.closest('.rq'),id=+card.dataset.id;
  let args;
  if(b.dataset.op==='ok'){const tier=card.querySelector('[data-k=tier]').value,until=card.querySelector('[data-k=until]').value;
    if(!until){toast('유효 기간을 골라 주세요.',1);return}args={p_id:id,p_ok:true,p_tier:tier,p_until:until,p_note:null}}
  else{const note=prompt('반려 사유를 적어 주세요. 신청한 회원에게 알림으로 가요.\n예) 멤버십 번호와 이름이 명단과 달라요');if(note===null)return;args={p_id:id,p_ok:false,p_tier:null,p_until:null,p_note:note.trim()||null}}
  b.disabled=true;const {error}=await sb.rpc('board_review',args);b.disabled=false;
  if(error){fail('처리하지 못했어요.',error);return}
  toast(args.p_ok?'승인했어요. 회원에게 알림이 갔어요.':'반려했어요.');loadRequests();loadMembers();
});

async function loadMembers(){
  const {data,error}=await sb.from('board_members').select('*').order('created_at',{ascending:false});
  if(error){console.warn(error);$('#mbody').innerHTML='<tr><td colspan="8" class="empty">회원 목록을 불러오지 못했어요.</td></tr>';return}
  MEM=data;drawMembers();
}
function drawMembers(){
  const q=($('#msearch').value||'').trim().toLowerCase();
  const list=MEM.filter(m=>!q||[m.nickname,m.email,m.member_no].some(v=>String(v||'').toLowerCase().includes(q)));
  $('#mbody').innerHTML=list.map(m=>`<tr data-id="${m.id}"><td><b>${esc(m.nickname||'(별명 없음)')}</b></td><td>${badge(m.badge)}</td><td>${m.tier_until?fdate(m.tier_until):'-'}</td><td>${esc(m.member_no||'-')}</td>
    <td><span class="sub">${esc(m.provider==='kakao'?'카카오':m.provider==='google'?'구글':m.provider||'-')}</span>${m.email?`<br><small class="sub">${esc(m.email)}</small>`:''}</td>
    <td>${m.posts} · ${m.comments}</td><td>${m.warnings?`경고 ${m.warnings}`:''}${m.warnings&&banText(m)?'<br>':''}${banText(m)?`<b class="redt">${esc(banText(m))}</b>`:''}${!m.warnings&&!banText(m)?'<span class="sub">-</span>':''}</td>
    <td><button type="button" class="mbtn" data-op="open" aria-expanded="false">관리</button></td></tr>`).join('')||'<tr><td colspan="8" class="empty">해당하는 회원이 없어요.</td></tr>';
}
$('#msearch').addEventListener('input',drawMembers);
$('#mbody').addEventListener('click',async e=>{
  const b=e.target.closest('[data-op]');if(!b)return;const tr=b.closest('tr[data-id]')||b.closest('tr.mx').previousElementSibling;const m=MEM.find(x=>x.id===tr.dataset.id);if(!m)return;
  const op=b.dataset.op;
  if(op==='open'){const nx=tr.nextElementSibling;if(nx&&nx.classList.contains('mx')){nx.remove();b.setAttribute('aria-expanded','false');return}
    b.setAttribute('aria-expanded','true');
    tr.insertAdjacentHTML('afterend',`<tr class="mx"><td colspan="8"><div class="mxg">
      <div><h4>등급 · STAFF</h4><div class="mxf"><label>등급<select data-k="tier"><option value="">없음 (멤버 해제)</option>${['RED','BLACK','GOLD'].map(t=>`<option ${m.tier===t?'selected':''}>${t}</option>`).join('')}</select></label>
        <label>유효 기간<input type="date" data-k="until" value="${esc(m.tier_until||SEASON_END)}"></label><label class="chk"><input type="checkbox" data-k="staff" ${m.is_staff?'checked':''}> STAFF</label><button type="button" class="btn sm" data-op="save">저장</button></div>
        <h4>제재</h4><div class="mxf"><button type="button" class="mbtn" data-op="warn">경고</button><select data-k="days"><option value="1">1일</option><option value="7">7일</option><option value="30">30일</option><option value="0">영구</option></select><button type="button" class="mbtn red" data-op="ban">정지</button>${banText(m)?'<button type="button" class="mbtn" data-op="unban">정지 풀기</button>':''}</div>
        ${m.ban_reason&&banText(m)?`<p class="sub">정지 사유: ${esc(m.ban_reason)}</p>`:''}</div>
      <div><h4>기록</h4><div class="mxh" data-k="hist"><p class="sub">불러오는 중…</p></div></div></div></td></tr>`);
    const [h,s]=await Promise.all([sb.from('board_nick_history').select('*').eq('user_id',m.id).order('at',{ascending:false}),sb.from('board_sanctions').select('*').eq('user_id',m.id).order('at',{ascending:false})]);
    const box=tr.nextElementSibling.querySelector('[data-k=hist]');
    const items=[...(h.data||[]).map(x=>({at:x.at,t:x.old_nick?`별명 ${esc(x.old_nick)} → ${esc(x.new_nick)}`:`별명 ${esc(x.new_nick)}으로 시작`})),
      ...(s.data||[]).map(x=>({at:x.at,t:`${x.kind==='warn'?'경고':x.kind==='ban'?(x.days?x.days+'일 정지':'영구 정지'):'정지 해제'}${x.reason?' · '+esc(x.reason):''} <span class="sub">(${esc(x.actor)})</span>`}))].sort((a,b)=>String(b.at).localeCompare(a.at));
    box.innerHTML=items.map(i=>`<p><time class="sub">${ftime(i.at)}</time> ${i.t}</p>`).join('')||'<p class="sub">아직 기록이 없어요.</p>';
    return}
  const row=b.closest('tr.mx');const v=k=>row.querySelector(`[data-k=${k}]`);
  let error,msg;
  if(op==='save'){const tier=v('tier').value||null;({error}=await sb.rpc('board_set_member',{p_user:m.id,p_tier:tier,p_until:tier?v('until').value:null,p_staff:v('staff').checked}));msg='저장했어요.'}
  if(op==='warn'){const r=prompt(`${m.nickname||'회원'}님에게 보낼 경고 사유`);if(!r||!r.trim())return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'warn',p_days:null,p_reason:r.trim()}));msg='경고를 보냈어요.'}
  if(op==='ban'){const d=+v('days').value;const r=prompt(`${m.nickname||'회원'}님 ${d?d+'일':'영구'} 정지 사유`);if(!r||!r.trim())return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'ban',p_days:d,p_reason:r.trim()}));msg='정지했어요.'}
  if(op==='unban'){if(!confirm('정지를 풀까요?'))return;({error}=await sb.rpc('board_sanction',{p_user:m.id,p_kind:'unban',p_days:null,p_reason:null}));msg='정지를 풀었어요.'}
  if(error){fail('처리하지 못했어요.',error);return}
  toast(msg);await loadMembers();
});

/* ---------- board: reports + banned words ---------- */
async function loadReports(){
  const {data,error}=await sb.from('board_reports').select('*').order('last_at',{ascending:false});
  if(error){console.warn(error);$('#replist').innerHTML='<p class="empty">신고함을 불러오지 못했어요.</p>';return}
  REP=data;$('#repN').hidden=!REP.length;$('#repN').textContent=REP.length;$('#repCount').textContent=REP.length?REP.length+'건':'';
  $('#replist').innerHTML=REP.map(r=>`<article class="rq rp" data-kind="${r.kind}" data-target="${r.target}">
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
  if(error){console.warn(error);$('#words').innerHTML='<p class="sub">금지어를 불러오지 못했어요.</p>';return}
  WORDS=data.map(x=>x.word);
  $('#words').innerHTML=WORDS.map(w=>`<span class="wd">${esc(w)}<button type="button" data-w="${esc(w)}" aria-label="${esc(w)} 빼기">×</button></span>`).join('')||'<p class="sub">금지어가 없어요.</p>';
}
$('#wadd').addEventListener('submit',async e=>{e.preventDefault();const w=e.target.w.value.trim();if(!w)return;
  if(WORDS.includes(w)){toast('이미 있는 말이에요.',1);return}
  const {error}=await sb.from('banned_words').insert({word:w});if(error){fail('더하지 못했어요.',error);return}
  e.target.reset();log('금지어 추가',w);loadWords()});
$('#words').addEventListener('click',async e=>{const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w;
  if(!confirm(`‘${w}’를 금지어에서 뺄까요?`))return;
  const {error}=await sb.from('banned_words').delete().eq('word',w);if(error){fail('빼지 못했어요.',error);return}
  log('금지어 삭제',w);loadWords()});

/* ---------- log ---------- */
async function loadLog(){
  const {data,error}=await sb.from('admin_log').select('*').order('at',{ascending:false}).limit(200);
  if(error){fail('기록을 불러오지 못했어요.',error);return}
  LOG=data;
  $('#ltbody').innerHTML=LOG.map(l=>`<tr><td>${ftime(l.at)}</td><td>${esc(l.actor)}</td><td>${esc(l.action)}</td><td>${esc((l.detail&&l.detail.title)||l.target||'')}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">아직 기록이 없어요.</td></tr>';
}

/* ---------- links ---------- */
function drawLinks(){
  $('#lgrid').innerHTML=LINKS.map(([t,s,u,n])=>`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t)} <span aria-hidden="true">↗</span></b><span>${esc(s)}</span><small>${esc(n)}</small></a>`).join('');
}

start().catch(er=>{console.error(er);gate('관리자 화면을 여는 중에 문제가 생겼어요. 새로고침해 주세요.',{login:true})});
})();
