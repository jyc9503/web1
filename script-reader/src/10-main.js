// ---- 상태
let TH=null,cur='';   // 의견 모음(20-team.js 의 th), 지금 처리하는 의견의 id
let bk=null,src=null,items=[],sel=-1,faceKey='',delId='',urls=new Map;
const show=v=>{sweep();if(v!=='read')$('walk').hidden=true;for(const i of['home','setup','book','read'])$(i).hidden=i!==v;$('row').hidden=true;scrollTo(0,0)};
const cnt=b=>Object.values(b.notes||{}).reduce((s,o)=>s+Object.keys(o).length,0);
const pct=b=>b.total?Math.max(+began(b),Math.round((b.home??b.pos??0)/b.total*100)):0;
// 서재: 이어 읽을 대본 하나, 처리할 의견, 그 아래에 대본 목록. 폰은 서재에 넣은 대본, PC는 폴더의 대본
const epl=b=>(b.at2||'').split('. ')[0],top1=all=>all.find(b=>b.cfg&&(!window.desk||!root||!b.path||fileOf(b)))||null;
// 그림과 글자의 자리를 나눈다. 바탕은 그림에서 뽑은 색이라 그림 위에 막을 씌우지 않아도 글자가 읽힌다
const hero=(k,n,at,t,top,body)=>{const w=k&&ART[k]!==undefined,i=key({name:n});return`<article class="hero${w?'':' tall'}" style="--t:${tint(TONE[k||'k'+i])}"><img src="${w?`img/art/${k}.webp`:k?`img/cover/${k}.webp`:`img/key/${i}.webp`}" alt="" style="object-position:${w?ART[k]:50}% ${w?28:k?6:14}%"><button class="all" ${at} aria-label="${esc(t)}, 화 목록"></button><div><small>${top}</small><b>${esc(t)}</b>${body}</div></article>`};
// 한 번이라도 읽은 대본인가. 첫 줄에서 멈췄어도 읽은 것이다
const began=b=>!!(b.pos||b.home||b.seen),full=n=>{const m=parts(n);return[m.t,m.who,m.no].filter(Boolean).join(' · ')};
const drawTop=b=>{const p=pct(b),e=epl(b),m=parts(b.name),id=esc(b.id);return hero(artOf(b),b.name,`data-o="${id}"`,m.t,b.sample?'예시 대본':began(b)?'이어 읽기':'최근에 연 대본',`<p>${[p?p+'% 읽음':'',began(b)&&b.at2?esc(b.at2):'',began(b)?'':esc(m.who)].filter(Boolean).join(' · ')}</p>${p?`<span class="pg"><i style="width:${p}%"></i></span>`:''}<span class="ha"><button data-go="${id}">${began(b)?(e?esc(e)+' ':'')+(b.ended?'보기':'이어보기'):'첫 화 보기'}</button></span>`)};
// 대본 한 칸: 표지, 제목, 담당자와 번호, 지금 상태
const rowOf=(at,name,k,b,n,o={})=>{const m=parts(name),e=b&&epl(b),p=b?pct(b):0,who=[esc(m.who),esc(m.no),o.dir?esc(o.dir):''].filter(Boolean).join(' · '),now=[n?`<em>의견 ${n}</em>`:'',o.fresh?'<em>새로 수정됨</em>':'',b&&began(b)?(e?esc(e)+' 읽는 중':'읽는 중'):'',o.day&&!(b&&began(b)&&!o.fresh)?o.day+(o.fresh?'':' 수정'):''].filter(Boolean).map(x=>`<span>${x}</span>`).join(' · ');
 return`<button class="bkr" ${at}><span class="tn"><img src="${k?`img/cover/${k}.webp`:`img/key/${key({name})}.webp`}" alt="" loading="lazy">${p>2?`<i style="--p:${Math.max(4,p)}%"></i>`:''}</span><span class="bt"><b>${esc(m.t)}</b>${who?`<small>${who}</small>`:''}${now?`<small>${now}</small>`:''}</span></button>`};
