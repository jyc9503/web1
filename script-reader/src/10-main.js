// ---- 상태
let TH=null,cur='';   // 의견 모음(20-team.js 의 th), 지금 처리하는 의견의 id
let bk=null,src=null,items=[],sel=-1,faceKey='',delId='',urls=new Map;
const show=v=>{sweep();if(v!=='read')$('walk').hidden=true;for(const i of['home','setup','book','read'])$(i).hidden=i!==v;$('row').hidden=true;scrollTo(0,0)};
const cnt=b=>Object.values(b.notes||{}).reduce((s,o)=>s+Object.keys(o).length,0);
const pct=b=>b.total?Math.round((b.home??b.pos??0)/b.total*100):0;
const drawHome=()=>{const all=[...mem.books.values()].sort((a,b)=>b.at-a.at),dup=b=>all.some(x=>x!==b&&x.name===b.name),D=!!window.desk,W=waiting(),L=D&&root?shelf(all,W):all,few=!D&&L.length<3;$('open').hidden=few||D&&!!root;$('books').className=few?'few':'';
 $('books').innerHTML=(L.length||D?L:[sample]).map(b=>`<button data-o="${esc(b.id)}">${cover(b)}<b>${esc(nice(b.name))}</b>${b.path&&dup(b)?`<small>${esc(dirOf(b.path)||'대본 폴더')}</small>`:''}<small>${b.sample?'예시':b.pos&&b.at2?esc(b.at2.split('. ')[0])+' 읽는 중':b.cfg?'읽기 전':'열 선택 전'}</small>${W.get(b)?`<small>처리할 의견 ${W.get(b)}</small>`:''}</button>`).join('')+(D&&root?recent(L):'')+(few?`<button data-add aria-label="대본 추가"><div class="slot"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></div><b>대본 추가</b><small>엑셀 파일</small></button>`:'');const X=loose().reduce((s,g)=>s+g.count,0);$('hLink').hidden=!X;$('hLink').textContent=`연결되지 않은 의견 ${X}개`;drawDesk()};
const home=()=>{sweep();bk=null;unjoin();TH=null;cur='';drawHome();show('home')};
$('home').onclick=e=>{if(e.target.closest('[data-add]'))return pickFile(null);const n=e.target.closest('[data-n]');if(n)return openFile(files.find(f=>f.path===n.dataset.n));const o=e.target.closest('[data-o]');if(!o)return;if(o.dataset.o==='sample')return openBook(sample);const b=mem.books.get(o.dataset.o),f=window.desk&&fileOf(b);f?openFile(f):openBook(b)};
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
 else{if(ob&&o.cfg){let c=null,os=null,oc=o.cfg;try{os=await parse(ob);oc=await refit(o,os);c=await adapt(oc,os,ns)}catch{}if(oc!==o.cfg){o.cfg=oc;for(const k of['pos','cuts','done','notes'])b[k]=o[k];for(const k of['home','split','at2'])delete b[k]}if(os)await others1(b,o,os,ns);b.prev={cfg:o.cfg,name:o.name,at:Date.now()};b.pend=true;if(c)b.cfg=c;else delete b.cfg;ok=await put('files',id+'|prev',ob)}ok=await put('files',id,buf)&&ok}
 if(mem.files.has(id))delete b.buf;if(!await put('books',id,b)||!ok)say('저장하지 못했습니다. 앱을 닫으면 사라집니다.');try{navigator.storage?.persist?.().catch(()=>{})}catch{}await openBook(b)};
