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
  await Promise.all([loadNews(),loadVoc()]);
  route();
}
addEventListener('hashchange',()=>me&&route());

/* ---------- tabs ---------- */
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  let tab=h.split('=')[0]||'news';if(tab==='new'||tab==='edit')tab='news';
  if(!['news','voc','log','links'].includes(tab))tab='news';
  for(const v of document.querySelectorAll('.view'))v.hidden=v.id!=='v-'+tab;
  for(const a of document.querySelectorAll('#tabs a'))a.toggleAttribute('aria-current',a.dataset.tab===tab);
  if(tab==='log')loadLog();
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
