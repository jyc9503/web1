// ---- 의견 나누기. 내 의견의 원본은 bk.notes, 나머지(남의 의견, 모두의 답글·상태, 내가 지운 기록)는 team 저장소에 둔다
// 사람 P = {by, was:[예전 이름], ops, reps, sts, gone, links}. ops 부터는 Map 이다(남의 파일에 __proto__ 같은 키가 있어도 안전하다)
// gone 의 to: 같은 줄에 두 기기가 따로 남긴 의견을 하나로 합쳤을 때, 없어진 쪽이 어디로 갔는지
const Share=(()=>{
 const STS=['','applied','hold','declined'],FAR=4102444800000,SNAP=300,newP=by=>({by,was:[],ops:new Map,reps:new Map,sts:new Map,gone:new Map,links:new Map});
 const uid=()=>{const c=globalThis.crypto;if(c?.randomUUID)return c.randomUUID();const a=new Uint8Array(16);c?.getRandomValues?c.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
 // ---- 검사: 형식이 맞는 값만 남긴다
 const str=(v,n)=>typeof v==='string'?v.replace(/[\0-\x08\x0b-\x1f\x7f]/g,'').slice(0,n):'',num=v=>typeof v==='number'&&v>0?Math.min(Math.floor(v),FAR):0,rid=v=>typeof v==='string'&&/^[\w.-]{6,80}$/.test(v)&&v!=='__proto__'?v:'';
 const name=v=>str(v,200).normalize('NFC').replace(/\s+/g,' ').trim().slice(0,40),key=v=>str(v,300).normalize('NFC').trim(),arr=v=>Array.isArray(v)?v.slice(0,50000):[],road=v=>str(v,600).normalize('NFC').replace(/\\/g,'/').replace(/^(\.?\/)+/,'');
 const cleanOp=o=>{const id=rid(o?.id),book=key(o?.book),sheet=str(o?.sheet,100);if(!id||!book||sheet==='__proto__')return null;const row=num(o.row),path=road(o.path);
  return{id,book,...(path?{path}:{}),sheet,lid:str(o.lid,80),row:row<=1048576?row:0,n:str(o.n,200),t:str(o.t,SNAP),tags:[...new Set(arr(o.tags).slice(0,30).map(t=>str(t,40)).filter(Boolean))],memo:str(o.memo,20000),at:num(o.at),upd:num(o.upd)||num(o.at)}};
 const cleanP=(o,anon)=>{const by=name(o?.by);if(!o||typeof o!=='object'||!by&&!anon)return null;for(const k of['opinions','replies','states','gone','links'])if(o[k]!==undefined&&!Array.isArray(o[k]))return null;const P=newP(by);P.was=[...new Set(arr(o.was).slice(0,20).map(name).filter(w=>w&&w!==by))];
  for(const g of arr(o.gone)){const id=rid(g?.id),to=rid(g?.to);if(id)putGone(P.gone,id,{at:num(g.at),...(to&&to!==id?{to}:{})})}
  for(const x of arr(o.opinions)){const c=cleanOp(x);if(c)putNew(P.ops,c.id,c)}
  for(const r of arr(o.replies)){const id=rid(r?.id),on=rid(r?.on),text=str(r?.text,20000);if(id&&on&&text.trim())putNew(P.reps,id,{id,on,text,at:num(r.at),upd:num(r.upd)||num(r.at)})}
  for(const s of arr(o.states)){const on=rid(s?.on);if(on&&STS.includes(s.st))putSt(P.sts,on,{on,st:s.st,at:num(s.at)})}
  for(const l of arr(o.links)){const book=key(l?.book),to=key(l?.to);if(book&&to)putLink(P.links,{book,path:road(l.path),to,toPath:road(l.toPath),at:num(l.at)})}
  for(const[id,g]of P.gone)if(!g.to){P.ops.delete(id);P.reps.delete(id)}return P};
 // ---- 합치기: 어떤 순서로 몇 번을 합쳐도 결과가 같다
 const newer=(a,b)=>a.upd!==b.upd?a.upd>b.upd:JSON.stringify(a)>JSON.stringify(b);
 const putNew=(M,id,v)=>{const o=M.get(id);if(o&&!newer(v,o))return 0;M.set(id,v);return o?2:1};
 const putSt=(M,on,v)=>{const o=M.get(on);if(o&&(o.at>v.at||o.at===v.at&&o.st>=v.st))return 0;M.set(on,v);return 2};
 const putGone=(M,id,v)=>{const o=M.get(id);if(!o){M.set(id,v);return 1}const to=o.to&&v.to?(o.to<v.to?o.to:v.to):'',at=Math.max(o.at,v.at);if(at===o.at&&to===(o.to||''))return 0;M.set(id,{at,...(to?{to}:{})});return 1};
 const putLink=(M,l)=>{const k=l.book+'\0'+l.path,o=M.get(k);if(!o||l.at>o.at||l.at===o.at&&l.to+'\0'+l.toPath>o.to+'\0'+o.toPath)M.set(k,l)};
 const goal=(G,id)=>{for(let k=0;k<50;k++){const g=G.get(id);if(!g)return id;if(!g.to)return'';id=g.to}return''};
 // 같은 줄의 두 의견을 하나로. 양쪽 기기에서 따로 합쳐도 같은 결과가 나오게 시각과 순서를 내용으로만 정한다
 const join2=(a,b)=>{const[x,y]=(a.at-b.at||(a.id<b.id?-1:1))<0?[a,b]:[b,a],m=x.memo.trim(),n=y.memo.trim();return{tags:[...new Set([...x.tags,...y.tags])],memo:!n||m.includes(n)?x.memo:n.includes(m)?y.memo:m+' / '+n,at:Math.min(a.at,b.at),upd:Math.max(a.upd,b.upd)+1}};
 const mix=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>15,2246822519)^b;b=Math.imul(b^b>>>13,3266489917)^a;return[a,b].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')};
 // 합친 것은 두 id 로 정해지는 새 id 를 쓴다. 한쪽 id 를 그대로 쓰면 그 의견을 다른 기기에서 나중에 고쳤을 때 합친 내용이 밀려난다
 const both=(a,b)=>({op:{...(a.id<b.id?a:b),...(a.path||b.path?{path:(a.id<b.id?a:b).path||a.path||b.path}:{}),...join2(a,b),id:'m-'+mix([a.id,b.id].sort().join(' '))},dead:[a,b]});
 const tab0=()=>({added:0,updated:0,replies:0,states:0});
 // 다른 사람 P 에 새로 받은 Q 를 합친다
 const mergeP=(P,Q)=>{const r=tab0();for(const w of Q.was)if(!P.was.includes(w))P.was.push(w);P.was.sort();
  for(const[id,g]of Q.gone){putGone(P.gone,id,g);if(P.ops.delete(id))r.updated++;if(P.reps.delete(id))r.replies++}for(const l of Q.links.values())putLink(P.links,l);
  for(const[id,v]of Q.ops)if(!P.gone.has(id)){const k=putNew(P.ops,id,v);if(k===1)r.added++;if(k===2)r.updated++}for(const[id,v]of Q.reps)if(!P.gone.has(id)&&putNew(P.reps,id,v))r.replies++;
  for(const[on,v]of Q.sts)if(putSt(P.sts,on,v))r.states++;return r};
 // ---- 파일 모양. 한 기록이 한 줄이고 순서가 늘 같다
 const by3=(...f)=>(a,b)=>{for(const g of f){const x=g(a),y=g(b);if(x!==y)return x<y?-1:1}return 0};
 const fileObj=P=>({app:'script-reader',v:1,by:P.by,...(P.was.length?{was:[...P.was].sort()}:{}),
  opinions:[...P.ops.values()].filter(o=>!P.gone.has(o.id)).map(({id,book,path,sheet,lid,row,n,t,tags,memo,at,upd})=>({id,book,...(path?{path}:{}),sheet,lid,row,n,t,tags,memo,at,upd})).sort(by3(o=>o.book,o=>o.path||'',o=>o.sheet,o=>o.at,o=>o.id)),
  replies:[...P.reps.values()].map(({id,on,text,at,upd})=>({id,on,text,at,upd})).sort(by3(r=>r.on,r=>r.at,r=>r.id)),states:[...P.sts.values()].map(({on,st,at})=>({on,st,at})).sort(by3(s=>s.on)),
  gone:[...P.gone].map(([id,g])=>({id,at:g.at,...(g.to?{to:g.to}:{})})).sort(by3(g=>g.id)),
  ...(P.links.size?{links:[...P.links.values()].map(({book,path,to,toPath,at})=>({book,...(path?{path}:{}),to,...(toPath?{toPath}:{}),at})).sort(by3(l=>l.book,l=>l.path||''))}:{})});
 const text1=o=>'{'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+(k!=='was'&&Array.isArray(v)?v.length?'[\n'+v.map(x=>JSON.stringify(x)).join(',\n')+'\n]':'[]':JSON.stringify(v))).join(',\n').replace(',\n"v"',',"v"').replace(',\n"by"',',"by"')+'}';
 const readFile=t=>{let o;const bad='의견 파일이 아닙니다';if(typeof t!=='string')throw Error(bad);if(t.length>6e7)throw Error('의견 파일이 너무 큽니다');if(/^(<{7}|>{7}) /m.test(t))throw Error('충돌이 난 의견 파일입니다. git에서 먼저 정리하세요.');
  try{o=JSON.parse(t.replace(/^\ufeff/,''))}catch{throw Error(bad)}if(o?.app!=='script-reader')throw Error(bad);if(o.v!==1)throw Error(o.v>1?'새 버전에서 만든 의견 파일입니다. 앱을 업데이트하세요.':bad);
  const L=o.all===undefined?[o]:Array.isArray(o.all)&&o.all.length&&o.all.length<=200?o.all:null,R=L?.map(x=>cleanP(x));if(!R||R.some(x=>!x))throw Error(bad);return R};
 // ---- 대사 찾기
 const snapOf=x=>str(lineTx(x),SNAP),nameOf=x=>str(x.n,200);
 const index=L=>{const id=new Map,tx=new Map,row=new Map,add=(m,k,i)=>m.has(k)?m.get(k).push(i):m.set(k,[i]);L.forEach((x,i)=>{if(x.id)add(id,x.id,i);const t=snapOf(x);if(t)add(tx,nameOf(x)+'\x01'+t,i);row.set(x.row,i)});return{L,id,tx,row,serial:serial(L.filter(x=>x.id).map(x=>[x.id,x.row]))}};
 // ID 가 맞아도 글이 딴판이고 그 열이 순번 같으면 믿지 않는다. strict 는 이미 없어진 줄로 본 의견을 되찾을 때: 글이 딴판인 ID 나 흔한 짧은 대사에 잘못 붙지 않게 한다
 const locate=(o,X,strict)=>{const c=o.lid&&X.id.get(o.lid)||[],same=i=>o.t&&snapOf(X.L[i])===o.t,s=c.filter(same),e=X.tx.get(o.n+'\x01'+o.t)||[];if(s.length===1)return s[0];
  if(c.length===1&&(!X.serial&&!strict||!o.t||alike(grams(snapOf(X.L[c[0]])),grams(o.t))>=.35))return c[0];
  const r=X.row.get(o.row);if(r!==undefined&&same(r)&&(!strict||X.L[r].n===o.n))return r;if(!o.t||!e.length)return-1;if(e.length===1&&o.t.length>5)return e[0];
  // ID 가 있는 대본에서 ID 로 못 찾았으면 지워진 줄이다. 흔한 짧은 대사는 멀리 있는 것에 붙이지 않는다
  if(strict||o.lid&&X.id.size&&!X.serial&&!c.length)return-1;const i=e.reduce((a,b)=>Math.abs(X.L[b].row-o.row)<Math.abs(X.L[a].row-o.row)?b:a);return Math.abs(X.L[i].row-o.row)<=100?i:-1};
 // ---- 지금 상태
 let mine=newP(''),others=new Map,cbs=new Set,nt=0,memo=null,joined=null,last=null,seats=new Map,auto=new Map;
 const ready=load('team').then(()=>{const m=mem.team.get('mine'),n=mine;if(m){m.links||=new Map;mine=m;mergeP(mine,n)}for(const[k,v]of mem.team)if(k.startsWith('p:')){v.links||=new Map;others.set(k.slice(2),v)}seats=mem.team.get('seats')||seats;auto=mem.team.get('auto')||auto;
  for(const M of[mine.sts,mine.gone])for(const k of M.keys())if(k.startsWith('sample-'))M.delete(k);for(const[k,r]of mine.reps)if(r.on.startsWith('sample-'))mine.reps.delete(k);if(!opt.me&&mine.by)opt.me=mine.by;tell()});
 const tell=()=>{memo=null;clearTimeout(nt);nt=setTimeout(()=>{for(const f of[...cbs])try{f()}catch(e){console.error(e)}},0)};
 const keep=async(k,v)=>{const ok=await put('team',k,v);if(!ok)say('저장하지 못했습니다. 앱을 닫으면 사라집니다.');return ok};
 const keepMine=()=>{mine.by=me();return keep('mine',mine)},keepBook=b=>b.sample?Promise.resolve(true):put('books',b.id,b);
 const me=()=>name(opt.me);
 const bookKey=b=>b.key||=key(String(b.id).split('/').pop().replace(/\.\w+$/,'')||b.name);
 // 예전 노트에 id, 고친 시각을 붙이고 done 을 상태로 옮긴다
 const tidy=b=>{let ch=false,st=false;bookKey(b);for(const s in b.notes||{})for(const k in b.notes[s]){const o=b.notes[s][k];if(!o||typeof o!=='object'){delete b.notes[s][k];continue}
   if(!o.id){o.id=(b.sample?'sample-':'')+uid();ch=true}if(o.upd===undefined){o.at||=Date.now();o.upd=o.at;ch=true}o.r??=o.row??(+k||0);o.lid??='';if('done'in o){if(o.done===true){putSt(mine.sts,o.id,{on:o.id,st:'applied',at:o.at||1});st=true}delete o.done;ch=true}}
  if(ch){keepBook(b);memo=null}if(st)keepMine();return b};
 const books=()=>{const L=[...mem.books.values()];if(bk&&!bk.sample&&!L.includes(bk)){const i=L.findIndex(b=>b.id===bk.id);i<0?L.push(bk):L[i]=bk}L.forEach(tidy);return L};
 const opOf=(b,s,o)=>cleanOp({...o,book:o.book||bookKey(b),sheet:s,row:o.r??o.row,tags:o.tags,memo:o.memo||''});
 // 이름이 다른 대본에서 이어 온 의견은 원래 이름(book)을 노트에 적어 둔다. 이름을 바꿔 내보내면 다른 기기의 것과 어긋난다
 const noteOf=({id,book,path,lid,row,n,t,tags,memo,at,upd},k)=>({id,lid,r:row,n,t,tags,memo,at,upd,...(path?{path}:{}),...(k&&book!==k?{book}:{})}),fillNote=(o,op,b)=>{delete o.path;delete o.book;return Object.assign(o,noteOf(op,bookKey(b)))},blank=o=>!o.tags.length&&!o.memo.trim();
 // 저장된 모든 대본에서 내 의견의 자리: id -> {b, s, k, o}
 const places=()=>{const M=new Map;for(const b of books())for(const s in b.notes||{})for(const k in b.notes[s])M.set(b.notes[s][k].id,{b,s,k,o:b.notes[s][k]});return M};
 // 내 의견 전부를 파일 모양으로. 아직 안 연 대본의 것(mine.ops)도 들어간다
 const myP=()=>{const P={by:me(),was:mine.was.filter(w=>w!==me()),ops:new Map,reps:new Map,sts:new Map,gone:new Map([...mine.gone].filter(x=>!x[0].startsWith('sample-'))),links:mine.links},G=goneAll();for(const[id,o]of mine.ops)if(!mine.gone.has(id))P.ops.set(id,o);
  for(const{b,s,o}of places().values())if(!b.sample&&!blank(o)&&!mine.gone.has(o.id)){const c=opOf(b,s,o);if(c)putNew(P.ops,c.id,c)}
  const live=on=>!on.startsWith('sample-')&&(!G.has(on)||G.get(on).to);for(const[id,r]of mine.reps)if(live(r.on))P.reps.set(id,r);for(const[on,s]of mine.sts)if(live(on))P.sts.set(on,s);return P};
 const goneAll=()=>{const G=new Map;for(const P of[mine,...others.values()])for(const[id,g]of P.gone)putGone(G,id,g);return G};
 // 내 다른 기기에서 온 것(또는 백업)을 합친다. 자리를 아는 의견은 바로 고치고, 모르는 것은 mine.ops 에 두었다가 대본을 열 때 붙인다
 const mergeMine=Q=>{const r=tab0(),L=places(),dirty=new Set,stray=[];last=null;
  for(const[id,g]of Q.gone)putGone(mine.gone,id,g);for(const l of Q.links.values())putLink(mine.links,l);
  for(const[id,o]of Q.ops){if(mine.gone.has(id)){stray.push(o);continue}const p=L.get(id);if(p){const cur=opOf(p.b,p.s,p.o);if(cur&&newer(o,cur)){fillNote(p.o,o,p.b);dirty.add(p.b);r.updated++}}else{const k=putNew(mine.ops,id,o);if(k===1)r.added++;if(k===2)r.updated++}}
  for(const[id,p]of L)if(mine.gone.has(id)){stray.push(opOf(p.b,p.s,p.o));delete p.b.notes[p.s][p.k];dirty.add(p.b);r.updated++}
  for(const[id,o]of mine.ops)if(mine.gone.has(id)){stray.push(o);mine.ops.delete(id);r.updated++}
  // 합쳐져 없어진 의견을 다른 기기에서 그 뒤에 고쳤으면, 고친 내용을 합쳐진 쪽에 더한다
  for(const o of stray){const g=o&&mine.gone.get(o.id);if(!g?.to||o.upd<=g.at)continue;const to=goal(mine.gone,o.id),p=L.get(to),q=mine.ops.get(to),c=p?opOf(p.b,p.s,p.o):q;if(!c)continue;const j=join2(c,o);if(p){Object.assign(p.o,j);dirty.add(p.b)}else mine.ops.set(to,{...q,...j});mine.gone.set(o.id,{...g,at:o.upd});r.updated++}
  for(const[id,v]of Q.reps)if(!mine.gone.has(id)){if(putNew(mine.reps,id,v))r.replies++}for(const id of mine.gone.keys())if(mine.reps.delete(id))r.replies++;
  for(const[on,v]of Q.sts)if(putSt(mine.sts,on,v))r.states++;
  const w=new Set([...mine.was,...Q.was]);w.delete(me());mine.was=[...w].sort();if(joined?.bk===bk&&joined?.items===items)join();return Promise.all([...[...dirty].map(keepBook),keepMine()]).then(()=>r)};
 const sheetOf=()=>src.names[bk.cfg.sheet],inSheet=o=>o.sheet===sheetOf()||!src.names.includes(o.sheet);
 // ---- 어느 대본의 의견인가. 이름(key)으로 맞추고, 같은 이름이 여럿이면 폴더 경로(path)와 대사 글로 가린다
 // files 는 20-team.js 의 폴더 목록(PC 에만 있다)
 const disk=()=>typeof files==='undefined'||!files?[]:files.map(f=>road(f.path)),pathOf=b=>road(b.path),stemOf=p=>key(p.split('/').pop().replace(/\.\w+$/,''));
 const moved=(b,D)=>b!==bk&&!!b.path&&D.length>0&&!D.includes(pathOf(b));
 const scene=()=>{const D=disk(),docs=[],paths=new Map,put=(k,p)=>{if(p)(paths.get(k)||paths.set(k,new Set).get(k)).add(p)};for(const b of books())if(!moved(b,D))docs.push({key:bookKey(b),path:pathOf(b),b});for(const p of D)if(!docs.some(d=>d.path===p))docs.push({key:stemOf(p),path:p});
  for(const P of[mine,...others.values()])for(const o of P.ops.values())put(o.book,o.path);for(const b of books())for(const s in b.notes||{})for(const o of Object.values(b.notes[s]))put(o.book||bookKey(b),o.path);const links=new Map;for(const P of others.values())for(const l of P.links.values())putLink(links,l);
  // 가는 길에 남이 이어 준 것이 끼면 own=false
  const walk=(k,p)=>{let own=true,hop=0;const seen=[];for(;;){const id=k+'\0'+p;const c=seen.findIndex(s=>s.id===id);if(c>=0){const m=seen.slice(c).sort(by3(s=>s.id))[0];return{k:m.k,p:m.p,own,hop}}seen.push({id,k,p});const a=mine.links.get(id)||auto.get(id),l=a||links.get(id);if(!l||hop>50)return{k,p,own,hop};if(!a)own=false;k=l.to;p=l.toPath;hop++}};
  const byK=new Map;for(const d of docs)(byK.get(d.key)||byK.set(d.key,[]).get(d.key)).push(d);const has=(k,p)=>!!byK.get(k)?.some(d=>d.path===p),amb=k=>{const L=byK.get(k)||[];return L.length>1||!L.some(d=>d.path)&&(paths.get(k)?.size||0)>1};
  const base=(k,p,dk,dp)=>k!==dk?0:p&&p===dp?2:p?has(k,p)?0:1:amb(k)?1:2,lone=(k,p)=>!!p||(byK.get(k)||[]).filter(d=>!d.path).length<2;
  // 2: 이 대본의 것, 1: 글이 맞으면 이 대본의 것, 0: 아니다
  const via=(o,d)=>{if(!mine.links.size&&!links.size&&!auto.size)return 0;const a=walk(o.book,o.path||''),b=walk(d.key,d.path);if(!a.hop&&!b.hop)return 0;const m=a.k===b.k&&a.p===b.p&&lone(a.k,a.p)?2:base(a.k,a.p,b.k,b.p);return a.own&&b.own?m:Math.min(m,1)};
  const level=(o,d)=>{const l=base(o.book,o.path||'',d.key,d.path);return l>1?l:Math.max(l,via(o,d))};
  return{docs,level,via,D}};
 const docOf=b=>({key:bookKey(b),path:pathOf(b),b});
 const sure=(o,X)=>{const i=o.t?locate(o,X,true):-1;return i<0||o.t.length<6&&o.lid&&X.id.size&&!X.id.has(o.lid)||snapOf(X.L[i])!==o.t?-1:i};
 // ---- 이름이 달라도 같은 대본인가. 길고 영문·숫자가 섞인 ID 가 거의 다 있고 글도 대부분 그대로일 때만. ID 가 없으면 긴 대사 넷 이상이 거의 다 그대로여야 한다
 // 이 기기에서 알아본 것(auto)이라 links 와 달리 내보내지 않는다. 사람이 이은 것이 먼저다
 const KEY=/^(?=.*\d)(?=.*[a-z])[\w.:-]{10,80}$/i,doubt=new Set;
 const kin=(L,at)=>{let id=0,eq=0,big=0,key=0,tx=0;const T=new Set;for(const o of L){const X=at(o),c=X?.id.get(o.lid)||[];if(!X)continue;if(KEY.test(o.lid)&&X.id.size){key++;if(c.length===1){id++;if(snapOf(X.L[c[0]])===o.t){eq++;if(o.t.length>5)big++}}}else if((!o.lid||!X.id.size)&&X.tx.has(o.n+'\x01'+o.t)){tx++;if(o.t.length>9)T.add(o.t)}}
  const n=L.length;return n>0&&(key>=n*.8&&id>=key*.9&&eq>=key*.6&&big>0||T.size>3&&tx>=n*.9)};
 const homeless=C=>{const G=new Map,at=places();for(const{o}of everyOp()){const p=at.get(o.id);if(p&&!moved(p.b,C.D))continue;const k=o.book+'\0'+(o.path||'');let g=G.get(k);if(g===undefined)G.set(k,g=C.docs.some(d=>C.level(o,d)>0)?null:[]);g?.push(o)}for(const[k,g]of G)if(!g)G.delete(k);return G};
 const adopt=(o,b)=>{auto.set(o.book+'\0'+(o.path||''),{book:o.book,path:o.path||'',to:bookKey(b),toPath:pathOf(b)});put('team','auto',auto)};
 // 열린 시트에 놓을 의견만 고른다. 경로가 다른 묶음은 절반 넘게 글이 맞으면 폴더를 옮긴 같은 대본으로 본다
 const mineOf=(L,X,C,b=bk,on=inSheet)=>{const d=docOf(b),out=[],G=new Map;for(const o of L){if(!on(o))continue;const l=C.level(o,d);if(!l)continue;if(l>1||seats.get(o.id)===b.id){out.push(o);continue}const g=G.get(o.book+'\0'+(o.path||''))||{p:o.path,L:[],hit:new Set};G.set(o.book+'\0'+(o.path||''),g);g.L.push(o);if(sure(o,X)>=0)g.hit.add(o)}
  for(const g of G.values())out.push(...(g.p&&g.hit.size*2>=g.L.length?g.L:g.hit));return out};
 // 시트마다 어느 파일에서 자리를 확인했는지 적어 둔다. 파일이 바뀌었으면 행 번호를 믿지 않는다
 const stamps=new WeakMap,stampOf=b=>{const f=mem.files.get(b.id)||b.buf;if(!f)return'';if(!stamps.has(f)){const u=new Uint8Array(f.buffer||f);stamps.set(f,u.length+'-'+Backup.crc(u))}return stamps.get(f)},mark=(b,s)=>{const v=stampOf(b);if((b.vers||={})[s]===v)return false;b.vers[s]=v;return true};
 // 열린 대본에 보관하던 내 의견을 붙이고, 없어진 줄의 의견은 다시 찾아본다
 const join=all=>{if(!bk?.cfg||!src||!items.length)return;tidy(bk);const X=index(items);if(!bk.sample)for(const[k,L]of homeless(scene())){const Q=L.filter(inSheet);if(!doubt.has(k)&&kin(Q,()=>X))adopt(L[0],bk)}const s0=sheetOf(),N=(bk.notes||={})[s0]||={},C=scene();let ch=false,mv=false;
  const v0=bk.vers?.[s0],safe=!all&&(bk.sample||(v0!==undefined?v0===stampOf(bk):!bk.prev||src.names[bk.prev.cfg?.sheet]===s0));
  // 폴더에서 사라진 같은 이름 대본(옮긴 것)에 있던 내 의견을 가져온다
  for(const b of books())if(!b.sample&&moved(b,C.D)&&bookKey(b)===bookKey(bk)&&Object.values(b.notes||{}).some(M=>Object.keys(M).length)){for(const s in b.notes)for(const o of Object.values(b.notes[s])){const c=opOf(b,s,o);if(c&&!blank(o))putNew(mine.ops,c.id,c)}b.notes={};keepBook(b);mv=true}
  // 이름이 바뀌어 이어진 대본에 있던 내 의견도 가져온다. 파일이 아직 있거나 남이 이은 것이면 글이 맞는 것만
  for(const b of books())if(!b.sample&&b!==bk){const gone=moved(b,C.D);if(!gone&&C.D.length)continue;let hit=false;for(const s in b.notes)for(const[k,v]of Object.entries(b.notes[s])){const c=opOf(b,s,v);if(!c||blank(v)||!inSheet(c))continue;const l=C.via(c,docOf(bk));if(!l||!(l>1&&gone)&&sure(c,X)<0)continue;putNew(mine.ops,c.id,c);delete b.notes[s][k];hit=mv=true}if(hit)keepBook(b)}
  const seat=(o,strict,old)=>{const i=locate(o,X,strict),k=i<0?'':items[i].row;if(i<0){if(old)return false;N[`x${o.row}-${o.id}`]={...noteOf(o,bookKey(bk)),gone:true,row:o.row};return true}
   if(!N[k]){N[k]=noteOf(o,bookKey(bk));return true}const d=both(opOf(bk,s0,N[k]),o);fillNote(N[k],d.op,bk);for(const x of d.dead)mine.gone.set(x.id,{at:x.upd,to:d.op.id});mv=true;return true};
  if(!safe){const O=Object.entries(N).filter(x=>!x[1].gone);for(const[k]of O)delete N[k];for(const[k,v]of O){const o=opOf(bk,s0,v);if(o)seat({...o,row:+k||o.row})}ch=ch||O.length>0}
  const d0=docOf(bk);for(const k in N)if(N[k].gone){const o=opOf(bk,s0,N[k]),v=N[k];delete N[k];if(o&&seat(o,true,true))ch=true;else if(o&&!bk.sample&&C.level(o,d0)<(o.path?2:1)){mine.ops.set(o.id,o);ch=mv=true}else N[k]=v}
  // 대본 목록을 다 읽기 전에 가져온 것은 이미 붙어 있는 의견과 같은 것일 수 있다
  const own=new Map(Object.values(N).map(o=>[o.id,o]));
  for(const o of bk.sample?[]:mineOf([...mine.ops.values()],X,C)){const id=o.id;mine.ops.delete(id);const c=own.get(id);if(c){if(newer(o,opOf(bk,s0,c)))fillNote(c,o,bk)}else if(!mine.gone.has(id))seat(o);ch=mv=true}
  for(const k in N)if(mine.gone.has(N[k].id)){delete N[k];ch=true}
  for(const k in N){const o=N[k],x=!o.gone&&items[X.row.get(+k)];let up=false;if(x&&!o.t&&!o.lid){o.n=x.n;o.t=lineTx(x);o.lid=x.id;up=true}if(x&&x.id&&!o.lid&&str(o.t,SNAP)===snapOf(x)){o.lid=x.id;up=true}if(bk.path&&!o.gone&&!o.path&&!o.book){o.path=pathOf(bk);up=true}if(up){o.upd++;ch=true}}
  if(mark(bk,s0))ch=true;
  if(ch){keepBook(bk);memo=null;tell()}if(mv)keepMine()};
 // 대본을 연 뒤(새 버전이면 migrate 다음에) 부른다. 그 전에는 items 가 앞 대본의 것일 수 있어 붙이지 않는다.
 // 비교에 실패해 pend 가 남아 있으면 의견마다 ID 와 글로 자리를 다시 찾는다
 const shareOpen=async()=>{await ready;if(!bk?.cfg)return;const p=bk.pend;if(p)bk.pend=false;joined={bk,items};join(p);if(p)keepBook(bk);memo=null};
 // ---- 화면에서 쓰는 것
 const view=()=>{if(!bk?.cfg||!src)return{L:[],M:new Map};if(memo&&memo.items===items&&memo.bk===bk)return memo;tidy(bk);const X=index(items),G=goneAll(),me1=me(),O=new Map,N=bk.notes?.[sheetOf()]||{},C=scene();let sat=false;
  for(const k in N){const o=N[k];if(!blank(o))O.set(o.id,{o,k,p:mine,i:o.gone?-1:X.row.get(+k)??-1})}
  for(const p of bk.sample?[]:others.values()){const L=[...p.ops.values()].filter(o=>!G.has(o.id)&&!blank(o)&&inSheet(o)),A=new Set(mineOf(L,X,C));for(const o of L){if(A.has(o)){if(seats.get(o.id)!==bk.id){seats.set(o.id,bk.id);sat=true}}else if(seats.get(o.id)===bk.id){seats.delete(o.id);sat=true}}for(const o of A){const q=O.get(o.id);if(q&&(q.p===mine||(o.upd===q.o.upd?!p.was.includes(q.p.by):o.upd<q.o.upd)))continue;O.set(o.id,{o,p})}}if(sat)put('team','seats',seats);
  const R=new Map,T=new Map,seen=new Set,who=p=>p===mine?me1:p.by;
  for(const p of[mine,...others.values()]){for(const r of p.reps.values())if(!seen.has(r.id)&&!G.has(r.id)){seen.add(r.id);const on=goal(G,r.on);if(on)(R.get(on)||R.set(on,[]).get(on)).push({id:r.id,by:who(p),mine:p===mine,text:r.text,at:r.at})}
   for(const s of p.sts.values()){const on=goal(G,s.on),q=on&&T.get(on);if(on&&(!q||s.at>q.at||s.at===q.at&&(s.st>q.st)))T.set(on,{...s,by:who(p)})}}
  const L=[...O.values()].map(({o,k,p,i})=>{i??=locate(o,X);const s=T.get(o.id);return{id:o.id,by:who(p),mine:p===mine,tags:[...o.tags],memo:o.memo,at:o.at,upd:o.upd,st:s?.st||'',stBy:s?.by||'',stAt:s?.at||0,i,lost:i<0,snap:{row:p===mine?o.r??o.row??0:o.row,n:o.n||'',t:o.t||''},...(p===mine?{sheet:sheetOf(),key:k}:{}),replies:(R.get(o.id)||[]).sort(by3(r=>r.at,r=>r.id))}})
   .sort(by3(t=>t.lost?1e9+t.snap.row:t.i,t=>t.mine?0:1,t=>t.at,t=>t.id)),M=new Map;for(const t of L)if(t.i>=0)M.has(t.i)?M.get(t.i).push(t):M.set(t.i,[t]);
  // 화면이 노트를 직접 고친 뒤 바로 물어도 맞게, 한 번 그리는 동안만 기억한다
  memo={L,M,items,bk};const m=memo;setTimeout(()=>{if(memo===m)memo=null},0);return m};
 const threads=()=>view().L,threadsAt=i=>view().M.get(i)||[];
 const people=()=>{const M=new Map;for(const t of threads()){const o=M.get(t.by)||{name:t.by,count:0,at:0};o.count++;o.at=Math.max(o.at,t.upd);M.set(t.by,o)}return[...M.values()].sort((a,b)=>(b.name===me())-(a.name===me())||by3(x=>x.name)(a,b))};
 const names=()=>[...new Set([me(),...others.keys()])].filter(Boolean).sort();
 const touch=(o,x)=>{if(mine.gone.has(o.id))delete o.id;
  // 분류를 바꾸느라 잠깐 비워 지워진 의견은, 아직 내보내기 전이면 같은 의견으로 잇는다(답글이 떨어지지 않게)
  if(!o.id&&last&&x&&last.bk===bk?.id&&last.sheet===sheetOf()&&last.row===x.row){o.id=last.id;o.at=last.at;mine.gone.delete(o.id);keepMine()}last=null;
  o.id||=(bk?.sample?'sample-':'')+uid();o.tags||=[];o.memo||='';o.at||=Date.now();o.upd=Math.max(Date.now(),(o.upd||0)+1);delete o.done;if(x){o.lid=x.id||'';o.n=x.n;o.t=lineTx(x);o.r=x.row;if(bk?.path&&!o.book)o.path=pathOf(bk)}else{o.lid??='';o.r??=o.row??0}tell();return o};
 const dropNote=(sheet,row)=>{const N=bk?.notes?.[sheet],o=N?.[row];if(!o)return Promise.resolve();delete N[row];tell();const W=[keepBook(bk)];if(o.id){mine.ops.delete(o.id);mine.gone.set(o.id,{at:Date.now()});last={bk:bk.id,sheet,row:+row,id:o.id,at:o.at};if(!bk.sample)W.push(keepMine())}return Promise.all(W)};
 const addReply=async(on,text)=>{text=str(text,20000).trim();if(!text||!rid(on))return;await ready;const at=Math.max(Date.now(),...(threads().find(t=>t.id===on)?.replies||[]).map(r=>r.at+1)),id=uid();mine.reps.set(id,{id,on,text,at,upd:at});tell();await keepMine();return id};
 const delReply=async id=>{await ready;if(!mine.reps.delete(id))return;mine.gone.set(id,{at:Date.now()});tell();await keepMine()};
 // 시계가 늦은 기기에서 눌러도 지금 보이는 상태보다 나중이 되게 한다
 const setState=async(on,st)=>{if(!STS.includes(st)||!rid(on))return;await ready;const t=threads().find(t=>t.id===on);mine.sts.set(on,{on,st,at:Math.max(Date.now(),(t?.stAt||0)+1,(mine.sts.get(on)?.at||0)+1)});tell();await keepMine()};
 const setMe=async v=>{await ready;const n=name(v),o=me();if(!n)throw Error('이름을 입력하세요');if(n!==o){if(o&&!mine.was.includes(o))mine.was.push(o);opt.me=n;try{localStorage.setItem('sr-opt',JSON.stringify(opt))}catch{}}
  mine.was=mine.was.filter(w=>w!==n).sort();const p=others.get(n);if(p){others.delete(n);rm('team','p:'+n);await mergeMine(p)}await keepMine();tell();return n};
 const need=()=>{if(!me())throw Error('이름을 먼저 정하세요')};
 const exportMine=()=>{need();last=null;return text1(fileObj(myP()))+'\n'};
 const exportAll=()=>{need();last=null;return'{"app":"script-reader","v":1,"all":[\n'+[myP(),...others.values()].sort(by3(p=>p.by)).map(p=>text1(fileObj(p))).join(',\n')+'\n]}\n'};
 const take=async L=>{const r={people:[],...tab0()};for(const Q of L){let a;if(me()&&Q.by===me())a=await mergeMine(Q);else{const P=others.get(Q.by)||newP(Q.by);a=mergeP(P,Q);others.set(Q.by,P);await keep('p:'+Q.by,P)}if(!r.people.includes(Q.by))r.people.push(Q.by);for(const k in a)r[k]+=a[k]}tell();return r};
 const importText=async t=>{const L=readFile(t);await ready;const r=await take(L);await probe();return r};
 // 대본을 지울 때: 기본은 의견을 보관해 내 의견 파일에서 빠지지 않게 한다. forever 면 팀에서도 지운다
 const dropBook=async(id,forever)=>{await ready;const b=mem.books.get(id);if(!b)return;tidy(b);for(const s in b.notes||{})for(const o of Object.values(b.notes[s])){const c=opOf(b,s,o);if(!c)continue;if(forever)mine.gone.set(c.id,{at:Date.now()});else if(!blank(o)&&!mine.gone.has(c.id))putNew(mine.ops,c.id,c)}
  if(forever)for(const[i,o]of[...mine.ops])if(scene().level(o,docOf(b))>1){mine.ops.delete(i);mine.gone.set(i,{at:Date.now()})}await keepMine();await rm('books',id);await rm('files',id);await rm('files',id+'|prev');tell()};
 // 이 대본의 다른 시트에 있는 의견과, 이 기기의 어느 대본에도 맞지 않는 의견
 const everyOp=()=>{const G=goneAll(),M=new Map;for(const P of[myP(),...others.values()])for(const o of P.ops.values())if(!G.has(o.id)&&!blank(o)){const q=M.get(o.id);if(!q||newer(o,q.o))M.set(o.id,{o,by:P.by})}return[...M.values()]};
 const elsewhere=()=>{const C=scene(),S=new Map,O=new Map,open=bk?.cfg&&src&&!bk.sample,d=open&&docOf(bk),now=new Set(open?threads().map(t=>t.id):[]),at=new Map([...places()].map(([id,p])=>[id,p.b]));
  for(const{o,by}of everyOp()){const own=at.get(o.id);if(open&&!inSheet(o)&&(own?own===bk:C.level(o,d)>1))S.set(o.sheet,(S.get(o.sheet)||0)+1);
   if(own&&!moved(own,C.D)||now.has(o.id)||C.docs.some(d=>{const l=C.level(o,d);return l>1||l&&(!d.b||seats.get(o.id)===d.b.id)}))continue;const k=o.book+'\0'+(o.path||''),g=O.get(k)||{key:o.book,path:o.path||'',count:0,names:[]};O.set(k,g);g.count++;if(!g.names.includes(by))g.names.push(by)}
  return{sheets:open?src.names.filter(n=>S.has(n)).map(name=>({name,count:S.get(name)})):[],others:[...O.values()].map(g=>({...g,names:g.names.sort()})).sort(by3(g=>g.key,g=>g.path))}};
 // 대본마다 그 대본의 것으로 확인된 의견들(지운 것, 빈 것 제외). 서재에서 수를 셀 때 쓴다
 const opsByBook=()=>{const C=scene(),M=new Map(books().map(b=>[b,[]])),D=books().map(docOf),at=new Map([...places()].map(([id,p])=>[id,p.b]));for(const{o}of everyOp()){const own=at.get(o.id);if(own){M.get(own)?.push(o);continue}for(const d of D){const l=C.level(o,d);if(l>1||l&&seats.get(o.id)===d.b.id)M.get(d.b).push(o)}}return M};
 const linkBook=async(k,p)=>{await ready;k=key(k);p=road(p||'');if(!k||!bk?.cfg||bk.sample)return;const to=bookKey(bk),toPath=pathOf(bk);if(k!==to||p!==toPath){const old=mine.links.get(k+'\0'+p);putLink(mine.links,{book:k,path:p,to,toPath,at:Math.max(Date.now(),(old?.at||0)+1)})}
  // 이름이 같은 대본이 여럿이면 이름만으로는 못 가리므로, 고른 의견들이 이 대본의 것임을 적어 둔다
  const C=scene(),d=docOf(bk);for(const{o}of everyOp())if(o.book===k&&(o.path||'')===p&&C.level(o,d)===1)seats.set(o.id,bk.id);put('team','seats',seats);if(joined?.bk===bk&&joined.items===items)join();tell();await keepMine()};
 // ---- 열지 않은 대본의 글로 확인하기
 const sheetAt=async(S,b,n)=>{const i=S.names.indexOf(n),R=await S.rows(i<0?b?.cfg?.sheet??0:i);let c=b?.cfg&&(i<0||i===b.cfg.sheet)?b.cfg:b?.per?.[n]?.cfg;if(!c){const h=guessHead(R);c={head:h,map:guess(R,h)}}return index(c.map.text<0?[]:build(R,c))};
 const bySheet=(L,S)=>{const M=new Map;for(const o of L){const n=S.names.includes(o.sheet)?o.sheet:'';(M.get(n)||M.set(n,[]).get(n)).push(o)}return M};
 // 이름이 다른 의견 묶음이 저장된 대본 가운데 꼭 하나와 맞으면 그 대본의 것으로 한다
 const match=async()=>{const G=homeless(scene());for(const[k,L]of G){const hit=[];for(const b of books().sort((a,b)=>b.at-a.at).slice(0,30)){const f=!b.sample&&b.cfg&&(mem.files.get(b.id)||b.buf);if(!f||no.has(k+'\0'+L.length+'\0'+b.id+stampOf(b)))continue;try{const S=await parse(f),M=new Map;for(const n of bySheet(L,S).keys())M.set(n,await sheetAt(S,b,n));if(kin(L,o=>M.get(S.names.includes(o.sheet)?o.sheet:'')))hit.push(b);else no.add(k+'\0'+L.length+'\0'+b.id+stampOf(b))}catch{}}
   doubt.delete(k);if(hit.length===1){adopt(L[0],hit[0]);tell()}else if(hit.length)doubt.add(k)}if(joined?.bk===bk&&joined?.items===items&&G.size)join()},no=new Set;
 // 글이 맞아야 붙는 의견을 저장된 대본과 맞춰 본다. 대본을 열기 전에도 수를 세고, 연결되지 않은 의견으로 잘못 알리지 않게 한다
 const tried=new Set,probe=async()=>{await match();const C=scene(),at=places(),L=everyOp().map(x=>x.o).filter(o=>!seats.has(o.id)&&(!at.has(o.id)||moved(at.get(o.id).b,C.D)));let hit=false;
  for(const{b}of L.length?C.docs:[]){const f=b&&!b.sample&&b.cfg&&(mem.files.get(b.id)||b.buf);if(!f)continue;const d=docOf(b),O=L.filter(o=>C.level(o,d)===1),T=O.map(o=>b.id+'\0'+stampOf(b)+'\0'+o.id);if(T.every(t=>tried.has(t)))continue;T.forEach(t=>tried.add(t));
   try{const S=await parse(f);for(const[n,Q]of bySheet(O,S)){const X=await sheetAt(S,b,n);for(const o of mineOf(Q,X,C,b,()=>true)){seats.set(o.id,b.id);hit=true}}}catch{}}
  if(hit){put('team','seats',seats);tell()}};
 // 묶음 G=[{key,path}] 의 의견 가운데 글이 대본 S 에 있는 것이 몇 개인가. 잇기 전에 묻는 데 쓴다
 const fit=async(G,S,b)=>{const K=new Set(G.map(g=>key(g.key)+'\0'+road(g.path||''))),L=everyOp().map(x=>x.o).filter(o=>o.t&&K.has(o.book+'\0'+(o.path||'')));let hit=0;
  for(const[n,Q]of bySheet(L,S)){const X=await sheetAt(S,b,n);for(const o of Q)if(X.tx.has(o.n+'\x01'+o.t)||(X.id.get(o.lid)||[]).some(i=>alike(grams(snapOf(X.L[i])),grams(o.t))>=.35))hit++}return{n:L.length,hit}};
 // ---- 잇기 되돌리기: 잇기 전의 기록을 통째로 들고 있다가 되돌린다. end() 뒤에 남기거나 받은 것은 다시 더한다.
 // 이은 기록이 밖으로 나간 뒤에는 되돌려도 다시 들어오므로, 되돌릴 수 있는 동안은 내보내지 않는다(20-team.js)
 const hold=()=>{const B=books().map(b=>[b.id,structuredClone(b),mem.files.get(b.id),mem.files.get(b.id+'|prev')]),m=structuredClone(mine),s=new Map(seats),au=new Map(auto),K=['ops','reps','sts','gone','links'],ver=v=>v.upd??v.at;let end=null;
  return{end(){const P=myP();end=Object.fromEntries(K.map(k=>[k,new Map([...P[k]].map(([i,v])=>[i,ver(v)]))]))},
   // full: 파일까지 바뀌어 통째로 되돌릴 대본의 id
   async undo(full){const P=myP(),Q=newP(me()),W=[],was=mine.was;let n=0;if(end)for(const k of K)for(const[i,v]of P[k])if(end[k].get(i)!==ver(v)){Q[k].set(i,v);n++}
    mine={...m,was};seats=s;auto=au;put('team','auto',auto);last=null;const now=new Map(books().map(b=>[b.id,b]));
    for(const[id,b,f,p]of B){const c=now.get(id);if(c&&id!==full){if(JSON.stringify([c.notes,c.vers])!==JSON.stringify([b.notes,b.vers])){for(const k of['notes','vers'])if(b[k])c[k]=b[k];else delete c[k];W.push(keepBook(c))}continue}
     W.push(put('books',id,b));if(f)W.push(put('files',id,f));W.push(p?put('files',id+'|prev',p):rm('files',id+'|prev'))}
    memo=null;W.push(put('team','seats',seats),n?mergeMine(Q):keepMine());tell();await Promise.all(W)}}};
 const onShareChange=f=>{cbs.add(f);return()=>cbs.delete(f)};
 return{me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook,elsewhere,linkBook,ready,
  core:{newP,cleanP,mergeP,readFile,index,locate,both,join2,fileObj,text1,tidy,cleanOp,noteOf,opsByBook,probe,fit,hold,mark,road,myP,mergeMine,take,bookKey,books,str,num,key,blank,others:()=>others,mine:()=>mine}}})();
const{me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook,elsewhere,linkBook}=Share;
