/* 대한민국 맨체스터 유나이티드 공식 서포터즈 — one script for every page.
   Each page says which one it is in <body data-page="...">; content comes from data/club.json and data/espn.json. */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const url=u=>/^(https?:|mailto:|assets\/|\/[a-z0-9-]*([?#]|$))/i.test(String(u||''))?esc(u):'#';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const page=document.body.dataset.page;
/* short addresses: musc.kr/matches.html shows as musc.kr/matches */
if(/\.html$/.test(location.pathname))history.replaceState(null,'',location.pathname.replace(/(index)?\.html$/,'')+location.search+location.hash);
/* lazy photos fade in once loaded instead of popping in over the grey box (css: img[loading=lazy]).
   Every img is handled when it enters the page, so none can stay hidden. */
(()=>{document.documentElement.classList.add('lzf');  /* the fade-in only applies on pages that run this script (admin has its own) */
const done=i=>i.classList.add('ld');
  const watch=i=>{if(i.loading!=='lazy'||i.classList.contains('ld'))return;if(i.complete)done(i);else{i.addEventListener('load',()=>done(i),{once:true});i.addEventListener('error',()=>done(i),{once:true})}};
  const scan=n=>{if(n.nodeType!==1)return;if(n.tagName==='IMG')watch(n);else n.querySelectorAll('img[loading=lazy]').forEach(watch)};
  scan(document.body);new MutationObserver(ms=>{for(const m of ms){for(const n of m.addedNodes)scan(n);if(m.type==='attributes')watch(m.target)}})
    .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['loading']})})();
const parts=(iso,tz)=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)))o[p.type]=p.value;return o};
const kst=iso=>parts(iso,'Asia/Seoul');
const p2=n=>String(n).padStart(2,'0');
const ymd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const WD='일월화수목금토';
const fdate=s=>{const t=ymd(s);return `${t.getFullYear()}년 ${t.getMonth()+1}월 ${t.getDate()}일`};
const IG='https://www.instagram.com/manutd.kor/';
const MAIL='contact@musc.kr';
const VOC_FORM='https://forms.gle/Pq76ZCbuCasZ5rjf7';   /* used only if Supabase cannot be reached */
/* Supabase: news, VOC and the admin login. The key is the public (publishable) one. */
const SUPA={url:'https://eaauksaeshuuvdocxgpq.supabase.co',key:'sb_publishable_w5uA06IK2FC5WTh02mLCEw_crOIQSFr'};
/* what changes with the season: the label (26/27), texts, pictures, videos and perks are edited on /admin › 시즌 · 혜택
   and arrive with membership_info. What is written in the page itself is the fallback, so nothing breaks without them. */
const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/></svg>';
const siteInfo=m=>{if(!m)return;
  const all=s=>document.querySelectorAll(s),y=/^(\d\d)\/(\d\d)$/.exec(m.season||''),x=m.site||{},W=y?{s:y[0],l:`20${y[1]}–${y[2]}`,y:'20'+y[1]}:null;
  const fill=v=>esc(v).replace(/\n/g,'<br>').replace(/\{([sl])\}/g,(a,k)=>`<span data-s="${k}"></span>`);
  for(const el of all('[data-t]')){el._d??=el.innerHTML;const v=(x.t||{})[el.dataset.t],h=v?fill(v):el._d;if(el._h!==h){if(el._h||v)el.innerHTML=h;el._h=h}}
  const mine=u=>typeof u==='string'&&u.startsWith(SUPA.url+'/storage/v1/object/public/news/')?u:'';
  for(const el of all('[data-m]')){const c=(x.m||{})[el.dataset.m]||{},u=mine(c.src),img=el.tagName==='IMG';if(u===(el._u||''))continue;el._u=u;
    const put=(k,v)=>v?el.setAttribute(k,v):el.removeAttribute(k);
    if(img){el._d??=['srcset','src','alt'].map(k=>[k,el.getAttribute(k)]);const back=()=>{el.onerror=null;for(const [k,v] of el._d)put(k,v)};
      if(u){put('srcset');el.onerror=back;el.src=u;el.alt=`${W?W.l+' ':''}${el.dataset.a||''}`}else back()}
    else{const s=el.querySelector('source');el._d??=[el.getAttribute('poster'),s.getAttribute('src')];put('poster',u?mine(c.poster):el._d[0]);s.src=u||el._d[1];el.load();if(el.autoplay&&!reduce)el.play().catch(()=>{})}}
  const pk=$('#mperks');if(pk){pk._d??=pk.innerHTML;pk._i??=Object.fromEntries([...pk.querySelectorAll('[data-i]')].map(i=>[i.dataset.i,i.innerHTML]));
    const h=Array.isArray(x.perks)&&x.perks.length?x.perks.map(p=>`<div class="perk"><div class="ic">${pk._i[p.i]||STAR}</div><h3>${fill(p.t)}</h3><p>${fill(p.d)}</p></div>`).join(''):pk._d;if((pk._h||pk._d)!==h)pk.innerHTML=h;pk._h=h}
  if(W)for(const el of all('[data-s]'))if(el.textContent!==W[el.dataset.s])el.textContent=W[el.dataset.s];
  if($('#mstory'))$('#mstory').hidden=x.story===false;
  try{localStorage.setItem('musc-site',JSON.stringify({season:m.season,site:x}))}catch(er){}
};
window.siteInfo=siteInfo;
if(document.querySelector('[data-s],[data-t],[data-m]'))try{siteInfo(JSON.parse(localStorage.getItem('musc-site')||'null'))}catch(er){}  /* last seen version first, so nothing jumps */
/* opened from the home screen (iPhone "홈 화면에 추가"): there is no browser bar, so
   - a small back button sits at the bottom left on every page but the home page
   - UNITED opens inside this app (/app) instead of a separate window that is hard to close */
const STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(STANDALONE){
  document.documentElement.classList.add('standalone');
  if(location.pathname!=='/'){
    document.body.insertAdjacentHTML('beforeend','<button class="backb" type="button" aria-label="뒤로 가기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>');
    document.querySelector('.backb').addEventListener('click',()=>{
      const same=document.referrer&&new URL(document.referrer).origin===location.origin;
      if(history.length>1&&(same||location.hash))history.back();else location.href='/'});
  }
  document.addEventListener('click',e=>{const a=e.target.closest('a[href^="https://united.musc.kr"]');if(!a||e.defaultPrevented)return;
    e.preventDefault();const u=new URL(a.href);let q=u.search;
    const tab=u.pathname.replace(/\/+$/,'').split('/').pop();if(!q&&(tab==='membership'||tab==='matchday'))q='?tab='+tab;
    if(!q&&/^#membership/.test(u.hash))q='?tab=membership';
    location.href='/app'+q},true);
}
/* background videos: still frame only when the visitor asks for less motion; a pause button for everyone */
document.querySelectorAll('video.bgv').forEach(v=>{const b=v.parentElement.querySelector('[data-vtoggle]');
  const set=p=>{if(b){b.setAttribute('aria-pressed',String(p));b.setAttribute('aria-label',p?'배경 영상 재생':'배경 영상 멈춤')}};
  if(reduce){v.removeAttribute('autoplay');v.pause();set(true)}else v.play().catch(()=>set(true));
  b&&b.addEventListener('click',()=>{if(v.paused){v.play();set(false)}else{v.pause();set(true)}});
  /* sound: starts muted (browsers only autoplay silent video); one tap turns it on, and plays if paused */
  const s=v.parentElement.querySelector('[data-vsound]');
  s&&s.addEventListener('click',()=>{v.muted=!v.muted;s.setAttribute('aria-pressed',String(!v.muted));s.setAttribute('aria-label',v.muted?'소리 켜기':'소리 끄기');
    if(!v.muted&&v.paused){v.play().then(()=>set(false)).catch(()=>{})}})});
/* short clips that play once when they come into view (design story) */
document.querySelectorAll('video[data-once]').forEach(v=>{const fig=v.closest('figure'),again=fig&&fig.querySelector('[data-again]');
  const go=()=>{v.currentTime=0;v.play().catch(()=>{})};
  v.addEventListener('ended',()=>{fig&&fig.classList.add('done')});
  again&&again.addEventListener('click',()=>{fig.classList.remove('done');go()});
  if(reduce){v.preload='auto';v.addEventListener('loadeddata',()=>{v.currentTime=v.duration||99},{once:true});fig&&fig.classList.add('done');return}
  if(!('IntersectionObserver' in window)){go();return}
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();setTimeout(go,250)}},{threshold:.6});io.observe(v)});
const supa=(path,opt={})=>fetch(`${SUPA.url}/rest/v1/${path}`,{...opt,headers:{apikey:SUPA.key,'Content-Type':'application/json',...(opt.headers||{})}});
const pic=x=>{x=String(x||'');return /^(assets\/|https:\/\/)/.test(x)?esc(x):`assets/ig/${esc(x.includes('.')?x:x+'.webp')}`};
const igLink=p=>`${IG}${p.type==='reel'?'reel':'p'}/${encodeURIComponent(p.id)}/`;
/* club crests from ESPN; if one fails to load, the slot quietly disappears */
const crest=(id,cls='cr')=>{if(!id)return `<span class="${cls}"></span>`;const s=cls==='crest'?200:64;return `<img class="${cls}" src="https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${encodeURIComponent(id)}.png&amp;h=${s}&amp;w=${s}" alt="" width="${s/2}" height="${s/2}" decoding="async" onerror="this.style.visibility='hidden'">`};
let C={},D=null,POSTS=[];

/* nav */
const nav=$('.nav'),bg=$('#burger');
bg.addEventListener('click',()=>{const o=nav.classList.toggle('open');bg.setAttribute('aria-expanded',o);bg.textContent=o?'닫기':'메뉴';document.body.style.overflow=o?'hidden':''});
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))bg.click()});

