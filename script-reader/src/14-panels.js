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
const toc=()=>{const q=$('q').value.trim().toLowerCase();$('sum').hidden=!!q;
 if(!q){$('sum').innerHTML=`<small>전체 ${num(len(items))} · 공백 제외 ${num(len(items,true))} · ${items.length.toLocaleString('ko-KR')}줄</small>`;$('tocL').innerHTML=eps.map((E,k)=>{let nn=0,nc=0;for(let i=E.s;i<E.e;i++){nn+=at(i).length;if(dif?.chg.has(i))nc++;nc+=dif?.del.get(i)?.length||0}const ok=bk.done?.includes(items[E.s].row);return`<button class="li${k===ce?' cur':ok?' ok':''}" data-j="${E.s}"><b>${E.x&&E.h?`<i>${esc(E.l)}</i>${E.hh||esc(E.h)}`:esc(E.l)+(E.t?'. '+esc(E.t):'')}</b><small>${nn?`<strong>의견 ${nn}</strong> · `:''}${num(len(items.slice(E.s,E.e)))} · ${E.e-E.s}줄${nc?` · 변경 ${nc}`:''}${k===ce?' · 읽는 중':ok?' · 읽음':''}</small></button>`}).join('');return}
 const L=items.map((x,i)=>[x,i]).filter(([x])=>(x.n+' '+x.t+' '+x.d+' '+x.s).toLowerCase().includes(q));
 $('tocL').innerHTML=L.slice(0,200).map(([x,i])=>`<button class="li" data-j="${i}"><small>${esc(lab(epOf(i)))} · ${x.row}행 ${esc(x.n)}</small><br>${esc((x.t||x.d||x.s).slice(0,80))}</button>`).join('')+(L.length>200?`<p><small>${L.length}개 중 200개만 표시합니다</small></p>`:'')||'<p style="padding:20px 0">검색 결과가 없습니다</p>'};
