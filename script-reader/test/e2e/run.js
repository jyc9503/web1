// 실제 화면을 눌러 보는 회귀 시험. 지어낸 대본만 쓴다.   node test/e2e/run.js [이름 일부]   (필요: playwright, python3, git)
const A=require('assert'),L=require('./lib'),{fs,J,git}=L,T=[],test=(n,f)=>T.push([n,f]),FILE='시험 대본.xlsx',only=process.argv[2];
const has=async(loc,re,why)=>{const end=Date.now()+5000;let t;for(;;){t=await loc.innerText();if(re.test(t))return t;if(Date.now()>end)throw Error(`${why||'글이 없음'}: ${re}\n--- 실제\n${t.slice(0,600)}`);await new Promise(r=>setTimeout(r,80))}};
const notes=p=>p.locator('#noteL [data-id]'),all=p=>p.locator('#noteT [data-v=""]').click(),of=(p,t)=>notes(p).filter({hasText:t}).first();
const openNotes=async p=>{await L.closeAll(p);if(!await p.locator('#sideR #noteB').isVisible())for(const b of['#bNote','#bN2'])if(await p.locator(b).isVisible())return p.click(b)}   // PC 폭에서는 늘 옆에 있다
const share=async p=>{await openNotes(p);await p.locator('#noteB [data-team]').click()};
const take=async(p,f)=>{await share(p);await p.evaluate(()=>{document.getElementById('msg').hidden=true});await L.give(p,()=>p.click('#tGet'),f);await p.locator('#msg').waitFor();const m=await L.msg(p);await L.closeAll(p);return m};
const json=f=>JSON.parse(f.buffer),clean=(...P)=>P.forEach(p=>A.deepEqual(p.errs,[]));
const name=async(p,n)=>{await p.locator('#home [data-team]').click();await p.click('#tName');await L.setName(p,n);await L.closeAll(p)};
const edited=()=>{const V=L.story();V.splice(3,0,['E1_900','새이','끼워 넣은 줄']);V.find(r=>r[0]==='E2_003')[2]='완전히 새로 쓴 문장';V.splice(V.findIndex(r=>r[0]==='E2_005'),1);return V};
const lineOf=(p,t)=>L.line(p,t).getAttribute('data-i');

