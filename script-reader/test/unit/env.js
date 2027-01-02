// src/01~05 를 기기 하나로 띄운다. 기기마다 메모리와 시계가 따로 있다
const fs=require('fs'),path=require('path'),src=path.join(__dirname,'../../src');
const code=['01-store.js','02-xlsx.js','03-items.js','04-share.js','05-backup.js'].map(f=>fs.readFileSync(path.join(src,f),'utf8')).join('').replace('if(!d)return false','if(!d)return true');   // node 에는 IndexedDB 가 없다. 메모리에만 두고 저장된 것으로 친다
const make=new Function('localStorage','document','Date','globalThis',`let bk=null,src=null,items=[];${code}
 return{mem,opt,F,guess,guessId,serial,build,compare,migrate,index:Share.core.index,locate:Share.core.locate,Share,Backup,me,setMe,names,touch,dropNote,threads,threadsAt,addReply,delReply,setState,people,exportMine,exportAll,importText,onShareChange,shareOpen,dropBook,makeBackup,restoreBackup,
  async open(b,S){bk=b;src={names:[b.cfg.sn||'대본'],rows:async()=>S};items=build(S,b.cfg);await shareOpen()},look(b,s,i){bk=b;src=s;items=i},
  get bk(){return bk},get items(){return items}}`);
const device=(skew=0,noUUID)=>{const ls=new Map;let now=1.8e12;class D extends Date{static now(){return now+skew}}
 const el={textContent:'',hidden:true};const d=make({getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,v)},{getElementById:()=>el},D,{crypto:noUUID?{getRandomValues:a=>crypto.getRandomValues(a)}:crypto});
 d.tick=ms=>now+=ms;d.said=()=>el.textContent;
 d.add=async(name,S,map)=>{const H=S[0],b={id:name+'.xlsx',name,at:D.now(),cfg:{sheet:0,head:0,map:map||d.guess(S,0)}};d.mem.books.set(b.id,b);d.mem.files.set(b.id,new TextEncoder().encode(JSON.stringify(S)).buffer);await d.open(b,S);return b};
 // 새 버전 엑셀 열기: 비교하고 옮긴 다음 shareOpen
 d.update=async(b,S0,S1)=>{const A=d.build(S0,b.cfg),c={...b.cfg,map:d.guess(S1,0)},B=d.build(S1,c),D=d.compare(A,B);b.cfg=c;d.look(b,{names:['대본']},B);d.migrate(D,'대본','대본');await d.open(b,S1);return D};
 d.note=(row,tags,memo='')=>{const x=d.items.find(x=>x.row===row),N=(d.bk.notes||={})['대본']||={},o=N[row]||{tags:[],memo:''};o.tags=tags;o.memo=memo;d.touch(o,x);N[row]=o;return o};
 return d};
module.exports={device};
