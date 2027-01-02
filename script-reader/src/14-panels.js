// ---- 변경 목록
let cfl='';
const changes=()=>{$('showC').checked=opt.chg;$('chgF').hidden=$('showC').parentNode.hidden=!dif;if(!dif){$('chgN').textContent='비교할 이전 버전이 없습니다. 더보기의 새 버전 엑셀 열기로 수정된 파일을 추가하세요.';$('chgL').innerHTML=''}else{
 $('chgN').textContent=`${bk.prev.name} → ${bk.name}`;const E=[];dif.chg.forEach((o,i)=>E.push([i,o?'mod':'add',o]));dif.del.forEach((L,i)=>L.forEach(o=>E.push([i-.5,'del',o])));E.sort((a,b)=>a[0]-b[0]);
 $('chgF').innerHTML=[['','전체',E.length],['mod','바뀜',dif.nm],['add','추가',dif.na],['del','삭제',dif.nd]].map(([v,l,n])=>`<button data-v="${v}" aria-pressed="${cfl===v}">${l} ${n}</button>`).join('');const F=E.filter(x=>!cfl||x[1]===cfl);
 $('chgL').innerHTML=F.slice(0,300).map(([i,k,o])=>{const j=Math.min(items.length-1,Math.ceil(i)),x=k==='del'?o:items[j];return`<button class="li" data-j="${j}"><small>${esc(lab(epOf(j)))} · ${k==='del'?'이전 ':''}${x.row}행 ${esc(x.n)}</small><br>${k==='del'?`<del>${esc(x.t||x.d||x.s)}</del>`:k==='mod'&&o.t!==x.t?mid(o.t,x.t)[1]:esc(x.t||x.d||x.s)}<div class="df"><b>${{mod:'바뀜',add:'추가',del:'삭제'}[k]}</b> ${k==='mod'?was(o,x):''}</div></button>`}).join('')+(F.length>300?`<p><small>${F.length}개 중 300개만 표시합니다</small></p>`:'')||'<p style="padding:20px 0">바뀐 내용이 없습니다</p>'}
 if(!$('chg').open){$('chg').showModal();$('chg').scrollTop=0}};
$('bChg').onclick=()=>{$('set').close();changes()};$('bUp').onclick=()=>{$('set').close();if(bk.sample)return say('예시 대본에서는 사용할 수 없습니다');save();pickFile(bk.id)};
$('chgF').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v!==undefined){cfl=v;changes()}};$('chgL').onclick=e=>{const b=e.target.closest('[data-j]');if(b){const L=[...$('chgL').querySelectorAll('[data-j]')];$('chg').close();startWalk('chg',L.map(x=>({i:+x.dataset.j})),L.indexOf(b))}};
$('showC').onchange=e=>{opt.chg=e.target.checked;apply();again()};
// ---- 목차와 검색
const sideToc=()=>{if(!$('q').value.trim()){toc();const c=$('tocL').querySelector('.cur'),b=$('tocB');if(c){const a=c.getBoundingClientRect(),d=b.getBoundingClientRect();if(a.top<d.top||a.bottom>d.bottom)b.scrollTop+=a.top-d.top-d.height/2}}};
const tocSet=()=>{$('split').value=bk.split||'auto';$('split').options[1].disabled=!items.some(mark);$('split').options[2].disabled=!items.some(x=>x.s)};
const toc=()=>{const q=$('q').value.trim().toLowerCase();$('splitF').hidden=$('sum').hidden=!!q;
 if(!q){$('sum').innerHTML=`<b>전체 ${num(len(items))}</b><small>공백 제외 ${num(len(items,true))} · ${items.length.toLocaleString('ko-KR')}줄</small>`;tocSet();$('tocL').innerHTML=eps.map((E,k)=>{let nn=0,nc=0;for(let i=E.s;i<E.e;i++){nn+=at(i).length;if(dif?.chg.has(i))nc++;nc+=dif?.del.get(i)?.length||0}const ok=bk.done?.includes(items[E.s].row);return`<button class="li${k===ce?' cur':ok?' ok':''}" data-j="${E.s}"><b>${esc(E.l)}${E.t?'. '+esc(E.t):''}</b><small>${num(len(items.slice(E.s,E.e)))} · ${E.e-E.s}줄${nn?` · 의견 ${nn}`:''}${nc?` · 변경 ${nc}`:''}${k===ce?' · 읽는 중':ok?' · 읽음':''}</small></button>`}).join('');return}
 const L=items.map((x,i)=>[x,i]).filter(([x])=>(x.n+' '+x.t+' '+x.d+' '+x.s).toLowerCase().includes(q));
 $('tocL').innerHTML=L.slice(0,200).map(([x,i])=>`<button class="li" data-j="${i}"><small>${esc(lab(epOf(i)))} · ${x.row}행 ${esc(x.n)}</small><br>${esc((x.t||x.d||x.s).slice(0,80))}</button>`).join('')+(L.length>200?`<p><small>${L.length}개 중 200개만 표시합니다</small></p>`:'')||'<p style="padding:20px 0">검색 결과가 없습니다</p>'};
