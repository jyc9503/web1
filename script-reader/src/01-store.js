const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
let mt;const say=s=>{$('msg').textContent=s;$('msg').hidden=false;clearTimeout(mt);mt=setTimeout(()=>$('msg').hidden=true,5000)};
// ---- 저장소: IndexedDB, 막혀 있으면 메모리
const mem={books:new Map,faces:new Map,files:new Map};
const odb=(n,S)=>new Promise(r=>{try{const q=indexedDB.open(n,1);q.onupgradeneeded=()=>S.forEach(s=>q.result.createObjectStore(s));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const dbA=odb('script-reader',['books','faces']),dbB=odb('script-reader-files',['files']),dbOf=s=>s==='files'?dbB:dbA;
const put=async(s,k,v)=>{mem[s].set(k,v);const d=await dbOf(s);if(!d)return false;return new Promise(r=>{try{const t=d.transaction(s,'readwrite');t.objectStore(s).put(v,k);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)}catch{r(false)}})};
const rm=async(s,k)=>{mem[s].delete(k);const d=await dbOf(s);if(d)try{d.transaction(s,'readwrite').objectStore(s).delete(k)}catch{}};
const load=async s=>{const d=await dbOf(s);if(d)await new Promise(r=>{try{const q=d.transaction(s).objectStore(s).openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return r();mem[s].set(c.key,c.value);c.continue()};q.onerror=()=>r()}catch{r()}})};
const TAGS=['체크','좋음','말투','어색함','오탈자','길다','설정 확인','연출','질문'];
let opt={fs:18,lh:1.85,goth:false,face:true,dir:true,chg:true,hideOk:false,fmt:'tag',tags:TAGS};try{Object.assign(opt,JSON.parse(localStorage.getItem('sr-opt')||'{}'))}catch{}
