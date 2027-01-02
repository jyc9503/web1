// 시험 도구: 지어낸 엑셀 만들기, 폰 화면, PC 앱(실제 서버)과 임시 git 저장소
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn,execFileSync,execSync}=require('child_process');
const APP=path.join(__dirname,'../..'),crc=require('../unit/env').device().Backup.crc;
let pw;try{pw=require('playwright')}catch{pw=require(path.join(execSync('npm root -g').toString().trim(),'playwright'))}
const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'sr-e2e-')),J=(...a)=>path.join(TMP,...a);
// ---- 엑셀: 압축 없는 zip. sheets = {시트 이름: [[셀]]}
const zip=F=>{const P=[],C=[];let at=0;for(const[n,t]of Object.entries(F)){const N=Buffer.from(n),D=Buffer.from(t),h=Buffer.alloc(30),c=Buffer.alloc(46);h.writeUInt32LE(0x04034b50);h.writeUInt32LE(crc(D),14);h.writeUInt32LE(D.length,18);h.writeUInt32LE(D.length,22);h.writeUInt16LE(N.length,26);c.writeUInt32LE(0x02014b50);h.copy(c,16,14,26);c.writeUInt16LE(N.length,28);c.writeUInt32LE(at,42);P.push(h,N,D);C.push(c,N);at+=30+N.length+D.length}const z=Buffer.concat(C),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(C.length/2,8);e.writeUInt16LE(C.length/2,10);e.writeUInt32LE(z.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...P,z,e])};
const X=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const xlsx=S=>{S=Array.isArray(S)?{대본:S}:S;const K=Object.keys(S),F={'xl/workbook.xml':`<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${K.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${K.map((n,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`};
 K.forEach((n,i)=>F[`xl/worksheets/sheet${i+1}.xml`]=`<worksheet ${NS}><sheetData>${S[n].map((r,y)=>`<row r="${y+1}">${r.map((c,x)=>c===''||c==null?'':`<c r="${String.fromCharCode(65+x)}${y+1}"${typeof c==='number'?`><v>${c}</v>`:` t="inlineStr"><is><t xml:space="preserve">${X(c)}</t></is>`}</c>`).join('')}</row>`).join('')}</sheetData></worksheet>`);return zip(F)};
