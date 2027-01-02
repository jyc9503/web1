// node script-reader/pwa/test.js : 만들고, 오프라인과 새 버전을 확인한다
const {execFileSync:X}=require('child_process'),fs=require('fs'),path=require('path'),http=require('http'),A=require('assert');
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const D=path.join(__dirname,'dist'),build=()=>X('python3',[path.join(__dirname,'build.py')]),KIND={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};
let mode='on';const srv=http.createServer((q,r)=>{if(mode==='slow')return;const f=path.join(D,q.url==='/app/'?'index.html':q.url.replace(/^\/app\//,'').split('?')[0]);
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':KIND[f.split('.').pop()],'Cache-Control':'max-age=86400'});r.end(fs.readFileSync(f))});
(async()=>{build();await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${srv.address().port}/app/`,b=await pw.chromium.launch(),c=await b.newContext({...pw.devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();
 try{await p.goto(U);await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);
  const cdp=await c.newCDPSession(p),m=await cdp.send('Page.getAppManifest');A.deepEqual(m.errors,[]);A.match(m.data,/standalone/);
  const ins=await cdp.send('Page.getInstallabilityErrors');A.deepEqual(ins.installabilityErrors,[]);
  // 대본을 넣고 비행기 모드
  await p.setInputFiles('#file',{name:'시험 대본.csv',mimeType:'text/csv',buffer:Buffer.from('ID,화자,대사\n1,하나,안녕하세요\n2,둘,반갑습니다\n')});
  await p.waitForFunction(()=>new Promise(r=>{const q=indexedDB.open('script-reader-files',1);q.onsuccess=()=>{const g=q.result.transaction('files').objectStore('files').getAllKeys();g.onsuccess=()=>{q.result.close();r(g.result.length>0)}}}));
  await c.setOffline(true);await p.close();const o=await c.newPage();await o.goto(U);A.equal(await o.title(),'대본 리더');await o.getByText('시험 대본').first().waitFor({timeout:5000});
  if(process.env.SHOT)await o.screenshot({path:process.env.SHOT});
  await c.setOffline(false);
  // 응답 없는 서버에서는 3초 안팎에 저장해 둔 화면
  mode='slow';let t=Date.now();await o.goto(U,{waitUntil:'commit'});A.ok(Date.now()-t<6000);mode='on';srv.closeAllConnections();
  // 새 버전은 다음에 열 때 바로 나온다
  const f=path.join(D,'index.html');fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('<title>대본 리더','<title>새 대본 리더'));const s=path.join(D,'sw.js');fs.writeFileSync(s,fs.readFileSync(s,'utf8').replace(/sr-app-\w+/,'sr-app-new'));
  await o.goto(U);A.equal(await o.title(),'새 대본 리더');
  await o.waitForFunction(async()=>{const K=(await caches.keys()).filter(k=>k.startsWith('sr-app-'));return K.length===1&&K[0]==='sr-app-new'});
  await c.setOffline(true);await o.goto(U);A.equal(await o.title(),'새 대본 리더');console.log('웹앱 확인 통과')
 }finally{await b.close();srv.closeAllConnections();srv.close();build()}
})().catch(e=>{console.error(e);process.exit(1)});
