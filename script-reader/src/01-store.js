const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
// undoing: 되돌리기 알림이 떠 있는 동안 온 알림을 그 아래에 함께 보이는 함수(20-team.js 의 act)
let mt,undoing=null;const say=s=>{if(undoing&&!$('msg').hidden)return undoing(s);undoing=null;$('msg').textContent=s;$('msg').hidden=false;clearTimeout(mt);mt=setTimeout(()=>$('msg').hidden=true,5000)};
// ---- 저장소: IndexedDB, 막혀 있으면 메모리. 이미 쓰는 DB의 이름과 버전은 바꾸지 않는다(team 은 팀 의견용으로 따로 둔 것)
const mem={books:new Map,faces:new Map,files:new Map,team:new Map};
const odb=(n,S)=>new Promise(r=>{try{const q=indexedDB.open(n,1);q.onupgradeneeded=()=>S.forEach(s=>q.result.createObjectStore(s));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const dbA=odb('script-reader',['books','faces']),dbB=odb('script-reader-files',['files']),dbC=odb('script-reader-team',['team']),dbOf=s=>s==='files'?dbB:s==='team'?dbC:dbA;
const put=async(s,k,v)=>{mem[s].set(k,v);const d=await dbOf(s);if(!d)return false;return new Promise(r=>{try{const t=d.transaction(s,'readwrite');t.objectStore(s).put(v,k);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)}catch{r(false)}})};
const rm=async(s,k)=>{mem[s].delete(k);const d=await dbOf(s);if(d)await new Promise(r=>{try{const t=d.transaction(s,'readwrite');t.objectStore(s).delete(k);t.oncomplete=t.onerror=t.onabort=r}catch{r()}})};
const load=async s=>{const d=await dbOf(s);if(d)await new Promise(r=>{try{const q=d.transaction(s).objectStore(s).openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return r();mem[s].set(c.key,c.value);c.continue()};q.onerror=()=>r()}catch{r()}})};
const TAGS=['체크','좋음','말투','어색함','오탈자','길다','설정 확인','연출','질문'];
let opt={fs:18,lh:1.85,theme:'',font:'',see:'all',sort:'new',face:true,dir:true,chg:true,hideOk:false,fmt:'tag',tags:TAGS};try{Object.assign(opt,JSON.parse(localStorage.getItem('sr-opt')||'{}'));if(opt.goth&&!opt.font)opt.font='g';delete opt.goth}catch{}