// 지어낸 대본: 세 화, 화마다 n 줄
const HEAD=['대사ID','화자','대사','지문'],WHO=['하나','두리','(하나)','세찬'];
const story=(n=12)=>[HEAD,...[1,2,3].flatMap(e=>[[`E${e}_000`,'',`${e}화`,''],...Array.from({length:n},(_,i)=>[`E${e}_${String(i+1).padStart(3,'0')}`,WHO[i%4],`${e}화에서 지어낸 ${i+1}번째 대사입니다.`,i%5?'':'창밖을 본다'])])];
const book=(name,S)=>({name,mimeType:'application/octet-stream',buffer:Buffer.isBuffer(S)?S:xlsx(S)});
// ---- 화면
let br,web,url;
const browser=async()=>{if(br)return br;web=http.createServer((q,r)=>{const f=path.join(APP,decodeURIComponent(q.url.split('?')[0]));if(q.url.split('?')[0]==='/'){r.setHeader('content-type','text/html; charset=utf-8');return r.end(fs.readFileSync(path.join(APP,'index.html')))}if(!/^\/img\/[\w/]+\.webp$/.test(q.url)||!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type','image/webp');r.end(fs.readFileSync(f))}).listen(0,'127.0.0.1');await new Promise(r=>web.once('listening',r));url=`http://127.0.0.1:${web.address().port}/`;return br=await pw.chromium.launch({env:{...process.env,LC_ALL:'C.UTF-8'}})};
const watch=p=>{p.errs=[];p.on('pageerror',e=>p.errs.push('오류 '+e.message));p.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&p.errs.push('콘솔 '+m.text()));p.setDefaultTimeout(8000);return p};
const ctx=async o=>{await browser();const c=await br.newContext({acceptDownloads:true,...o});await c.route(/googleapis|gstatic/,r=>r.abort());return c};
const phone=async(o={})=>{const c=await ctx({viewport:{width:390,height:844},...o}),p=watch(await c.newPage());await p.goto(url);await p.locator('#books [data-o]').first().waitFor();return p};
// 창을 닫으며 부른 뒤로 가기와 새로고침이 겹치면 브라우저가 새로고침을 취소한다
const reload=async p=>{await p.waitForTimeout(450);await p.reload();await p.locator('#home').waitFor();await p.waitForTimeout(250)};
// 파일을 고르는 단추를 실제로 누르고 파일을 준다
const give=async(p,click,...files)=>{const[c]=await Promise.all([p.waitForEvent('filechooser'),click()]);await c.setFiles(files)};
// 먼저 나온 화면 하나만 기다린다. 기다림을 남겨 두면 나중에 뜬 열 선택에서 엉뚱하게 완료를 누른다
const came=async p=>{const l=p.locator('#setup:not([hidden]), #book:not([hidden]), #chg[open]').first();await l.waitFor();return l.getAttribute('id')};
const addBook=async(p,f)=>{await give(p,()=>p.locator('#home [data-add], #open').filter({visible:true}).first().click(),f);if(await came(p)==='setup')await p.click('#go');await p.locator('#book').waitFor()};
// 알림은 몇 초 동안 위쪽 단추를 가리므로 함께 치운다
const closeAll=async p=>{await p.evaluate(()=>{document.getElementById('msg').hidden=true});for(let i=0;i<4&&await p.locator('dialog[open]').count();i++){await p.keyboard.press('Escape');await p.waitForTimeout(80)}};
const line=(p,t)=>p.locator('#text .r').filter({hasText:t}).first();
const note=async(p,t,{tag,memo})=>{await line(p,t).locator('p,div').last().click();const ed=p.locator('#noteL .now [data-a=edit]');await p.locator('#row').or(ed).first().waitFor();if(!await p.locator('#row').isVisible())await ed.click();await p.locator('#row').waitFor();if(tag&&!await p.locator('#tags').isVisible())await p.focus('#memo');if(tag)await p.locator('#tags button').filter({hasText:tag}).first().click();if(memo)await p.fill('#memo',memo);await p.click('#rowX')};
const save=async(p,click)=>{const[d]=await Promise.all([p.waitForEvent('download'),click()]);const f=J('dl-'+Math.random().toString(36).slice(2));await d.saveAs(f);return{name:d.suggestedFilename(),mimeType:'application/octet-stream',buffer:fs.readFileSync(f)}};
const setName=async(p,n)=>{await p.locator('#who').waitFor();await p.fill('#whoN',n);await p.click('#whoY')};
const msg=p=>p.locator('#msg').textContent();
// ---- git 과 PC 앱
const env={...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_SYSTEM:'/dev/null',PYTHONDONTWRITEBYTECODE:'1',PYTHONIOENCODING:'utf-8'};
const git=(dir,...a)=>execFileSync('git',['-c','core.quotepath=false',...a],{cwd:dir,env,stdio:['ignore','pipe','pipe']}).toString();
const clone=(server,n)=>{git(TMP,'clone','-q',server,n);git(J(n),'config','user.name',n);git(J(n),'config','user.email',n+'@example.invalid');return J(n)};
const apps=[];
const PY=`import sys,json
sys.path.insert(0,sys.argv[1])
from reader import app
app.main(lambda t:print('ALERT',t,flush=True),home=sys.argv[2],port=int(sys.argv[3]),show=lambda u,h,d=None:print('URL',u,flush=True))`;
const free=()=>new Promise(r=>{const s=http.createServer().listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>r(n))})});
// 사람마다 홈 폴더와 포트가 따로다
const desk=async(name,root,o={})=>{const home=J('home-'+name);fs.mkdirSync(home,{recursive:true});if(!fs.existsSync(path.join(home,'settings.json')))fs.writeFileSync(path.join(home,'settings.json'),JSON.stringify(root?{root}:{}));
 const port=await free(),a=spawn(process.env.PY||(process.platform==='win32'?'python':'python3'),['-c',PY,path.join(APP,'desktop'),home,String(port)],{env,stdio:['ignore','pipe','inherit']});apps.push(a);
 const u=await new Promise((r,j)=>{let s='';a.stdout.on('data',d=>{s+=d;const m=s.match(/URL (\S+)/);if(m)r(m[1]);if(/ALERT/.test(s))j(Error(s))});a.on('exit',c=>j(Error('PC 앱이 꺼졌습니다 '+c)))});
 const c=await ctx({viewport:{width:1280,height:800},...o}),p=watch(await c.newPage());await p.goto(u);await p.locator('#home').waitFor();return Object.assign(p,{app:a,port,home})};
const openScript=async(p,stem)=>{const r=p.locator('#fl [data-p]').filter({hasText:stem}).first();await r.waitFor({state:'attached'});if(!await r.isVisible())await p.locator('#fl .ot summary').click();await r.click();if(await came(p)==='setup')await p.click('#go');await p.locator('#book').waitFor()};
// 앞의 알림이 남아 있으면 새 결과로 잘못 읽는다
const quiet=p=>p.evaluate(()=>{document.getElementById('msg').hidden=true});
const pull=async p=>{await quiet(p);await p.locator('[data-g=pull]').filter({visible:true}).first().click();await p.locator('#msg').waitFor();await p.waitForFunction(()=>![...document.querySelectorAll('[data-g]')].some(b=>b.disabled));return msg(p)};
const push=async p=>{await quiet(p);await p.locator('[data-g=push]').filter({visible:true}).first().click();const ask=p.locator('#up');if(await Promise.race([ask.waitFor().then(()=>1),p.locator('#msg').waitFor().then(()=>0)])){await quiet(p);await p.click('#upY')}await p.locator('#msg').waitFor();await p.waitForFunction(()=>![...document.querySelectorAll('[data-g]')].some(b=>b.disabled));return msg(p)};
const done=async()=>{for(const a of apps)a.kill();await br?.close();web?.close();fs.rmSync(TMP,{recursive:true,force:true})};
module.exports={fs,path,TMP,J,xlsx,story,HEAD,book,phone,reload,give,addBook,closeAll,line,note,save,setName,msg,git,clone,desk,openScript,pull,push,done,ctx,watch,get url(){return url},APP};