test('폰: 열기, 목차, 읽기, 의견, 답글, 처리, 보내고 받기, 새 버전, 백업',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(FILE,L.story()));A.equal(await p.locator('#eps [data-k]').count(),3);
 await p.locator('#eps [data-k="1"]').click();await L.line(p,'2화에서 지어낸 1번째').waitFor();
 await p.click('#bToc');await p.fill('#q','3화에서 지어낸 4번째');await p.locator('#tocL [data-j]').first().click();await L.line(p,'3화에서 지어낸 4번째').waitFor();
 await p.click('#back');await p.locator('#eps [data-k="0"]').click();await L.note(p,'1화에서 지어낸 2번째',{tag:'말투',memo:'폰에서 남긴 메모'});await L.note(p,'1화에서 지어낸 5번째',{memo:'지울 메모'});
 await p.locator('#text [data-e="1"]').click();await L.note(p,'2화에서 지어낸 3번째',{memo:'둘째 메모'});
 // 지우기: 메모를 비우고 닫는다
 await p.locator('#text [data-e="-1"]').click();await L.line(p,'1화에서 지어낸 5번째').locator('p,div').last().click();await p.fill('#memo','');await p.click('#rowX');await p.waitForTimeout(450);
 await L.reload(p);await p.locator('#books [data-o]').first().click();await p.click('#bN2');await has(p.locator('#noteL'),/폰에서 남긴 메모[\s\S]*둘째 메모/,'새로고침 뒤 의견');A.equal(await notes(p).count(),2);
 // 보내기 -> 다른 폰에서 받기, 답글과 처리 -> 되돌려 받기
 await share(p);const mine=await L.save(p,async()=>{await p.click('#tSend');await L.setName(p,'가람')});A.deepEqual(json(mine).opinions.map(o=>[o.lid,o.memo]),[['E1_002','폰에서 남긴 메모'],['E2_003','둘째 메모']]);
 const q=await L.phone();await L.addBook(q,L.book(FILE,L.story()));await q.click('#bGo');A.match(await take(q,mine),/가람/);A.match(await take(q,mine),/없습니다/,'두 번 받아도 늘지 않는다');
 for(const t of['{','<html>','{"app":"script-reader","v":1}'])A.match(await take(q,{name:'깨짐.json',mimeType:'application/json',buffer:Buffer.from(t)}),/아닙니다/);
 await openNotes(q);A.equal(await notes(q).count(),2);await of(q,'폰에서 남긴').locator('[data-a=rep]').click();await of(q,'폰에서 남긴').locator('textarea').fill('답글 <img src=x onerror=alert(1)>');await of(q,'폰에서 남긴').locator('[data-a=send]').click();await L.setName(q,'나래');
 await has(of(q,'폰에서 남긴'),/답글 <img/);await of(q,'폰에서 남긴').locator('select').selectOption('applied');await q.waitForFunction(()=>document.querySelectorAll('#noteL [data-id]').length===1);
 await share(q);const back=await L.save(q,()=>q.click('#tSend'));await take(p,back);await openNotes(p);await all(p);await has(of(p,'폰에서 남긴'),/반영함[\s\S]*답글 1/);A.equal(await p.locator('img[src="x"]').count(),0);await L.closeAll(p);
 // 새 버전: 바뀐 곳이 보이고 의견은 같은 대사에
 if(await p.locator('#read').isVisible())await p.click('#back');await p.click('#bMore');await L.give(p,()=>p.click('#bUp'),L.book('시험 대본_수정.xlsx',edited()));await p.locator('#chg').waitFor();A.equal(await p.locator('#chgL [data-j]').count(),3);await has(p.locator('#chgL'),/끼워 넣은 줄[\s\S]*완전히 새로 쓴 문장/);await L.closeAll(p);
 await p.click('#bN2');await all(p);await has(of(p,'폰에서 남긴'),/1화에서 지어낸 2번째/);await has(of(p,'둘째 메모'),/완전히 새로 쓴 문장/);await L.closeAll(p);
 // 대본을 지웠다 다시 넣어도 의견이 돌아온다
 if(await p.locator('#read').isVisible())await p.click('#back');await p.click('#bHome');await p.locator('#home [data-team]').click();await p.click('#tDel');await p.locator('#tidyL [data-d]').first().click();await p.click('#delY');await p.locator('#del').waitFor({state:'hidden'});await L.closeAll(p);await L.addBook(p,L.book(FILE,edited()));await p.click('#bN2');await all(p);A.equal(await notes(p).count(),2);await L.closeAll(p);
 // 백업 -> 빈 폰에서 복원
 if(await p.locator('#read').isVisible())await p.click('#back');await p.click('#bHome');await p.locator('#home [data-team]').click();const bak=await L.save(p,()=>p.click('#tSave')),r=await L.phone();await r.locator('#home [data-team]').click();await L.give(r,()=>r.click('#tLoad'),bak);await r.locator('#books [data-o="시험 대본.xlsx"]').click();await r.click('#bN2');await all(r);await has(of(r,'폰에서 남긴'),/반영함[\s\S]*답글 1/);
 // 뒤로 가기는 앱 안에서 한 화면씩
 await L.closeAll(r);if(await r.locator('#read').isVisible()){await r.waitForTimeout(150);await r.goBack();await r.locator('#book').waitFor()}await r.waitForTimeout(150);await r.goBack();await r.locator('#home').waitFor();clean(p,q,r)});

