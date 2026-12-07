/* 대한민국 맨체스터 유나이티드 공식 서포터즈 — one script for every page.
   Each page says which one it is in <body data-page="...">; content comes from data/club.json and data/espn.json. */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const url=u=>/^(https?:|mailto:|assets\/|[a-z0-9-]+\.html)/i.test(String(u||''))?esc(u):'#';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const page=document.body.dataset.page;
const parts=(iso,tz)=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)))o[p.type]=p.value;return o};
const kst=iso=>parts(iso,'Asia/Seoul');
const p2=n=>String(n).padStart(2,'0');
const ymd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const WD='일월화수목금토';
const fdate=s=>{const t=ymd(s);return `${t.getFullYear()}년 ${t.getMonth()+1}월 ${t.getDate()}일`};
const IG='https://www.instagram.com/manutd.kor/';
const MAIL='contact@musc.kr';
const VOC_FORM='https://forms.gle/Pq76ZCbuCasZ5rjf7';   /* used only until the contact script is connected */const pic=x=>{x=String(x||'');return x.startsWith('assets/')?esc(x):`assets/ig/${esc(x.includes('.')?x:x+'.webp')}`};
const md=s=>esc(s).replace(/~([^~]+)~/g,'<s>$1</s>');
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
const openPost=p=>{
  if(!dlg){document.body.insertAdjacentHTML('beforeend',`<dialog id="dlg" aria-labelledby="dtitle"><button class="dc" type="button" aria-label="닫기">×</button><div class="dg"><img id="dimg" alt=""><div class="dbody"><span class="k" id="dcat"></span><h3 id="dtitle"></h3><time class="sub" id="ddate"></time><p id="dsub"></p><a class="btn" id="dgo" href="#" target="_blank" rel="noopener" style="align-self:flex-start">인스타그램에서 보기</a></div></div></dialog>`);
    dlg=$('#dlg');dlg.querySelector('.dc').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()})}
  $('#dimg').src=pic(p.img||p.id).replace(/&amp;/g,'&');$('#dimg').alt=p.title||'';$('#dcat').textContent=p.category||'';$('#dtitle').textContent=p.title||'';$('#ddate').textContent=p.date?fdate(p.date):'';$('#dsub').textContent=p.text||'';$('#dgo').href=igLink(p);
  try{dlg.showModal()}catch(er){dlg.setAttribute('open','')}
};
const postCard=(p,i)=>`<button class="post" type="button" data-i="${i}" aria-label="${esc(p.title)} 자세히 보기"><div class="ph"><img src="${pic(p.img||p.id)}" alt="" loading="lazy">${p.type==='reel'?'<span class="badge-r">릴스</span>':''}</div><div><span class="k">${esc(p.category)}</span><h3 class="clamp2">${esc(p.title)}</h3><time datetime="${esc(p.date)}">${fdate(p.date)}</time></div></button>`;
const bindPosts=(el,list)=>el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)openPost(list[+b.dataset.i])});

/* UNITED: buttons appear once club.json has its address */
const portal=()=>{const o=C.portal||{};
  document.querySelectorAll('[data-portal]').forEach(a=>{if(o.url){a.href=url(o.url+(o[a.dataset.portal]||''));a.hidden=false}});
  document.querySelectorAll('[data-portal-soon]').forEach(el=>el.hidden=!!o.url);
};