$('split').onchange=e=>{bk.split=e.target.value;resplit();toc()};
$('bToc').onclick=()=>{$('q').value='';toc();$('toc').showModal();$('tocL').querySelector('.cur')?.scrollIntoView({block:'center'})};$('q').oninput=toc;$('tocL').onclick=e=>{const b=e.target.closest('[data-j]');if(b){const s=!!$('q').value.trim();if(!wide.matches){$('toc').close();walk=null;return hop(+b.dataset.j,s)}unsel();walk=null;cur='';drawNotes();const i=+b.dataset.j;hop(i,s);toc();if(s)$('text').querySelector(`[data-i="${i}"]`)?.classList.add('at')}};
// ---- 얼굴
const faceList=()=>{const c={};items.forEach(x=>{if(x.n&&x.t){const k=fk(x.n);const o=c[k]||=[0,0,0];inner(x.n)?o[2]++:o[0]++;o[1]+=len([x])}});return Object.entries(c).sort((a,b)=>b[1][0]+b[1][2]-a[1][0]-a[1][2])};
const drawFaces=()=>$('faceL').innerHTML=faceList().map(([n,c])=>`<div class="pp">${av(n)}<span>${esc(n)}<br><small>대사 ${c[0].toLocaleString('ko-KR')}개${c[2]?` · 속마음 ${c[2].toLocaleString('ko-KR')}개`:''} · ${num(c[1])}</small></span>${mem.faces.has(n)?`<button data-r="${esc(n)}">빼기</button>`:''}<button data-f="${esc(n)}">${mem.faces.has(n)?'바꾸기':'이미지 추가'}</button></div>`).join('')||'<p>등장인물이 없습니다</p>';
const faces=n=>{drawFaces();$('face').showModal();if(n)[...$('faceL').querySelectorAll('[data-f]')].find(b=>b.dataset.f===n)?.parentNode.scrollIntoView({block:'center'})};
$('bFace').onclick=()=>{$('set').close();faces()};
const shrink=async f=>{const u=URL.createObjectURL(f),im=new Image;try{im.src=u;await im.decode();const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,256,256);g.drawImage(im,(im.width-s)/2,0,s,s,0,0,256,256);return await(await new Promise(r=>c.toBlob(r,'image/jpeg',.88))).arrayBuffer()}finally{URL.revokeObjectURL(u)}};
const setFace=async(k,f)=>{const b=await shrink(f);if(urls.has(k)){URL.revokeObjectURL(urls.get(k));urls.delete(k)}if(!await put('faces',k,b))say('저장하지 못했습니다. 앱을 닫으면 사라집니다.')};
const redraw=()=>{drawFaces();again()};
$('faceL').onclick=async e=>{const r=e.target.closest('[data-r]'),f=e.target.closest('[data-f]');if(r){await rm('faces',r.dataset.r);urls.delete(r.dataset.r);redraw()}else if(f){faceKey=f.dataset.f;$('pic').click()}};
$('pic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)try{await setFace(faceKey,f);redraw()}catch{say('열 수 없는 이미지입니다')}};
$('bulk').onclick=()=>$('pics').click();
$('pics').onchange=async e=>{const L=[...e.target.files];e.target.value='';const N=faceList().map(x=>x[0]);let ok=0;const no=[];for(const f of L){const k=f.name.normalize('NFC').replace(/\.\w+$/,'').trim();if(N.some(n=>k===n||k.startsWith(n+'_')))try{await setFace(k,f);ok++}catch{no.push(k)}else no.push(k)}redraw();say(`${ok}장을 추가했습니다`+(no.length?`. 추가하지 못한 파일: ${no.slice(0,4).join(', ')}${no.length>4?' 외':''}`:''))};
// ---- 설정
const apply=()=>{const s=document.documentElement.style;s.setProperty('--fs',opt.fs+'px');s.setProperty('--lh',opt.lh);opt.goth?s.setProperty('--read','var(--ui)'):s.removeProperty('--read');$('text').classList.toggle('noface',!opt.face);$('text').classList.toggle('nodir',!opt.dir);$('fsV').textContent=opt.fs;$('lhV').textContent=opt.lh.toFixed(2);$('goth').checked=opt.goth;$('showF').checked=opt.face;$('showD').checked=opt.dir;try{localStorage.setItem('sr-opt',JSON.stringify(opt))}catch{}};
const ch=(k,v)=>{const p=bk?.pos||0;opt[k]=v;apply();if(!$('read').hidden)jump(p)};
$('fsm').onclick=()=>ch('fs',Math.max(14,opt.fs-1));$('fsp').onclick=()=>ch('fs',Math.min(30,opt.fs+1));$('lhm').onclick=()=>ch('lh',Math.max(1.4,+(opt.lh-.15).toFixed(2)));$('lhp').onclick=()=>ch('lh',Math.min(2.6,+(opt.lh+.15).toFixed(2)));
$('goth').onchange=e=>ch('goth',e.target.checked);$('showF').onchange=e=>ch('face',e.target.checked);$('showD').onchange=e=>ch('dir',e.target.checked);
$('bSet').onclick=()=>{if(!$('read').hidden)unsel();$('set').showModal();$('set').scrollTop=0};$('remap').onclick=()=>{$('set').close();setup()};
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top||e.target.closest('[data-x]'))d.close()});
const depth=()=>(!$('home').hidden?0:$('read').hidden?1:2)+document.querySelectorAll('dialog[open]').length+ +!$('row').hidden;
let hd=0,going=false,hq;try{history.scrollRestoration='manual';history.replaceState({d:0},'')}catch{}
const sync=()=>{if(going)return;const d=depth();try{if(d<hd){going=true;const n=d-hd;hd=d;history.go(n);setTimeout(()=>{if(going){going=false;sync()}},400)}else while(hd<d){history.pushState({d:hd+1},'');hd++}}catch{hd=d;going=false}};
addEventListener('popstate',e=>{const w=e.state?.d||0,mine=going;going=false;hd=w;if(!mine)while(depth()>w){const g=[...document.querySelectorAll('dialog[open]')].at(-1);if(g)g.close();else if(!$('row').hidden)unsel();else if(!$('read').hidden)toBook();else{save();home()}}sync()});
const layers=new MutationObserver(()=>{clearTimeout(hq);hq=setTimeout(sync,0)});[...document.querySelectorAll('dialog,main'),$('row')].forEach(e=>layers.observe(e,{attributes:true,attributeFilter:['open','hidden']}));
