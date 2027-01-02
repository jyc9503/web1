// ---- 상태
let TH=null,cur='';   // 의견 모음(20-team.js 의 th), 지금 처리하는 의견의 id
let bk=null,src=null,items=[],sel=-1,faceKey='',delId='',urls=new Map;
const show=v=>{sweep();if(v!=='read')$('walk').hidden=true;for(const i of['home','setup','book','read'])$(i).hidden=i!==v;$('row').hidden=true;scrollTo(0,0)};
const cnt=b=>Object.values(b.notes||{}).reduce((s,o)=>s+Object.keys(o).length,0);
const pct=b=>b.total?Math.round((b.home??b.pos??0)/b.total*100):0;
const drawHome=()=>{const all=[...mem.books.values()].sort((a,b)=>b.at-a.at),dup=b=>all.some(x=>x!==b&&x.name===b.name),D=!!window.desk,W=waiting(),L=D&&root?shelf(all,W):all,few=!D&&L.length<3;$('open').hidden=few||D&&!!root;$('books').className=few?'few':'';
 $('books').innerHTML=(L.length||D?L:[sample]).map(b=>`<button data-o="${esc(b.id)}">${cover(b)}<b>${esc(nice(b.name))}</b>${b.path&&dup(b)?`<small>${esc(dirOf(b.path)||'대본 폴더')}</small>`:''}<small>${b.sample?'예시':b.pos&&b.at2?esc(b.at2.split('. ')[0])+' 읽는 중':b.cfg?'읽기 전':'열 선택 전'}</small>${W.get(b)?`<small>처리할 의견 ${W.get(b)}</small>`:''}</button>`).join('')+(D&&root?recent(L):'')+(few?`<button data-add aria-label="대본 추가"><div class="slot"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></div><b>대본 추가</b><small>엑셀 파일</small></button>`:'');drawDesk()};
const home=()=>{sweep();bk=null;TH=null;cur='';drawHome();show('home')};
$('home').onclick=e=>{if(e.target.closest('[data-add]'))return pickFile(null);const n=e.target.closest('[data-n]');if(n)return openFile(files.find(f=>f.path===n.dataset.n));const o=e.target.closest('[data-o]');if(!o)return;if(o.dataset.o==='sample')return openBook(sample);const b=mem.books.get(o.dataset.o),f=window.desk&&b.path&&files?.find(f=>f.path===b.path);f?openFile(f):openBook(b)};
const openBook=async b=>{try{bk=b;src=b.sample?{names:['예시'],rows:async()=>S}:await parse(mem.files.get(b.id)||b.buf);if(b.sample&&!b.cfg)b.cfg={sheet:0,head:0,map:guess(S,0)};if(b.cfg&&b.cfg.sheet<src.names.length)await start();else await setup()}catch(e){say(e.message||'파일을 열지 못했습니다');home()}};
const save=()=>bk&&!bk.sample?put('books',bk.id,bk):Promise.resolve(true);
const same=(a,b)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a),y=new Uint8Array(b);return x.every((v,i)=>v===y[i])};
// 열 설정을 다른 버전의 파일에 옮긴다. 제목 줄의 이름으로 열을 찾고, 못 찾으면 null
const adapt=async(c,from,to)=>{const H=(await from.rows(c.sheet))[c.head]||[];let i=to.names.indexOf(from.names[c.sheet]);if(i<0&&to.names.length===from.names.length)i=c.sheet;if(i<0)return null;
 const Q=await to.rows(i);if(!clean(H[c.map.text]))return{...structuredClone(c),sheet:i};let best=null,bs=0;
 for(const h of[...new Set([c.head,...Array(30).keys()])]){const r=(Q[h]||[]).map(clean),m={};let s=0;for(const k in c.map){const o=c.map[k],l=o<0?'':clean(H[o]);m[k]=!l?-1:r[o]===l?o:r.indexOf(l);if(m[k]>=0)s++}if(m.text>=0&&(c.map.name<0||m.name>=0)&&s>bs){bs=s;best={sheet:i,head:h,map:m}}}return best};
let upId=null;
const pickFile=id=>{upId=id;$('file').click()};
// 엑셀 한 개를 서재에 넣고 연다. 이미 있던 대본이면 이전 버전으로 남겨 비교한다
const ingest=async(buf,fn,id,ex)=>{let ns;try{ns=await parse(buf)}catch(x){return say(x.message||'파일을 열지 못했습니다')}
 const o=mem.books.get(id),ob=o&&(mem.files.get(id)||o.buf),nm=fn.replace(/\.\w+$/,'');let b={...(o||{}),id,name:nm,at:Date.now(),...ex},ok=true;
 if(ob&&same(ob,buf)){if(!ex)say('바뀐 내용이 없는 파일입니다')}
 else{if(ob&&o.cfg){let c=null;try{c=await adapt(o.cfg,await parse(ob),ns)}catch{}b.prev={cfg:o.cfg,name:o.name,at:Date.now()};b.pend=true;if(c)b.cfg=c;else delete b.cfg;ok=await put('files',id+'|prev',ob)}ok=await put('files',id,buf)&&ok}
 if(mem.files.has(id))delete b.buf;if(!await put('books',id,b)||!ok)say('저장하지 못했습니다. 앱을 닫으면 사라집니다.');try{navigator.storage?.persist?.().catch(()=>{})}catch{}await openBook(b)};