// 아직 아무 대본도 열지 않은 PC: 폴더에서 가장 최근에 고친 대본
const topFile=f=>{const m=parts(stem(f)),at=`data-p="${esc(f.path)}"`;return hero(ARTS.get(f.path),stem(f),at,m.t,'최근에 수정된 대본',`<p>${[esc(m.who),day(f.mtime)].filter(Boolean).join(' · ')}</p><span class="ha"><button ${at} data-first>첫 화 보기</button><button class="gh" ${at}>화 목록</button></span>`)};
let moreTd=false;
const drawHome=()=>{const all=[...mem.books.values()].sort((a,b)=>b.at-a.at),dup=b=>all.some(x=>x!==b&&x.name===b.name),D=!!window.desk,P=pending(),W=new Map;for(const{b}of P)W.set(b,(W.get(b)||0)+1);$('open').hidden=D&&(!!root||!all.length);$('open').classList.toggle('hot',!D&&!all.length);pickArts();
 const h=D&&!root&&!all.length?null:top1(all)||(D?null:sample),L=(D&&root?all.filter(b=>!b.path):all).filter(b=>b!==h);const nf=D&&root&&!h?(files||[]).filter(f=>known(f)?.s).sort((a,b)=>b.mtime-a.mtime||nice(stem(a)).localeCompare(nice(stem(b)),'ko',{numeric:true})||a.path.localeCompare(b.path,'ko',{numeric:true}))[0]:null;$('books').innerHTML=(h?drawTop(h):nf?topFile(nf):'')+(L.length?`<section class="bl"><h2>${D&&root?'따로 연 대본':'다른 대본'}</h2><div class="gr">${L.map(b=>rowOf(`data-o="${esc(b.id)}"`,b.name,artOf(b),b,W.get(b),{dir:b.path&&dup(b)?dirOf(b.path)||'대본 폴더':''})).join('')}</div></section>`:'');
 // 모든 대본의 처리할 의견. 누르면 그 대사로 바로 간다
 const many=mem.books.size>1&&new Set(P.map(x=>x.b.id)).size>1,lim=wide.matches?6:2,T=moreTd?P.slice(0,100):P.slice(0,lim);$('todo').hidden=!P.length;$('homeG').classList.toggle('solo',!P.length);$('todo').innerHTML=P.length?`<h2>처리할 의견 <span>${P.length}</span></h2>${T.map(({b,o,by})=>`<button class="td" data-t="${esc(o.id)}" data-b="${esc(b.id)}">${face(by)}<span><small><strong>${esc(by||'나')}</strong>${day(o.at)}</small><span class="tm">${(o.tags||[]).map(t=>`<b>${esc(t)}</b>`).join('')}${esc(o.memo)}</span><span class="tq">${many||!o.t?esc(nice(b.name)):''}${o.t?`${many?' · ':''}${esc(o.t.replace(/\s+/g,' '))}`:''}</span></span></button>`).join('')}${P.length>T.length&&!moreTd?`<button class="bare" data-more>${P.length}개 모두 보기</button>`:''}`:'';
 const X=loose().reduce((s,g)=>s+g.count,0);$('hLink').hidden=!X;$('hLink').textContent=`연결되지 않은 의견 ${X}개`;drawDesk()};
