// ---- 백업. 파일 = 표식 8바이트, 머리말 길이 4, 머리말 CRC 4, 머리말(JSON), 이어서 원본 파일과 이미지들
// zip 이 아니라 자체 형식인 이유: 아이폰과 맥은 zip 을 저절로 풀어 버린다
const Backup=(()=>{
 const MAGIC='SRBAK001',TBL=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?n>>>1^0xEDB88320:n>>>1;return n>>>0}),crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=c>>>8^TBL[(c^u[i])&255];return~c>>>0};
 const C=Share.core,isO=v=>v&&typeof v==='object'&&!Array.isArray(v),int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
 const bytes=v=>v instanceof ArrayBuffer?v:ArrayBuffer.isView(v)?v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength):null;
 const makeBackup=async()=>{await Share.ready;const L=C.books(),parts=[],bin=[];let at=0;const add=(s,k,v)=>{v=bytes(v);if(!v)return;bin.push({s,k,o:at,n:v.byteLength,c:crc(new Uint8Array(v))});parts.push(v);at+=v.byteLength};
  const books=L.map(b=>{const{buf,...x}=b;if(buf&&!mem.files.has(b.id))add('files',b.id,buf);return x}),ids=new Set(L.flatMap(b=>[b.id,b.id+'|prev']));for(const[k,v]of mem.files)if(ids.has(k))add('files',k,v);for(const[k,v]of mem.faces)add('faces',k,v);
  // mine 에는 열지 않은 대본의 의견과 답글·상태·지운 기록이 들어간다. 대본에 붙은 의견은 books 안에 있다
  const{me:_,...o}=opt,h=new TextEncoder().encode(JSON.stringify({app:'script-reader',backup:1,at:Date.now(),me:me(),opt:o,books,mine:C.fileObj(C.mine()),team:[...C.others().values()].map(C.fileObj),bin})),H=new Uint8Array(16),v=new DataView(H.buffer);
  H.set(new TextEncoder().encode(MAGIC));v.setUint32(8,h.length,true);v.setUint32(12,crc(h),true);return new Blob([H,h,...parts],{type:'application/octet-stream'})};
 // ---- 읽기: 전부 검사한 뒤에만 돌려준다
 const cfg=c=>{if(!isO(c)||!isO(c.map))return null;const m={};for(const[k]of F)if(!['id','type','show'].includes(k)||c.map[k]!==undefined)m[k]=int(c.map[k],-1,16383,-1);return m.text<0?null:{sheet:int(c.sheet,0,9999,0),head:int(c.head,0,1e6,0),map:m}};
 const book=b=>{if(!isO(b)||typeof b.id!=='string'||!b.id||b.id.length>600||b.id==='__proto__'||b.id==='sample'||typeof b.name!=='string')return null;const r={id:b.id,name:C.str(b.name,300),at:C.num(b.at),notes:{},cuts:{},done:(Array.isArray(b.done)?b.done:[]).filter(x=>int(x,1,1048576,0))};if(b.key)r.key=C.key(b.key);if(isO(b.vers))r.vers=Object.fromEntries(Object.entries(b.vers).filter(([k,v])=>k!=='__proto__'&&typeof v==='string'&&v.length<40));for(const k of['path','at2','split','sheetName'])if(typeof b[k]==='string')r[k]=C.str(b[k],600);
  for(const k of['pos','home','total','chars'])if(int(b[k],0,1e9,-1)>=0)r[k]=b[k];if(Array.isArray(b.cast))r.cast=b.cast.filter(x=>typeof x==='string'&&x).slice(0,12).map(x=>C.str(x,200));if(b.pend===true)r.pend=true;const c=cfg(b.cfg),p=isO(b.prev)&&cfg(b.prev.cfg);if(c)r.cfg=c;if(p)r.prev={cfg:p,name:C.str(b.prev.name,300),at:C.num(b.prev.at)};
  for(const[k,v]of Object.entries(isO(b.cuts)?b.cuts:{}))if(/^\d{1,7}$/.test(k)&&(v===0||v===1))r.cuts[k]=v;C.bookKey(r);
  for(const[s,N]of Object.entries(isO(b.notes)?b.notes:{}))if(isO(N)&&s!=='__proto__')for(const[k,o]of Object.entries(N)){if(!isO(o)||!/^(\d{1,7}|x[\w.-]{1,120})$/.test(k))continue;const op=C.cleanOp({...o,book:o.book||r.key,sheet:s,row:o.r??o.row??+k});if(op)(r.notes[s]||={})[k]={...C.noteOf(op,r.key),...(o.gone||k[0]==='x'?{gone:true,row:int(o.row,0,1048576,op.row)}:{})}}
  // 시트마다 따로 둔 읽던 위치와 열 설정
  if(Array.isArray(b.sheets))r.sheets=b.sheets.filter(x=>typeof x==='string');if(int(b.mv,0,1e6,-1)>=0)r.mv=b.mv;
  if(isO(b.per))for(const[s,x]of Object.entries(b.per))if(isO(x)&&s!=='__proto__'){const q=book({id:'x',name:'x',...Object.fromEntries(['cfg','pos','home','cuts','done','split','at2','mv'].filter(k=>x[k]!==undefined).map(k=>[k,x[k]]))}),o={};for(const k of['cfg','pos','home','cuts','done','split','at2','mv'])if(x[k]!==undefined&&q[k]!==undefined)o[k]=q[k];(r.per||={})[s]=o}return r};
 const check=async f=>{const bad=()=>Error('백업 파일이 아니거나 손상된 파일입니다');try{
   if(f.size<16)throw 0;const H=new Uint8Array(await f.slice(0,16).arrayBuffer()),v=new DataView(H.buffer);if(new TextDecoder().decode(H.subarray(0,8))!==MAGIC)throw 0;const n=v.getUint32(8,true);if(16+n>f.size||n>5e8)throw 0;
   const h=new Uint8Array(await f.slice(16,16+n).arrayBuffer());if(crc(h)!==v.getUint32(12,true))throw 0;const o=JSON.parse(new TextDecoder().decode(h));if(o.app!=='script-reader'||o.backup!==1||!Array.isArray(o.books)||!Array.isArray(o.bin)||!Array.isArray(o.team))throw 0;
   const books=o.books.map(book),mine=C.cleanP(o.mine,true),team=o.team.map(p=>C.cleanP(p));if(!mine||[...books,...team].some(x=>!x))throw 0;let end=16+n;
   for(const b of o.bin){if(!isO(b)||!['files','faces'].includes(b.s)||typeof b.k!=='string'||!b.k||int(b.n,0,f.size,-1)<0||16+n+b.o!==end)throw 0;const u=new Uint8Array(await f.slice(end,end+b.n).arrayBuffer());if(u.length!==b.n||crc(u)!==b.c)throw 0;b.at=end;end+=b.n}
   if(end!==f.size)throw 0;return{o,books,mine,team,me:C.cleanP({by:o.me})?.by||''}}catch{throw bad()}};
 // 기존 것은 지우지 않는다. 같은 대본이 있으면 의견만 합치고, 파일까지 같을 때만 읽던 위치를 옮긴다
 const restoreBackup=async f=>{const B=await check(f);await Share.ready;await Promise.all(['books','files','faces'].filter(s=>!mem[s].size).map(load));const r={books:0,notes:0,faces:0};let ok=true;const save=async(s,k,v)=>{ok=await put(s,k,v)&&ok},buf=b=>f.slice(b.at,b.at+b.n).arrayBuffer(),bin=new Map(B.o.bin.map(b=>[b.s+'\0'+b.k,b]));
  if(!me()&&B.me)await setMe(B.me);const mineToo=!B.me||me()===B.me||C.mine().was.includes(B.me),Q=mineToo?B.mine:C.newP(B.me),same=(u,v)=>u.length===v.length&&u.every((x,i)=>x===v[i]);if(!mineToo)C.mergeP(Q,B.mine);
  const count=()=>new Set([C.myP(),...C.others().values()].flatMap(p=>[...p.ops.keys()])).size,n0=count(),known=new Set(C.myP().ops.keys()),gone=C.mine().gone;
  for(const b of B.books){const old=mem.books.get(b.id),x=bin.get('files\0'+b.id);const ops=Object.entries(b.notes).flatMap(([s,N])=>Object.values(N).map(o=>C.cleanOp({...o,book:o.book||(old?C.bookKey(old):b.key),sheet:s,row:o.r??o.row}))).filter(o=>o&&!C.blank(o));
   if(old||!mineToo)for(const o of ops)Q.ops.set(o.id,o);
   if(!old){if(!x)continue;if(!mineToo)b.notes={};else for(const s in b.notes)for(const k in b.notes[s]){const o=b.notes[s][k];if(gone.has(o.id)||known.has(o.id)){Q.ops.set(o.id,C.cleanOp({...o,book:o.book||b.key,sheet:s,row:o.r}));delete b.notes[s][k]}}
    await save('files',b.id,await buf(x));const p=bin.get('files\0'+b.id+'|prev');if(p)await save('files',b.id+'|prev',await buf(p));await save('books',b.id,b);r.books++;continue}
   const cur=mem.files.get(b.id)||old.buf;if(!cur){if(x){await save('files',b.id,await buf(x));r.books++}continue}
   if(x&&x.n===cur.byteLength&&same(new Uint8Array(await buf(x)),new Uint8Array(cur))&&(!old.cfg||b.cfg&&old.cfg.sheet===b.cfg.sheet)){if(!old.cfg&&b.cfg)old.cfg=b.cfg;old.cuts={...b.cuts,...old.cuts};old.done=[...new Set([...(old.done||[]),...b.done])];if((b.home??b.pos??0)>(old.home??old.pos??0)){old.pos=b.home??b.pos;delete old.home;if(b.at2)old.at2=b.at2;if(b.total)old.total=b.total}await save('books',b.id,old)}}
  for(const b of B.o.bin)if(b.s==='faces'&&!mem.faces.has(b.k)){await save('faces',b.k,await buf(b));r.faces++}
  const L=[...B.team];if(mineToo)await C.mergeMine(Q);else L.push(Q);await C.take(L);r.notes=Math.max(0,count()-n0);
  const o=isO(B.o.opt)?B.o.opt:{};for(const k of['fs','lh','face','dir','chg','hideOk','fmt'])if(typeof o[k]===typeof opt[k]&&(typeof o[k]!=='number'||o[k]>=1&&o[k]<=60))opt[k]=o[k];if(o.goth===true)opt.font='g';for(const[k,V]of[['theme',['light','dark']],['font',['g','s']],['see',['mine','none']],['sort',['name']]])if(V.includes(o[k]))opt[k]=o[k];if(Array.isArray(o.tags))opt.tags=[...new Set([...opt.tags,...o.tags.filter(t=>typeof t==='string'&&t).map(t=>C.str(t,40))])].slice(0,100);
  try{localStorage.setItem('sr-opt',JSON.stringify(opt))}catch{}if(!ok)throw Error('저장 공간이 부족해 일부만 저장했습니다');return r};
 return{makeBackup,restoreBackup,crc}})();
const{makeBackup,restoreBackup}=Backup;