/* post dialog, shared by home, news and the events archive */
let dlg=null;
/* site posts (written in the admin page) open here with all their photos and a share link; Instagram posts link out */
const openPost=p=>{
  if(!dlg){document.body.insertAdjacentHTML('beforeend',`<dialog id="dlg" aria-labelledby="dtitle"><button class="dc" type="button" aria-label="닫기">×</button><div class="dg"><div class="dmedia"><img id="dimg" alt=""><div class="dthumbs" id="dthumbs"></div></div><div class="dbody"><span class="k" id="dcat"></span><h3 id="dtitle"></h3><time class="sub" id="ddate"></time><a class="btn dapply" id="dapply" href="#" target="_blank" rel="noopener" hidden>UNITED에서 참가 신청하기 ↗</a><p id="dsub"></p><a class="lcard" id="dlink" target="_blank" rel="noopener" hidden></a><div class="acts" style="margin-top:auto"><a class="btn" id="dgo" href="#" target="_blank" rel="noopener">인스타그램에서 보기</a><button class="btn sec2" type="button" id="dshare">링크 복사</button></div></div></div></dialog>`);
    dlg=$('#dlg');dlg.querySelector('.dc').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
    dlg.addEventListener('close',()=>{if(new URLSearchParams(location.search).has('p'))history.replaceState(null,'',location.pathname)});
    $('#dthumbs').addEventListener('click',e=>{const t=e.target.closest('img');if(!t)return;$('#dimg').src=t.src;$('#dthumbs').querySelectorAll('img').forEach(i=>i.classList.toggle('on',i===t))});
    $('#dshare').addEventListener('click',async()=>{const b=$('#dshare'),link=`${location.origin}/news?p=${encodeURIComponent(b.dataset.id)}`;
      try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({title:b.dataset.title,url:link});else{await navigator.clipboard.writeText(link);b.textContent='복사했어요';setTimeout(()=>b.textContent='링크 복사',1600)}}catch(er){}})}
  const lm=p.lm||null,imgs=(p.images&&p.images.length?p.images:p.source==='site'?(lm&&lm.image?[lm.image]:[]):[p.img||p.id]).map(x=>pic(x).replace(/&amp;/g,'&'));
  $('#dimg').hidden=!imgs.length;if(imgs.length)$('#dimg').src=imgs[0];$('#dimg').alt=p.title||'';dlg.querySelector('.dg').classList.toggle('noimg',!imgs.length);
  $('#dthumbs').innerHTML=imgs.length>1?imgs.map((s,i)=>`<img src="${esc(s)}" alt="${i+1}번째 사진" class="${i?'':'on'}">`).join(''):'';
  $('#dcat').textContent=p.category||'';$('#dtitle').textContent=p.title||'';$('#ddate').textContent=p.date?fdate(p.date):'';$('#dsub').textContent=p.text||'';
  /* a pasted link shows as a card; its picture only when the post has photos of its own (otherwise it is already the main picture) */
  const dl=$('#dlink');dl.hidden=!p.link;
  if(p.link){const m=lm||{},own=p.images&&p.images.length,h=(()=>{try{return new URL(p.link).hostname.replace(/^www\./,'')}catch(er){return ''}})();
    dl.href=/^https?:\/\//i.test(p.link)?p.link:'#';dl.className='lcard'+(own&&m.image?'':' noimg');
    dl.innerHTML=`${own&&m.image?`<span class="li"><img src="${pic(m.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`:''}<span class="lt"><small>${esc(m.site||h)}</small><b>${esc(m.title||p.link)}</b>${m.desc?`<em>${esc(m.desc)}</em>`:''}</span><span class="lgo" aria-hidden="true">↗</span>`}
  /* UNITED 신청 버튼: united.musc.kr 링크만, 지난 행사(행사 페이지)에서는 안 보여요 */
  const ap=$('#dapply'),aok=!!p.apply&&/^https:\/\/united\.musc\.kr\//.test(p.apply)&&page!=='events';ap.hidden=!aok;if(aok)ap.href=p.apply;
  const site=p.source==='site';$('#dgo').hidden=site;if(!site)$('#dgo').href=igLink(p);
  Object.assign($('#dshare').dataset,{id:p.id,title:p.title||''});$('#dshare').hidden=!site;
  if(site&&page==='news')history.replaceState(null,'',`?p=${encodeURIComponent(p.id)}`);
  try{dlg.showModal()}catch(er){dlg.setAttribute('open','')}
};
const postCard=(p,i)=>`<button class="post" type="button" data-i="${i}" data-id="${esc(p.id)}" aria-label="${esc(p.title)} 자세히 보기"><div class="ph${p.type==='reel'?' rl':''}">${p.source==='site'&&!p.img?`<span class="noimg">${esc(p.category)}</span>`:`<img src="${pic(p.img||p.id)}" alt="" loading="lazy">`}${p.type==='reel'?'<span class="badge-r">릴스</span>':''}${p.pinned?'<span class="badge-r pin">공지</span>':''}${p.apply&&page!=='events'?'<span class="badge-r apply">신청</span>':''}${p.images&&p.images.length>1?`<span class="badge-n">${p.images.length}</span>`:''}</div><div><span class="k">${esc(p.category)}</span><h3 class="clamp2">${esc(p.title)}</h3><time datetime="${esc(p.date)}">${fdate(p.date)}</time></div></button>`;
/* news rows from Supabase → the same shape as club.json posts */
/* "/thumb-" = a thumbnail made on /admin: it is the card picture, the post itself still shows the original photos */
const origs=r=>{const l=(r.images||[]).filter(u=>!/\/thumb-/.test(u));return l.length?l:r.images||[]};
const fromRow=r=>({id:r.id,source:r.source,type:r.type==='post'?'p':r.type,date:r.date,category:r.category,title:r.title,text:r.body,images:origs(r),img:(r.images||[])[0]||(r.source==='site'?((r.link_meta||{}).image||''):r.id),pinned:r.pinned,link:r.link||null,lm:r.link_meta||null,apply:r.apply_url||null});
const bindPosts=(el,list)=>el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)openPost(list[+b.dataset.i])});

/* 개인정보처리방침 같은 문서 표: 휴대폰에서는 줄마다 카드처럼 (칸 이름을 붙여서) */
document.querySelectorAll('.doc table').forEach(t=>{const h=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());if(!h.length)return;
  t.querySelectorAll('tbody tr').forEach(tr=>[...tr.children].forEach((td,i)=>h[i]&&td.setAttribute('data-label',h[i])));t.classList.add('stack')});

/* UNITED: buttons appear once club.json has its address */
const portal=()=>{const o=C.portal||{};
  document.querySelectorAll('[data-portal]').forEach(a=>{if(o.url){a.href=url(o.url+(o[a.dataset.portal]||''));a.hidden=false}});
  document.querySelectorAll('[data-portal-soon]').forEach(el=>el.hidden=!!o.url);
};

/* ESPN */
const RES={W:'승',D:'무',L:'패'};
const tally=l=>l.reduce((o,r)=>(o[r]++,o),{W:0,D:0,L:0});
const tallyText=t=>`${t.W}승 ${t.D}무 ${t.L}패`;
const short=c=>c==='프리미어리그'?'PL':c==='챔피언스리그'?'UCL':c;
const upcoming=()=>D.matches.filter(m=>!m.done&&new Date(m.date).getTime()>Date.now()-2*36e5);
const played=()=>D.matches.filter(m=>m.done);
/* an "upcoming" event turns into a past one by itself the day after its date (Korean time), no edit needed */
const isUp=e=>e.status!=='past'&&String(e.date||'')>=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const mediaOf=e=>e.media||[...(e.photos||[]),...(e.posts||[])];  /* an Instagram post id, {src,alt} for an uploaded picture, or {id,src} for a post shown with another picture */
const coverOf=e=>{const m=mediaOf(e)[0];return e.cover||e.poster||(m&&(m.src||m))||''};
const ME='360';
let timer;
const drawNext=el=>{
  const nx=upcoming()[0];if(!el)return;
  if(!nx){el.innerHTML='<div class="chd"><span>다음 경기</span></div><p>예정된 경기가 아직 없어요.</p>';return}
  const k=kst(nx.date),u=parts(nx.date,'Europe/London'),h=nx.home;
  const us=`<div class="side">${crest(ME,'crest')}<b>MUN</b><small>맨유</small></div>`,them=`<div class="side">${crest(nx.oppId,'crest')}<b>${esc(nx.oppAbbr)}</b><small>${esc(nx.oppKo)}</small></div>`;
  el.innerHTML=`<div class="chd"><span class="live">다음 경기</span><span class="tag">${esc(nx.comp)}${nx.round?` ${esc(nx.round)}`:''}</span></div>
    <div class="fix">${h?us+'<span class="vs">VS</span>'+them:them+'<span class="vs">VS</span>'+us}</div>
    <p class="when">${k.month}월 ${k.day}일 (${k.weekday}) <b>${k.hour}:${k.minute}</b><span>${esc(nx.venue)} · ${h?'홈':'원정'} · 현지 ${u.hour}:${u.minute}</span></p>
    <div class="cd" id="cd" aria-label="킥오프까지 남은 시간"></div>
    <a class="vsl" href="${matchUrl(nx)}">${nx.last5?`<span>최근 맞대결 ${nx.last5.length}경기</span><b>${tallyText(tally([...nx.last5]))}</b>`:'<span>경기 미리 보기</span>'}<i>상대 전적 보기 →</i></a>`;
  el.classList.add('go');el.onclick=e=>{if(!e.target.closest('a,button'))location.href=matchUrl(nx)};  /* the whole card opens the match page */
  const t=new Date(nx.date).getTime(),set=(c,h)=>{if(c._h!==h){c._h=h;c.innerHTML=h}},tick=()=>{const c=$('#cd');if(!c||document.hidden)return;let d=Math.max(0,t-Date.now());
    if(!d){set(c,'<div style="grid-column:1/-1"><b>LIVE</b><span>경기 중이에요</span></div>');return}
    set(c,[[864e5,'일'],[36e5,'시간'],[6e4,'분']].map(([q,l])=>{const v=Math.floor(d/q);d-=v*q;return `<div><b>${p2(v)}</b><span>${l}</span></div>`}).join(''))};
  tick();clearInterval(timer);timer=setInterval(tick,15e3);
};
/* five rows around us: top five while we are in it, otherwise three above and one below */
const drawStand=el=>{
  if(!el)return;const rows=D.standings.rows,me=rows.find(r=>r.id===D.teamId);if(!me){el.innerHTML='<p class="empty">순위 정보가 없어요.</p>';return}
  const s=me.rank<=5?0:Math.min(me.rank-4,rows.length-5),list=rows.slice(s,s+5);
  el.innerHTML=`<div class="chd"><h3>프리미어리그 순위</h3><span class="tag">${me.rank}위 · ${me.pts}점</span></div>
    <table class="tbl"><thead><tr><th>#</th><th>팀</th><th>득실</th><th>승점</th></tr></thead><tbody>${list.map(r=>`<tr class="${r.id===D.teamId?'me':''}"><td>${r.rank}</td><td><span class="tm">${crest(r.id)}<span>${esc(r.id===D.teamId?'맨유':r.ko)}</span></span></td><td>${r.gd>0?'+':''}${r.gd}</td><td>${r.pts}</td></tr>`).join('')}</tbody></table>
    <div class="cft"><span>${esc(updated())}</span><a class="more" href="https://www.espn.com/soccer/standings/_/league/eng.1" target="_blank" rel="noopener">전체 순위 ↗</a></div>`;
};
const updated=()=>{const k=kst(D.updated);return `${k.month}월 ${k.day}일 ${k.hour}:${k.minute} 기준`};
const matchUrl=m=>`/match?id=${encodeURIComponent(m.id)}`;
const resultRow=m=>{const k=kst(m.date);return `<div class="row"><time>${p2(k.month)}.${p2(k.day)}<small>${k.weekday}요일</small></time><div class="tm">${crest(m.oppId)}<div><b>${esc(m.oppKo)}</b><span>${esc(short(m.comp))} · ${m.home?'홈':'원정'}</span></div></div><span class="sc">${m.gf}–${m.ga}<i class="${m.res}">${RES[m.res]}</i></span></div>`};
const fixtureRow=m=>{const k=kst(m.date);return `<a class="row" href="${matchUrl(m)}"><time>${p2(k.month)}.${p2(k.day)}<small>${k.weekday} ${k.hour}:${k.minute}</small></time><div class="tm">${crest(m.oppId)}<div><b>${esc(m.oppKo)}</b><span>${esc(short(m.comp))}${m.round?` · ${esc(m.round)}`:''}</span></div></div><span class="ha">${m.home?'홈':'원정'}</span></a>`};
const ie=s=>String(s??'').replace(/[\\;,]/g,'\\$&');
const ics=m=>{const s=new Date(m.date),e=new Date(s.getTime()+2*36e5),f=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MUSCKOR//KO','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:espn-${m.id}@musc.kr`,`DTSTAMP:${f(new Date())}`,`DTSTART:${f(s)}`,`DTEND:${f(e)}`,
    `SUMMARY:${ie(m.home?`맨유 vs ${m.oppKo}`:`${m.oppKo} vs 맨유`)} (${ie(m.comp)})`,`LOCATION:${ie(m.venue)}`,`DESCRIPTION:${ie('대한민국 맨체스터 유나이티드 공식 서포터즈 · musc.kr')}`,
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:킥오프 30분 전','TRIGGER:-PT30M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')};
const saveIcs=m=>{const k=kst(m.date),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics(m)],{type:'text/calendar;charset=utf-8'}));a.download=`manutd-${p2(k.month)}${p2(k.day)}.ics`;document.body.append(a);a.click();a.remove()};
const matchFor=(e,up)=>{if(!D||!e.opponent)return null;const t=ymd(e.date).getTime();return (up?upcoming():played()).find(m=>m.oppKo===e.opponent&&Math.abs(new Date(m.date)-t)<2*864e5)};