const home=()=>{sweep();bk=null;unjoin();TH=null;cur='';drawHome();show('home')};
const openAny=b=>{if(b===sample)return openBook(b);const f=window.desk&&fileOf(b);return f?openFile(f):openBook(b)};
// 표지나 제목을 누르면 화 목록이 먼저 나온다. '이어보기'라고 적힌 단추만 바로 읽던 곳을 연다. 새 버전 비교 같은 창이 떠 있으면 거기서 멈춘다
const into=async b=>{await openAny(b);return bk&&!$('book').hidden&&!document.querySelector('dialog[open]')};
const toNote=async(b,id)=>{if(!await into(b))return;const T=byId(id);if(!T||T.i<0)return openNotes();const p=bk.home??bk.pos??0,s=bk.seen;delete bk.home;jump(p);if(!s)delete bk.seen;if(wide.matches)return choose(id);const L=shown().filter(T=>T.i>=0).map(T=>({id:T.id,i:T.i}));startWalk('note',L,Math.max(0,L.findIndex(x=>x.id===id)))};
$('home').onclick=async e=>{const g=k=>e.target.closest(`[data-${k}]`)?.dataset[k],B=id=>id==='sample'||id===sample.id?sample:mem.books.get(id);if(g('add')!==undefined)return pickFile(null);if(g('more')!==undefined){moreTd=true;return drawHome()}if(g('t'))return toNote(B(g('b')),g('t'));if(g('go')){if(await into(B(g('go'))))$('bGo').click();return}if(g('p')&&e.target.closest('#books')){const f=files?.find(f=>f.path===g('p'));if(f){await openFile(f);if(g('first')!==undefined&&bk&&!$('book').hidden)$('bGo').click()}return}if(g('o'))openAny(B(g('o')))};
// 확신이 있을 때만 열 선택을 건너뛴다
const pickCfg=async S=>{const r=await best(S);return r?.sure?r.cfg:null};
// 예전에 잘못 고른 설정을 바로잡는다. 같은 시트면 의견은 행을 따라가고, 찾는 단서만 새로 적는다
const refit=async(b,S)=>{const c=await repair(b.cfg,S);if(c===b.cfg)return c;if(c.sheet===b.cfg.sheet){const X=new Map(build(await S.rows(c.sheet),c).map(x=>[x.row,x])),N=b.notes?.[S.names[c.sheet]]||{};for(const k in N)if(!N[k].gone)N[k]=follow(N[k],X.get(+k))}for(const k of['home','split','at2'])delete b[k];Object.assign(b,{pos:0,cuts:{},done:[]});return c};
const openBook=async b=>{try{bk=b;src=b.sample?{names:['예시'],rows:async()=>S}:await parse(mem.files.get(b.id)||b.buf);if(b.sample&&!b.cfg)b.cfg={sheet:0,head:0,map:guess(S,0)};if(!b.sample){const S=src,c=b.cfg&&b.cfg.sheet<S.names.length?await refit(b,S):await pickCfg(S);if(bk!==b||src!==S)return;if(c)b.cfg=c}if(b.cfg&&b.cfg.sheet<src.names.length)await start();else await setup()}catch(e){say(e.message||'파일을 열지 못했습니다');home()}};
const save=()=>{wet=0;clearTimeout(wtt);if(!bk||bk.sample||!Gate.mine())return Promise.resolve(true);const v=jv,all=Object.values(jot).every(j=>j.b===bk.id);return put('books',bk.id,bk).then(ok=>{if(ok&&all&&v===jv&&v){jot={};jv=0;try{localStorage.removeItem('sr-edit')}catch{}}return ok})};
// 메모는 타자를 쉬면 0.3초, 계속 치면 늦어도 1초마다 저장한다
let wet=0,wtt;const saveSoon=()=>{wet||=Date.now();clearTimeout(wtt);wtt=setTimeout(save,Math.max(0,Math.min(300,wet+900-Date.now())))},dry=()=>{if(wet)save()};
// 저장이 끝나기 전에 화면이 닫혀도 남도록 방금 고친 의견을 따로 적어 두었다가, 다음에 열 때 옮긴다
let jot={},jv=0;const jotDown=(s,r,o)=>{if(bk.sample)return;jv++;jot[o.id]={b:bk.id,s,r,o};try{localStorage.setItem('sr-edit',JSON.stringify(jot))}catch{}};
const replay=()=>{let J;try{J=JSON.parse(localStorage.getItem('sr-edit')||'{}')}catch{J={}}const D=new Set;for(const{b,s,r,o}of Object.values(J||{})){const B=mem.books.get(b);if(!B||!o?.id||Share.core.mine().gone.has(o.id))continue;const p=spot(B,o.id);if(p){if(o.upd>(p.o.upd||0)){delete p.o.old;Object.assign(p.o,o);D.add(B)}}else if(!B.notes?.[s]?.[r]){((B.notes||={})[s]||={})[r]=o;D.add(B)}}
 return Promise.all([...D].map(B=>put('books',B.id,B))).then(R=>{if(R.every(Boolean))try{localStorage.removeItem('sr-edit')}catch{}})};