// 이름이 같은 다른 대본은 ':번호/' 를 앞에 붙인 id 로 둔다. key 는 그대로라 팀의 의견은 글로 가려 붙는다
const freeId=fn=>{let n=2;if(mem.books.has(fn))while(mem.books.has(fn=`:${n}/${fn.replace(/^:\d+\//,'')}`))n++;return fn};
// 서재에 있는 대본과 새로 고른 파일의 글이 얼마나 같은지(0~1)
const likeness=async(b,buf,ns)=>{try{const ob=mem.files.get(b.id)||b.buf;if(!ob||same(ob,buf))return 1;const os=await parse(ob);let c=b.cfg?await repair(b.cfg,os):await pickCfg(os);if(!c)return 1;const d=await adapt(c,os,ns)||await pickCfg(ns);return d?overlap(build(await os.rows(c.sheet),c),build(await ns.rows(d.sheet),d)):0}catch{return 0}};
$('file').onchange=async e=>{const f=e.target.files[0],up=upId;e.target.value='';upId=null;if(!f)return;let buf;try{buf=await f.arrayBuffer()}catch{return say('파일을 열지 못했습니다')}const fn=f.name.normalize('NFC'),st=fn.replace(/\.\w+$/,''),b0=st.replace(/\s*\(\d+\)$/,'');let id=up||fn;
 if(!up){const B=[...mem.books.values()],twin=B.filter(b=>b.id===fn||!b.path&&Share.core.bookKey(b)===st),L=twin.length||b0===st?twin:B.filter(b=>Share.core.bookKey(b)===b0);
  if(L.length){let ns,o=null,s=-1;try{ns=await parse(buf)}catch(x){return say(x.message||'파일을 열지 못했습니다')}for(const b of L){const v=await likeness(b,buf,ns);if(v>s){s=v;o=b}}
   if(twin.length&&s>=.5)id=o.id;else{const a=await askSame(o,twin.length);if(!a)return;id=a==='up'?o.id:freeId(fn)}}}await ingest(buf,fn,id)};
$('open').onclick=()=>pickFile(null);
// 폴더에서 온 대본은 폴더가 원본이라 지울 것이 없다
const mineBooks=()=>[...mem.books.values()].filter(b=>!(window.desk&&b.path)).sort((a,b)=>b.at-a.at);
const drawTidy=()=>$('tidyL').innerHTML=mineBooks().map(b=>`<div class="pp"><span>${esc(nice(b.name))}</span><button data-d="${esc(b.id)}">삭제</button></div>`).join('')||'<p class="none">대본이 없습니다</p>';
$('tDel').onclick=()=>{$('team').close();drawTidy();$('tidy').showModal()};
$('tidyL').onclick=e=>{const b=mem.books.get(e.target.closest('[data-d]')?.dataset.d);if(!b)return;delId=b.id;$('delN').textContent=`'${b.name}'을 내 대본에서 지웁니다. 남긴 의견은 보관되어 같은 대본을 다시 열면 돌아옵니다. 원본 엑셀 파일은 지워지지 않습니다.`;$('del').showModal()};
$('delY').onclick=async()=>{bury();await dropBook(delId);$('del').close();home();drawTidy()};
// ---- 열 선택 화면
let cf,R0;
const col=i=>{let s='';for(i++;i;i=(i-1)/26|0)s=String.fromCharCode(65+(i-1)%26)+s;return s};
const drawMaps=()=>{const H=heads(R0,cf.head),w=Math.max(0,...R0.slice(cf.head,cf.head+300).map(r=>r.length));
 $('head').innerHTML=R0.slice(0,30).map((r,i)=>`<option value="${i}"${i===cf.head?' selected':''}>${i+1}행: ${esc(r.filter(Boolean).slice(0,4).join(', ').slice(0,40)||'(빈 줄)')}</option>`).join('');
 $('maps').innerHTML=F.map(([k,l,d])=>{const c=cf.map[k],ex=c<0?[]:[...new Set(R0.slice(cf.head+1,cf.head+400).map(r=>clean(r[c])).filter(Boolean))].slice(0,3);
 return`<label class="f"><b>${l}</b><select id="m-${k}" data-k="${k}"><option value="-1">사용 안 함</option>${Array.from({length:w},(_,i)=>`<option value="${i}"${i===c?' selected':''}>${col(i)}열 ${esc((H[i]||'').slice(0,30))}</option>`).join('')}</select><small>${c<0?d:'예: '+esc(ex.join(' / ').slice(0,90)||'값 없음')}</small></label>`}).join('')};