/* ---------- /match?id= : one coming match, with what matters in that competition ----------
   data/h2h.json rows: [date, competition, round, H/A/N, for, against, shootout] */
const CP={'프리미어리그':['pl','Premier League'],'FA컵':['fa','The FA Cup'],'카라바오컵':['lc','Carabao Cup'],'챔피언스리그':['ucl','Champions League'],'유로파리그':['uel','Europa League'],'컨퍼런스리그':['uecl','Conference League']};
const eun=w=>{const c=String(w).charCodeAt(String(w).length-1)-0xac00;return c>=0&&c<=11171&&c%28?'은':'는'};
const hres=r=>r[4]>r[5]?'W':r[4]<r[5]?'L':'D';
const hday=iso=>{const k=kst(iso);return `${k.year}.${p2(k.month)}.${p2(k.day)}`};
const SIDE={H:'홈',A:'원정',N:'중립'};
const wbar=t=>{const n=t.W+t.D+t.L;return n?`<div class="wb" role="img" aria-label="${n}전 ${tallyText(t)}">${['W','D','L'].map(k=>t[k]?`<span class="${k}" style="flex:${t[k]}"><b>${t[k]}</b></span>`:'').join('')}</div><div class="wl"><span>승 ${Math.round(t.W/n*100)}%</span><span>무 ${Math.round(t.D/n*100)}%</span><span>패 ${Math.round(t.L/n*100)}%</span></div>`:''};
const meetRow=r=>`<div class="row"><time>${hday(r[0]).slice(5)}<small>${hday(r[0]).slice(0,4)}</small></time><div class="tm"><div><b>${SIDE[r[3]]}</b><span>${esc(short(r[1]))}${r[2]?` ${esc(r[2])}`:''}${r[6]?` · 승부차기 ${esc(r[6].replace('-','–'))}`:''}</span></div></div><span class="sc">${r[4]}–${r[5]}<i class="${hres(r)}">${RES[hres(r)]}</i></span></div>`;
/* two columns in the same order as the crests above: home team left */
const cmp=(m,rows)=>`<div class="cmp">${rows.map(([name,me,op,best])=>{const a=m.home?me:op,b=m.home?op:me,w=best?best(me,op):0,l=w&&(w>0)===m.home;return `<div><b class="${w&&l?'on':''}">${a}</b><span>${name}</span><b class="${w&&!l?'on':''}">${b}</b></div>`}).join('')}</div>`;
const more_=(a,b)=>a-b,less_=(a,b)=>b-a;
const tableCmp=(m,me,op,wins)=>cmp(m,[['순위',`${me.rank}위`,`${op.rank}위`,()=>op.rank-me.rank],['승점',me.pts,op.pts,more_],['승 · 무 · 패',`${me.w} · ${me.d} · ${me.l}`,`${op.w} · ${op.d} · ${op.l}`],['득점',me.gf,op.gf,more_],['실점',me.ga,op.ga,less_],...(wins?[wins]:[])]);
const matchView=(el,m,H)=>{
  const [cls,en]=CP[m.comp]||['etc',m.comp],euro=['ucl','uel','uecl'].includes(cls),cup=cls==='fa'||cls==='lc',lg=/페이즈|조별/.test(m.round||''),k=kst(m.date),u=parts(m.date,'Europe/London'),T=(H&&H.teams[m.oppId])||{m:[]},all=T.m,own=all.filter(r=>r[1]===m.comp);
  const vs=m.home?`맨유 vs ${m.oppKo}`:`${m.oppKo} vs 맨유`;document.title=`${vs} · ${m.comp} · 대한민국 맨체스터 유나이티드 공식 서포터즈`;
  const me=`<div class="side">${crest(ME,'crest')}<b>MUN</b><small>맨유</small></div>`,op=`<div class="side">${crest(m.oppId,'crest')}<b>${esc(m.oppAbbr)}</b><small>${esc(m.oppKo)}</small></div>`;
  const ev=(C.events||[]).filter(isUp).find(e=>matchFor(e,true)===m);
  const score='<span class="vs">VS</span>';
  const hero=`<section class="mh c-${cls}"><span class="mhw" aria-hidden="true">${esc(en)}</span><div class="wrap"><a class="mhb" href="/matches">← 전체 경기</a><p class="mhc"><span lang="en">${esc(en)}</span><b>${esc(m.comp)}${m.round?` ${esc(m.round)}`:''}</b></p>
    <h1 class="fix" aria-label="${esc(vs)}">${m.home?me+score+op:op+score+me}</h1>
    <p class="when">${k.year}년 ${k.month}월 ${k.day}일 (${k.weekday}) <b>${k.hour}:${k.minute}</b><span>${[m.venue,m.neutral?'중립 경기장':m.home?'홈':'원정',`현지 ${u.hour}:${u.minute}`].filter(Boolean).map(esc).join(' · ')}</span></p>
    <div class="acts">${ev?'<a class="btn" href="/events">단체관람 안내</a>':''}<button class="btn glass" type="button" id="mcal">캘린더에 추가</button><button class="btn glass" type="button" id="mshare">공유하기</button></div></div></section>`;
  /* what this competition is about */
  const facts=[];let table='';const title=H&&H.titles&&H.titles[m.comp],wins=title&&title[ME]!=null&&title[m.oppId]!=null?['우승',`${title[ME]}회`,`${title[m.oppId]}회`,()=>title[ME]-title[m.oppId]]:null;
    if(cls==='pl'){const a=D.standings.rows.find(r=>r.id===ME),b=D.standings.rows.find(r=>r.id===m.oppId);
    if(a&&b)table=`<div class="card"><div class="chd"><h3>지금 순위 비교</h3><span class="tag">승점 ${Math.abs(a.pts-b.pts)}점 차</span></div>${tableCmp(m,a,b)}</div>`;
}
  else if(euro){const t=H&&H.euro&&H.euro[m.comp],a=t&&t.rows.find(r=>r.id===ME),b=t&&t.rows.find(r=>r.id===m.oppId);
    if(lg&&a&&b)table=`<div class="card"><div class="chd"><h3>${esc(m.comp)} 순위 비교</h3><span class="tag">${t.n}팀</span></div>${tableCmp(m,a,b,wins)}</div>`;
    if(!lg&&m.round&&m.round!=='결승'){const f=played().find(x=>x.comp===m.comp&&x.round===m.round&&x.oppId===m.oppId);if(f)facts.push(['1차전 결과',`${f.gf}–${f.ga} ${RES[f.res]}`])}}
  else if(cup&&cls==='lc'&&m.round==='4강'){const f=played().find(x=>x.comp===m.comp&&x.round===m.round&&x.oppId===m.oppId);if(f)facts.push(['1차전 결과',`${f.gf}–${f.ga} ${RES[f.res]}`])}
  if(!table&&wins)table=`<div class="card"><div class="chd"><h3>${esc(m.comp)} 우승 횟수</h3><span class="tag">통산</span></div><div class="trophy">${(m.home?[[`맨유`,title[ME]],[m.oppKo,title[m.oppId]]]:[[m.oppKo,title[m.oppId]],['맨유',title[ME]]]).map(([n,c])=>`<div><b>${c}</b><span>${esc(n)}</span></div>`).join('')}</div></div>`;
  const road=cls==='pl'?[]:played().filter(x=>x.comp===m.comp);
  /* meetings: this competition first, every competition one tap away */
  const since=H?H.since:'',meet=`<div class="card" id="meet"></div>`;
  const drawMeet=which=>{const c=$('#meet');if(!c)return;const l=which==='own'?own:all,t=tally(l.map(hres)),last=x=>[...l].reverse().find(r=>hres(r)===x),W=last('W'),L=last('L');
    c.innerHTML=`<div class="chd"><h3>맞대결</h3>${own.length&&own.length<all.length?`<div class="seg" role="group" aria-label="대회 고르기">${[['own',short(m.comp)],['all','모든 대회']].map(([v,n])=>`<button type="button" data-m="${v}" aria-pressed="${v===which}">${esc(n)} ${v==='own'?own.length:all.length}</button>`).join('')}</div>`:`<span class="tag">${own.length?esc(m.comp):'모든 대회'}</span>`}</div>
      ${!own.length&&all.length?`<p class="sub mnote">${esc(m.comp)}에서는 ${esc(since)} 시즌 이후 처음 만나요.</p>`:''}
      <p class="mbig">${l.length}전 <b>${tallyText(t)}</b></p>${wbar(t)}
      <div class="lasts">${[['마지막 승리',W,'W'],['마지막 패배',L,'L']].map(([n,r,x])=>`<div class="${x}"><span>${n}</span>${r?`<b>${r[4]}–${r[5]}</b><small>${hday(r[0])} · ${esc(short(r[1]))}</small>`:`<b>–</b><small>아직 없어요</small>`}</div>`).join('')}</div>
      <h4 class="mh4">최근 ${Math.min(5,l.length)}경기</h4><div class="list">${l.slice(-5).reverse().map(meetRow).join('')}</div>
      <p class="mfoot">${esc(since)} 시즌부터</p>`};
  const g=T.lg,ha=g&&[{W:g[1],D:g[2],L:g[3]},{W:g[5],D:g[6],L:g[7]}],lgT=g&&{W:g[1]+g[5],D:g[2]+g[6],L:g[3]+g[7]};
  const venue=m.home?'올드 트래퍼드':m.neutral?'':m.venue;
  const league=g?`<div class="card"><div class="chd"><h3>리그 역대 전적</h3><span class="tag">구단 역사 전체</span></div><p class="mbig">${g[0]+g[4]}전 <b>${tallyText(lgT)}</b></p>${wbar(lgT)}
    <div class="lgh">${[['맨유 홈',m.home?venue:'',g[0],ha[0],cls==='pl'&&m.home],[`${m.oppKo} 홈`,!m.home?venue:'',g[4],ha[1],cls==='pl'&&!m.home]].map(([n,v,c,t,on])=>`<div class="${on?'on':''}"><span><b>${esc(n)}</b>${v?`<small>${esc(v)}</small>`:''}${on?'<i>이번 경기장</i>':''}</span><em>${c}전 ${tallyText(t)}</em></div>`).join('')}</div></div>`:'';
  const fday=iso=>{const k=kst(iso);return `${String(k.year).slice(2)}.${p2(k.month)}.${p2(k.day)}`},fm=id=>((H&&H.form&&H.form[id])||[]),fr=(id,n)=>`<div class="frm"><h4>${crest(id)}${esc(n)}</h4><div>${fm(id).map(f=>`<span class="f"><i class="${f[1]}">${RES[f[1]]}</i><b>${f[2]}–${f[3]}</b><small>${esc(f[4])}</small><em>${fday(f[0])}</em></span>`).join('')}</div></div>`;
  const form=fm(ME).length&&fm(m.oppId).length?`<div class="card"><div class="chd"><h3>두 팀의 최근 5경기</h3><span class="tag">모든 대회</span></div>${m.home?fr(ME,'맨유')+fr(m.oppId,m.oppKo):fr(m.oppId,m.oppKo)+fr(ME,'맨유')}</div>`:'';
  /* extras people like to quote */
  const x=[],rr=all.map(hres).reverse(),run=f=>{const i=rr.findIndex(r=>!f(r));return i<0?rr.length:i};
  const sW=run(r=>r==='W'),sU=run(r=>r!=='L'),sL=run(r=>r==='L'),sN=run(r=>r!=='W'),st=sW>2?`${sW}연승 중`:sU>2?`${sU}경기 무패 중`:sL>2?`${sL}연패 중`:sN>2?`${sN}경기째 승리 없음`:'';
  if(st)x.push(['지금 흐름',st,`${m.oppKo} 상대 · 모든 대회`]);
  const big=[...all].filter(r=>hres(r)==='W').sort((a,b)=>(b[4]-b[5])-(a[4]-a[5])||b[4]-a[4]||b[0].localeCompare(a[0]))[0];if(big)x.push(['가장 크게 이긴 경기',`${big[4]}–${big[5]}`,`${hday(big[0])} · ${short(big[1])}${big[2]?` ${big[2]}`:''} · ${SIDE[big[3]]}`]);
  const loc=all.filter(r=>r[3]===(m.neutral?'N':m.home?'H':'A'));if(loc.length)x.push([m.neutral?'중립 경기장에서':m.home?'홈에서':'원정에서',tallyText(tally(loc.map(hres))),`${since} 시즌부터 ${loc.length}경기 · 모든 대회`]);
  const gl=all.reduce((o,r)=>[o[0]+r[4],o[1]+r[5]],[0,0]);if(all.length)x.push(['주고받은 골',`${gl[0]} : ${gl[1]}`,`경기당 ${((gl[0]+gl[1])/all.length).toFixed(1)}골`]);
  const recC=x.length?`<div class="card"><div class="chd"><h3>기록 모음</h3><span class="tag">${esc(m.oppKo)} 상대</span></div><div class="rec">${x.map(([a,b,c])=>`<div><span>${esc(a)}<small>${esc(c)}</small></span><b>${esc(b)}</b></div>`).join('')}</div></div>`:'';
  const roadC=cls==='pl'?'':`<div class="card"><div class="chd"><h3>이번 시즌 ${esc(m.comp)}</h3>${road.length?`<span class="tag">${tallyText(tally(road.map(r=>r.res)))}</span>`:''}</div>${road.length?`<div class="list">${road.slice(-8).reverse().map(resultRow).join('')}</div>`:`<p class="sub mnote">이번 시즌 ${esc(m.comp)} 첫 경기예요.</p>`}</div>`;
  const factC=facts.length?`<div class="facts c-${cls}">${facts.map(([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>`:'';
  el.innerHTML=`${hero}<section class="sec mbody"><div class="wrap">${factC}<div class="mcols">${[table,H&&all.length?meet:'',cls==='pl'?league:'',roadC,form,recC].filter(Boolean).join('')}</div>
    ${H&&!all.length?`<p class="empty">${esc(m.oppKo)}${eun(m.oppKo)} ${esc(since)} 시즌 이후 처음 만나는 상대예요.</p>`:''}${H?'':'<p class="empty">상대 전적을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>'}
    </div></section>`;
  drawMeet(own.length?'own':'all');
  if($('#meet'))$('#meet').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){drawMeet(b.dataset.m);$(`#meet [data-m=${b.dataset.m}]`).focus()}});
  $('#mcal').addEventListener('click',()=>saveIcs(m));
  $('#mshare').addEventListener('click',async e=>{const b=e.currentTarget,link=location.origin+matchUrl(m);try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({title:vs,url:link});else{await navigator.clipboard.writeText(link);b.textContent='링크를 복사했어요';setTimeout(()=>b.textContent='공유하기',1600)}}catch(er){}});
};

