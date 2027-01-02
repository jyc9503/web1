// ---- 읽기 화면
// 공식 팬 키트 캐릭터 -> img/face, cover, eye 의 파일 번호 (build_fankit.py 가 만든다)
const KIT={"에테아":386,"하루":201,"휴고":200,"트리사":199,"칼리페":198,"카일론":197,"카시우스":196,"오웬":195,"오를레아":194,"아미르":193,"셀레나":192,"베릴":191,"베로니카":190,"미카":189,"메이린":188,"마리벨":187,"마그나":186,"린":185,"루크":184,"루카스":183,"레이":182,"레노아":181,"니아":180,"달리아":344,"블레이즈벨":336,"로스바이세":218,"아니카":217,"올가":216,"아라벨라":215,"힐데":214,"페이":213,"테네브리아":212,"아델하이트":211,"하이데마리":210,"디아나":209,"리타":208,"티페라":207,"나인":206,"나르쟈":205,"세레니엘":204,"치즈루":203,"유키":202};
// '과거 ○○', '어린 ○○' 은 그 인물의 얼굴을 쓴다
const base=n=>n.replace(/^(과거|어린|젊은|중간|미래|다친|또 다른|다른|가짜)(의)?\s+(?=\S)/,''),kit=n=>Object.hasOwn(KIT,n)?KIT[n]:base(n)!==n&&Object.hasOwn(KIT,base(n))?KIT[base(n)]:Object.hasOwn(KIT,n.split(/[\s(（]/)[0])?KIT[n.split(/[\s(（]/)[0]]:0;
// 배경이 있는 공식 일러스트가 있는 캐릭터: 얼굴의 가로 위치(%)
const ART={"181":40,"182":33,"183":40,"184":34,"185":69,"186":44,"188":58,"189":48,"190":25,"191":72,"193":8,"194":25,"195":39,"196":69,"197":52,"198":16,"199":59,"200":63,"201":91,"202":36,"205":36,"207":87,"209":77,"211":42,"213":44,"336":42,"344":33,"386":22};
const kits=b=>b.sample?[344]:[...new Set((b.cast||[]).map(kit).filter(Boolean))],lead=b=>kits(b)[0],key=b=>[...b.name.replace(/[\d._\s-]/g,'')].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7)%3;
// '#일감번호_작성자_-_제목 (1)' 에서는 제목만 보인다. 번호와 작성자는 곁들여 작게, 원래 이름은 더보기에 있다
const parts=n=>{const m=n.match(/^#?(\d{3,})[_\s]+(?:([^-]{1,40}?)[_\s]+)?-[_\s]+(.*\S)/),c=s=>s.replace(/_/g,' ').replace(/ {2,}/g,' ').trim(),t=m&&c(m[3].replace(/\s*\(\d+\)(?=$| \[\d+\]$)/,''));return t?{t,who:c(m[2]||''),no:'#'+m[1]}:{t:c(n),who:'',no:''}},nice=n=>parts(n).t;
const wideArt=k=>k?ART[k]!==undefined?`img/art/${k}.webp`:`img/eye/${k}.webp`:'';
// 그림에서 뽑은 바탕색 (build_tone.py). k0~k2 는 인물을 모를 때 쓰는 대표 그림
const TONE={"181":"325c67","182":"625357","183":"323f79","184":"515a2f","185":"6f4e56","186":"325a79","188":"6f4334","189":"2f5b74","190":"344972","191":"4f5673","193":"3d5b61","194":"67552a","195":"325a7b","196":"64553c","197":"39395b","198":"2c5c6d","199":"3a568f","200":"305b76","201":"66493a","202":"744e2f","205":"44548b","207":"415971","209":"754a59","211":"4e537b","213":"355b69","336":"6f5132","344":"34437f","386":"3f5683","180":"494647","187":"50443f","192":"5b4c4b","203":"692b38","204":"625453","206":"595456","208":"524e4c","210":"5e5554","212":"6a5056","214":"534b4e","215":"6b2c32","216":"594d46","217":"4e463c","218":"4b4444","k0":"5b4f6b","k1":"734d40","k2":"4c3c50"};
// 주인공이 같은 대본끼리 표지가 겹치지 않게, 앞에서 쓴 인물이면 다음으로 많이 나오는 인물로. 이름순으로 정해 정렬을 바꿔도 표지는 그대로다
let ARTS=new Map;const aid=b=>b.path||b.id,pickArts=()=>{const M=new Map,used=new Set;for(const b of mem.books.values())M.set(aid(b),kits(b));for(const f of files||[])if(!M.has(f.path))M.set(f.path,known(f)?.k||[]);ARTS=new Map;for(const id of[...M.keys()].sort()){const K=M.get(id).slice(0,3),k=K.find(x=>!used.has(x))||K[0]||0;used.add(k);ARTS.set(id,k)}};
const artOf=b=>b.sample?344:ARTS.get(aid(b))??lead(b);
// 회색에 가까운 그림에는 진홍을 조금 섞어 앱의 색과 어울리게 한다
const tint=h=>{h||='4a3f48';const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),m=[112,34,58];return'#'+(Math.max(...c)-Math.min(...c)<32?c.map((v,i)=>Math.round(v*.5+m[i]*.5)):c).map(v=>v.toString(16).padStart(2,'0')).join('')};
const toneOf=b=>tint(TONE[artOf(b)||'k'+key(b)]);
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.style.visibility='hidden'},true);
const url=k=>{const b=mem.faces.get(k);if(!b)return'';if(!urls.has(k))urls.set(k,URL.createObjectURL(new Blob([b],{type:'image/jpeg'})));return urls.get(k)};
const hue=n=>[...n].reduce((h,c)=>(h*31+c.charCodeAt())%360,7);
const fk=n=>n.replace(/[{}]/g,'').replace(/^[(（]\s*(.+?)\s*[)）]$/,'$1');
// 괄호 이름은 그 인물의 속마음이나 서술. 얼굴 없이 글로 보여 준다
const inner=n=>/^[(（].+[)）]$/.test(n),place=x=>!x.k&&!x.n&&x.t.length<=30&&!/[.?!…~"”’」』)\n]/.test(x.t);
const av=(n,e)=>{n=fk(n);const k=kit(n),u=(e&&url(n+'_'+e))||url(n)||url(base(n))||(k?`img/face/${k}.webp`:'');return`<span class="av" aria-hidden="true" style="--h:${hue(n)}">${esc([...n][0])}${u?`<img src="${u}" alt="" loading="lazy">`:''}</span>`};
// 그 화의 등장인물(많이 나오는 순)과 얼굴 셋. 얼굴 그림이 있는 사람을 먼저 쓴다
const castOf=E=>{const w={};for(let i=E.s;i<E.e;i++){const x=items[i];if(x.n&&x.t)w[fk(x.n)]=(w[fk(x.n)]||0)+1}return Object.entries(w).filter(x=>!inner(x[0])).sort((a,b)=>(a[0]==='주인공')-(b[0]==='주인공')||b[1]-a[1]).map(x=>x[0])};
const pick3=W=>{const pic=m=>!!(kit(m)||url(m)||url(base(m)));return[...W.slice(0,6).filter(pic),...W.filter(m=>!pic(m)||W.indexOf(m)>5)].slice(0,3)},faces3=W=>pick3(W).map(m=>av(m)).join('');
// 화 나누기: 결과는 eps=[{s,e,t}] (items 인덱스, e 는 포함하지 않음)
let eps=[],ce=0;
// 대본에 적힌 화 표시: '6화', '제6화', '[6화] 제목', '6화. 제목'
// 텍스트 타입이나 글 모양으로 찾은 화 제목(k=ch)이 있으면 그것만 본다. 번호가 없는 장(엔딩 등)은 x=1
let chs=false;const mark=x=>{if(chs){if(x.k!=='ch')return null;const[a,...r]=x.t.split(/\n+/),m=a.match(/^(?:제\s*)?(\d+)\s*화[.:\s-]*(.*)$/),t=r.join(' ').trim();return m?{l:+m[1]+'화',t:[m[2],t].filter(Boolean).join(' ')}:{l:a.slice(0,30),t,x:1}}const m=(x.s||(x.n?'':x.t)).match(/^[\[<(【\s]*(?:제\s*)?(\d+)\s*화[\]>)】]?(?:$|[\s.:\-–~]+([^\n]{1,40})$)/);return m&&{l:+m[1]+'화',t:(m[2]||'').trim()}};
const bare=x=>x&&!x.k&&!x.n&&x.t&&!x.d&&!x.s&&x.t.length<=30&&!x.t.includes('\n');
const lab=k=>{const E=eps[k];return!E?'':E.x&&E.h?E.l+' '+E.h:E.l};
const split=()=>{chs=items.some(x=>x.k==='ch');const sc=items.filter(x=>x.s).length;const mk=items.filter(mark).length;let m=bk.split||'auto';if(m==='col'&&!sc||m==='mark'&&!mk)m='auto';if(m==='auto')m=mk?'mark':sc>1&&items.length/sc>=15?'col':'120';
 const n=+m,st=[0];let last=0;for(let i=1;i<items.length;i++){const x=items[i],len=i-last;let y=m==='mark'?!!mark(x):m==='col'?!!x.s:len>=n*1.5||len>=n*.75&&(!!x.s||!x.n&&!!x.t&&!!items[i-1].n);if(y){st.push(i);last=i}}
 let base='',sub=1;items.forEach(x=>x.hide=false);
 eps=items.length?st.map((s,k)=>{const e=st[k+1]??items.length,x=items[s],M=m==='mark'||m==='col'?mark(x):null;let l,h='';
  if(M){l=base=M.l;sub=1;h=M.t;if(!x.s&&!x.d)x.hide=true;
   // 화 표시 바로 다음의 짧은 한 줄을 제목으로 본다. 그다음 줄도 화자 없는 줄일 때만(장소 줄과 구분)
   if(!h&&s+2<e&&bare(items[s+1])&&!items[s+2].n&&items[s+2].t){h=items[s+1].t;items[s+1].hide=true}}
  else{l=m==='mark'?(base?`${base}-${++sub}`:k?`시작 부분-${k+1}`:'시작 부분'):`${k+1}화`;h=x.s}
  const A=items.slice(s,e).filter(y=>!y.hide),f=A.find(y=>y.t&&!y.n&&(!y.k||y.k==='cap'))||A.find(y=>y.t);const at=h&&x.it?x.t.indexOf(h):-1;return{s,e,l,h,...(M?.x?{x:1}:{}),...(at>=0?{hh:ital(x,at,at+h.length)}:{}),t:(h||f?.t||x.d||'').split('\n')[0].slice(0,40)}}):[]};
// 글. 기울임 자리만 태그로 바꾼다
const ital=(x,a=0,b=x.t.length)=>{let h='',p=a;for(const[s,e]of x.it||[]){const u=Math.max(a,s),v=Math.min(b,e);if(v>u){h+=esc(x.t.slice(p,u))+`<em${v-u>14?' class="l"':''}>${esc(x.t.slice(u,v))}</em>`;p=v}}return h+esc(x.t.slice(p,b))};
// 글자 수: 대사 열 본문만(이름, 지문·연출 열 제외). 줄바꿈은 세지 않는다
const len=(L,sp)=>L.reduce((s,x)=>s+[...x.t.replace(sp?/\s/g:/[\r\n]/g,'')].length,0),num=n=>n.toLocaleString('ko-KR')+'자';
const epOf=i=>Math.max(0,eps.findIndex(x=>i<x.e));
let dif=null;
const sm=(a,b)=>a&&b&&a.n===b.n&&a.show===b.show&&a.k===b.k&&a.t&&b.t&&!b.s&&a.e===b.e;
const notes=()=>{const s=src.names[bk.cfg.sheet];bk.notes||={};return bk.notes[s]||={}};
// 보기 설정에 따라 모두의 의견, 내 의견만, 또는 아무것도 보이지 않는다
const mkd=T=>`<div class="cm${fin(T)?' ok':''}">${face(T.by)}<span><strong>${esc(T.by||'나')}</strong>${T.tags.map(t=>`<b>${esc(t)}</b>`).join('')}${esc(T.memo)}${T.st?` <i>${STN[T.st]}</i>`:''}${T.replies.length?` <i>답글 ${T.replies.length}</i>`:''}</span></div>`;
const html=(x,i)=>{const V=opt.chg&&dif,A=opt.see==='none'?[]:at(i),O=opt.see==='mine'?A.filter(T=>T.mine):A,pen=t=>O.length?`<span class="pen${O.every(fin)?' ok':''}">${t}</span>`:t,dl=k=>V&&dif.del.has(k)?dif.del.get(k).map(o=>`<div class="df x"><b>삭제</b> <del>${esc((o.n?o.n+': ':'')+(o.t||o.d||o.s))}</del></div>`).join(''):'';
 const D0=dl(i),D1=i===items.length-1?dl(items.length):'',ch=V&&dif.chg.has(i),od=ch?dif.chg.get(i):null,tx=od&&od.t!==x.t?mid(od.t,x.t)[1]:ital(x),ex=(ch?`<div class="df">${od?was(od,x):'<b>추가</b>'}</div>`:'')+O.map(mkd).join('');
 if(x.hide)return`<div class="r" data-i="${i}">${D0}${ex}${D1}</div>`;const p=i>eps[ce].s?items[i-1]:null,q=i+1<eps[ce].e?items[i+1]:null,D=!x.d||p?.d===x.d&&(x.dm||/^\d+$/.test(x.d))?'':/^\d+$/.test(x.d)?'비고 '+x.d:x.d,dir=D?`<div class="d${x.k==='memo'?' mm':''}">${esc(D)}</div>`:'',nm=`<div class="nm">${esc(x.show||x.n)}${x.show?` <small>${esc(x.n)}</small>`:''}</div>`,mm=x.k==='memo',hd=`<div class="hd">${nm}${mm?'':dir}</div>${mm?dir:''}`,g=y=>y&&(y.k==='sum'||y.k==='opt');let h=D0+(x.s&&i>eps[ce].s?`<div class="sc">${esc(x.s)}</div>`:'');
 if(x.t&&g(x))h+=dir+`<div class="br${g(p)&&x.k!=='sum'?'':' a'}${g(q)&&q.k!=='sum'?'':' z'}${x.k==='sum'?' s':''}">${x.no?`<i>${x.no}</i>`:''}<span>${pen(tx)}</span></div>`+(ex?`<div class="mk">${ex}</div>`:'');
 else if(x.t&&x.k==='end')h+=`<p class="en">${pen(tx)}</p>`+(ex?`<div class="mk">${ex}</div>`:'');
 else if(x.t&&(inner(x.n)||x.n&&x.k==='cap')){const same=sm(p,x);h+=(!same&&fk(x.n)!=='주인공'?hd:dir)+`<p class="n in${sm(x,q)?' more':''}">${pen(tx)}</p>`+(ex?`<div class="mk">${ex}</div>`:'')}
 else if(x.t&&x.n){const same=sm(p,x);h+=`<div class="t${x.k==='ask'?' ask':''}${sm(x,q)?' more':''}">${same?'<span></span>':av(x.n,x.e)}<div>${same?dir:hd}<div>${pen(tx)}</div>${ex}</div></div>`}else h+=dir+(x.t?`<p class="n${x.k==='loc'?' pl loc':place(x)?' pl':''}">${pen(tx)}</p>`:'')+(ex?`<div class="mk">${ex}</div>`:'');return`<div class="r" tabindex="0" data-i="${i}">${h}${D1}</div>`};
const draw=()=>{const E=eps[ce],N=eps[ce+1],F3=E&&faces3(castOf(E));drawn.clear();$('read').style.setProperty('--t',toneOf(bk));$('text').innerHTML=E?`<div class="ep">${F3?`<div class="th">${F3}</div>`:''}<span>${esc(E.l)}</span>${E.h?`<b>${E.hh||esc(E.h)}</b>`:''}</div>`+items.slice(E.s,E.e).map((x,j)=>{const h=html(x,E.s+j);drawn.set(E.s+j,h);return h}).join('')+`<div class="nav" id="nav">${N?`<button class="nx" data-e="1"><span><small>다음 화</small><b>${esc(title(N))}</b></span><span class="th">${faces3(castOf(N))}</span></button>`:'<button class="main" data-e="0">화 목록으로</button>'}${ce?'<button class="bare" data-e="-1">이전 화</button>':''}</div>`:'<p>표시할 대사가 없습니다. 더보기에서 읽을 열을 확인하세요.</p>';$('ttl').textContent=`${eps.length>1?lab(ce)+' · ':''}${nice(bk.name)}`;if(wide.matches)sideToc();badge()};
// 의견이 바뀐 줄만 다시 그린다
const badge=()=>{const n=todo(),c=dif?dif.chg.size+dif.nd:0;$('bNn').hidden=!n;$('bNn').textContent=n;$('bDif').hidden=!c;$('bDif').textContent=`변경 ${c}`};$('bDif').onclick=()=>{unsel();changes()};
const drawn=new Map,repaint=()=>{badge();for(const[i,o]of drawn){const h=html(items[i],i);if(h===o)continue;const el=$('text').querySelector(`[data-i="${i}"]`);if(!el)continue;const c=['on','at'].filter(k=>el.classList.contains(k)),f=document.activeElement===el;el.outerHTML=h;drawn.set(i,h);const n=$('text').querySelector(`[data-i="${i}"]`);n.classList.add(...c);if(f)n.focus({preventScroll:true})}};
const jump=(i,mid)=>{sweep();if($('read').hidden){show('read');if(wide.matches)drawNotes()}const k=epOf(i);$('row').hidden=true;if(k!==ce||!$('nav')){ce=k;draw()}bk.pos=i;if(back===null&&!walk)bk.seen=1;if(!mid&&(!eps[k]||i===eps[k].s))scrollTo(0,0);else $('text').querySelector(`[data-i="${i}"]`)?.scrollIntoView(mid?{block:'center'}:undefined);delete bk.ended;prog();clearTimeout(sv);sv=setTimeout(save,600)};
// 잠깐 보러 갈 때: 읽던 곳(back)을 기억한다. keep 이면 앱을 닫았다 열어도 읽던 곳에서 시작한다
let back=null,walk=null,hopAt=0;
const paintWalk=()=>{const on=back!==null||walk;const near=walk?.t==='note'&&wide.matches&&back===null;$('walk').hidden=!on||near;document.body.classList.toggle('walking',!!on&&!near);$('text').querySelector('.at')?.classList.remove('at');if(!on)return;
 const side=walk?.t==='note'&&wide.matches,T=walk?.t==='note'&&byId(walk.L[walk.k].id);$('wL').hidden=$('wP').hidden=$('wN').hidden=!walk||side;$('wS').hidden=!T||side;$('wC').hidden=!T||side||opt.see==='all'||opt.see==='mine'&&T.mine;$('wB').hidden=back===null;if(!walk){$('wT').textContent=`${lab(epOf(hopAt))} 보는 중`;return}
 const a=walk.L[walk.k];if(T)$('wC').innerHTML=brief(T);$('wT').textContent=`${walk.t==='note'?'의견':'변경'} ${walk.k+1}/${walk.L.length}`;$('wP').disabled=!walk.k;$('wN').disabled=walk.k===walk.L.length-1;const ok1=T&&!T.st&&nice1(T);$('wOk').textContent=ok1?'확인':'반영함';for(const b of $('wS').children){b.hidden=ok1&&b!==$('wOk');b.setAttribute('aria-pressed',T?.st===b.dataset.s)}$('text').querySelector(`[data-i="${a.i}"]`)?.classList.add('at')};
const hop=(i,keep,mid)=>{if(!$('read').hidden&&back===null&&!(mid&&Math.abs(i-(bk.pos||0))<15)){back=bk.pos||0;if(keep)bk.home=back}hopAt=i;jump(i,mid);paintWalk()};
const settle=()=>{back=walk=null;if(cur){cur='';if(wide.matches)drawNotes()}delete bk.home;paintWalk();save()};
const startWalk=(t,L,k)=>{walk={t,L,k};hop(L[k].i,true)};
const step=d=>{walk.k+=d;hop(walk.L[walk.k].i,true)};
$('wP').onclick=()=>step(-1);$('wN').onclick=()=>step(1);$('wX').onclick=settle;$('wB').onclick=()=>{const i=back;settle();jump(i)};
$('wS').onclick=e=>{const s=e.target.closest('[data-s]')?.dataset.s,T=s&&byId(walk.L[walk.k].id);if(T)judge(T.id,T.st===s?'':s)};$('wC').onclick=()=>{const el=$('text').querySelector(`[data-i="${walk.L[walk.k].i}"]`);if(el)pick(el)};
$('wL').onclick=()=>{const a=walk.L[walk.k];if(walk.t==='note'){openNotes();$('noteL').querySelector(`[data-id="${CSS.escape(a.id)}"]`)?.scrollIntoView({block:'center'})}else{changes();$('chgL').querySelector(`[data-j="${a.i}"]`)?.scrollIntoView({block:'center'})}};
const markDone=()=>{const r=items[eps[ce].s].row;bk.done||=[];if(!bk.done.includes(r))bk.done.push(r)};
const resplit=()=>{split();ce=epOf(bk.pos||0);draw();jump(bk.pos||0);save()};
const start=async()=>{try{items=build(await src.rows(bk.cfg.sheet),bk.cfg)}catch{say('시트를 열지 못했습니다');return home()}if(bk.home!==undefined){bk.pos=bk.home;delete bk.home}back=walk=null;paintWalk();let fresh=false,mv=bk.mv||0;delete bk.mv;dif=null;const pb=bk.prev&&mem.files.get(bk.id+'|prev');if(pb)try{const ps=await parse(pb),pc=await adapt(bk.cfg,src,ps)||bk.prev.cfg;dif=compare(build(await ps.rows(pc.sheet),pc),items);if(bk.pend){migrate(dif,ps.names[bk.prev.cfg.sheet],src.names[bk.cfg.sheet]);fresh=true;mv=0}else if(mv===1){migrate(dif,src.names[bk.cfg.sheet],src.names[bk.cfg.sheet]);mv=0}}catch(e){dif=null;say('이전 버전과 비교하지 못했습니다')}if(mv){bk.cuts={};bk.done=[]}await shareOpen();await linkNow();bk.total=items.length;bk.chars=len(items);bk.sheetName=src.names[bk.cfg.sheet];bk.sheets=src.names;bk.at=Date.now();const pos=Math.min(bk.pos||0,Math.max(0,items.length-1));split();ce=epOf(pos);bk.pos=pos;$('text').innerHTML='';const w={};items.forEach(x=>{if(x.n&&x.t)w[fk(x.n)]=(w[fk(x.n)]||0)+1});TH=null;cur='';bk.cast=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]);bk.who=w;tab='E';nf=np='';nst='todo';$('q').value='';book();aim();save();if(fresh)changes()}
