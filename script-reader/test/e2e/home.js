// 서재 첫 화면: 제목, 대본이 아닌 엑셀, 이어보기, 처리할 의견
const A=require('assert'),L=require('./lib'),{fs,J}=L,W=(p,n)=>p.waitForTimeout(n);
module.exports=test=>{
test('첫 화면: 제목만 보이고, 대본이 아닌 엑셀은 접히고, 정렬과 검색이 된다',async()=>{
 const R=J('첫 화면');fs.mkdirSync(R);const put=(n,S,d)=>{fs.writeFileSync(`${R}/${n}.xlsx`,L.xlsx(S));const t=Date.now()/1000-d*86400;fs.utimesSync(`${R}/${n}.xlsx`,t,t)};
 put('#100001_가람_-_나중 이야기',L.story(),1);put('#100002 - 가장 먼저',L.story(),5);put('비용 정리',[['번호','항목','값'],...Array.from({length:9},(_,i)=>[i+1,'칸'+i,i*3])],0);
 const g=await L.desk('첫',R),T=()=>g.locator('#fl .bkr b').allInnerTexts();await g.locator('#fl .ot').waitFor();A.deepEqual(await T(),['나중 이야기','가장 먼저']);A.equal(await g.locator('#fN').innerText(),'2');A.match(await g.locator('#fl .bkr small').first().innerText(),/가람 · #100001/);A.equal(await g.locator('#fl .fr').first().isVisible(),false);
 // 아직 연 대본이 없으면 가장 최근에 고친 대본이 위에 온다
 A.match(await g.locator('#books .hero').innerText(),/최근에 수정된 대본[\s\S]*나중 이야기/);
 await g.click('#fS [data-s=name]');A.deepEqual(await T(),['가장 먼저','나중 이야기']);await g.reload();await g.locator('#fl .bkr').first().waitFor();A.deepEqual(await T(),['가장 먼저','나중 이야기'],'정렬을 기억한다');
 await g.fill('#fq','100001');A.deepEqual(await T(),['나중 이야기']);await g.fill('#fq','');
 await g.locator('#books .hero [data-p]').last().click();await g.locator('#book').waitFor();A.match(await g.locator('#bT').innerText(),/나중 이야기/);A.deepEqual(g.errs,[])});

for(const wide of[false,true])test(`첫 화면: 이어보기와 처리할 의견 (${wide?'PC':'폰'} 폭)`,async()=>{
 const p=await L.phone(wide?{viewport:{width:1280,height:800}}:{});A.equal(await p.locator('#todo').isVisible(),false);await L.addBook(p,L.book('시험 대본.xlsx',L.story(20)));await p.click('#bGo');
 await L.note(p,'1화에서 지어낸 2번째',{memo:'앞쪽 의견'});await L.note(p,'1화에서 지어낸 6번째',{memo:'뒤쪽 의견'});await L.closeAll(p);
 await p.evaluate(()=>[...document.querySelectorAll('#text .r')][12].scrollIntoView());await W(p,800);const top=()=>p.evaluate(()=>+[...document.querySelectorAll('#text [data-i]')].find(e=>e.getBoundingClientRect().bottom>70).dataset.i),at=await top();A.ok(at>5);const home=async()=>{await p.click('#back');await p.click('#bHome');await p.locator('#home').waitFor()};await home();
 A.match(await p.locator('#books .hero').innerText(),/시험 대본[\s\S]*% 읽음[\s\S]*1화 이어보기/);A.match(await p.locator('#todo').innerText(),/처리할 의견 2/);await p.click('#books .hero [data-go]');await p.locator('#read').waitFor();await W(p,500);A.ok(Math.abs(await top()-at)<=2,'읽던 곳에서 이어진다');
 await home();A.equal(await p.locator('.td').count(),2);await p.locator('.td').filter({hasText:'앞쪽 의견'}).click();await p.locator('#read').waitFor();await W(p,500);A.ok(await L.line(p,'1화에서 지어낸 2번째').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),'그 대사가 보인다');A.deepEqual(p.errs,[])});

test('첫 화면: 주인공이 같아도 표지가 겹치지 않고, 정렬을 바꿔도 그대로다',async()=>{
 const R=J('표지');fs.mkdirSync(R);const who=(...W)=>L.story().map((r,i)=>i&&r[1]?[r[0],W[i%3?0:1],r[2],'']:r);for(const[n,W]of[['가',['미카','루크']],['나',['미카','린']],['다',['미카','루크']]])fs.writeFileSync(`${R}/${n}.xlsx`,L.xlsx(who(...W)));
 const g=await L.desk('표지',R),pics=()=>g.locator('#fl .bkr').evaluateAll(E=>Object.fromEntries(E.map(e=>[e.dataset.p[0],e.querySelector('img').getAttribute('src')])));await g.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('sr-scan')||'{}')).length===3);await W(g,300);
 const a=await pics();A.notEqual(a['가'],a['나']);A.match(a['가'],/cover\/189/);await g.click('#fS [data-s=name]');A.deepEqual(await pics(),a);A.deepEqual(g.errs,[])});

