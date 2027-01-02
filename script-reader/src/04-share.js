// ---- 의견 나누기. 내 의견의 원본은 bk.notes, 나머지(남의 의견, 모두의 답글·상태, 내가 지운 기록)는 team 저장소에 둔다
// 사람 P = {by, was:[예전 이름], ops, reps, sts, gone}. 뒤의 넷은 Map 이다(남의 파일에 __proto__ 같은 키가 있어도 안전하다)
// gone 의 to: 같은 줄에 두 기기가 따로 남긴 의견을 하나로 합쳤을 때, 없어진 쪽이 어디로 갔는지
const Share=(()=>{
 const STS=['','applied','hold','declined'],FAR=4102444800000,SNAP=300,newP=by=>({by,was:[],ops:new Map,reps:new Map,sts:new Map,gone:new Map});
 const uid=()=>{const c=globalThis.crypto;if(c?.randomUUID)return c.randomUUID();const a=new Uint8Array(16);c?.getRandomValues?c.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
 // ---- 검사: 형식이 맞는 값만 남긴다
 const str=(v,n)=>typeof v==='string'?v.replace(/[\0-\x08\x0b-\x1f\x7f]/g,'').slice(0,n):'',num=v=>typeof v==='number'&&v>0?Math.min(Math.floor(v),FAR):0,rid=v=>typeof v==='string'&&/^[\w.-]{6,80}$/.test(v)&&v!=='__proto__'?v:'';
 const name=v=>str(v,200).normalize('NFC').replace(/\s+/g,' ').trim().slice(0,40),key=v=>str(v,300).normalize('NFC').trim(),arr=v=>Array.isArray(v)?v.slice(0,50000):[];
 const cleanOp=o=>{const id=rid(o?.id),book=key(o?.book),sheet=str(o?.sheet,100);if(!id||!book||sheet==='__proto__')return null;const row=num(o.row);
  return{id,book,sheet,lid:str(o.lid,80),row:row<=1048576?row:0,n:str(o.n,200),t:str(o.t,SNAP),tags:[...new Set(arr(o.tags).slice(0,30).map(t=>str(t,40)).filter(Boolean))],memo:str(o.memo,20000),at:num(o.at),upd:num(o.upd)||num(o.at)}};
 const cleanP=(o,anon)=>{const by=name(o?.by);if(!o||typeof o!=='object'||!by&&!anon)return null;for(const k of['opinions','replies','states','gone'])if(o[k]!==undefined&&!Array.isArray(o[k]))return null;const P=newP(by);P.was=[...new Set(arr(o.was).slice(0,20).map(name).filter(w=>w&&w!==by))];
  for(const g of arr(o.gone)){const id=rid(g?.id),to=rid(g?.to);if(id)putGone(P.gone,id,{at:num(g.at),...(to&&to!==id?{to}:{})})}
  for(const x of arr(o.opinions)){const c=cleanOp(x);if(c)putNew(P.ops,c.id,c)}
  for(const r of arr(o.replies)){const id=rid(r?.id),on=rid(r?.on),text=str(r?.text,20000);if(id&&on&&text.trim())putNew(P.reps,id,{id,on,text,at:num(r.at),upd:num(r.upd)||num(r.at)})}
  for(const s of arr(o.states)){const on=rid(s?.on);if(on&&STS.includes(s.st))putSt(P.sts,on,{on,st:s.st,at:num(s.at)})}
  for(const[id,g]of P.gone)if(!g.to){P.ops.delete(id);P.reps.delete(id)}return P};
 // ---- 합치기: 어떤 순서로 몇 번을 합쳐도 결과가 같다
 const newer=(a,b)=>a.upd!==b.upd?a.upd>b.upd:JSON.stringify(a)>JSON.stringify(b);
 const putNew=(M,id,v)=>{const o=M.get(id);if(o&&!newer(v,o))return 0;M.set(id,v);return o?2:1};
 const putSt=(M,on,v)=>{const o=M.get(on);if(o&&(o.at>v.at||o.at===v.at&&o.st>=v.st))return 0;M.set(on,v);return 2};
 const putGone=(M,id,v)=>{const o=M.get(id);if(!o){M.set(id,v);return 1}const to=o.to&&v.to?(o.to<v.to?o.to:v.to):'',at=Math.max(o.at,v.at);if(at===o.at&&to===(o.to||''))return 0;M.set(id,{at,...(to?{to}:{})});return 1};
 const goal=(G,id)=>{for(let k=0;k<50;k++){const g=G.get(id);if(!g)return id;if(!g.to)return'';id=g.to}return''};
 // 같은 줄의 두 의견을 하나로. 양쪽 기기에서 따로 합쳐도 같은 결과가 나오게 시각과 순서를 내용으로만 정한다
 const join2=(a,b)=>{const[x,y]=(a.at-b.at||(a.id<b.id?-1:1))<0?[a,b]:[b,a],m=x.memo.trim(),n=y.memo.trim();return{tags:[...new Set([...x.tags,...y.tags])],memo:!n||m.includes(n)?x.memo:n.includes(m)?y.memo:m+' / '+n,at:Math.min(a.at,b.at),upd:Math.max(a.upd,b.upd)+1}};
 const mix=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>15,2246822519)^b;b=Math.imul(b^b>>>13,3266489917)^a;return[a,b].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')};
 // 합친 것은 두 id 로 정해지는 새 id 를 쓴다. 한쪽 id 를 그대로 쓰면 그 의견을 다른 기기에서 나중에 고쳤을 때 합친 내용이 밀려난다
 const both=(a,b)=>({op:{...a,...join2(a,b),id:'m-'+mix([a.id,b.id].sort().join(' '))},dead:[a,b]});
 // 다른 사람 P 에 새로 받은 Q 를 합친다
 const mergeP=(P,Q)=>{const r={added:0,updated:0};for(const w of Q.was)if(!P.was.includes(w))P.was.push(w);P.was.sort();
  for(const[id,g]of Q.gone){putGone(P.gone,id,g);if(P.ops.delete(id)|P.reps.delete(id))r.updated++}
  for(const[M,N]of[[P.ops,Q.ops],[P.reps,Q.reps]])for(const[id,v]of N)if(!P.gone.has(id)){const k=putNew(M,id,v);if(k===1)r.added++;if(k===2)r.updated++}
  for(const[on,v]of Q.sts)if(putSt(P.sts,on,v))r.updated++;return r};
 // ---- 파일 모양. 한 기록이 한 줄이고 순서가 늘 같다
 const by3=(...f)=>(a,b)=>{for(const g of f){const x=g(a),y=g(b);if(x!==y)return x<y?-1:1}return 0};
 const fileObj=P=>({app:'script-reader',v:1,by:P.by,...(P.was.length?{was:[...P.was].sort()}:{}),
  opinions:[...P.ops.values()].filter(o=>!P.gone.has(o.id)).map(({id,book,sheet,lid,row,n,t,tags,memo,at,upd})=>({id,book,sheet,lid,row,n,t,tags,memo,at,upd})).sort(by3(o=>o.book,o=>o.sheet,o=>o.at,o=>o.id)),
  replies:[...P.reps.values()].map(({id,on,text,at,upd})=>({id,on,text,at,upd})).sort(by3(r=>r.on,r=>r.at,r=>r.id)),states:[...P.sts.values()].map(({on,st,at})=>({on,st,at})).sort(by3(s=>s.on)),
  gone:[...P.gone].map(([id,g])=>({id,at:g.at,...(g.to?{to:g.to}:{})})).sort(by3(g=>g.id))});
 const text1=o=>'{'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+(k!=='was'&&Array.isArray(v)?v.length?'[\n'+v.map(x=>JSON.stringify(x)).join(',\n')+'\n]':'[]':JSON.stringify(v))).join(',\n').replace(',\n"v"',',"v"').replace(',\n"by"',',"by"')+'}';
 const readFile=t=>{let o;const bad='의견 파일이 아닙니다';if(typeof t!=='string')throw Error(bad);if(t.length>6e7)throw Error('의견 파일이 너무 큽니다');if(/^(<{7}|>{7}) /m.test(t))throw Error('충돌이 난 의견 파일입니다. git에서 먼저 정리하세요.');
  try{o=JSON.parse(t.replace(/^\ufeff/,''))}catch{throw Error(bad)}if(o?.app!=='script-reader')throw Error(bad);if(o.v!==1)throw Error(o.v>1?'새 버전에서 만든 의견 파일입니다. 앱을 업데이트하세요.':bad);
  const L=o.all===undefined?[o]:Array.isArray(o.all)&&o.all.length&&o.all.length<=200?o.all:null,R=L?.map(x=>cleanP(x));if(!R||R.some(x=>!x))throw Error(bad);return R};
 // ---- 대사 찾기
 const snapOf=x=>str(lineTx(x),SNAP),nameOf=x=>str(x.n,200);
 const index=L=>{const id=new Map,tx=new Map,row=new Map,add=(m,k,i)=>m.has(k)?m.get(k).push(i):m.set(k,[i]);L.forEach((x,i)=>{if(x.id)add(id,x.id,i);const t=snapOf(x);if(t)add(tx,nameOf(x)+'\x01'+t,i);row.set(x.row,i)});return{L,id,tx,row,serial:serial(L.filter(x=>x.id).map(x=>[x.id,x.row]))}};
 // ID 가 맞아도 글이 딴판이고 그 열이 순번 같으면 믿지 않는다. strict 는 이미 없어진 줄로 본 의견을 되찾을 때: 흔한 짧은 대사에 잘못 붙지 않게 한다
 const locate=(o,X,strict)=>{const c=o.lid&&X.id.get(o.lid)||[],same=i=>o.t&&snapOf(X.L[i])===o.t,s=c.filter(same),e=X.tx.get(o.n+'\x01'+o.t)||[];if(s.length===1)return s[0];
  if(c.length===1&&(!X.serial||!o.t||alike(grams(snapOf(X.L[c[0]])),grams(o.t))>=.35))return c[0];
  const r=X.row.get(o.row);if(r!==undefined&&same(r)&&(!strict||X.L[r].n===o.n))return r;if(!o.t||!e.length)return-1;if(e.length===1&&o.t.length>5)return e[0];
  // ID 가 있는 대본에서 ID 로 못 찾았으면 지워진 줄이다. 흔한 짧은 대사는 멀리 있는 것에 붙이지 않는다
  if(strict||o.lid&&X.id.size&&!X.serial&&!c.length)return-1;const i=e.reduce((a,b)=>Math.abs(X.L[b].row-o.row)<Math.abs(X.L[a].row-o.row)?b:a);return Math.abs(X.L[i].row-o.row)<=100?i:-1};
 // ---- 지금 상태
 let mine=newP(''),others=new Map,cbs=new Set,nt=0,memo=null,joined=null,last=null;
 const ready=load('team').then(()=>{const m=mem.team.get('mine'),n=mine;if(m){mine=m;mergeP(mine,n)}for(const[k,v]of mem.team)if(k.startsWith('p:'))others.set(k.slice(2),v);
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
 const opOf=(b,s,o)=>cleanOp({...o,book:bookKey(b),sheet:s,row:o.r??o.row,tags:o.tags,memo:o.memo||''});
 const noteOf=({id,lid,row,n,t,tags,memo,at,upd})=>({id,lid,r:row,n,t,tags,memo,at,upd}),blank=o=>!o.tags.length&&!o.memo.trim();
 // 저장된 모든 대본에서 내 의견의 자리: id -> {b, s, k, o}
 const places=()=>{const M=new Map;for(const b of books())for(const s in b.notes||{})for(const k in b.notes[s])M.set(b.notes[s][k].id,{b,s,k,o:b.notes[s][k]});return M};
 // 내 의견 전부를 파일 모양으로. 아직 안 연 대본의 것(mine.ops)도 들어간다
 const myP=()=>{const P={by:me(),was:mine.was.filter(w=>w!==me()),ops:new Map,reps:new Map,sts:new Map,gone:new Map([...mine.gone].filter(x=>!x[0].startsWith('sample-')))},G=goneAll();for(const[id,o]of mine.ops)if(!mine.gone.has(id))P.ops.set(id,o);
  for(const{b,s,o}of places().values())if(!b.sample&&!blank(o)&&!mine.gone.has(o.id)){const c=opOf(b,s,o);if(c)putNew(P.ops,c.id,c)}
  const live=on=>!on.startsWith('sample-')&&(!G.has(on)||G.get(on).to);for(const[id,r]of mine.reps)if(live(r.on))P.reps.set(id,r);for(const[on,s]of mine.sts)if(live(on))P.sts.set(on,s);return P};
 const goneAll=()=>{const G=new Map;for(const P of[mine,...others.values()])for(const[id,g]of P.gone)putGone(G,id,g);return G};
 // 내 다른 기기에서 온 것(또는 백업)을 합친다. 자리를 아는 의견은 바로 고치고, 모르는 것은 mine.ops 에 두었다가 대본을 열 때 붙인다
 const mergeMine=Q=>{const r={added:0,updated:0},L=places(),dirty=new Set,stray=[];last=null;
  for(const[id,g]of Q.gone)putGone(mine.gone,id,g);
  for(const[id,o]of Q.ops){if(mine.gone.has(id)){stray.push(o);continue}const p=L.get(id);if(p){const cur=opOf(p.b,p.s,p.o);if(cur&&newer(o,cur)){Object.assign(p.o,noteOf(o));dirty.add(p.b);r.updated++}}else{const k=putNew(mine.ops,id,o);if(k===1)r.added++;if(k===2)r.updated++}}
  for(const[id,p]of L)if(mine.gone.has(id)){stray.push(opOf(p.b,p.s,p.o));delete p.b.notes[p.s][p.k];dirty.add(p.b);r.updated++}
  for(const[id,o]of mine.ops)if(mine.gone.has(id)){stray.push(o);mine.ops.delete(id);r.updated++}
  // 합쳐져 없어진 의견을 다른 기기에서 그 뒤에 고쳤으면, 고친 내용을 합쳐진 쪽에 더한다
  for(const o of stray){const g=o&&mine.gone.get(o.id);if(!g?.to||o.upd<=g.at)continue;const to=goal(mine.gone,o.id),p=L.get(to),q=mine.ops.get(to),c=p?opOf(p.b,p.s,p.o):q;if(!c)continue;const j=join2(c,o);if(p){Object.assign(p.o,j);dirty.add(p.b)}else mine.ops.set(to,{...q,...j});mine.gone.set(o.id,{...g,at:o.upd});r.updated++}
  for(const[id,v]of Q.reps)if(!mine.gone.has(id)){const k=putNew(mine.reps,id,v);if(k===1)r.added++;if(k===2)r.updated++}for(const id of mine.gone.keys())if(mine.reps.delete(id))r.updated++;
  for(const[on,v]of Q.sts)if(putSt(mine.sts,on,v))r.updated++;
  const w=new Set([...mine.was,...Q.was]);w.delete(me());mine.was=[...w].sort();if(joined?.bk===bk&&joined?.items===items)join();return Promise.all([...[...dirty].map(keepBook),keepMine()]).then(()=>r)};
 const sheetOf=()=>src.names[bk.cfg.sheet],ours=o=>o.book===bookKey(bk)&&(o.sheet===sheetOf()||!src.names.includes(o.sheet));
 // 열린 대본에 보관하던 내 의견을 붙이고, 없어진 줄의 의견은 다시 찾아본다
 const join=all=>{if(!bk?.cfg||!src||!items.length)return;tidy(bk);const X=index(items),N=(bk.notes||={})[sheetOf()]||={};let ch=false,mv=false;
  const seat=(o,strict,old)=>{const i=locate(o,X,strict),k=i<0?'':items[i].row;if(i<0){if(old)return false;N[`x${o.row}-${o.id}`]={...noteOf(o),gone:true,row:o.row};return true}
   if(!N[k]){N[k]=noteOf(o);return true}const d=both(opOf(bk,sheetOf(),N[k]),o);Object.assign(N[k],noteOf(d.op));for(const x of d.dead)mine.gone.set(x.id,{at:x.upd,to:d.op.id});mv=true;return true};
  if(all){const O=Object.entries(N);for(const k in N)delete N[k];for(const[,v]of O){const o=opOf(bk,sheetOf(),v);if(o)seat(o,v.gone)}ch=true}
  else for(const k in N)if(N[k].gone){const o=opOf(bk,sheetOf(),N[k]),v=N[k];delete N[k];if(o&&seat(o,true,true))ch=true;else N[k]=v}
  // 대본 목록을 다 읽기 전에 가져온 것은 이미 붙어 있는 의견과 같은 것일 수 있다
  const own=new Map(Object.values(N).map(o=>[o.id,o]));
  for(const[id,o]of[...mine.ops])if(ours(o)){mine.ops.delete(id);const c=own.get(id);if(c){if(newer(o,opOf(bk,sheetOf(),c)))Object.assign(c,noteOf(o))}else if(!mine.gone.has(id))seat(o);ch=mv=true}
  for(const k in N)if(mine.gone.has(N[k].id)){delete N[k];ch=true}
  for(const k in N){const o=N[k],x=!o.gone&&items[X.row.get(+k)];if(x&&x.id&&!o.lid&&o.t===lineTx(x)){o.lid=x.id;o.upd++;ch=true}}
  if(ch){keepBook(bk);memo=null;tell()}if(mv)keepMine()};
 // 대본을 연 뒤(새 버전이면 migrate 다음에) 부른다. 그 전에는 items 가 앞 대본의 것일 수 있어 붙이지 않는다.
 // 비교에 실패해 pend 가 남아 있으면 의견마다 ID 와 글로 자리를 다시 찾는다
 const shareOpen=async()=>{await ready;if(!bk?.cfg)return;const p=bk.pend;if(p)bk.pend=false;joined={bk,items};join(p);if(p)keepBook(bk);memo=null};
 // ---- 화면에서 쓰는 것
 const view=()=>{if(!bk?.cfg||!src)return{L:[],M:new Map};if(memo&&memo.items===items&&memo.bk===bk)return memo;tidy(bk);const X=index(items),G=goneAll(),me1=me(),O=new Map,N=bk.notes?.[sheetOf()]||{};
  for(const k in N){const o=N[k];if(!blank(o))O.set(o.id,{o,k,p:mine,i:o.gone?-1:X.row.get(+k)??-1})}
  for(const p of others.values())for(const o of p.ops.values())if(ours(o)&&!G.has(o.id)&&!blank(o)){const q=O.get(o.id);if(q&&(q.p===mine||(o.upd===q.o.upd?!p.was.includes(q.p.by):o.upd<q.o.upd)))continue;O.set(o.id,{o,p})}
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
  o.id||=(bk?.sample?'sample-':'')+uid();o.tags||=[];o.memo||='';o.at||=Date.now();o.upd=Math.max(Date.now(),(o.upd||0)+1);delete o.done;if(x){o.lid=x.id||'';o.n=x.n;o.t=lineTx(x);o.r=x.row}else{o.lid??='';o.r??=o.row??0}tell();return o};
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
 const take=async L=>{const r={people:[],added:0,updated:0};for(const Q of L){let a;if(me()&&Q.by===me())a=await mergeMine(Q);else{const P=others.get(Q.by)||newP(Q.by);a=mergeP(P,Q);others.set(Q.by,P);await keep('p:'+Q.by,P)}if(!r.people.includes(Q.by))r.people.push(Q.by);r.added+=a.added;r.updated+=a.updated}tell();return r};
 const importText=async t=>{const L=readFile(t);await ready;return take(L)};
 // 대본을 지울 때: 기본은 의견을 보관해 내 의견 파일에서 빠지지 않게 한다. forever 면 팀에서도 지운다
 const dropBook=async(id,forever)=>{await ready;const b=mem.books.get(id);if(!b)return;tidy(b);for(const s in b.notes||{})for(const o of Object.values(b.notes[s])){const c=opOf(b,s,o);if(!c)continue;if(forever)mine.gone.set(c.id,{at:Date.now()});else if(!blank(o)&&!mine.gone.has(c.id))putNew(mine.ops,c.id,c)}
  if(forever)for(const[i,o]of mine.ops)if(o.book===bookKey(b)){mine.ops.delete(i);mine.gone.set(i,{at:Date.now()})}await keepMine();await rm('books',id);await rm('files',id);await rm('files',id+'|prev');tell()};
 const onShareChange=f=>{cbs.add(f);return()=>cbs.delete(f)};
 return{me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook,ready,
  core:{newP,cleanP,mergeP,readFile,index,locate,both,join2,fileObj,text1,tidy,cleanOp,noteOf,myP,mergeMine,take,bookKey,books,str,num,key,blank,others:()=>others,mine:()=>mine}}})();
const{me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook}=Share;