const pickSheet=async i=>{R0=await src.rows(i);const h=guessHead(R0);cf={sheet:i,head:h,map:guess(R0,h)};drawMaps()};
const setup=async at=>{$('sheet').innerHTML=src.names.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
 if(at!==undefined)await pickSheet(at);else if(bk.cfg&&bk.cfg.sheet<src.names.length){cf=structuredClone(bk.cfg);R0=await src.rows(cf.sheet);drawMaps()}else await pickSheet((await best(src))?.cfg.sheet||0);$('sheet').value=cf.sheet;$('splitF').hidden=$('auto').hidden=!bk.cfg;if(bk.cfg){$('split').value=bk.split||'auto';$('split').options[1].disabled=!items.some(mark);$('split').options[2].disabled=!items.some(x=>x.s)}show('setup')};
$('auto').onclick=async()=>{const r=(await best(src))?.cfg;if(!r)return say('자동으로 찾지 못했습니다');cf=structuredClone(r);R0=await src.rows(cf.sheet);drawMaps();$('sheet').value=cf.sheet;$('split').value='auto'};
$('sheet').onchange=e=>pickSheet(+e.target.value).catch(()=>say('시트를 열지 못했습니다'));$('head').onchange=e=>{cf.head=+e.target.value;cf.map=guess(R0,cf.head);drawMaps()};
$('maps').onchange=e=>{cf.map[e.target.dataset.k]=+e.target.value;const id=e.target.id;drawMaps();$(id).focus()};
$('cancel').onclick=()=>bk.cfg?start():home();
$('go').onclick=()=>{if(cf.map.text<0)return say('대사 열을 선택하세요');const key=c=>JSON.stringify([c.sheet,c.head,F.map(f=>c.map[f[0]]??-1)]);best(src).then(r=>{const m=!r||key(r.cfg)!==key(cf)||$('split').value!=='auto'&&!$('splitF').hidden;if(bk.cfg&&bk.cfg.sheet!==cf.sheet){bk.man=m;return toSheet(cf.sheet,cf)}if(!$('splitF').hidden)bk.split=$('split').value;bk.man=m;bk.cfg=cf;start()})};
// ---- 시트 바꾸기: 읽던 위치, 읽을 열, 나눈 화를 시트마다 따로 둔다
// mv: 이 시트를 마지막으로 연 뒤에 대본이 새 버전으로 바뀐 횟수. 한 번이면 다음에 열 때 비교해서 옮긴다
const PER=['cfg','pos','home','cuts','done','split','at2'];
const toSheet=async(i,cfg)=>{const b=bk,n=src.names[i],now=src.names[bk.cfg.sheet],o=b.per?.[n]||{};let c=cfg||o.cfg;try{if(!c||!cfg&&wrong(await src.rows(i),c))c=structuredClone((await look(src,i)).c)}catch{return say('시트를 열지 못했습니다')}if(bk!==b)return;if(c.map.text<0)return setup(i);
 dry();const k={};for(const p of PER){if(b[p]!==undefined)k[p]=b[p];delete b[p]}b.per={...b.per,[now]:k};delete b.per[n];Object.assign(b,o,{cfg:{...c,sheet:i}});b.pos||=0;delete b.mv; if(o.mv)b.mv=o.mv;await start()};
const others1=async(b,o,os,ns)=>{const cur=os.names[o.cfg.sheet],P={};b.notes={...o.notes};b.vers={...o.vers};for(const n of new Set([...Object.keys(o.per||{}),...Object.keys(o.notes||{})])){if(n===cur)continue;const p={...o.per?.[n]};p.mv=(p.mv||0)+1;if(p.cfg)try{p.cfg=await adapt(p.cfg,os,ns)}catch{p.cfg=null}if(!p.cfg)delete p.cfg;
  // 시트 이름만 바뀐 경우
  const i=os.names.indexOf(n),t=!ns.names.includes(n)&&i>=0&&os.names.length===ns.names.length&&!os.names.includes(ns.names[i])?ns.names[i]:n;if(t!==n&&b.notes[n]){b.notes[t]=b.notes[n];delete b.notes[n];if(b.vers[n])b.vers[t]=b.vers[n];delete b.vers[n]}P[t]=p}b.per=P};