test('PC: 폰 의견 받기, 올리기, 답글과 처리, 엑셀 새 버전, 작업 중인 파일 보호, 폰으로 되돌리기',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(FILE,L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{tag:'말투',memo:'폰에서 남긴 메모'});await share(p);const sent=await L.save(p,async()=>{await p.click('#tSend');await L.setName(p,'가람')});
 git(L.TMP,'init','-q','--bare','-b','main','server.git');const nd=L.clone('server.git','나래');fs.mkdirSync(nd+'/대본');fs.writeFileSync(`${nd}/대본/${FILE}`,L.xlsx(L.story()));fs.writeFileSync(`${nd}/대본/초안.xlsx`,L.xlsx(L.story(3)));git(nd,'add','-A');git(nd,'commit','-qm','처음');git(nd,'push','-q','origin','HEAD:main');const gd=L.clone('server.git','가람');
 const[g,n]=await Promise.all([L.desk('g',gd+'/대본'),L.desk('n',nd+'/대본')]);await name(g,'가람');await name(n,'나래');
 // 작업 중인 엑셀, index 에 올린 것, 추적하지 않는 파일
 fs.writeFileSync(gd+'/대본/초안.xlsx',L.xlsx(L.story(4)));git(gd,'add','.');fs.writeFileSync(gd+'/대본/새 초안.xlsx',L.xlsx(L.story(2)));const state=()=>[git(gd,'status','--porcelain','-uall'),git(gd,'diff','--cached','--raw'),git(gd,'rev-parse','HEAD'),git(gd,'hash-object','대본/초안.xlsx','대본/새 초안.xlsx','대본/'+FILE)],s0=state();
 await L.openScript(g,'시험 대본');await g.click('#bGo');A.match(await take(g,sent),/새 의견 1/);await has(g.locator('#noteL'),/폰에서 남긴 메모/);
 A.match(await L.push(g),/올렸습니다/);A.deepEqual(state(),s0,'올리기가 작업 폴더를 건드렸다');A.equal(git(J('server.git'),'show','--name-only','--format=','main').trim(),'대본/_의견/가람.json');
 // 작가
 A.match(await L.pull(n),/받았습니다/);await L.openScript(n,'시험 대본');await n.click('#bGo');await of(n,'폰에서 남긴').click();await of(n,'폰에서 남긴').locator('textarea').fill('고치겠습니다');await of(n,'폰에서 남긴').locator('[data-a=send]').click();await has(of(n,'폰에서 남긴'),/고치겠습니다/);await of(n,'폰에서 남긴').locator('[data-v=applied]').click();await n.locator('#tocL [data-j]').nth(1).click();await L.note(n,'2화에서 지어낸 7번째',{memo:'작가의 메모'});await n.waitForTimeout(1300);A.match(await L.push(n),/올렸습니다/);
 await L.pull(g);await all(g);await has(of(g,'폰에서 남긴'),/반영함[\s\S]*답글 1/);await has(g.locator('#noteL'),/작가의 메모/);
 // 작가가 엑셀을 고쳐 올린다
 git(nd,'pull','-q','--ff-only');fs.writeFileSync(`${nd}/대본/${FILE}`,L.xlsx(edited()));git(nd,'commit','-qam','수정');git(nd,'push','-q');
 A.match(await L.pull(g),/대본 1개/);A.deepEqual([state()[0],state()[1]],s0.slice(0,2));await g.locator('.upd').filter({visible:true}).first().click();await g.locator('#chg').waitFor();A.equal(await g.locator('#chgL [data-j]').count(),3);await L.closeAll(g);await g.click('#bGo');await all(g);
 await has(of(g,'폰에서 남긴'),/1화에서 지어낸 2번째/);await has(of(g,'작가의 메모'),/2화에서 지어낸 7번째/);A.equal(await lineOf(g,'1화에서 지어낸 2번째'),'3');
 // 같은 파일을 고치는 중이면 받지 않고 그대로 둔다
 fs.writeFileSync(`${gd}/대본/${FILE}`,L.xlsx(L.story(13)));const V=edited();V.pop();fs.writeFileSync(`${nd}/대본/${FILE}`,L.xlsx(V));git(nd,'commit','-qam','또 수정');git(nd,'push','-q');const s1=state();A.match(await L.pull(g),/시험 대본\.xlsx/);A.deepEqual(state(),s1,'받기가 고치던 파일을 건드렸다');git(gd,'checkout','-q','--','대본/'+FILE);
 // 서버에 못 닿아도 의견은 남고, 다시 켜서 올릴 수 있다
 await L.note(g,'1화에서 지어낸 9번째',{memo:'끊긴 동안 남긴 메모'});await g.waitForTimeout(1300);fs.renameSync(J('server.git'),J('off.git'));A.match(await L.push(g),/연결/);await g.reload();await g.locator('#fl [data-p]').first().waitFor();fs.renameSync(J('off.git'),J('server.git'));A.match(await L.push(g),/올렸습니다/);A.match(git(J('server.git'),'show','main:대본/_의견/가람.json'),/끊긴 동안 남긴 메모/);
 // 모두의 의견을 폰으로
 await L.openScript(g,'시험 대본');await L.closeAll(g);await g.click('#bGo');await share(g);const every=await L.save(g,()=>g.click('#tAll'));A.match(await take(p,every),/나래/);await openNotes(p);await all(p);await has(of(p,'폰에서 남긴'),/반영함[\s\S]*답글 1/);await has(p.locator('#noteL'),/작가의 메모/);clean(p,g,n)});

require('./safe')(test);require('./link')(test);require('./form')(test);require('./view')(test);require('./home')(test);
(async()=>{const t0=Date.now();let bad=0,run=0;const stop=setTimeout(()=>{console.log('FAIL 5분을 넘겨 멈춤');L.done().finally(()=>process.exit(1))},3e5);
 for(const[n,f]of T){if(only&&!n.includes(only))continue;run++;const t=Date.now();try{await f();console.log(`  ok ${n} (${((Date.now()-t)/1000).toFixed(1)}초)`)}catch(e){bad++;console.log('FAIL',n,'\n',e.stack)}}
 clearTimeout(stop);await L.done();console.log(`${run-bad}/${run} 통과, ${((Date.now()-t0)/1000).toFixed(1)}초`);process.exit(bad||!run?1:0)})();
