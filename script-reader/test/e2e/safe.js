// 의견을 잃지 않는지: 창 두 개, 지우기와 되돌리기, 저장 직후 새로고침
const A=require('assert'),L=require('./lib'),FILE='시험 대본.xlsx',W=(p,t=350)=>p.waitForTimeout(t);
const tab=async c=>{const p=L.watch(await c.newPage());await p.goto(L.url);return p};
const shelf=p=>p.locator('#books [data-o]').first(),hit=(p,t)=>L.line(p,t).locator('p,div').last().click();
const read=async p=>{await shelf(p).click();await p.click('#bGo');await p.locator('#nav').waitFor()};
const memos=async p=>{await L.reload(p);await shelf(p).click();await p.locator('#book').waitFor();if(!await p.locator('#bN2').isVisible())return[];await p.click('#bN2');await p.locator('#noteT [data-v=""]').click();return p.locator('#noteL .bd').allInnerTexts()};
const undo=p=>p.locator('#msg button').filter({hasText:'되돌리기'}),hush=p=>p.evaluate(()=>{document.getElementById('msg').hidden=true});
const give=(p,o)=>p.setInputFiles('#opin',{name:'의견.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'script-reader',v:1,by:'나래',opinions:[],replies:[],states:[],gone:[],...o}))});
const sent=async p=>{await L.closeAll(p);await p.locator('#read').isVisible()?await p.click('#bNote'):await p.click('#bN2');await p.locator('#noteB [data-team]').click();const f=await L.save(p,async()=>{await p.click('#tSend');await Promise.race([p.locator('#who').waitFor().then(()=>L.setName(p,'가람')),W(p,500)])});await L.closeAll(p);return JSON.parse(f.buffer)};
module.exports=test=>{
test('창 두 개: 한 창만 쓰고, 넘겨받으면 앞 창의 의견이 그대로',async()=>{
 const c=await L.ctx({viewport:{width:390,height:844}}),p=await tab(c);await shelf(p).waitFor();await L.addBook(p,L.book(FILE,L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:'첫 창'});
 const q=await tab(c);await q.locator('#otherY').waitFor();A.equal(await q.locator('#home').evaluate(e=>e.inert),true);
 // 쓰던 메모가 저장되기 전에 넘겨받는다
 await hit(p,'1화에서 지어낸 5번째');await p.locator('#memo').pressSequentially('쓰던 중');await q.click('#otherY');await shelf(q).waitFor();await q.waitForFunction(()=>document.getElementById('other').hidden);await p.locator('#otherY').waitFor();
 await read(q);await L.note(q,'1화에서 지어낸 9번째',{memo:'둘째 창'});A.deepEqual((await memos(q)).sort(),['둘째 창','쓰던 중','첫 창']);
 // 새로고침에는 묻지 않는다
 for(let i=0;i<4;i++){await q.reload();await shelf(q).waitFor();A.equal(await q.locator('#other').isVisible(),false)}
 // 앞 창이 닫히면 남은 창으로 돌아왔을 때 바로 열린다
 await q.close();await p.bringToFront();await p.evaluate(()=>dispatchEvent(new Event('focus')));await p.waitForFunction(()=>document.getElementById('other').hidden&&document.querySelector('#books [data-o]'));A.equal((await memos(p)).length,3);
 A.deepEqual(p.errs,[])});
test('창 두 개: 앞 창이 멈춰 있어도 넘겨받는다',async()=>{
 const c=await L.ctx({viewport:{width:390,height:844}}),p=await tab(c);await shelf(p).waitFor();await L.addBook(p,L.book(FILE,L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:'첫 창'});
 // 답하지 않는 앞 창
 const r=await c.newPage();await r.goto(L.url);await r.locator('#otherY').waitFor();await r.evaluate(()=>{BroadcastChannel.prototype.postMessage=()=>{}});const t=Date.now();await r.click('#otherY');await shelf(r).waitFor();await r.waitForFunction(()=>document.getElementById('other').hidden);A.ok(Date.now()-t<6000);await p.locator('#otherY').waitFor();
 // 뺏긴 창은 더 저장하지 않는다
 await read(r);await L.note(r,'1화에서 지어낸 9번째',{memo:'둘째 창'});await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('pagehide'))});await W(p);await p.close();A.equal((await memos(r)).length,2)});
