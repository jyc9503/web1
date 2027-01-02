// 실제 실행 파일을 켜고 브라우저로 window.desk 를 확인한다.  node test/app.js [대본 리더.pyw 경로]
const {execFileSync:X,spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),A=require('assert');
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const T=fs.mkdtempSync(path.join(os.tmpdir(),'sr-app-')),J=(...a)=>path.join(T,...a),git=(c,...a)=>X('git',a,{cwd:c}).toString(),sleep=t=>new Promise(r=>setTimeout(r,t));
const note=(by,ids,extra={})=>JSON.stringify({app:'script-reader',v:1,by,opinions:ids.map(id=>({id,upd:1})),replies:[],states:[],gone:[],...extra});
(async()=>{
 git(T,'init','-q','--bare','-b','main','server.git');
 for(const n of['me','writer']){git(T,'clone','-q','server.git',n);git(J(n),'config','user.name',n);git(J(n),'config','user.email',n+'@example.invalid')}
 fs.mkdirSync(J('writer','대본'));fs.writeFileSync(J('writer','대본','가.csv'),'화자,대사\n하나,안녕\n');git(J('writer'),'add','-A');git(J('writer'),'commit','-qm','1');git(J('writer'),'push','-q','origin','HEAD:main');git(J('me'),'pull','-q');
 // 브라우저 자리에 주소만 적는 가짜를 둔다
 fs.mkdirSync(J('bin'));fs.writeFileSync(J('bin','microsoft-edge'),`#!/bin/sh\nprintf '%s\\n' "$@" > '${J('url')}'\n`,{mode:0o755});fs.mkdirSync(J('home','script-reader'),{recursive:true});
 fs.writeFileSync(J('home','script-reader','settings.json'),JSON.stringify({root:J('me','대본')}));
 const env={...process.env,LOCALAPPDATA:J('home'),PATH:J('bin')+':'+process.env.PATH,PYTHONDONTWRITEBYTECODE:'1'};
 const app=spawn(process.env.PY||'python3',[process.argv[2]||path.join(__dirname,'..','대본 리더.pyw')],{env,stdio:'inherit'});let end=null;app.on('exit',c=>end=c);
 for(let i=0;i<100&&!fs.existsSync(J('url'));i++)await sleep(100);await sleep(100);
 const url=fs.readFileSync(J('url'),'utf8').match(/--app=(.*)/)[1],b=await pw.chromium.launch(),c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage(),errs=[];
 await c.route(/googleapis|gstatic/,r=>r.abort());p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&/Content Security|Refused/.test(m.text())&&errs.push(m.text()));
 try{
  await p.goto(url);A.equal(p.url(),'http://127.0.0.1:47615/');A.equal(await p.title(),'대본 리더');
  const ev=(f,a)=>p.evaluate(f,a);
  A.equal(await ev(()=>document.querySelector('meta[name=desk-token]')),null);
  A.equal(await ev(()=>desk.root()),J('me','대본'));
  A.deepEqual((await ev(()=>desk.list())).map(f=>f.path),['가.csv']);
  A.match(await ev(async()=>new TextDecoder().decode(await desk.read('가.csv'))),/안녕/);
  A.match(await ev(()=>desk.read('../x.csv').catch(e=>e.message)),/경로/);
  A.equal(await ev(t=>desk.writeMine('민지',t),note('민지',['1'])),true);
  A.equal((await ev(()=>desk.git())).mine,true);
  const up=await ev(()=>desk.push());A.ok(up.ok,up.message);A.equal(git(J('me'),'status','--porcelain'),'');
  await ev(()=>{window.hits=0;desk.onChange(()=>hits++)});await sleep(5000);
  git(J('writer'),'pull','-q');fs.writeFileSync(J('writer','대본','나.csv'),'화자,대사\n');git(J('writer'),'add','-A');git(J('writer'),'commit','-qm','2');git(J('writer'),'push','-q','origin','HEAD:main');
  const dn=await ev(()=>desk.pull());A.ok(dn.ok,dn.message);A.deepEqual((await ev(()=>desk.list())).map(f=>f.path),['가.csv','나.csv']);
  await p.waitForFunction(()=>hits>0,null,{timeout:15000});
  // 다른 웹사이트에서는 아무것도 못 한다
  const evil=await c.newPage();await c.route('http://evil.example/',r=>r.fulfill({contentType:'text/html',body:'<p>x'}));await evil.goto('http://evil.example/');
  A.deepEqual(await evil.evaluate(async()=>{const o=[];for(const[u,x]of[['/',{credentials:'include'}],['/api/list',{method:'POST',body:'{}'}],['/desk.js',{}]])o.push(await fetch('http://127.0.0.1:47615'+u,x).then(()=>'읽힘',()=>'막힘'));return o}),['막힘','막힘','막힘']);await evil.close();
  // 저장소는 새로고침해도 남고, 앱도 꺼지지 않는다
  await ev(()=>localStorage.setItem('t','1'));await p.reload();A.equal(await ev(()=>localStorage.getItem('t')),'1');await sleep(23000);A.equal(end,null);
  A.equal((await ev(()=>desk.people())).length,1);A.deepEqual(errs,[]);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
  await p.close({runBeforeUnload:true});for(let i=0;i<40&&end===null;i++)await sleep(1000);A.equal(end,0);console.log('앱 확인 통과');
 }finally{app.kill();await b.close();fs.rmSync(T,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)});