/* ESPN */
const RES={W:'승',D:'무',L:'패'};
const short=c=>c==='프리미어리그'?'PL':c==='챔피언스리그'?'UCL':c;
const upcoming=()=>D.matches.filter(m=>!m.done&&new Date(m.date).getTime()>Date.now()-2*36e5);
const played=()=>D.matches.filter(m=>m.done);
const nextEvent=()=>(C.events||[]).filter(e=>e.status==='upcoming').sort((a,b)=>a.date.localeCompare(b.date))[0];
const ME='360';
let timer;
const drawNext=el=>{
  const nx=upcoming()[0];if(!el)return;
  if(!nx){el.innerHTML='<div class="chd"><span>다음 경기</span></div><p>예정된 경기가 아직 없어요.</p>';return}
  const k=kst(nx.date),u=parts(nx.date,'Europe/London'),h=nx.home,ev=nextEvent();
  const us=`<div class="side">${crest(ME,'crest')}<b>MUN</b><small>맨유</small></div>`,them=`<div class="side">${crest(nx.oppId,'crest')}<b>${esc(nx.oppAbbr)}</b><small>${esc(nx.oppKo)}</small></div>`;
  el.innerHTML=`<div class="chd"><span class="live">다음 경기</span><span class="tag">${esc(nx.comp)}</span></div>
    <div class="fix">${h?us+'<span class="vs">VS</span>'+them:them+'<span class="vs">VS</span>'+us}</div>
    <p class="when">${k.month}월 ${k.day}일 (${k.weekday}) <b>${k.hour}:${k.minute}</b><span>${esc(nx.venue)} · ${h?'홈':'원정'} · 현지 ${u.hour}:${u.minute}</span></p>
    <div class="cd" id="cd" aria-label="킥오프까지 남은 시간"></div>
    <div class="acts">${ev?'<a class="btn" href="events.html">단체관람 안내</a>':''}<button class="btn sec2" type="button" id="ical">캘린더에 추가</button></div>`;
  const t=new Date(nx.date).getTime(),tick=()=>{const c=$('#cd');if(!c)return;let d=Math.max(0,t-Date.now());
    if(!d){c.innerHTML='<div style="grid-column:1/-1"><b>LIVE</b><span>경기 중이에요</span></div>';return}
    c.innerHTML=[[864e5,'일'],[36e5,'시간'],[6e4,'분']].map(([q,l])=>{const v=Math.floor(d/q);d-=v*q;return `<div><b>${p2(v)}</b><span>${l}</span></div>`}).join('')};
  tick();clearInterval(timer);timer=setInterval(tick,15e3);
  $('#ical').addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics(nx)],{type:'text/calendar;charset=utf-8'}));a.download=`manutd-${p2(k.month)}${p2(k.day)}.ics`;document.body.append(a);a.click();a.remove()});
};
/* five rows around us: top five while we are in it, otherwise three above and one below */
const drawStand=el=>{
  if(!el)return;const rows=D.standings.rows,me=rows.find(r=>r.id===D.teamId);if(!me){el.innerHTML='<p class="empty">순위 정보가 없어요.</p>';return}
  const s=me.rank<=5?0:Math.min(me.rank-4,rows.length-5),list=rows.slice(s,s+5);
  el.innerHTML=`<div class="chd"><h3>프리미어리그 순위</h3><span class="tag">${me.rank}위 · ${me.pts}점</span></div>
    <table class="tbl"><thead><tr><th>#</th><th>팀</th><th>득실</th><th>승점</th></tr></thead><tbody>${list.map(r=>`<tr class="${r.id===D.teamId?'me':''}"><td>${r.rank}</td><td><span class="tm">${crest(r.id)}<span>${esc(r.id===D.teamId?'맨유':r.ko)}</span></span></td><td>${r.gd>0?'+':''}${r.gd}</td><td>${r.pts}</td></tr>`).join('')}</tbody></table>
    <div class="cft"><span>${esc(updated())}</span><a class="more" href="https://www.espn.com/soccer/standings/_/league/eng.1" target="_blank" rel="noopener">전체 순위 ↗</a></div>`;
};
const updated=()=>{const k=kst(D.updated);return `ESPN 기준 · ${k.month}월 ${k.day}일 ${k.hour}:${k.minute}`};
const resultRow=m=>{const k=kst(m.date);return `<div class="row"><time>${p2(k.month)}.${p2(k.day)}<small>${k.weekday}요일</small></time><div class="tm">${crest(m.oppId)}<div><b>${esc(m.oppKo)}</b><span>${esc(short(m.comp))} · ${m.home?'홈':'원정'}</span></div></div><span class="sc">${m.gf}–${m.ga}<i class="${m.res}">${RES[m.res]}</i></span></div>`};
const fixtureRow=m=>{const k=kst(m.date);return `<div class="row"><time>${p2(k.month)}.${p2(k.day)}<small>${k.weekday} ${k.hour}:${k.minute}</small></time><div class="tm">${crest(m.oppId)}<div><b>${esc(m.oppKo)}</b><span>${esc(short(m.comp))}</span></div></div><span class="ha">${m.home?'홈':'원정'}</span></div>`};
const ie=s=>String(s??'').replace(/[\\;,]/g,'\\$&');
const ics=m=>{const s=new Date(m.date),e=new Date(s.getTime()+2*36e5),f=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MUSCKOR//KO','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:espn-${m.id}@musc.kr`,`DTSTAMP:${f(new Date())}`,`DTSTART:${f(s)}`,`DTEND:${f(e)}`,
    `SUMMARY:${ie(m.home?`맨유 vs ${m.oppKo}`:`${m.oppKo} vs 맨유`)} (${ie(m.comp)})`,`LOCATION:${ie(m.venue)}`,`DESCRIPTION:${ie('대한민국 맨체스터 유나이티드 공식 서포터즈 · musc.kr')}`,
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:킥오프 30분 전','TRIGGER:-PT30M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')};
const matchFor=e=>{if(!D||!e.opponent)return null;const t=ymd(e.date).getTime();return played().find(m=>m.oppKo===e.opponent&&Math.abs(new Date(m.date)-t)<2*864e5)};

/* YouTube: a still frame first, the player only after a tap (lighter page, no tracking until then) */
const ytCard=y=>`<button class="m wide yt" type="button" data-yt="${esc(y.id)}" data-start="${+y.start||0}" aria-label="${esc(y.title||'유튜브 영상')} 재생"><img src="https://i.ytimg.com/vi/${encodeURIComponent(y.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="ytp" aria-hidden="true"><svg viewBox="0 0 68 48"><path d="M66.5 7.7A8.5 8.5 0 0 0 60.5 1.6C55.2.2 34 .2 34 .2s-21.2 0-26.5 1.4A8.5 8.5 0 0 0 1.5 7.7C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.8 34 47.8 34 47.8s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="#f00"/><path d="M45 24 27 14v20z" fill="#fff"/></svg></span><span class="cap2">${esc(y.title||'')}${y.by?` <em>· ${esc(y.by)}</em>`:''}</span></button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-yt]');if(!b)return;
  const f=document.createElement('iframe');f.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&start=${+b.dataset.start||0}&rel=0`;f.title=b.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
  const w=document.createElement('div');w.className='m wide yt on';w.append(f);b.replaceWith(w)});

