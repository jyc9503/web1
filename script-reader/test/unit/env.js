// src/01~05 를 기기 하나로 띄운다. 기기마다 메모리와 시계가 따로 있다
const fs=require('fs'),path=require('path'),src=process.env.SR_SRC||path.join(__dirname,'../../src');
const code=['01-store.js','02-xlsx.js','03-items.js','04-share.js','05-backup.js'].map(f=>fs.readFileSync(path.join(src,f),'utf8')).join('').replace('if(!d)return false','if(!d)return true');   // node 에는 IndexedDB 가 없다. 메모리에만 두고 저장된 것으로 친다
const make=new Function('localStorage','document','Date','globalThis',`let files=null;let bk=null,src=null,items=[];${code}
 return{mem,opt,F,guess,guessId,serial,build,compare,migrate,index:Share.core.index,locate:Share.core.locate,Share,Backup,me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook,makeBackup,restoreBackup,
  async open(b,S){bk=b;if(!b.sample)mem.files.set(b.id,new TextEncoder().encode(JSON.stringify(S)).buffer);src={names:['대본'],rows:async()=>S};items=build(S,b.cfg);await shareOpen()},get overlap(){return overlap},get look2(){return{best,look,aux,repair,sureOf,heads,guessHead}},look(b,s,i){bk=b;src=s;items=i},
   set files(v){files=v&&v.map(path=>({path}))},elsewhere:()=>elsewhere(),linkBook:(k,p)=>linkBook(k,p),parse,csv,
  // 시트가 여럿인 엑셀 W={시트:줄들} 을 시트 name 으로 연다. 파일이 바뀌었으면 화면의 start() 처럼 그 시트만 비교해 옮긴다
  async sheets(b,W,name){const enc=new TextEncoder().encode(JSON.stringify(W)).buffer,old=b.W,names=Object.keys(W);if(old&&JSON.stringify(old)!==JSON.stringify(W)){b.prev={cfg:structuredClone(b.cfg),name:b.name,at:1};b.pend=true}
   const from=old&&Object.keys(old)[b.cfg.sheet];b.W=W;mem.files.set(b.id,enc);b.cfg={sheet:names.indexOf(name),head:0,map:guess(W[name],0)};bk=b;src={names,rows:async i=>W[names[i]]};items=build(W[name],b.cfg);if(b.pend)migrate(compare(build(old[from],{...b.prev.cfg}),items),from,name);await shareOpen()},get bk(){return bk},get items(){return items}}`);
const device=(skew=0,noUUID)=>{const ls=new Map;let now=1.8e12;class D extends Date{static now(){return now+skew}}
 const el={textContent:'',hidden:true};const d=make({getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,v)},{getElementById:()=>el},D,{crypto:noUUID?{getRandomValues:a=>crypto.getRandomValues(a)}:crypto});
 d.tick=ms=>now+=ms;d.said=()=>el.textContent;
 d.add=async(name,S,map)=>{const H=S[0],b={id:name+'.xlsx',name,at:D.now(),cfg:{sheet:0,head:0,map:map||d.guess(S,0)}};d.mem.books.set(b.id,b);d.mem.files.set(b.id,new TextEncoder().encode(JSON.stringify(S)).buffer);await d.open(b,S);return b};
 d.book=(id,path)=>{const b={id,name:id.split('/').pop().replace(/\.\w+$/,''),at:D.now(),cfg:{sheet:0,head:0,map:{}},...(path?{path}:{})};d.mem.books.set(id,b);return b};
 // 새 버전 엑셀 열기: 비교하고 옮긴 다음 shareOpen
 d.update=async(b,S0,S1)=>{const A=d.build(S0,b.cfg),c={...b.cfg,map:d.guess(S1,0)},B=d.build(S1,c),D=d.compare(A,B);b.cfg=c;d.mem.files.set(b.id,new TextEncoder().encode(JSON.stringify(S1)).buffer);d.look(b,{names:['대본']},B);d.migrate(D,'대본','대본');await d.open(b,S1);return D};
 d.note=(row,tags,memo='')=>{const x=d.items.find(x=>x.row===row),s=d.sheet||'대본',N=(d.bk.notes||={})[s]||={},o=N[row]||{tags:[],memo:''};o.tags=tags;o.memo=memo;d.touch(o,x);N[row]=o;return o};
 return d};
module.exports={device};