/* YouTube: a still frame first, the player only after a tap (lighter page, no tracking until then) */
const ytCard=y=>`<button class="m wide yt" type="button" data-yt="${esc(y.id)}" data-start="${+y.start||0}" aria-label="${esc(y.title||'유튜브 영상')} 재생"><img src="https://i.ytimg.com/vi/${encodeURIComponent(y.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="ytp" aria-hidden="true"><svg viewBox="0 0 68 48"><path d="M66.5 7.7A8.5 8.5 0 0 0 60.5 1.6C55.2.2 34 .2 34 .2s-21.2 0-26.5 1.4A8.5 8.5 0 0 0 1.5 7.7C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.8 34 47.8 34 47.8s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="#f00"/><path d="M45 24 27 14v20z" fill="#fff"/></svg></span><span class="cap2">${esc(y.title||'')}${y.by?` <em>· ${esc(y.by)}</em>`:''}</span></button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-yt]');if(!b)return;
  const f=document.createElement('iframe');f.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&start=${+b.dataset.start||0}&rel=0`;f.title=b.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
  const w=document.createElement('div');w.className='m wide yt on';w.append(f);b.replaceWith(w)});

/* which /admin item a card came from: editors get a 「고치기」 button on it */
const ed=(kind,x)=>x._sid?` data-ed="${kind}=${esc(x._sid)}"`:'';

/* partners */
const TIERS=[['main','메인 스폰서'],['official','공식 파트너'],['supplier','협력 업체']];
const tierOf=p=>TIERS.some(t=>t[0]===p.tier)?p.tier:'official';
const allPartners=()=>(C.partners||[]).filter(p=>p&&p.name);
const partners=()=>{const l=allPartners().filter(p=>p.tier!=='fan'&&p.tier!=='past');return TIERS.flatMap(([k])=>l.filter(p=>tierOf(p)===k))};  /* main sponsors first; fan pages and past places have their own blocks on /partners */
const logo=p=>p.logo?`<img src="${pic(p.logo)}" alt="${esc(p.name)}" loading="lazy">`:`<b>${esc(p.name)}</b>`;