/* partners */
const TIERS=[['main','메인 스폰서'],['official','공식 파트너'],['supplier','협력 업체']];
const partners=()=>(C.partners||[]).filter(p=>p&&p.name);
const logo=p=>p.logo?`<img src="${pic(p.logo)}" alt="${esc(p.name)}" loading="lazy">`:`<b>${esc(p.name)}</b>`;

/* pages */
const draw={
  home(){
    if(Array.isArray(C.facts))$('#facts').innerHTML=C.facts.map(f=>`<div><b>${esc(f.big)}</b><span>${esc(f.small)}</span></div>`).join('');
    const latest=POSTS.slice(0,4);$('#latest').innerHTML=latest.map(postCard).join('');bindPosts($('#latest'),latest);
    const ev=[...(C.events||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(ev)$('#tView').innerHTML=`<div class="ph"><img src="${pic(ev.cover||ev.poster)}" alt="" loading="lazy"></div><div class="in"><span class="eyebrow">Events</span><h3>${esc(ev.title)}</h3><p>${fdate(ev.date)}${ev.opponent?` · vs ${esc(ev.opponent)}`:''}</p><span class="go">지난 행사 모두 보기 →</span></div>`;
    const iv=[...(C.interviews||[])].sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(iv)$('#tIv').innerHTML=`<div class="ph"><img src="${pic(iv.img||iv.id)}" alt="" loading="lazy"></div><div class="in"><span class="eyebrow">Red Devil Connection</span><h3>${esc(iv.guest)}</h3><p class="clamp2">${esc(iv.text)}</p><span class="go">인터뷰 보기 →</span></div>`;
    const ps=partners();
    if(ps.length){$('#pstrip').hidden=false;$('#plogos').innerHTML=ps.map(p=>`<a href="${url(p.url)}" target="_blank" rel="noopener" title="${esc(p.name)}">${logo(p)}</a>`).join('')}
  },
  news(){
    const cats=['전체',...new Set(POSTS.map(p=>p.category))];let cur='전체';
    const ch=$('#chips'),grid=$('#all');let list=POSTS;
    const paint=()=>{list=POSTS.filter(p=>cur==='전체'||p.category===cur);ch.innerHTML=cats.map(c=>`<button type="button" aria-pressed="${c===cur}" data-c="${esc(c)}">${esc(c)}<span>${c==='전체'?POSTS.length:POSTS.filter(p=>p.category===c).length}</span></button>`).join('');grid.innerHTML=list.map(postCard).join('')||'<p class="empty">게시물이 없어요.</p>'};
    ch.addEventListener('click',e=>{const b=e.target.closest('button');if(b){cur=b.dataset.c;paint()}});
    grid.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)openPost(list[+b.dataset.i])});paint();
  },
  interviews(){
    const iv=[...(C.interviews||[])].sort((a,b)=>a.date.localeCompare(b.date)).map((r,i)=>({...r,ep:i+1})).reverse();
    $('#ivs').innerHTML=iv.map(r=>`<a class="iv" href="${IG}reel/${encodeURIComponent(r.id)}/" target="_blank" rel="noopener"><div class="ph"><img src="${pic(r.img||r.id)}" alt="${esc(r.guest)} 인터뷰" loading="lazy"></div><div><span class="ep">EP.${p2(r.ep)}</span><h3>${esc(r.guest)}</h3><p class="clamp3">${esc(r.text)}</p><div class="meta"><span>${fdate(r.date)}</span><span class="more">영상 보기 ↗</span></div></div></a>`).join('')||'<p class="empty">곧 첫 인터뷰가 올라와요.</p>';
  },
  events(){
    /* next event on top, then the archive newest first */
    const all=C.events||[],evs=[...all.filter(e=>e.status==='upcoming').sort((a,b)=>a.date.localeCompare(b.date)),...all.filter(e=>e.status!=='upcoming').sort((a,b)=>b.date.localeCompare(a.date))];
    $('#stats').innerHTML=(C.stats||[]).map(s=>`<div><b>${esc(s.big)}</b><span>${esc(s.small)}</span></div>`).join('');
    const byId=Object.fromEntries((C.posts||[]).map(p=>[p.id,p]));const media=[];
    /* "2번째 단체관람": count each kind of event in date order */
    const nth={};for(const e of [...all].filter(e=>e.status!=='upcoming').sort((a,b)=>a.date.localeCompare(b.date))){const t=e.type||'행사';nth[t]=(nth[t]||0)+1;e._n=nth[t]}
    $('#tl').innerHTML=evs.map(e=>{const d=ymd(e.date),up=e.status==='upcoming',m=up?null:matchFor(e);
      const g=[],cells=[];
      if(e.youtube)g.push(ytCard(e.youtube));
      if(e.video)g.push(`<div class="m wide"><video muted loop playsinline preload="none" controls poster="${pic(e.video.poster)}"><source src="${pic(e.video.src)}" type="video/mp4"></video></div>`);
      for(const ph of e.photos||[])cells.push(`<div class="m ph"><img src="${pic(ph.src)}" alt="${esc(ph.alt)}" loading="lazy"></div>`);
      for(const id of e.posts||[]){const p=byId[id];if(!p)continue;media.push(p);cells.push(`<button class="m" type="button" data-i="${media.length-1}" aria-label="${esc(p.title)}"><img src="${pic(p.img||p.id)}" alt="" loading="lazy">${p.type==='reel'?'<span class="badge-r">릴스</span>':''}</button>`)}
      const btns=[...(up&&e.apply?[{text:'신청하기',url:e.apply,main:1}]:[]),...(e.buttons||[])];
      const meta=[e.time,e.place,...(e.guests||[]).map(x=>`게스트 ${x}`)].filter(Boolean);
      return `<article class="ev" id="e${esc(e.date)}"><div class="when"><small>${d.getFullYear()}</small><b>${p2(d.getMonth()+1)}.${p2(d.getDate())}</b><span>${WD[d.getDay()]}요일</span></div><div>
        <div class="k">${up?'<span class="tag up">다음 행사</span>':''}<span class="tag">${e._n?`${e._n===1?'첫':e._n}번째 `:''}${esc(e.type||'행사')}</span>${e.joint?'<span class="tag joint">합동</span>':''}</div>
        <h2>${esc(e.title)}</h2>${meta.length?`<p class="meta">${meta.map(esc).join('<i>·</i>')}</p>`:''}${e.desc?`<p class="desc">${esc(e.desc)}</p>`:''}
        ${m?`<div class="vs-line">${crest(m.oppId)}<b>${m.gf}–${m.ga}</b><span>${esc(m.oppKo)} ${m.home?'홈':'원정'} · ${esc(short(m.comp))}${e.note?`<br>${esc(e.note)}`:''}</span></div>`:''}
        ${g.length?`<div class="gal one">${g.join('')}</div>`:''}
        ${cells.length?`<div class="gal" style="--n:${Math.min(4,Math.max(3,cells.length))}">${cells.join('')}</div>`:''}
        ${(e.with||[]).length?`<div class="with"><span>함께한 곳</span>${e.with.map(w=>w.url?`<a class="p" href="${url(w.url)}" target="_blank" rel="noopener">${w.logo?`<img src="${pic(w.logo)}" alt="">`:''}${esc(w.name)}</a>`:`<span class="p">${w.logo?`<img src="${pic(w.logo)}" alt="">`:''}${esc(w.name)}</span>`).join('')}</div>`:''}
        ${btns.length?`<div class="acts">${btns.map((b,i)=>`<a class="btn${b.main||(!up&&!i)?'':' sec2'}" href="${url(b.url)}" target="_blank" rel="noopener">${esc(b.text)}</a>`).join('')}</div>`:''}
      </div></article>`}).join('')||'<p class="empty">첫 행사를 준비하고 있어요.</p>';
    bindPosts($('#tl'),media);
  },
  membership(){
    const perks=partners().filter(p=>p.perk);
    if(perks.length){$('#pperks').hidden=false;$('#pperkList').innerHTML=perks.map(p=>`<div class="perk"><div class="ic">${p.logo?`<img src="${pic(p.logo)}" alt="">`:''}</div><h3>${esc(p.perk)}</h3><small>${esc(p.name)}</small></div>`).join('')}
  },
  partners(){
    const ps=partners();
    const ABOUT={main:'시즌 전체를 함께하는 대표 파트너. 홈 화면과 모든 행사에 가장 크게 보여요.',official:'단체관람·행사를 함께 만들고 회원 혜택을 제공하는 브랜드.',supplier:'장소, 음식, 굿즈, 제작처럼 행사를 함께 꾸리는 업체.'};
    if(!ps.length)$('#tiers').innerHTML=`<div class="perks">${TIERS.map(([k,l])=>`<div class="perk"><h3>${l}</h3><p>${ABOUT[k]}</p><a class="more" style="margin-top:12px" href="contact.html?kind=${encodeURIComponent('파트너십')}">${l} 제안하기 →</a></div>`).join('')}</div>`;
    else $('#tiers').innerHTML=TIERS.map(([k,l])=>{const list=ps.filter(p=>(p.tier||'supplier')===k);
      return `<div class="tier ${k}"><h3>${l}</h3><div class="logos">${list.map(p=>`<a class="lg" href="${url(p.url)}" target="_blank" rel="noopener" title="${esc(p.name)}">${logo(p)}</a>`).join('')}<a class="lg open" href="contact.html?kind=${encodeURIComponent('파트너십')}">${list.length?'함께할 자리가 남아 있어요':'첫 '+l+'를<br>기다리고 있어요'}</a></div></div>`}).join('');
    const credits=[];for(const e of C.events||[])for(const w of e.with||[])credits.push(`<a class="lg" href="events.html#e${esc(e.date)}" title="${esc(e.title)}"><b>${esc(w.name)}</b></a>`);
    if(credits.length){$('#credits').hidden=false;$('#creditList').innerHTML=credits.join('')}
  },
  /* contact: goes straight to contact@musc.kr through a small Google Apps Script; without it, opens the mail app */
  contact(){
    const f=$('#cf'),kinds=['일반','멤버십','행사','파트너십','미디어'],ch=$('#kinds');
    let kind=new URLSearchParams(location.search).get('kind');if(!kinds.includes(kind))kind='일반';
    const paint=()=>ch.innerHTML=kinds.map(k=>`<button type="button" aria-pressed="${k===kind}" data-k="${k}">${k}</button>`).join('');
    ch.addEventListener('click',e=>{const b=e.target.closest('button');if(b){kind=b.dataset.k;paint()}});paint();
    const body=$('#cbody'),count=$('#ccount');body.addEventListener('input',()=>count.textContent=`${body.value.length} / 3000`);
    const msg=(t,ok)=>{const m=$('#cmsg');m.textContent=t;m.className='cmsg '+(ok?'ok':'err');m.hidden=false};
    f.addEventListener('submit',async e=>{e.preventDefault();
      if(!f.reportValidity())return;
      const d=Object.fromEntries(new FormData(f));d.kind=kind;
      const ep=(C.contact||{}).endpoint;
      if(!ep){location.href=`mailto:${MAIL}?subject=${encodeURIComponent(`[${kind}] ${d.title}`)}&body=${encodeURIComponent(`${d.body}\n\n${d.name?d.name+' · ':''}${d.email}`)}`;msg('메일 앱이 열렸어요. 보내기를 누르면 접수돼요.',1);return}
      const btn=f.querySelector('[type=submit]');btn.disabled=true;btn.textContent='보내는 중…';
      try{const r=await fetch(ep,{method:'POST',body:new URLSearchParams(d)});const j=await r.json();if(!j.ok)throw new Error(j.error||'fail');
        f.reset();count.textContent='0 / 3000';msg(`문의가 접수됐어요${j.no?` (접수 번호 ${j.no})`:''}. 확인 메일을 보내 드렸고, 2~3일 안에 답장드릴게요.`,1)}
      catch(er){msg(er.message==='wait'?'방금 문의를 보내셨어요. 1분 뒤에 다시 보내 주세요.':`보내지 못했어요. 잠시 후 다시 시도하거나 ${MAIL}로 직접 메일 주세요.`,0)}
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
      const ep=(C.contact||{}).endpoint;
      if(!ep){window.open(VOC_FORM,'_blank','noopener');vmsg('의견 양식이 새 창으로 열렸어요.',1);return}
      const btn=v.querySelector('[type=submit]');btn.disabled=true;btn.textContent='보내는 중…';
      try{const r=await fetch(ep,{method:'POST',body:new URLSearchParams({form:'voc',topic:topic||'기타',body:vb.value,website:v.website.value})});const j=await r.json();if(!j.ok)throw new Error(j.error||'fail');
        v.reset();topic='';tpaint();vc.textContent='0 / 2000';vmsg('소중한 의견 고마워요. 운영진이 모두 읽고 다음 활동에 반영할게요.',1)}
      catch(er){vmsg('보내지 못했어요. 잠시 후 다시 시도해 주세요.',0)}
      finally{btn.disabled=false;btn.textContent='의견 보내기'}});
  }
};

