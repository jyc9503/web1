// PC 앱에서만 들어가는 연결 코드. 약속은 spec.md 의 "PC 연결 약속"
(()=>{const m=document.querySelector('meta[name=desk-token]'),T=m.content,W=Math.random().toString(36).slice(2),cbs=[];m.remove();
const post=(n,a,o)=>fetch('/api/'+n,{method:'POST',headers:{'Content-Type':'application/json','X-Desk':T},body:JSON.stringify(a||{}),...o});
const call=async(n,a)=>{let r;try{r=await post(n,a)}catch{throw Error('앱이 꺼져 있습니다. 대본 리더를 다시 실행하세요')}
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'앱과 연결이 끊겼습니다. 창을 닫고 다시 실행하세요');return r};
const J=(n,a)=>call(n,a).then(r=>r.json());
const pick=async()=>{const r=await J('pickRoot');if(r!==false)return r;   // 폴더 선택 창을 띄울 수 없는 파이썬
 const p=prompt('대본 폴더 주소를 붙여 넣으세요');return p?J('setRoot',{path:p}):null};
window.desk=Object.freeze({root:()=>J('root'),pickRoot:pick,list:()=>J('list'),read:path=>call('read',{path}).then(r=>r.arrayBuffer()),people:()=>J('people'),
 writeMine:(name,text)=>J('writeMine',{name,text}),git:()=>J('git'),pull:()=>J('pull'),push:()=>J('push'),openRow:(path,sheet,row)=>J('openRow',{path,sheet,row}),checkUpdate:()=>J('checkUpdate'),update:()=>J('update'),onChange:f=>{cbs.push(f)}});
// 이 연결이 살아 있는 동안 앱이 켜져 있다. 폴더가 바뀌면 한 줄이 온다
(async()=>{for(let wait=500;;wait=Math.min(wait*2,10000)){try{const r=await post('events',{w:W});if(r.status===403)return;const d=r.body.pipeThrough(new TextDecoderStream).getReader();wait=500;
 for(;;){const{done,value}=await d.read();if(done)break;if(value.includes('change'))cbs.forEach(f=>{try{f()}catch(e){console.error(e)}})}}catch{}await new Promise(r=>setTimeout(r,wait))}})();
addEventListener('pagehide',()=>{post('bye',{w:W},{keepalive:true}).catch(()=>{})});
document.querySelectorAll('link[data-font]').forEach(l=>{const on=()=>{l.media='all'};l.sheet?on():l.onload=on});
})();