const same=(a,b)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a),y=new Uint8Array(b);return x.every((v,i)=>v===y[i])};
// 열 설정을 다른 버전의 파일에 옮긴다. 제목 줄의 이름으로 열을 찾고, 못 찾으면 null
const adapt=async(c,from,to)=>{const H=heads(await from.rows(c.sheet),c.head);let i=to.names.indexOf(from.names[c.sheet]);if(i<0&&to.names.length===from.names.length)i=c.sheet;if(i<0)return null;
 const Q=await to.rows(i);if(!clean(H[c.map.text]))return{...structuredClone(c),sheet:i};let best=null,bs=0;
 for(const h of[...new Set([c.head,...Array(30).keys()])]){if(!clean(Q[h]?.join('')))continue;const r=heads(Q,h),m={};let s=0;for(const k in c.map){const o=c.map[k];if(o===undefined)continue;const l=o<0?'':clean(H[o]);m[k]=!l?-1:r[o]===l?o:r.indexOf(l);if(m[k]>=0)s++}if(m.text>=0&&clean(Q[h][m.text])&&(c.map.name<0||m.name>=0)&&s>bs){bs=s;best={sheet:i,head:h,map:m}}}return best};
let upId=null;
const pickFile=id=>{upId=id;$('file').click()};
// 엑셀 한 개를 서재에 넣고 연다. 이미 있던 대본이면 이전 버전으로 남겨 비교한다
const ingest=async(buf,fn,id,ex)=>{bury();let ns;try{ns=await parse(buf)}catch(x){return say(x.message||'파일을 열지 못했습니다')}
 const o=mem.books.get(id),ob=o&&(mem.files.get(id)||o.buf),nm=fn.replace(/\.\w+$/,'')+(id.match(/^:\d+/)?` [${parseInt(id.slice(1))}]`:'');let b={...(o||{}),id,name:nm,at:Date.now(),...ex},ok=true;
 if(ob&&same(ob,buf)){if(!ex)say('바뀐 내용이 없는 파일입니다')}
 else{if(ob&&o.cfg){let c=null,os=null,oc=o.cfg;try{os=await parse(ob);oc=await refit(o,os);c=await adapt(oc,os,ns)}catch{}if(oc!==o.cfg){o.cfg=oc;for(const k of['pos','cuts','done','notes'])b[k]=o[k];for(const k of['home','split','at2'])delete b[k]}if(os)await others1(b,o,os,ns);b.prev={cfg:o.cfg,name:o.name,at:Date.now(),mt:o.mtime};b.pend=true;if(c)b.cfg=c;else delete b.cfg;ok=await put('files',id+'|prev',ob)}ok=await put('files',id,buf)&&ok}
 if(mem.files.has(id))delete b.buf;if(!await put('books',id,b)||!ok)say('저장하지 못했습니다. 앱을 닫으면 사라집니다.');try{navigator.storage?.persist?.().catch(()=>{})}catch{}await openBook(b)};