/* load, then draw this page */
const get=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const needsEspn=['home','matches','events'].includes(page);
Promise.allSettled([get('data/club.json'),needsEspn?get('data/espn.json'):Promise.reject()]).then(([c,e])=>{
  if(c.status==='fulfilled')C=c.value;
  POSTS=(C.posts||[]).filter(p=>!(C.hiddenPosts||[]).includes(p.id)).sort((a,b)=>b.date.localeCompare(a.date));
  if(e.status==='fulfilled'){D=e.value;
    drawNext($('#next'));drawStand($('#stand'));
    if($('#up5'))$('#up5').innerHTML=upcoming().slice(1,6).map(fixtureRow).join('')||'<p class="empty">발표된 일정이 없어요.</p>';
    if($('#recent'))$('#recent').innerHTML=played().slice(-5).reverse().map(resultRow).join('');
    if($('#later'))$('#later').innerHTML=upcoming().slice(6,11).map(fixtureRow).join('')||'<p class="empty">더 발표된 일정이 없어요.</p>';
  }else if(needsEspn)for(const id of['#next','#stand','#up5'])if($(id))$(id).innerHTML='<p class="empty">경기 데이터를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>';
  portal();
  try{draw[page]&&draw[page]()}catch(er){console.error(er)}
});
}