/* pages */
const draw={
  match(){
    const el=$('#match'),id=new URLSearchParams(location.search).get('id'),m=D&&(id?D.matches.find(x=>x.id===id):upcoming()[0]);
    if(!m){el.innerHTML=`<section class="sec"><div class="wrap"><h1>${D?'경기를 찾지 못했어요':'경기 정보를 불러오지 못했어요'}</h1><p class="empty">${D?'지난 시즌 경기이거나 일정이 바뀌었을 수 있어요.':'잠시 후 새로고침해 주세요.'}</p><a class="btn" href="/matches">전체 경기 보기</a></div></section>`;return}
    if(m.done){const nx=upcoming()[0];el.innerHTML=`<section class="sec"><div class="wrap"><h1>끝난 경기예요</h1><p class="empty">${esc(m.home?`맨유 ${m.gf}–${m.ga} ${m.oppKo}`:`${m.oppKo} ${m.ga}–${m.gf} 맨유`)}</p><div class="acts">${nx?`<a class="btn" href="${matchUrl(nx)}">다음 경기 보기</a>`:''}<a class="btn sec2" href="/matches">전체 경기</a></div></div></section>`;return}
    h2hP.then(H=>matchView(el,m,H));
  },
  home(){
    const latest=POSTS.slice(0,3);$('#latest').innerHTML=latest.map(postCard).join('');bindPosts($('#latest'),latest);
    const ev=[...(C.events||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(ev)$('#tView').innerHTML=`<div class="ph">${coverOf(ev)?`<img src="${pic(coverOf(ev))}" alt="" loading="lazy">`:''}</div><div class="in"><span class="eyebrow">Events</span><h3>${esc(ev.title)}</h3><p>${fdate(ev.date)}${ev.opponent?` · vs ${esc(ev.opponent)}`:''}</p><span class="go">지난 행사 모두 보기 →</span></div>`;
    const iv=[...(C.interviews||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(iv)$('#tIv').innerHTML=`<div class="ph"><img src="${pic(iv.img||iv.id)}" alt="" loading="lazy"></div><div class="in"><span class="eyebrow">Red Devil Connection</span><h3>${esc(iv.guest)}</h3><p class="clamp2">${esc(iv.text)}</p><span class="go">레드 데빌 커넥션 보기 →</span></div>`;
    const ps=partners();
    if(ps.length){$('#pstrip').hidden=false;$('#plogos').innerHTML=ps.map(p=>`<a href="${url(p.url)}" target="_blank" rel="noopener" title="${esc(p.name)}">${logo(p)}<span>${esc(p.name)}</span></a>`).join('')+`<a class="more" href="/partners">파트너 모두 보기 →</a>`}
  },
  news(){
    const cats=['전체',...new Set(POSTS.map(p=>p.category))];let cur='전체';
    const ch=$('#chips'),grid=$('#all');let list=POSTS;
    const paint=()=>{list=POSTS.filter(p=>cur==='전체'||p.category===cur);ch.innerHTML=cats.map(c=>`<button type="button" aria-pressed="${c===cur}" data-c="${esc(c)}">${esc(c)}<span>${c==='전체'?POSTS.length:POSTS.filter(p=>p.category===c).length}</span></button>`).join('');grid.innerHTML=list.map(postCard).join('')||'<p class="empty">게시물이 없어요.</p>'};
    ch.addEventListener('click',e=>{const b=e.target.closest('button');if(b){cur=b.dataset.c;paint()}});
    grid.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)openPost(list[+b.dataset.i])});paint();
    /* Red Devil Connection: the interview series sits on top of the news page */
    const iv=[...(C.interviews||[])].sort((a,b)=>a.date.localeCompare(b.date)).map((r,i)=>({...r,ep:i+1})).reverse();
    $('#ivs').innerHTML=iv.map(r=>`<a class="iv"${ed('interview',r)} href="${r.url?url(r.url):`${IG}reel/${encodeURIComponent(r.id)}/`}" target="_blank" rel="noopener"><div class="ph"><img src="${pic(r.img||r.id)}" alt="${esc(r.guest)} 인터뷰" loading="lazy"></div><div><span class="ep">EP.${p2(r.ep)}</span><h3>${esc(r.guest)}</h3><p class="clamp3">${esc(r.text)}</p><div class="meta"><span>${fdate(r.date)}</span><span class="more">영상 보기 ↗</span></div></div></a>`).join('')||'<p class="empty">곧 첫 인터뷰가 올라와요.</p>';
  },
  events(){
    /* next event on top, then the archive newest first */
    const all=C.events||[],evs=[...all.filter(isUp).sort((a,b)=>a.date.localeCompare(b.date)),...all.filter(e=>!isUp(e)).sort((a,b)=>b.date.localeCompare(a.date))];
    const byId=Object.fromEntries((C.posts||[]).map(p=>[p.id,p]));let media=[];
    /* "2번째 단체관람": count each kind of event in date order */
    const nth={};for(const e of [...all].filter(e=>!isUp(e)).sort((a,b)=>a.date.localeCompare(b.date))){const t=e.type||'행사';if(t==='행사')continue;nth[t]=(nth[t]||0)+1;e._n=nth[t]}  /* plain 행사 gets no number */
    const card=e=>{const d=ymd(e.date),up=isUp(e),m=matchFor(e,up);
      const g=[],cells=[];
      if(e.youtube)g.push(ytCard(e.youtube));
      if(e.video)g.push(`<div class="m wide"><video muted loop playsinline preload="none" controls poster="${pic(e.video.poster)}">${/\.mp4$/.test(e.video.src)?`<source media="(max-width:760px)" src="${pic(e.video.small||e.video.src.replace(/\.mp4$/,'-s.mp4'))}" type="video/mp4">`:''}<source src="${pic(e.video.src)}" type="video/mp4"></video></div>`);  /* phones get the lighter "-s" copy; without one they fall back to the original */
      for(const x of mediaOf(e)){const pid=x&&x.src?x.id:x;if(x&&x.src&&!byId[pid]){cells.push(`<div class="m${x.id?'':' ph'}"><img src="${pic(x.src)}" alt="${esc(x.alt||'')}" loading="lazy"></div>`);continue}
        const p=byId[pid];if(!p)continue;media.push(p);cells.push(`<button class="m${p.type==='reel'?' rl':''}" type="button" data-i="${media.length-1}" aria-label="${esc(p.title)}"><img src="${pic(x.src||(p.images||[])[0]||p.img||p.id)}" alt="" loading="lazy">${p.type==='reel'?'<span class="badge-r">릴스</span>':''}</button>`)}
      const btns=[...(up&&e.apply?[{text:'신청하기',url:e.apply,main:1}]:[]),...(e.buttons||[])];
      const meta=[e.time,e.place,...(e.guests||[]).map(x=>`게스트 ${x}`)].filter(Boolean);
      return `<article class="ev" id="e${esc(e.date)}"${ed('event',e)}><div class="when"><small>${d.getFullYear()}</small><b>${p2(d.getMonth()+1)}.${p2(d.getDate())}</b><span>${WD[d.getDay()]}요일</span></div><div>
        <div class="k">${up?'<span class="tag up">다음 행사</span>':''}<span class="tag">${e._n?`${e._n===1?'첫':e._n}번째 `:''}${esc(e.type||'행사')}</span>${e.joint?'<span class="tag joint">합동</span>':''}</div>
        <h2>${esc(e.title)}</h2>${meta.length?`<p class="meta">${meta.map(esc).join('<i>·</i>')}</p>`:''}${e.desc?`<p class="desc">${esc(e.desc)}</p>`:''}
        ${m&&!m.done?`<a class="vs-line" href="${matchUrl(m)}">${crest(m.oppId)}<b>VS</b><span>${esc(m.oppKo)} ${m.home?'홈':'원정'} · ${esc(short(m.comp))}</span><i>상대 전적 →</i></a>`:m?`<div class="vs-line">${crest(m.oppId)}<b>${m.gf}–${m.ga}</b><span>${esc(m.oppKo)} ${m.home?'홈':'원정'} · ${esc(short(m.comp))}${e.note?`<br>${esc(e.note)}`:''}</span></div>`:''}
        ${g.length?`<div class="gal one">${g.join('')}</div>`:''}
        ${cells.length?`<div class="gal" style="--n:${Math.min(4,Math.max(3,cells.length))}">${cells.join('')}</div>`:''}
        ${(e.with||[]).length?`<div class="with"><span>함께한 곳</span>${e.with.map(w=>w.url?`<a class="p" href="${url(w.url)}" target="_blank" rel="noopener">${w.logo?`<img src="${pic(w.logo)}" alt="">`:''}${esc(w.name)}</a>`:`<span class="p">${w.logo?`<img src="${pic(w.logo)}" alt="">`:''}${esc(w.name)}</span>`).join('')}</div>`:''}
        ${btns.length?`<div class="acts">${btns.map((b,i)=>`<a class="btn${b.main||(!up&&!i)?'':' sec2'}" href="${url(b.url)}" target="_blank" rel="noopener">${esc(b.text)}</a>`).join('')}</div>`:''}
      </div></article>`};
    /* tabs by kind (단체관람, 풋살 …) and 5 events per page; ?type= and ?page= keep the place for sharing and the back button */
    const PER=5,KINDS=C.eventKinds||['단체관람','풋살','행사'];  /* an event without a type counts as 행사 */
    const kinds=['전체',...KINDS,...[...new Set(all.map(e=>e.type||'행사'))].filter(k=>!KINDS.includes(k))];
    const qs=new URLSearchParams(location.search);
    let kind=kinds.includes(qs.get('type'))?qs.get('type'):'전체',pg=Math.max(1,parseInt(qs.get('page'))||1);
    const listOf=k=>k==='전체'?evs:evs.filter(e=>(e.type||'행사')===k);
    const tabs=$('#etabs'),pager=$('#epager'),tl=$('#tl');
    tl.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)openPost(media[+b.dataset.i])});
    const paint=(scroll)=>{
      const list=listOf(kind),pages=Math.max(1,Math.ceil(list.length/PER));pg=Math.min(pg,pages);
      tabs.innerHTML=kinds.map(k=>`<button type="button" role="tab" aria-selected="${k===kind}" aria-pressed="${k===kind}" data-k="${esc(k)}">${esc(k)}<span>${listOf(k).length}</span></button>`).join('');
      media=[];
      tl.innerHTML=list.slice((pg-1)*PER,pg*PER).map(card).join('')||`<p class="empty">${kind==='전체'?'첫 행사를 준비하고 있어요.':`아직 ${esc(kind)} 기록이 없어요.<br>열리면 인스타그램에서 가장 먼저 알려 드릴게요.`}</p>`;
      const nums=[];for(let i=1;i<=pages;i++)nums.push(`<button type="button" data-p="${i}"${i===pg?' aria-current="page"':''} aria-label="${i}페이지">${i}</button>`);
      pager.innerHTML=pages>1?`<button type="button" data-p="${pg-1}" ${pg>1?'':'disabled'} aria-label="이전 페이지">‹</button>${nums.join('')}<button type="button" data-p="${pg+1}" ${pg<pages?'':'disabled'} aria-label="다음 페이지">›</button>`:'';
      pager.hidden=pages<2;
      const q=new URLSearchParams();if(kind!=='전체')q.set('type',kind);if(pg>1)q.set('page',pg);
      history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+(scroll?'':location.hash));
      if(scroll){const y=tabs.getBoundingClientRect().top+scrollY-90;scrollTo({top:y,behavior:reduce?'auto':'smooth'})}
    };
    tabs.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.dataset.k===kind)return;kind=b.dataset.k;pg=1;paint(true)});
    pager.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||b.disabled)return;pg=+b.dataset.p;paint(true)});
    /* links like /events#e2026-11-22 (from the partners page) open the page that holds that event */
    let h='';try{h=decodeURIComponent(location.hash)}catch(er){}const hit=h.startsWith('#e')&&evs.findIndex(e=>'#e'+e.date===h);
    if(hit>=0&&hit!==false){if(!listOf(kind).some(e=>'#e'+e.date===h))kind='전체';pg=Math.floor(listOf(kind).findIndex(e=>'#e'+e.date===h)/PER)+1}
    paint(false);
    if(hit>=0&&hit!==false)requestAnimationFrame(()=>document.getElementById(h.slice(1))?.scrollIntoView());
  },
  membership(){
    const perks=partners().filter(p=>p.perk);
    if(perks.length){$('#pperks').hidden=false;$('#pperkList').innerHTML=perks.map(p=>`<div class="perk"><div class="ic">${p.logo?`<img src="${pic(p.logo)}" alt="">`:''}</div><h3>${esc(p.perk)}</h3><small>${esc(p.name)}</small></div>`).join('')}
    /* fees and open/closed come from the admin page (Supabase › site_settings) */
    infoP.then(m=>{if(!m)return;
      const won=n=>(+n||0).toLocaleString('ko-KR')+'원';
      document.querySelectorAll('[data-fee]').forEach(el=>{const k=el.dataset.fee,n=+m['fee_'+k];if(n>0){el.textContent=`${m.season||''} 시즌 ${won(n)}`.trim();el.hidden=false}
        else if(k==='red'&&+m.fee_black>0&&m.fee_red!=null&&n===0){el.textContent=`${m.season||''} 시즌 무료`.trim();el.classList.add('free');el.hidden=false}});
      if(+m.fee_black>0&&m.fee_red!=null&&+m.fee_red===0)document.querySelectorAll('[data-redfree]').forEach(el=>el.hidden=false);
      const pf=+m.post_fee||0;document.querySelectorAll('[data-postfee]').forEach(el=>{el.textContent=pf?`우편으로 받으면 배송비 ${won(pf)}이 더해져요.`:'우편으로 받아도 이번 시즌은 배송비가 없어요.';el.hidden=false});
      if(!pf)document.querySelectorAll('[data-redfree]').forEach(el=>{el.textContent=' RED는 이번 시즌 회비가 없어서 이 단계를 건너뛰어요.'});
      if(!m.open)document.querySelectorAll('[data-closed]').forEach(el=>el.hidden=false);
    }).catch(()=>{});
  },
  partners(){
    const ps=partners();
    /* this season's sponsors: same-size logo tiles, each linking to the brand */
    const where=u=>{try{const h=new URL(u).hostname;return /instagram\.com$/.test(h)?'인스타그램':'홈페이지'}catch(er){return ''}};
    const tile=p=>`<a class="ptile"${ed('partner',p)} href="${url(p.url)}" target="_blank" rel="noopener"><span class="pl">${p.logo?`<img src="${pic(p.logo)}" alt="${esc(p.name)} 로고" loading="lazy" onload="if(this.naturalWidth/this.naturalHeight>1.3)this.classList.add('wide')">`:`<b>${esc(p.name)}</b>`}</span><span class="pn"><b>${esc(p.name)}</b>${p.perk?`<small>멤버 혜택 · ${esc(p.perk)}</small>`:''}</span><span class="more">${esc(where(p.url))} ↗</span></a>`;
    /* the closer the tie, the bigger the tile: sponsors large, past places small, fan pages as little round pictures */
    const pic1=(p,fit)=>p.logo?`<img src="${pic(p.logo)}" alt="" loading="lazy"${fit==='contain'?' class="ct"':''} onload="if(this.naturalWidth/this.naturalHeight<1.3)this.classList.add('sq')" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:this.closest('[data-n]').dataset.n}))">`:`<b>${esc(p.name.slice(0,2))}</b>`;
    const link=(p,cls,key,inner)=>{const a=`class="${cls}"${key} data-n="${esc(p.name.slice(0,2))}"`;return p.url?`<a ${a} href="${url(p.url)}" target="_blank" rel="noopener">${inner}</a>`:`<div ${a}>${inner}</div>`};
    const mini=(p,key,sub)=>link(p,'pmini',key,`<span class="pl">${pic1(p,p.fit)}</span><b>${esc(p.name)}</b>${sub?`<small>${esc(sub)}</small>`:''}`);
    $('#tiers').innerHTML=TIERS.map(([k,name])=>[name,ps.filter(p=>tierOf(p)===k),k]).filter(g=>g[1].length).map(([name,l,k])=>`<div class="ptg"><h3>${name}</h3><div class="ptiles${k==='supplier'?' four':''}">${l.map(tile).join('')}</div></div>`).join('');
    $('#sponsor').hidden=!ps.length;
    /* long lists come in pages, with page numbers below */
    const some=(box,nav,list,n)=>{const el=$(box),b=$(nav),pages=Math.ceil(list.length/n);let pg=1;
      const paint=()=>{el.innerHTML=list.slice((pg-1)*n,pg*n).join('');b.hidden=pages<2;
        b.innerHTML=pages<2?'':`<button type="button" data-p="${pg-1}" ${pg>1?'':'disabled'} aria-label="이전 페이지">‹</button>${Array.from({length:pages},(_,i)=>`<button type="button" data-p="${i+1}"${i+1===pg?' aria-current="page"':''} aria-label="${i+1}페이지">${i+1}</button>`).join('')}<button type="button" data-p="${pg+1}" ${pg<pages?'':'disabled'} aria-label="다음 페이지">›</button>`};
      b.onclick=e=>{const k=e.target.closest('[data-p]');if(!k||k.disabled)return;el.style.minHeight=el.offsetHeight+'px';pg=+k.dataset.p;paint();const c=b.querySelector('[aria-current]');if(c)c.focus({preventScroll:true})};  /* the page numbers stay where the finger is */
      addEventListener('resize',()=>{el.style.minHeight=''});paint()};
    const fans=allPartners().filter(p=>p.tier==='fan');
    if(fans.length){$('#fans').hidden=false;some('#fanList','#fanPager',fans.map(p=>link(p,'pfan',ed('partner',p),`<span class="pl">${pic1(p)}</span><span class="pn"><b>${esc(p.name)}</b>${p.note?`<small>${esc(p.note)}</small>`:''}</span>`)),12)}
    /* everyone else who has made an event with us, newest first, plus the ones added by hand (구분: 함께한 곳). Nobody appears twice on this page. */
    const past=new Map(allPartners().filter(p=>p.tier==='past').map(p=>[p.name,p])),taken=new Set([...ps,...fans].map(p=>p.name)),cr=new Map();
    for(const e of [...(C.events||[])].sort((a,b)=>b.date.localeCompare(a.date)))for(const w of e.with||[])if(w&&w.name&&!taken.has(w.name)&&!cr.has(w.name))cr.set(w.name,past.get(w.name)||w);
    for(const [n,p] of past)if(!taken.has(n)&&!cr.has(n))cr.set(n,p);
    const cl=[...cr.values()].filter(p=>!p.off);
    if(cl.length){$('#credits').hidden=false;some('#creditList','#creditPager',cl.map(p=>mini(p,ed('partner',p)||(C.live?` data-ed="place=${esc(encodeURIComponent(p.name))}"`:''),p.note)),6)}
  },
  /* contact: saved in Supabase (admin › 문의), answered by mail from contact@musc.kr */
  contact(){
    const f=$('#cf'),kinds=['일반','멤버십','행사','파트너십','미디어'],ch=$('#kinds');
    let kind=new URLSearchParams(location.search).get('kind');if(!kinds.includes(kind))kind='일반';
    const paint=()=>ch.innerHTML=kinds.map(k=>`<button type="button" aria-pressed="${k===kind}" data-k="${k}">${k}</button>`).join('');
    ch.addEventListener('click',e=>{const b=e.target.closest('button');if(b){kind=b.dataset.k;paint()}});paint();
    const body=$('#cbody'),count=$('#ccount');body.addEventListener('input',()=>count.textContent=`${body.value.length} / 3000`);
    const msg=(t,ok)=>{const m=$('#cmsg');m.textContent=t;m.className='cmsg '+(ok?'ok':'err');m.hidden=false};
    f.addEventListener('submit',async e=>{e.preventDefault();
      if(!f.reportValidity())return;
      if(f.website.value)return;  /* robots fill the hidden box */
      const d=Object.fromEntries(new FormData(f));d.kind=kind;
      for(const k of ['name','email','title','body'])d[k]=String(d[k]||'').trim();
      if(!d.title||!d.body){msg('제목과 내용을 적어 주세요.',0);return}
      const btn=f.querySelector('[type=submit]');btn.disabled=true;btn.textContent='보내는 중…';
      /* kept in Supabase (admin page › 문의); a mail copy too once the contact script is connected */
      try{const r=await supa('rpc/send_inquiry',{method:'POST',body:JSON.stringify({p_kind:kind,p_name:d.name,p_email:d.email,p_title:d.title,p_body:d.body})});
        if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(/wait|busy/.test(j.message||'')?j.message:String(r.status))}
        const no=await r.json();
        const ep=(C.contact||{}).endpoint;if(ep)fetch(ep,{method:'POST',body:new URLSearchParams({...d,no})}).catch(()=>{});
        f.reset();paint();count.textContent='0 / 3000';msg(`문의가 접수됐어요 (접수 번호 ${no}). 보통 2~3일 안에 ${d.email}로 답장드려요.`,1)}
      catch(er){msg(er.message==='wait'?'방금 문의를 보내셨어요. 1분 뒤에 다시 보내 주세요.':er.message==='busy'?'지금 문의가 많이 몰렸어요. 10분 뒤에 다시 보내 주세요.':`보내지 못했어요. 잠시 후 다시 시도하거나 ${MAIL}로 직접 메일 주세요.`,0)}
      finally{btn.disabled=false;btn.textContent='문의 보내기'}});
    /* VOC: anonymous, one box, optional topic */
    const v=$('#vf');if(!v)return;
    const topics=['단체관람','멤버십','굿즈','운영','기타'],tc=$('#vtopics');let topic='';
    const tpaint=()=>tc.innerHTML=topics.map(k=>`<button type="button" aria-pressed="${k===topic}" data-k="${k}">${k}</button>`).join('');
    tc.addEventListener('click',e=>{const b=e.target.closest('button');if(b){topic=topic===b.dataset.k?'':b.dataset.k;tpaint()}});tpaint();
    const vb=$('#vbody'),vc=$('#vcount');vb.addEventListener('input',()=>vc.textContent=`${vb.value.length} / 2000`);
    const vmsg=(t,ok)=>{const m=$('#vmsg');m.textContent=t;m.className='cmsg '+(ok?'ok':'err');m.hidden=false};
    v.addEventListener('submit',async e=>{e.preventDefault();
      if(vb.value.trim().length<5){vmsg('조금만 더 자세히 들려주세요. (5자 이상)',0);vb.focus();return}
      if(v.website.value)return;  /* robots fill the hidden box */
      const btn=v.querySelector('[type=submit]');btn.disabled=true;btn.textContent='보내는 중…';
      const d={topic:topic||'기타',body:vb.value.trim()};
      try{/* kept in Supabase (admin page › VOC); a mail copy too once the contact script is connected */
        const r=await supa('voc',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(d)});
        if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(/wait|busy/.test(j.message||'')?j.message:String(r.status))}
        const ep=(C.contact||{}).endpoint;if(ep)fetch(ep,{method:'POST',body:new URLSearchParams({form:'voc',...d})}).catch(()=>{});
        v.reset();topic='';tpaint();vc.textContent='0 / 2000';vmsg('소중한 의견 고마워요. 운영진이 모두 읽고 다음 활동에 반영할게요.',1)}
      catch(er){if(er.message==='wait'||er.message==='busy'){vmsg(er.message==='wait'?'방금 의견을 여러 번 보내셨어요. 10분 뒤에 다시 보내 주세요.':'지금 의견이 많이 몰렸어요. 10분 뒤에 다시 보내 주세요.',0);return}
        vmsg('',0);$('#vmsg').innerHTML='보내지 못했어요. 잠시 후 다시 시도하거나 <a href="'+VOC_FORM+'" target="_blank" rel="noopener">구글 폼으로 보내 주세요 ↗</a>'}
      finally{btn.disabled=false;btn.textContent='의견 보내기'}});
  }
};