// 이름이 같은 다른 대본은 ':번호/' 를 앞에 붙인 id 로 둔다. key 는 그대로라 팀의 의견은 글로 가려 붙는다
const freeId=fn=>{let n=2;if(mem.books.has(fn))while(mem.books.has(fn=`:${n}/${fn.replace(/^:\d+\//,'')}`))n++;return fn};
// 서재에 있는 대본과 새로 고른 파일의 글이 얼마나 같은지(0~1)
const likeness=async(b,buf,ns)=>{try{const ob=mem.files.get(b.id)||b.buf;if(!ob||same(ob,buf))return 1;const os=await parse(ob);let c=b.cfg?await repair(b.cfg,os):await pickCfg(os);if(!c)return 1;const d=await adapt(c,os,ns)||await pickCfg(ns);return d?overlap(build(await os.rows(c.sheet),c),build(await ns.rows(d.sheet),d)):0}catch{return 0}};
$('file').onchange=async e=>{const f=e.target.files[0],up=upId;e.target.value='';upId=null;if(!f)return;let buf;try{buf=await f.arrayBuffer()}catch{return say('파일을 열지 못했습니다')}const fn=f.name.normalize('NFC'),st=fn.replace(/\.\w+$/,''),b0=st.replace(/\s*\(\d+\)$/,'');let id=up||fn;
 if(!up){const B=[...mem.books.values()],twin=B.filter(b=>b.id===fn||!b.path&&Share.core.bookKey(b)===st),L=twin.length||b0===st?twin:B.filter(b=>Share.core.bookKey(b)===b0);
  if(L.length){let ns,o=null,s=-1;try{ns=await parse(buf)}catch(x){return say(x.message||'파일을 열지 못했습니다')}for(const b of L){const v=await likeness(b,buf,ns);if(v>s){s=v;o=b}}
   if(twin.length&&s>=.5)id=o.id;else{const a=await askSame(o,twin.length,fn);if(!a)return;id=a==='up'?o.id:freeId(fn)}}}await ingest(buf,fn,id)};
$('open').onclick=()=>pickFile(null);
// 폴더에서 온 대본은 폴더가 원본이라 지울 것이 없다
const mineBooks=()=>[...mem.books.values()].filter(b=>!(window.desk&&b.path)).sort((a,b)=>b.at-a.at);
const drawTidy=()=>$('tidyL').innerHTML=mineBooks().map(b=>{const m=parts(b.name),k=artOf(b),n=cnt(b);return`<div class="pp"><span class="tn"><img src="${k?`img/cover/${k}.webp`:`img/key/${key(b)}.webp`}" alt=""></span><span>${esc(m.t)}<br><small>${[esc(m.who),m.no,n?`내 의견 ${n}`:''].filter(Boolean).join(' · ')}</small></span><button class="bare red" data-d="${esc(b.id)}" aria-label="${esc(m.t)} 삭제">삭제</button></div>`}).join('')||'<p class="none">대본이 없습니다</p>';
$('tDel').onclick=()=>{$('team').close();drawTidy();$('tidy').showModal()};
$('tidyL').onclick=e=>{const b=mem.books.get(e.target.closest('[data-d]')?.dataset.d);if(!b)return;delId=b.id;$('delN').textContent='의견과 원본 엑셀 파일은 남습니다.';$('del').querySelector('h2').textContent=`‘${nice(b.name)}’ 삭제`;$('del').showModal()};
$('delY').onclick=async()=>{bury();await dropBook(delId);$('del').close();home();drawTidy()};
// ---- 열 선택 화면
let cf,R0;
const col=i=>{let s='';for(i++;i;i=(i-1)/26|0)s=String.fromCharCode(65+(i-1)%26)+s;return s};
// 대사와 화자를 못 찾았으면 알리고, 고른 대로 읽으면 어떻게 보이는지 몇 줄 보여 준다
const MAIN=['text','name','dir'],drawPv=()=>{const m=cf.map,no=[m.text<0&&'대사',m.name<0&&'화자'].filter(Boolean);$('sW').hidden=!no.length;$('go').textContent=m.name<0&&m.text>=0?'화자 없이 열기':'완료';$('go').className=m.name<0?'':'main';$('sXt').textContent=no.length?'화 나누기':'시트, 제목 줄, 화 나누기';$('sXs').textContent=$('split').selectedOptions[0]?.textContent||'';$('sW').textContent=no.length?`${no.join('와 ')} 열을 찾지 못했습니다. 직접 선택하세요.`:'';
 let L=[];try{L=build(R0.slice(0,cf.head+120),structuredClone(cf)).filter(x=>x.t)}catch{}const k=Math.max(0,L.findIndex(x=>x.n)-1);L=L.slice(k,k+(wide.matches?10:no.length?2:3));$('pv').innerHTML='<small>이렇게 보입니다</small>'+(L.map((x,i)=>x.n&&/^\(.*\)$/.test(x.show||x.n)?`<div class="in"><p><b>${esc(x.show||x.n)}</b><span>${esc(x.t.slice(0,90))}</span></p></div>`:x.n?sm(L[i-1],x)?`<div class="mo"><p><span>${esc(x.t.slice(0,90))}</span></p></div>`:`<div>${av(x.n)}<p><b>${esc(x.show||x.n)}</b>${x.d?`<small>${esc(x.d.slice(0,40))}</small>`:''}<span>${esc(x.t.slice(0,90))}</span></p></div>`:`<div class="na"><span>${esc(x.t.slice(0,90))}</span></div>`).join('')||'<p class="none">표시할 대사가 없습니다</p>')};
