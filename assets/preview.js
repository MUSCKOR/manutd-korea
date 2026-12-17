/* 관리 > 경기 이미지: an Instagram preview (1080 x 1350) for a coming match, drawn in the browser.
   Reads the same files as musc.kr/match (data/espn.json, data/h2h.json), so nothing is typed twice.
   A matching 단체관람 event (same opponent, within 2 days) adds its place on the bottom line. */
(()=>{
const ME='360',W=1080,H=1350;
const TH={pl:['#4a1568','#e3b8ff','PREMIER LEAGUE'],fa:['#8e1119','#ffc9c2','THE FA CUP'],lc:['#00563d','#9df0c9','CARABAO CUP'],ucl:['#10247c','#bccaff','CHAMPIONS LEAGUE'],uel:['#8a3d00','#ffd0a3','EUROPA LEAGUE'],uecl:['#0f5f33','#aef0c4','CONFERENCE LEAGUE'],etc:['#3a3a3f','#d1d1d6','MATCH']};
const CK={'프리미어리그':'pl','FA컵':'fa','카라바오컵':'lc','챔피언스리그':'ucl','유로파리그':'uel','컨퍼런스리그':'uecl'};
const RC={W:'#22a35a',D:'#8e8e93',L:'#e5483b'},RK={W:'승',D:'무',L:'패'};
const KR='Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif',EN='"Barlow Condensed",Pretendard,sans-serif';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parts=(iso,tz)=>{const o={};for(const p of new Intl.DateTimeFormat('ko-KR',{timeZone:tz,month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)))o[p.type]=p.value;return o};
const res=r=>r[4]>r[5]?'W':r[4]<r[5]?'L':'D';
const load=()=>Promise.all([fetch('/data/espn.json',{cache:'no-cache'}).then(r=>r.json()),fetch('/data/h2h.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)]);
const pic=src=>new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
const crest=id=>pic(`https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${encodeURIComponent(id)}.png&h=400&w=400`);
let D=null,HH=null,EV=[],cur=null,blob=null,busy=0;

/* what the picture says about this match */
function facts(m){
  const cls=CK[m.comp]||'etc',T=(HH&&HH.teams&&HH.teams[m.oppId])||{m:[]},all=T.m,k=parts(m.date,'Asia/Seoul');
  const t={W:0,D:0,L:0};for(const r of all)t[res(r)]++;
  const pair=(a,b)=>m.home?`${a} : ${b}`:`${b} : ${a}`;   /* left = home team, like the crests */
  let third=null;
  if(cls==='pl'){const rows=(D.standings&&D.standings.rows)||[],a=rows.find(r=>r.id===ME),b=rows.find(r=>r.id===m.oppId);if(a&&b)third=['지금 순위',pair(`${a.rank}위`,`${b.rank}위`)]}
  else if(['ucl','uel','uecl'].includes(cls)){
    const tb=HH&&HH.euro&&HH.euro[m.comp],a=tb&&tb.rows.find(r=>r.id===ME),b=tb&&tb.rows.find(r=>r.id===m.oppId);
    if(/페이즈|조별/.test(m.round||'')&&a&&b)third=['리그 페이즈 순위',pair(`${a.rank}위`,`${b.rank}위`)];
    else{const f=D.matches.find(x=>x.done&&x.comp===m.comp&&x.round===m.round&&x.oppId===m.oppId);if(f)third=['1차전',`${f.gf}–${f.ga} ${RK[f.res]}`]}}
  if(!third){const ti=HH&&HH.titles&&HH.titles[m.comp];if(ti&&ti[ME]!=null&&ti[m.oppId]!=null)third=[`${m.comp} 우승`,pair(`${ti[ME]}회`,`${ti[m.oppId]}회`)]}
  if(!third){const u=parts(m.date,'Europe/London');third=['현지 시간',`${u.hour}:${u.minute}`]}
  const ev=EV.find(e=>e.kind==='event'&&e.visible!==false&&e.data&&e.data.opponent===m.oppKo&&e.data.date&&Math.abs(new Date(e.data.date+'T12:00:00+09:00')-new Date(m.date))<2*864e5);
  return {cls,k,all,t,last:all.slice(-5),third,ev:ev&&ev.data,since:(HH&&HH.since)||'2001/02'};
}

function fit(x,s,max,size,weight,fam){let n=size;do{x.font=`${weight} ${n}px ${fam}`;n-=2}while(x.measureText(s).width>max&&n>14);return x.font}
function rr(x,X,Y,w,h,r){x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,r):x.rect(X,Y,w,h)}

async function draw(m){
  const f=facts(m),[c,a,en]=TH[f.cls],k=f.k;
  const side=m.neutral?'중립 경기장':m.home?'홈':'원정',vs=m.home?[[ME,'MUN','맨유'],[m.oppId,m.oppAbbr,m.oppKo]]:[[m.oppId,m.oppAbbr,m.oppKo],[ME,'MUN','맨유']];
  const date=`${k.month}월 ${k.day}일 (${k.weekday})`,time=`${k.hour}:${k.minute}`;
  const head=`${m.comp}${m.round?` ${m.round}`:''}`,meet=f.all.length?`${f.all.length}전 ${f.t.W}승 ${f.t.D}무 ${f.t.L}패`:'첫 맞대결';
  const foot=f.ev?`단체관람 · ${f.ev.place||f.ev.title||''}`:'상대 전적 더 보기 · musc.kr';
  const text=['대한민국 맨체스터 유나이티드 공식 서포터즈',head,vs[0][2],vs[1][2],date,m.venue||'',side,'한국 시간 맞대결 최근 경기 승무패 이후 처음',meet,f.third[0],f.third[1],foot,'@manutd.kor',f.since].join(' ');
  /* fonts first: the picture is drawn once, so they must be ready */
  await Promise.all([`800 40px Pretendard`,`700 40px Pretendard`,`500 40px Pretendard`].map(s=>document.fonts.load(s,text)).concat(document.fonts.load(`800 40px "Barlow Condensed"`,'MATCH PREVIEW VS 0123456789:'+en+vs[0][1]+vs[1][1]),document.fonts.load(`700 40px "Barlow Condensed"`,en))).catch(()=>{});
  const [c0,c1,logo]=await Promise.all([crest(vs[0][0]),crest(vs[1][0]),pic('/assets/logo-red.webp')]);
  const cv=$('#pvCanvas'),x=cv.getContext('2d');cv.width=W;cv.height=H;
  /* background: competition colour into black */
  let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,c);g.addColorStop(.62,'#0d0d12');g.addColorStop(1,'#07070a');x.fillStyle=g;x.fillRect(0,0,W,H);
  g=x.createRadialGradient(W/2,470,40,W/2,470,620);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.save();x.globalAlpha=.07;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';fit(x,en,W*1.25,300,800,EN);x.fillText(en,W/2,470);x.restore();
  x.textBaseline='alphabetic';
  /* top line */
  if(logo)x.drawImage(logo,64,58,64,64);
  x.fillStyle='#fff';x.textAlign='left';x.font=`700 27px ${KR}`;x.fillText('대한민국 맨체스터 유나이티드',144,86);x.globalAlpha=.7;x.font=`500 23px ${KR}`;x.fillText('공식 서포터즈',144,118);x.globalAlpha=1;
  x.textAlign='right';x.fillStyle=a;x.font=`800 32px ${EN}`;x.fillText('MATCH PREVIEW',W-64,100);
  /* competition */
  x.textAlign='center';x.fillStyle=a;x.font=`700 34px ${EN}`;x.letterSpacing&&(x.letterSpacing='4px');x.fillText(en,W/2,214);x.letterSpacing&&(x.letterSpacing='0px');
  x.fillStyle='#fff';fit(x,head,W-160,56,800,KR);x.fillText(head,W/2,282);
  /* crests */
  const cx=[290,790];
  [[c0,vs[0]],[c1,vs[1]]].forEach(([im,s],i)=>{
    x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.arc(cx[i],470,150,0,7);x.fill();
    if(im)x.drawImage(im,cx[i]-115,355,230,230);
    x.fillStyle='#fff';x.font=`800 104px ${EN}`;x.fillText(s[1]||'',cx[i],722);
    x.globalAlpha=.78;fit(x,s[2],420,34,600,KR);x.fillText(s[2],cx[i],776);x.globalAlpha=1});
  x.globalAlpha=.55;x.fillStyle='#fff';x.font=`800 64px ${EN}`;x.fillText('VS',W/2,494);x.globalAlpha=1;
  /* when and where: Korean time */
  x.font=`700 46px ${KR}`;const dw=x.measureText(date+'  ').width;x.font=`800 76px ${EN}`;const tw=x.measureText(time).width,sx=(W-dw-tw)/2;
  x.textAlign='left';x.font=`700 46px ${KR}`;x.fillStyle='#fff';x.fillText(date,sx,888);x.font=`800 76px ${EN}`;x.fillStyle=a;x.fillText(time,sx+dw,890);
  x.textAlign='center';x.fillStyle='rgba(255,255,255,.68)';fit(x,[m.venue,side,'한국 시간'].filter(Boolean).join(' · '),W-160,28,500,KR);x.fillText([m.venue,side,'한국 시간'].filter(Boolean).join(' · '),W/2,942);
  /* three boxes */
  const bx=64,by=990,bw=(W-128-32)/3,bh=196;
  const box=(i,label)=>{const X=bx+i*(bw+16);x.fillStyle='rgba(255,255,255,.08)';rr(x,X,by,bw,bh,22);x.fill();x.fillStyle='rgba(255,255,255,.62)';x.textAlign='center';fit(x,label,bw-32,24,600,KR);x.fillText(label,X+bw/2,by+46);return X+bw/2};
  let X=box(0,`맞대결 · ${f.since}~`);x.fillStyle='#fff';
  if(f.all.length){x.font=`800 64px ${EN}`;x.fillText(`${f.all.length}전`,X,by+122);x.font=`700 26px ${KR}`;x.fillStyle='rgba(255,255,255,.85)';fit(x,`${f.t.W}승 ${f.t.D}무 ${f.t.L}패`,bw-30,26,700,KR);x.fillText(`${f.t.W}승 ${f.t.D}무 ${f.t.L}패`,X,by+166)}
  else{fit(x,'첫 맞대결',bw-30,40,800,KR);x.fillText('첫 맞대결',X,by+122);x.font=`500 22px ${KR}`;x.fillStyle='rgba(255,255,255,.7)';x.fillText(`${f.since} 이후 처음`,X,by+162)}
  X=box(1,f.last.length?`최근 맞대결 ${f.last.length}경기`:'맨유 최근 5경기');
  const row=f.last.length?f.last.map(r=>[res(r),`${r[4]}–${r[5]}`]):((HH&&HH.form&&HH.form[ME])||[]).slice(-5).map(r=>[r[1],`${r[2]}–${r[3]}`]);
  const n=row.length,gap=Math.min(62,(bw-24)/Math.max(n,1));row.forEach(([r,s],i)=>{const px=X+(i-(n-1)/2)*gap;x.fillStyle=RC[r];x.beginPath();x.arc(px,by+104,24,0,7);x.fill();x.fillStyle='#fff';x.font=`800 24px ${KR}`;x.fillText(RK[r],px,by+113);x.font=`700 21px ${EN}`;x.fillStyle='rgba(255,255,255,.8)';x.fillText(s,px,by+162)});
  X=box(2,f.third[0]);x.fillStyle='#fff';fit(x,f.third[1],bw-30,58,800,EN.replace('"Barlow Condensed",',f.third[1].match(/[가-힣]/)?'':'"Barlow Condensed",'));x.fillText(f.third[1],X,by+136);
  if(f.third[1].includes(' : ')){x.font=`500 20px ${KR}`;x.fillStyle='rgba(255,255,255,.55)';x.fillText(`${vs[0][2]}  ·  ${vs[1][2]}`.length>18?'왼쪽이 홈 팀':`${vs[0][2]}  ·  ${vs[1][2]}`,X,by+174)}
  /* bottom line */
  x.textAlign='left';x.font=`700 28px ${KR}`;x.fillStyle=f.ev?'#fff':'rgba(255,255,255,.8)';
  if(f.ev){x.fillStyle='#da291c';const w=Math.min(x.measureText(foot).width+48,W-128-260);rr(x,64,1232,w,62,31);x.fill();x.fillStyle='#fff';fit(x,foot,w-48,28,700,KR);x.fillText(foot,88,1274)}else x.fillText(foot,64,1274);
  x.textAlign='right';x.fillStyle='rgba(255,255,255,.62)';x.font=`600 26px ${KR}`;x.fillText('@manutd.kor',W-64,1274);
  return new Promise(ok=>cv.toBlob(ok,'image/png'));
}

const name=m=>{const k=parts(m.date,'Asia/Seoul');return `musc-preview-${String(k.month).padStart(2,'0')}${String(k.day).padStart(2,'0')}-${(m.oppAbbr||'match').toLowerCase()}.png`};
function list(){
  const up=D.matches.filter(m=>!m.done&&new Date(m.date).getTime()>Date.now()-2*36e5).slice(0,8);
  $('#pvList').innerHTML=up.map(m=>{const k=parts(m.date,'Asia/Seoul');return `<button type="button" data-id="${esc(m.id)}" aria-pressed="${cur&&cur.id===m.id}"><b>${esc(k.month)}.${esc(k.day)} (${esc(k.weekday)}) ${esc(k.hour)}:${esc(k.minute)}</b><span>${esc(m.home?'홈':'원정')} · ${esc(m.oppKo)}</span><small>${esc(m.comp)}${m.round?` ${esc(m.round)}`:''}</small></button>`}).join('')||'<p class="empty">다가오는 경기가 아직 없어요.</p>';
  return up;
}
async function pick(m){
  cur=m;blob=null;list();$('#pvSave').disabled=$('#pvShare').disabled=true;$('#pvNote').textContent='그리는 중…';
  const my=++busy,b=await draw(m).catch(e=>{console.error(e);return null});if(my!==busy)return;
  blob=b;$('#pvSave').disabled=!b;$('#pvShare').disabled=!b;
  $('#pvNote').textContent=b?'이미지가 준비됐어요. 순위와 전적은 사이트와 같은 자료라 저장할 때마다 최신이에요.':'그리지 못했어요. 새로 고침 후 다시 눌러 주세요.';
}
$('#pvList').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)pick(D.matches.find(m=>m.id===b.dataset.id))});
$('#pvSave').addEventListener('click',()=>{if(!blob||!cur)return;const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name(cur);document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4e3)});
$('#pvShare').addEventListener('click',async()=>{if(!blob||!cur)return;const f=new File([blob],name(cur),{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else $('#pvSave').click()});
const canShare=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]}))}catch(e){return false}};

/* admin.js calls this when the tab opens: items = site_items rows (for 단체관람) */
window.matchPreview=async items=>{
  EV=items||[];$('#pvShare').hidden=!canShare();
  try{if(!D){[D,HH]=await load()}}catch(e){$('#pvList').innerHTML='<p class="empty">경기 자료를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>';return}
  const up=list();if(up.length)pick(cur&&up.find(m=>m.id===cur.id)||up[0]);
};
})();