$('file').onchange=async e=>{const f=e.target.files[0],up=upId;e.target.value='';upId=null;if(!f)return;let buf;try{buf=await f.arrayBuffer()}catch{return say('파일을 열지 못했습니다')}const fn=f.name.normalize('NFC'),st=fn.replace(/\.\w+$/,''),b0=st.replace(/\s*\(\d+\)$/,'');let id=up||fn;
 if(!up&&b0!==st&&!mem.books.has(fn)){const o=[...mem.books.values()].find(b=>Share.core.bookKey(b)===b0);if(o){const a=await askSame(o);if(!a)return;if(a==='up')id=o.id}}await ingest(buf,fn,id)};
$('open').onclick=()=>pickFile(null);
$('bDel').onclick=()=>{$('set').close();if(bk.sample)return say('예시 대본은 삭제할 수 없습니다');delId=bk.id;$('delN').textContent=`'${bk.name}'을 내 대본에서 지웁니다. 남긴 의견은 보관되어 같은 대본을 다시 열면 돌아옵니다. 원본 엑셀 파일은 지워지지 않습니다.`;$('del').showModal()};
$('delY').onclick=async()=>{await dropBook(delId);$('del').close();home()};
// ---- 열 선택 화면
let cf,R0;
const col=i=>{let s='';for(i++;i;i=(i-1)/26|0)s=String.fromCharCode(65+(i-1)%26)+s;return s};
const drawMaps=()=>{const H=R0[cf.head]||[],w=Math.max(0,...R0.slice(cf.head,cf.head+300).map(r=>r.length));
 $('head').innerHTML=R0.slice(0,30).map((r,i)=>`<option value="${i}"${i===cf.head?' selected':''}>${i+1}행: ${esc(r.filter(Boolean).slice(0,4).join(', ').slice(0,40)||'(빈 줄)')}</option>`).join('');
 $('maps').innerHTML=F.map(([k,l,d])=>{const c=cf.map[k],ex=c<0?[]:[...new Set(R0.slice(cf.head+1,cf.head+400).map(r=>clean(r[c])).filter(Boolean))].slice(0,3);
 return`<label class="f"><b>${l}</b><select id="m-${k}" data-k="${k}"><option value="-1">사용 안 함</option>${Array.from({length:w},(_,i)=>`<option value="${i}"${i===c?' selected':''}>${col(i)}열 ${esc((H[i]||'').slice(0,30))}</option>`).join('')}</select><small>${c<0?d:'예: '+esc(ex.join(' / ').slice(0,90)||'값 없음')}</small></label>`}).join('')};
const pickSheet=async i=>{R0=await src.rows(i);const h=guessHead(R0);cf={sheet:i,head:h,map:guess(R0,h)};drawMaps()};
const setup=async()=>{$('sheet').innerHTML=src.names.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
 if(bk.cfg&&bk.cfg.sheet<src.names.length){cf=structuredClone(bk.cfg);R0=await src.rows(cf.sheet);drawMaps()}else{let best=0,bs=-1;for(let i=0;i<Math.min(src.names.length,12);i++){const R=await src.rows(i),h=guessHead(R),s=F.filter(f=>(R[h]||[]).some(c=>c.length<30&&hit(c,f[3])>1)).length*1e4+Math.min(R.length,9999);if(s>bs){bs=s;best=i}}await pickSheet(best)}$('sheet').value=cf.sheet;show('setup')};
$('sheet').onchange=e=>pickSheet(+e.target.value).catch(()=>say('시트를 열지 못했습니다'));$('head').onchange=e=>{cf.head=+e.target.value;cf.map=guess(R0,cf.head);drawMaps()};
$('maps').onchange=e=>{cf.map[e.target.dataset.k]=+e.target.value;const id=e.target.id;drawMaps();$(id).focus()};
$('cancel').onclick=()=>bk.cfg?start():home();
$('go').onclick=()=>{if(cf.map.text<0)return say('대사 열을 선택하세요');if(bk.cfg&&bk.cfg.sheet!==cf.sheet){bk.pos=0;bk.cuts={};bk.done=[]}bk.cfg=cf;start()};