// 제목만으로 고르기 어려울 때 그 열에 든 글을 조금 보여 준다
const peek=i=>{const s=R0.slice(cf.head+1,cf.head+60).map(r=>clean(r[i])).filter(Boolean);return s.length?': '+esc([...new Set(s)].slice(0,2).join(', ').slice(0,24)):''};
const drawMaps=()=>{const H=heads(R0,cf.head),w=Math.max(0,...R0.slice(cf.head,cf.head+300).map(r=>r.length));
 $('head').innerHTML=R0.slice(0,30).map((r,i)=>`<option value="${i}"${i===cf.head?' selected':''}>${i+1}행: ${esc(r.filter(Boolean).slice(0,4).join(', ').slice(0,40)||'(빈 줄)')}</option>`).join('');
 const f1=([k,l,d])=>{const c=cf.map[k],ex=c<0?[]:[...new Set(R0.slice(cf.head+1,cf.head+400).filter(r=>k!=='text'||cf.map.name<0||clean(r[cf.map.name])).map(r=>clean(r[c])).filter(t=>t&&(k!=='text'||!/^\d+\s*화/.test(t))))].slice(0,3);
 return`<label class="f${c<0&&(k==='text'||k==='name')?' bad':''}"><b>${l}</b><select id="m-${k}" data-k="${k}"><option value="-1">사용 안 함</option>${Array.from({length:w},(_,i)=>`<option value="${i}"${i===c?' selected':''}>${col(i)}열 ${esc((H[i]||'').slice(0,30))}${c<0?peek(i):''}</option>`).join('')}</select><small>${c<0?d:'예: '+esc((k==='name'?ex.join(', '):ex[0]||'').slice(0,90)||'값 없음')}</small></label>`};$('maps').innerHTML=F.filter(x=>MAIN.includes(x[0])).map(f1).join('');$('mapsX').innerHTML=F.filter(x=>!MAIN.includes(x[0])).map(f1).join('');drawPv()};