test('의견 지우기: 되돌리면 답글까지, 남의 답글이 있으면 먼저 묻는다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(FILE,L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{tag:'말투',memo:'지울 것'});await L.note(p,'1화에서 지어낸 5번째',{tag:'말투'});
 const clear=async t=>{await hush(p);await hit(p,t);if(await p.inputValue('#memo'))await p.fill('#memo','');await p.locator('#tags [aria-pressed=true]').click();await p.click('#rowX')},mk=t=>L.line(p,t).locator('.cm').count();
 await clear('1화에서 지어낸 5번째');await undo(p).waitFor();A.equal(await mk('1화에서 지어낸 5번째'),0);await undo(p).click();await W(p,200);A.equal(await mk('1화에서 지어낸 5번째'),1);
 const o=(await sent(p)).opinions;A.equal(o.length,2);const on=o.find(x=>x.memo==='지울 것').id;await give(p,{replies:[{id:'reply-00001',on,text:'남의 답글',at:1,upd:1}]});await p.locator('#msg').waitFor();
 // 취소
 await clear('1화에서 지어낸 2번째');await p.locator('#ask').waitFor();A.match(await p.innerText('#askN'),/답글 1개/);await p.click('#ask [data-x]');await W(p,200);A.match(await L.line(p,'1화에서 지어낸 2번째').innerText(),/지울 것[\s\S]*답글 1/);
 // 지우고 되돌리기
 await clear('1화에서 지어낸 2번째');await p.click('#askY');await undo(p).click();await W(p,200);A.match(await L.line(p,'1화에서 지어낸 2번째').innerText(),/말투[\s\S]*지울 것[\s\S]*답글 1/);A.deepEqual((await sent(p)).gone,[]);
 // 알림이 떠 있는 동안 앱이 닫혀도 남의 답글이 달린 것은 살아 있고, 아닌 것은 지워진다
 await clear('1화에서 지어낸 5번째');await clear('1화에서 지어낸 2번째');await p.click('#askY');A.equal((await memos(p)).length,1);
 // 알림이 끝나면 지운 기록이 나간다
 await L.closeAll(p);if(!await p.locator('#read').isVisible())await p.click('#bGo');await clear('1화에서 지어낸 2번째');await p.click('#askY');await W(p,8600);A.ok((await sent(p)).gone.some(g=>g.id===on));A.equal((await memos(p)).length,0);A.deepEqual(p.errs,[])});
test('쓰자마자 새로고침해도 남는다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(FILE,L.story()));await p.click('#bGo');
 for(const[n,f]of[[2,()=>p.locator('#tags button').first().click()],[3,()=>p.fill('#memo','곧바로 닫음')],[4,async()=>{for(let i=0;i<12;i++){await p.locator('#memo').press('a');await W(p,130)}}]]){if(!await p.locator('#read').isVisible())await read(p);await hit(p,`1화에서 지어낸 ${n}번째`);await f();await p.reload();await shelf(p).waitFor()}
 A.deepEqual((await memos(p)).sort(),['a'.repeat(12),'곧바로 닫음','체크']);
 // 비운 것도 바로 저장된다
 await L.closeAll(p);if(!await p.locator('#read').isVisible())await p.click('#bGo');await hit(p,'1화에서 지어낸 3번째');await p.fill('#memo','');await p.reload();await shelf(p).waitFor();A.equal((await memos(p)).length,2);
 // 계속 치는 동안에도 1초 안에 저장소에 들어간다(따로 적어 둔 것을 지워도 남는다)
 await L.closeAll(p);if(!await p.locator('#read').isVisible())await p.click('#bGo');await hit(p,'1화에서 지어낸 6번째');for(let i=0;i<14;i++){await p.locator('#memo').press('b');await W(p,120)}
 const n=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('script-reader',1);q.onsuccess=()=>{const g=q.result.transaction('books').objectStore('books').getAll();g.onsuccess=()=>{q.result.close();r(Object.values(g.result[0].notes).flatMap(N=>Object.values(N)).find(o=>/^b/.test(o.memo))?.memo.length||0)}}}));A.ok(n>=5,'저장된 글자 '+n);A.deepEqual(p.errs,[])});
};