$('bToc').onclick=()=>{$('q').value='';toc();$('toc').showModal();$('tocL').querySelector('.cur')?.scrollIntoView({block:'center'})};$('q').oninput=toc;$('tocL').onclick=e=>{const b=e.target.closest('[data-j]');if(b){const s=!!$('q').value.trim();if(!wide.matches){$('toc').close();walk=null;return hop(+b.dataset.j,s)}unsel();walk=null;cur='';drawNotes();const i=+b.dataset.j;hop(i,s);toc();if(s)$('text').querySelector(`[data-i="${i}"]`)?.classList.add('at')}};
// ---- 얼굴
// 얼굴은 앱 전체에서 하나만 둔다. 열어 본 모든 대본의 인물과, 이미지를 넣어 둔 이름을 모은다
const faceList=()=>{const c=new Map,add=(n,k,b)=>{n=fk(n);const o=c.get(n)||[0,0];o[0]+=k;o[1]+=b;c.set(n,o)};for(const b of mem.books.values())for(const[n,k]of Object.entries(b.who||Object.fromEntries((b.cast||[]).map(n=>[n,0]))))add(n,k,1);for(const k of mem.faces.keys())if(!c.has(k)&&!c.has(base(k)))add(k,0,0);return[...c].sort((a,b)=>b[1][0]-a[1][0])};
const drawFaces=()=>$('faceL').innerHTML=faceList().map(([n,c])=>{const own=mem.faces.has(n),k=kit(n);return`<div class="pp">${av(n)}<span>${esc(n)}<br><small>${own?'직접 넣은 이미지':k?'기본 이미지':'이미지 없음'}${c[0]?` · 대사 ${c[0].toLocaleString('ko-KR')}개`:''}</small></span>${own?`<button data-r="${esc(n)}">빼기</button>`:''}${own||!k?`<button data-f="${esc(n)}">${own?'바꾸기':'이미지 추가'}</button>`:''}</div>`}).join('')||'<p class="none">대본을 열면 등장인물이 여기에 나옵니다</p>';
const faces=()=>{drawFaces();$('face').showModal();$('face').scrollTop=0};
const shrink=async f=>{const u=URL.createObjectURL(f),im=new Image;try{im.src=u;await im.decode();const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,256,256);g.drawImage(im,(im.width-s)/2,0,s,s,0,0,256,256);return await(await new Promise(r=>c.toBlob(r,'image/jpeg',.88))).arrayBuffer()}finally{URL.revokeObjectURL(u)}};
const setFace=async(k,f)=>{const b=await shrink(f);if(urls.has(k)){URL.revokeObjectURL(urls.get(k));urls.delete(k)}if(!await put('faces',k,b))say('저장하지 못했습니다. 앱을 닫으면 사라집니다.')};
const redraw=()=>{drawFaces();bk?again():drawHome()};
$('faceL').onclick=async e=>{const r=e.target.closest('[data-r]'),f=e.target.closest('[data-f]');if(r){await rm('faces',r.dataset.r);urls.delete(r.dataset.r);redraw()}else if(f){faceKey=f.dataset.f;$('pic').click()}};
$('pic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)try{await setFace(faceKey,f);redraw()}catch{say('열 수 없는 이미지입니다')}};
$('bulk').onclick=()=>$('pics').click();
$('pics').onchange=async e=>{const L=[...e.target.files];e.target.value='';let ok=0;const no=[];for(const f of L){const k=f.name.normalize('NFC').replace(/\.\w+$/,'').trim();try{await setFace(fk(k),f);ok++}catch{no.push(k)}}redraw();say(`${ok}장을 추가했습니다`+(no.length?`. 추가하지 못한 파일: ${no.slice(0,4).join(', ')}${no.length>4?' 외':''}`:''))};
// ---- 설정
// 배율이 낮은 모니터에서는 가는 명조 획이 뭉개져서, 고르지 않았으면 고딕으로 보인다
const host=document.documentElement.dataset.theme,fontNow=()=>opt.font||(devicePixelRatio<1.7?'g':'s');
const apply=()=>{const r=document.documentElement,s=r.style,t=opt.theme||host;t?r.dataset.theme=t:delete r.dataset.theme;s.setProperty('--fs',opt.fs+'px');s.setProperty('--lh',opt.lh);s.setProperty('--read',fontNow()==='g'?'var(--ui)':'var(--serif)');$('text').classList.toggle('noface',!opt.face);$('read').classList.toggle('fold',!!opt.fold);wide.matches?$('bNote').setAttribute('aria-pressed',!opt.fold):$('bNote').removeAttribute('aria-pressed');$('text').classList.toggle('nodir',!opt.dir);$('fsV').textContent=opt.fs;$('lhV').textContent=opt.lh.toFixed(2);$('showF').checked=opt.face;$('showD').checked=opt.dir;
 for(const g of $('view').querySelectorAll('[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',b.dataset.v===(g.dataset.k==='font'?fontNow():opt[g.dataset.k]));try{localStorage.setItem('sr-opt',JSON.stringify(opt))}catch{}};
const ch=(k,v)=>{const p=bk?.pos||0;opt[k]=v;apply();if(!$('read').hidden){if(k==='see')repaint();jump(p)}};
$('view').addEventListener('click',e=>{const b=e.target.closest('[data-k] button');if(b)ch(b.parentNode.dataset.k,b.dataset.v)});
const openView=()=>{for(const d of['set','team'])if($(d).open)$(d).close();$('view').showModal();$('view').scrollTop=0};$('bView').onclick=$('sView').onclick=$('tView').onclick=openView;
$('fsm').onclick=()=>ch('fs',Math.max(14,opt.fs-1));$('fsp').onclick=()=>ch('fs',Math.min(30,opt.fs+1));$('lhm').onclick=()=>ch('lh',Math.max(1.4,+(opt.lh-.15).toFixed(2)));$('lhp').onclick=()=>ch('lh',Math.min(2.6,+(opt.lh+.15).toFixed(2)));
$('showF').onchange=e=>ch('face',e.target.checked);$('showD').onchange=e=>ch('dir',e.target.checked);
$('bSet').onclick=()=>{$('setF').hidden=!bk||nice(bk.name)===bk.name;$('setF').textContent=bk?.name||'';$('remap').querySelector('small').textContent=bk?.man?'직접 설정':'자동';if(!$('read').hidden)unsel();$('set').showModal();$('set').scrollTop=0};$('remap').onclick=()=>{$('set').close();setup()};
// 창을 열 때 닫기 단추에 초점 테두리가 생기지 않게 창 자체가 초점을 받는다
document.querySelectorAll('dialog').forEach(d=>{d.autofocus=true;d.tabIndex=-1});
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientY<r.top||wide.matches&&(e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))||e.target.closest('[data-x]'))d.close()});
const depth=()=>(!$('home').hidden?0:$('read').hidden?1:2)+document.querySelectorAll('dialog[open]').length+ +!$('row').hidden;
// owed: 내가 부른 뒤로 가기가 아직 오지 않았다. 늦게 와도 사용자가 누른 것으로 보지 않는다
let hd=0,going=false,owed=[],hq;try{history.scrollRestoration='manual';history.replaceState({d:0},'')}catch{}
const sync=()=>{if(going)return;const d=depth();try{if(d<hd){going=true;const n=d-hd;hd=d;history.go(n);setTimeout(()=>{if(going){going=false;owed.push(Date.now()+3000);sync()}},400)}else while(hd<d){history.pushState({d:hd+1},'');hd++}}catch{hd=d;going=false}};
addEventListener('popstate',e=>{const w=e.state?.d||0,mine=going||(owed=owed.filter(t=>t>Date.now())).length>0;if(owed.length)owed.shift();else going=false;hd=w;if(!mine)while(depth()>w){const g=[...document.querySelectorAll('dialog[open]')].at(-1);if(g)g.close();else if(!$('row').hidden)unsel();else if(!$('read').hidden)toBook();else{save();home()}}sync()});
const layers=new MutationObserver(()=>{clearTimeout(hq);hq=setTimeout(sync,0)});[...document.querySelectorAll('dialog,main'),$('row')].forEach(e=>layers.observe(e,{attributes:true,attributeFilter:['open','hidden']}));