/* the Supabase login saved by board / join / admin (same browser storage).
   board and join run supabase-js, which renews the login itself: renewing it here too could sign members out, so there we only read it. */
const SESSION_KEY='sb-eaauksaeshuuvdocxgpq-auth-token';
const OWN_LOGIN=page==='board'||page==='join';
let renewing=null;
const session=async()=>{
  let s;try{s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch(er){}
  if(!s||!s.access_token)return null;
  if((s.expires_at||0)*1000>Date.now()+60000)return s;
  if(OWN_LOGIN||!s.refresh_token)return null;   /* login lasts an hour; renew it quietly like the admin page does */
  renewing=renewing||fetch(`${SUPA.url}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:SUPA.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})})
    .then(r=>{if(r.status===400||r.status===401){/* 다른 탭이 먼저 새 표로 바꿨으면 지우지 않아요 */let t=null;try{t=JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch(er){}if(t&&t.refresh_token!==s.refresh_token&&t.access_token)return {access_token:t.access_token,__keep:t};localStorage.removeItem(SESSION_KEY)}return r.ok?r.json():null}).then(n=>{if(n&&n.__keep)return n.__keep;if(n&&n.access_token){localStorage.setItem(SESSION_KEY,JSON.stringify(n));return n}return null}).catch(()=>null).finally(()=>{renewing=null});
  return renewing;
};
const authed=(s,path,opt={})=>supa(path,{...opt,headers:{Authorization:`Bearer ${s.access_token}`,...(opt.headers||{})}});

/* account button beside Instagram on every page: 로그인, or my name, nickname, tier, my posts and comment alerts */
const ACCT_T={RED:'RED',BLACK:'BLACK',STAFF:'운영진',EXPIRED:'기간 끝남'};
const acct={box:null,s:null,me:null,open:false,
  mount(){const nr=$('.nav .nr');if(!nr)return;this.box=document.createElement('div');this.box.className='acct';
    const ig=nr.querySelector('.ig');ig?ig.after(this.box):nr.prepend(this.box);
    document.addEventListener('click',e=>{if(this.open&&!e.target.closest('.acct'))this.toggle(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.open){this.toggle(false);this.box.querySelector('.acct-b')?.focus()}});
    /* board / join say when their login or my numbers change */
    addEventListener('musc:me',e=>{const d=e.detail||{};if('me' in d)this.me=d.me;this.load('me' in d)});
    addEventListener('musc:acct-open',()=>{scrollTo({top:0});this.toggle(true)});
    this.load(OWN_LOGIN)},
  async load(haveMe){
    const s=await session();this.s=s;
    if(!s){this.me=null;return this.paint()}
    if(!haveMe){const r=await authed(s,'board_me?select=*').then(r=>r.ok?r.json():r.status===401?[]:null).catch(()=>null);this.me=r&&r[0]||null;
      /* 계정이 지워졌는데 로그인만 남은 경우: 이 브라우저에서도 로그아웃 */
      if(Array.isArray(r)&&!r.length){localStorage.removeItem(SESSION_KEY);this.s=null}}
    this.paint()},
  av(path,label){return `<span class="bav" aria-hidden="true">${path?`<img src="${esc(`${SUPA.url}/storage/v1/object/public/avatar/${path}`)}" alt="" decoding="async">`:esc([...(label||'?')][0]||'?')}</span>`},
  name(){const m=(this.s&&this.s.user&&this.s.user.user_metadata)||{};return m.name||m.full_name||m.nickname||m.preferred_username||((this.s&&this.s.user&&this.s.user.email)||'').split('@')[0]||'회원'},
  paint(){
    if(!this.box)return;
    if(!this.s){this.box.innerHTML=`<a class="acct-in" href="/board">로그인</a>`;return}
    const me=this.me||{},k=me.badge?(ACCT_T[me.badge]?String(me.badge).toLowerCase():'x'):'',un=me.unread||0;
    const label=me.nickname||this.name();
    this.box.innerHTML=`<button class="acct-b${k?' t-'+k:''}" type="button" aria-haspopup="true" aria-expanded="${this.open}" aria-label="내 정보${un?` · 새 알림 ${un}개`:''}">${this.av(me.avatar,label)}${un?`<i class="dot">${un>99?'99+':un}</i>`:''}</button><div class="acct-p" role="dialog" aria-label="내 정보" ${this.open?'':'hidden'}></div>`;
    this.box.querySelector('.acct-b').addEventListener('click',()=>this.toggle());
    if(this.open)this.panel()},
  toggle(on=!this.open){const was=this.open;this.open=on;const b=this.box&&this.box.querySelector('.acct-b');if(!b)return;b.setAttribute('aria-expanded',String(on));
    const p=this.box.querySelector('.acct-p');p.hidden=!on;if(on)this.panel(!was)},
  /* fresh: 막 열었을 때만 알림을 새로 받아요. 열린 채 다시 그릴 때는 안 읽은 수가 바뀐 경우에만 */
  panel(fresh){
    const p=this.box.querySelector('.acct-p'),me=this.me,k=me&&me.badge?(ACCT_T[me.badge]?String(me.badge).toLowerCase():'x'):'';
    const tier=!me?'':me.badge==='STAFF'?'운영진':me.tier?`${ACCT_T[me.tier]||esc(me.tier)}${me.badge==='EXPIRED'?' · 기간 끝남':me.tier_until?` · ${String(me.tier_until).replaceAll('-','.')}까지`:''}`:me.request_status==='pending'?'멤버 확인 중':'일반 회원';
    const next=!me||!me.reader?'<a class="btn sm" href="/join">멤버십 신청하기</a><a class="btn sec2 sm" href="/board#member">멤버십이 있어요</a>':!me.nickname?'<a class="btn sm" href="/board">게시판 시작하기</a>':'';
    const real=me&&me.member_name;
    p.innerHTML=`<div class="acct-h${k?' t-'+k:''}">${me&&me.writer?`<a class="acct-ph" href="/board#/me" title="프로필 사진 바꾸기">${this.av(me.avatar,me.nickname||this.name())}<i aria-hidden="true">✎</i></a>`:this.av(me&&me.avatar,me&&me.nickname||this.name())}<div>${me&&me.nickname?`<span class="nk${k?' t-'+k:''}">${esc(me.nickname)}${me.badge?`<i class="bdg b-${k}">${ACCT_T[me.badge]||esc(me.badge)}</i>`:''}</span>`:`<b>${esc(this.name())}</b>`}<small>${esc(this.s.user&&this.s.user.email||'')}</small></div></div>
      <dl class="acct-i"><div><dt>이름</dt><dd>${esc(real||this.name())}${real?'':'<small>로그인 이름</small>'}</dd></div><div><dt>별명</dt><dd>${me&&me.nickname?esc(me.nickname):'아직 없어요'}</dd></div><div><dt>등급</dt><dd>${tier}</dd></div></dl>
      ${next}
      ${me&&me.reader?`<nav class="acct-l"><a href="/board#/me">내가 쓴 글</a><a href="/board">게시판</a>${me.writer?'<a href="/board#/write">글쓰기</a>':''}</nav>`:''}
      ${me?`<section class="acct-n" aria-label="알림"><div class="acct-nh"><b>알림</b>${me.unread?'<button type="button" data-all>모두 읽음</button>':''}</div><div class="acct-nl"><p class="sub">불러오는 중…</p></div></section>`:''}
      <button class="acct-out" type="button">로그아웃</button>`;
    p.querySelector('.acct-out').addEventListener('click',()=>this.logout());
    const all=p.querySelector('[data-all]');all&&all.addEventListener('click',()=>this.read(null));
    if(me){const nl=p.querySelector('.acct-nl');if(!fresh&&this.nr&&this.nu===(me.unread||0))this.drawNotes(nl);else this.notes(nl)}},
  async notes(el){
    const s=await session();if(!s){el.innerHTML='<p class="sub">알림을 불러오지 못했어요.</p>';return}
    const un=(this.me&&this.me.unread)||0;
    const r=await authed(s,'board_notifications?select=id,kind,post_id,text,read,created_at&order=id.desc&limit=8').then(r=>r.ok?r.json():null).catch(()=>null);
    if(!r){el.innerHTML='<p class="sub">알림을 불러오지 못했어요.</p>';return}
    this.nr=r;this.nu=un;this.drawNotes(el)},
  drawNotes(el){const r=this.nr||[];
    el.innerHTML=r.map(n=>`<a class="acct-ni${n.read?'':' new'}" href="/board#${n.post_id?`/p/${n.post_id}`:'/me'}" data-id="${n.id}"><span>${esc(n.text)}</span><time>${esc(new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit'}).format(new Date(n.created_at)).replace(/\.\s?/g,'.').replace(/\.$/,''))}</time></a>`).join('')||'<p class="sub">내 글에 댓글이 달리면 여기에 알려 드려요.</p>';
    el.onclick=e=>{const a=e.target.closest('.acct-ni');if(a&&a.classList.contains('new'))this.read([+a.dataset.id]);this.toggle(false)}},
  read(ids){if(!this.s)return;
    /* 서버가 읽음 처리를 못 했으면 안 읽은 수를 서버에서 다시 받아요 */
    session().then(s=>s&&authed(s,'rpc/board_read',{method:'POST',keepalive:true,body:JSON.stringify({p_ids:ids})})).then(r=>{if(r&&!r.ok)this.load()}).catch(()=>{});
    if(this.me){this.me.unread=ids?Math.max(0,(this.me.unread||0)-ids.length):0}
    if(this.nr){for(const n of this.nr)if(!ids||ids.includes(n.id))n.read=true;this.nu=(this.me&&this.me.unread)||0}
    /* update what's on screen; reloading the list here could come back before the server saved */
    const un=(this.me&&this.me.unread)||0,b=this.box&&this.box.querySelector('.acct-b');
    if(b){const d=b.querySelector('.dot');if(d){if(un)d.textContent=un>99?'99+':un;else d.remove()}b.setAttribute('aria-label',`내 정보${un?` · 새 알림 ${un}개`:''}`)}
    const p=this.box&&this.box.querySelector('.acct-p');
    if(p){p.querySelectorAll('.acct-ni.new').forEach(a=>{if(!ids||ids.includes(+a.dataset.id))a.classList.remove('new')});if(!un){const x=p.querySelector('[data-all]');x&&x.remove()}}},
  async logout(){const s=this.s;if(s)await fetch(`${SUPA.url}/auth/v1/logout?scope=local`,{method:'POST',headers:{apikey:SUPA.key,Authorization:`Bearer ${s.access_token}`}}).catch(()=>{});
    localStorage.removeItem(SESSION_KEY);localStorage.removeItem('musc_general');location.reload()}
};
acct.mount();

/* admins (logged in on /admin with Google) get their own buttons on the public pages */
const adminTools=async()=>{
  if(OWN_LOGIN)return;
  const s=await session();if(!s)return;
  const am=(s.user&&s.user.app_metadata)||{};if(!(am.providers||[am.provider]).includes('google'))return;  /* admins always sign in with Google */
  const auth={Authorization:`Bearer ${s.access_token}`};
  const role=await supa('rpc/site_role',{method:'POST',headers:auth,body:'{}'}).then(r=>r.ok?r.json():null).catch(()=>null);if(!role)return;
  const go={events:['events','행사 고치기'],partners:['partners','파트너 고치기']}[page]||['notice','공지 쓰기'];
  document.body.classList.add('is-admin');
  document.body.insertAdjacentHTML('beforeend',`<div class="abar" role="toolbar" aria-label="관리자 도구"><b>${role==='admin'?'관리자':'편집자'}</b><a href="/admin">관리자 화면</a><a href="/admin#${go[0]}">${go[1]}</a>${role==='admin'?'<a href="/admin#voc">VOC</a>':''}</div>`);
  /* every post, event, interview and partner gets a 「고치기」 button; after saving, /admin brings them back to this page */
  const main=document.querySelector('main')||document.body,CARD='[data-ed],.post[data-id]';
  const deco=()=>main.querySelectorAll(CARD).forEach(c=>{if(c.querySelector('.atools'))return;const small=c.matches('.pmini,.pfan,.ptile'),ev=small||c.matches('.ev'),at=small?c:c.querySelector(ev?'.k':'.ph,.pl');
    if(at)at.insertAdjacentHTML('beforeend',`<span class="atools${ev?' in':''}"><span role="button" tabindex="0" data-act="edit">고치기</span></span>`)});
  const open=e=>{const a=e.target.closest&&e.target.closest('[data-act=edit]');if(!a||(e.type==='keydown'&&e.key!=='Enter'))return;e.preventDefault();e.stopPropagation();const c=a.closest(CARD);
    try{sessionStorage.setItem('musc-back',location.pathname+location.search+location.hash)}catch(er){}
    location.href=`/admin#${c.dataset.ed||'post='+c.dataset.id}`};
  deco();new MutationObserver(deco).observe(main,{childList:true,subtree:true});document.addEventListener('click',open,true);document.addEventListener('keydown',open,true);
};

/* load, then draw this page */
const get=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const h2hP=page==='match'?get('data/h2h.json').catch(()=>null):null;
const needsEspn=['home','matches','events','match'].includes(page);
const newsRows=(q='')=>supa('news?select=id,source,type,date,category,title,body,images,pinned,link,link_meta,apply_url&visible=is.true&order=pinned.desc,sort.desc,date.desc'+q).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const clubP=get('data/club.json');
/* season, fees and what the admin changed for this season; /join asks for it itself (join.js) */
const infoP=['home','membership','partners'].includes(page)?supa('rpc/membership_info',{method:'POST',body:'{}'}).then(r=>r.ok?r.json():null).catch(()=>null):Promise.resolve(null);
infoP.then(siteInfo).catch(er=>console.error(er));
/* events, interviews and partners are edited on /admin (Supabase site_items); club.json is only the fallback */
const itemsP=['home','match','news','events','membership','partners'].includes(page)?supa('site_items?select=id,kind,data&visible=is.true&order=sort.asc.nullslast,created_at.asc').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}):Promise.reject();
const ofKind=(rows,k)=>rows.filter(r=>r.kind===k).map(r=>({...r.data,_sid:r.id}));
/* news: the news page needs every row, home only its 3 cards, events only the posts its events show */
const newsP=page==='news'?newsRows():page==='home'?newsRows('&limit=3'):page==='events'?itemsP.then(rows=>ofKind(rows,'event'),()=>clubP.then(c=>c.events||[])).then(evs=>{const ids=[...new Set(evs.flatMap(mediaOf).filter(x=>typeof x==='string'))];
  return ids.length?newsRows(`&id=in.(${ids.map(id=>encodeURIComponent(`"${id}"`)).join(',')})`):Promise.reject()}):Promise.reject();
Promise.allSettled([clubP,needsEspn?get('data/espn.json'):Promise.reject(),newsP,itemsP]).then(([c,e,n,it])=>{
  if(c.status==='fulfilled')C=c.value;
  if(it.status==='fulfilled'&&it.value.length){C.events=ofKind(it.value,'event');C.interviews=ofKind(it.value,'interview');C.partners=ofKind(it.value,'partner');C.live=true;
    /* a partner's newest logo and link also show under the events they joined */
    const pm=new Map(C.partners.map(p=>[p.name,p]));for(const e of C.events)if(e.with)e.with=e.with.map(w=>pm.has(w.name)?{...w,logo:pm.get(w.name).logo||w.logo,url:pm.get(w.name).url||w.url}:w)}
  /* news order and visibility come from the admin page; club.json is the fallback */
  POSTS=n.status==='fulfilled'&&n.value.length?n.value.map(fromRow):(C.posts||[]).filter(p=>!(C.hiddenPosts||[]).includes(p.id)).sort((a,b)=>b.date.localeCompare(a.date));
  if(n.status==='fulfilled'){const ids=new Set(POSTS.map(p=>p.id));C.posts=[...POSTS,...(C.posts||[]).filter(p=>!ids.has(p.id))]}  /* what the admin page says wins */
  if(e.status==='fulfilled'){D=e.value;
    try{drawNext($('#next'));drawStand($('#stand'))}catch(er){console.error(er)}
    if($('#up5'))$('#up5').innerHTML=upcoming().slice(1,6).map(fixtureRow).join('')||'<p class="empty">발표된 일정이 없어요.</p>';
    if($('#recent'))$('#recent').innerHTML=played().slice(-5).reverse().map(resultRow).join('');
    if($('#later'))$('#later').innerHTML=upcoming().slice(6,11).map(fixtureRow).join('')||'<p class="empty">더 발표된 일정이 없어요.</p>';
  }else if(needsEspn)for(const id of['#next','#stand','#up5','#recent','#later'])if($(id))$(id).innerHTML='<p class="empty">경기 데이터를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>';
  portal();
  try{draw[page]&&draw[page]()}catch(er){console.error(er)}
  /* shared link: /news?p=ID opens that post */
  const pid=new URLSearchParams(location.search).get('p');if(pid){const p=POSTS.find(x=>x.id===pid);if(p)openPost(p)}
  adminTools();
});
}