const pickSheet=async i=>{R0=await src.rows(i);const h=guessHead(R0);cf={sheet:i,head:h,map:guess(R0,h)};drawMaps()};
const setup=async at=>{$('sheet').innerHTML=src.names.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
 if(at!==undefined)await pickSheet(at);else if(bk.cfg&&bk.cfg.sheet<src.names.length){cf=structuredClone(bk.cfg);R0=await src.rows(cf.sheet);drawMaps()}else await pickSheet((await best(src))?.cfg.sheet||0);$('sheet').value=cf.sheet;$('splitF').hidden=$('auto').hidden=!bk.cfg;if(bk.cfg){$('split').value=bk.split||'auto';$('split').options[1].disabled=!items.some(mark);$('split').options[2].disabled=!items.some(x=>x.s)}$('sX').open=false;show('setup')};
$('auto').onclick=async()=>{const r=(await best(src))?.cfg;if(!r)return say('자동으로 찾지 못했습니다');cf=structuredClone(r);R0=await src.rows(cf.sheet);drawMaps();$('sheet').value=cf.sheet;$('split').value='auto'};
$('sheet').onchange=e=>pickSheet(+e.target.value).catch(()=>say('시트를 열지 못했습니다'));$('head').onchange=e=>{cf.head=+e.target.value;cf.map=guess(R0,cf.head);drawMaps()};
$('maps').onchange=$('mapsX').onchange=e=>{cf.map[e.target.dataset.k]=+e.target.value;const id=e.target.id;drawMaps();$(id).focus()};
$('cancel').onclick=()=>bk.cfg?start():home();
$('go').onclick=()=>{if(cf.map.text<0)return say('대사 열을 선택하세요');const key=c=>JSON.stringify([c.sheet,c.head,F.map(f=>c.map[f[0]]??-1)]);best(src).then(r=>{const m=!r||key(r.cfg)!==key(cf)||$('split').value!=='auto'&&!$('splitF').hidden;if(bk.cfg&&bk.cfg.sheet!==cf.sheet){bk.man=m;return toSheet(cf.sheet,cf)}if(!$('splitF').hidden)bk.split=$('split').value;bk.man=m;bk.cfg=cf;start()})};
// ---- 시트 바꾸기: 읽던 위치, 읽을 열, 나눈 화를 시트마다 따로 둔다
// mv: 이 시트를 마지막으로 연 뒤에 대본이 새 버전으로 바뀐 횟수. 한 번이면 다음에 열 때 비교해서 옮긴다
const PER=['cfg','pos','home','cuts','done','split','at2','ended'];
const toSheet=async(i,cfg)=>{const b=bk,n=src.names[i],now=src.names[bk.cfg.sheet],o=b.per?.[n]||{};let c=cfg||o.cfg;try{if(!c||!cfg&&wrong(await src.rows(i),c))c=structuredClone((await look(src,i)).c)}catch{return say('시트를 열지 못했습니다')}if(bk!==b)return;if(c.map.text<0)return setup(i);
 dry();const k={};for(const p of PER){if(b[p]!==undefined)k[p]=b[p];delete b[p]}b.per={...b.per,[now]:k};delete b.per[n];Object.assign(b,o,{cfg:{...c,sheet:i}});b.pos||=0;delete b.mv; if(o.mv)b.mv=o.mv;await start()};
const others1=async(b,o,os,ns)=>{const cur=os.names[o.cfg.sheet],P={};b.notes={...o.notes};b.vers={...o.vers};for(const n of new Set([...Object.keys(o.per||{}),...Object.keys(o.notes||{})])){if(n===cur)continue;const p={...o.per?.[n]};p.mv=(p.mv||0)+1;if(p.cfg)try{p.cfg=await adapt(p.cfg,os,ns)}catch{p.cfg=null}if(!p.cfg)delete p.cfg;
  // 시트 이름만 바뀐 경우
  const i=os.names.indexOf(n),t=!ns.names.includes(n)&&i>=0&&os.names.length===ns.names.length&&!os.names.includes(ns.names[i])?ns.names[i]:n;if(t!==n&&b.notes[n]){b.notes[t]=b.notes[n];delete b.notes[n];if(b.vers[n])b.vers[t]=b.vers[n];delete b.vers[n]}P[t]=p}b.per=P};