for(const wide of[false,true])test(`화 목록: 열면 읽던 화가 보이고, 다 읽었으면 다음 화 (${wide?'PC':'폰'} 폭)`,async()=>{
 const S=[L.HEAD,...Array.from({length:30},(_,e)=>[[`E${e}_0`,'',`${e+1}화`,''],...Array.from({length:30},(_,i)=>[`E${e}_${i+1}`,'하나',`${e+1}화에서 지어낸 ${i+1}번째 대사입니다.`,''])]).flat()],p=await L.phone(wide?{viewport:{width:1280,height:800}}:{}),cur=p.locator('#eps .cur'),open=async()=>{await p.locator('#home').waitFor();await p.click('#books .hero .all');await p.locator('#book').waitFor();await W(p,300)};
 const seen=async t=>{A.match(await cur.innerText(),t);A.ok(await cur.evaluate(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&e.contains(x)}),'읽던 화가 가려지지 않고 보인다')};
 await L.addBook(p,L.book('긴 대본.xlsx',S));A.equal(await cur.count(),0);A.equal(await p.evaluate(()=>scrollY),0);await p.click('#eps [data-k="19"]');await p.evaluate(()=>[...document.querySelectorAll('#text .r')][10].scrollIntoView());await W(p,900);
 await p.click('#back');await W(p,300);await seen(/20화[\s\S]*읽는 중/);await p.locator(wide?'#bHome':'#bBk').click();await open();await seen(/20화[\s\S]*읽는 중/);A.match(await p.innerText('#bGo'),/20화 이어보기/);
 // 끝까지 읽고 나오면 다음 화. 다시 켜도 같다
 await p.click('#bGo');await W(p,300);await p.evaluate(()=>scrollTo(0,1e6));await W(p,900);await p.click('#back');await W(p,300);await seen(/21화[\s\S]*다음 화/);await W(p,600);await L.reload(p);A.match(await p.locator('#books .hero').innerText(),/21화/);await open();await seen(/21화[\s\S]*다음 화/);await p.click('#bGo');await L.line(p,'21화에서 지어낸 1번째').waitFor();A.deepEqual(p.errs,[])});

test('읽기: 폰에서 내려 읽으면 위쪽 단추가 숨고, 올리면 나온다. 다음 화 카드로 넘어간다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book('긴 대본.xlsx',L.story(40)));await p.click('#bGo');await W(p,300);const top=()=>p.evaluate(()=>Math.round(document.getElementById('back').getBoundingClientRect().top)),by=async(d,hand)=>{await p.evaluate(([d,h])=>{if(h)dispatchEvent(new Event('touchmove'));scrollBy(0,d)},[d,hand]);await W(p,400)};
 await by(300);A.ok(await top()>=0,'앱이 옮긴 것에는 숨기지 않는다');await by(200,1);A.ok(await top()<0);await by(-60,1);A.ok(await top()>=0);await by(200,1);await p.evaluate(()=>scrollTo(0,1e6));await W(p,400);A.ok(await top()>=0,'끝에서는 보인다');
 A.match(await p.innerText('#nav'),/다음 화\s+2화/);await p.click('#nav [data-e="1"]');await L.line(p,'2화에서 지어낸 1번째').waitFor();A.deepEqual(p.errs,[])});

test('읽기: PC에서 의견 칸을 접어 두고, 대사를 누르면 다시 편다',async()=>{
 const p=await L.phone({viewport:{width:1280,height:800}});await L.addBook(p,L.book('긴 대본.xlsx',L.story(40)));await p.click('#bGo');const R=p.locator('#sideR');A.match(await R.innerText(),/대사를 누르면/);A.equal(await p.locator('.keys').isVisible(),false);
 await p.evaluate(()=>scrollTo(0,900));await W(p,300);const at=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#text .r')].find(e=>e.getBoundingClientRect().bottom>60);return[e.dataset.i,Math.round(e.getBoundingClientRect().top)]}),a=await at();
 await p.click('#bNote');A.equal(await R.isVisible(),false);const b=await at();A.equal(a[0],b[0]);A.ok(Math.abs(a[1]-b[1])<3);await W(p,800);await L.reload(p);await p.click('#books .hero [data-go]');await L.line(p,'1화에서 지어낸 2번째').waitFor();A.equal(await R.isVisible(),false,'접은 것을 기억한다');
 await L.note(p,'1화에서 지어낸 2번째',{memo:'편 뒤의 의견'});A.ok(await R.isVisible());await p.locator('.keys').waitFor();A.deepEqual(p.errs,[])});

test('뒤로 가기가 늦게 도착해도 새로 연 화면을 닫지 않는다',async()=>{
 const R=J('늦은 뒤로');fs.mkdirSync(R);fs.writeFileSync(R+'/낯선 열.xlsx',L.xlsx(L.story().map((r,i)=>i?r:['가','나','다','라'])));const g=await L.desk('늦은',R);
 await g.evaluate(()=>{const go=history.go.bind(history);history.go=n=>setTimeout(()=>go(n),700)});const open=async()=>{await g.locator('#fl .ot').waitFor();await W(g,300);if(!await g.locator('#fl .fr').isVisible())await g.locator('#fl .ot summary').click();await g.locator('#fl .fr').click();await g.locator('#setup').waitFor()};
 await open();await W(g,200);for(const t of[550,100]){await g.click('#cancel');await W(g,60);await open();await W(g,t)}await W(g,2200);A.ok(await g.locator('#setup').isVisible());await g.click('#cancel');await W(g,2600);await open();await W(g,200);await g.goBack();await g.locator('#home').waitFor();A.deepEqual(g.errs,[])});
};
