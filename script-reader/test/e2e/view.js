// 의견 쓰기와 표기, 보기 설정, 앱 전체 얼굴과 삭제
const A=require('assert'),L=require('./lib'),F='시험 대본.xlsx',cm=(p,t)=>L.line(p,t).locator('.cm'),hit=(p,t)=>L.line(p,t).locator('p,div').first().click();
module.exports=test=>{
test('의견 쓰기: 완료 단추, 누가 남겼는지, 목록을 가리지 않기, 보기 설정',async()=>{
 const c=await L.ctx({viewport:{width:1280,height:800}}),p=L.watch(await c.newPage());await p.goto(L.url);await p.locator('#books [data-o]').first().waitFor();await L.addBook(p,L.book(F,L.story()));await p.click('#bGo');
 await hit(p,'1화에서 지어낸 2번째');A.ok(await p.locator('#rowGo').isDisabled(),'쓴 것이 없으면 완료할 수 없다');await p.fill('#memo','첫 의견');await p.click('#rowGo');await L.setName(p,'가람');await p.locator('#row').waitFor({state:'hidden'});
 await cm(p,'1화에서 지어낸 2번째').filter({hasText:'가람'}).waitFor();A.match(await cm(p,'1화에서 지어낸 2번째').innerText(),/가람[\s\S]*첫 의견/);await p.locator('#noteL .now').filter({hasText:'첫 의견'}).waitFor();
 await hit(p,'1화에서 지어낸 5번째');await p.fill('#memo','둘째 의견');A.equal(await p.locator('#noteL [data-id]').filter({hasText:'첫 의견'}).isVisible(),true,'쓰는 동안에도 목록이 보인다');await p.click('#rowGo');A.equal(await p.locator('#who').isVisible(),false,'이름은 한 번만 묻는다');
 // 의견이 있는 줄을 누르면 쓰는 칸이 아니라 목록의 그 의견으로
 await hit(p,'1화에서 지어낸 2번째');A.equal(await p.locator('#row').isVisible(),false);await p.locator('#noteL .now').filter({hasText:'첫 의견'}).waitFor();A.equal(await p.locator('#noteL [data-id]').count(),2);
 await p.locator('#noteL .now [data-a=edit]').click();A.equal(await p.inputValue('#memo'),'첫 의견');await p.fill('#memo','고친 의견');await p.keyboard.press('Enter');A.match(await cm(p,'1화에서 지어낸 2번째').innerText(),/고친 의견/);
 // 처리한 의견도 눌러서 찾아간다
 await p.locator('#noteL .now [data-v=applied]').click();await hit(p,'1화에서 지어낸 2번째');await p.locator('#noteL .now').filter({hasText:'고친 의견'}).waitFor();
 // 보기 설정은 바로 보이고 다시 열어도 남는다
 const bg=()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor),b0=await bg();await p.click('#bView');await p.locator('#view [data-v=dark]').click();A.notEqual(await bg(),b0);await p.locator('#view [data-v=none]').click();A.equal(await p.locator('#text .cm,#text .pen').count(),0);await p.locator('#view [data-v=mine]').click();A.equal(await p.locator('#text .cm').count(),2);
 const fam=()=>p.evaluate(()=>getComputedStyle(document.getElementById('text')).fontFamily);A.match(await fam(),/^"?Noto Sans/,'배율 1 모니터의 기본은 고딕');await p.locator('#view [data-v=s]').click();A.match(await fam(),/Serif/);await L.closeAll(p);
 await p.reload();await p.locator('#home').waitFor();A.notEqual(await bg(),b0);A.match(await fam(),/Serif/);A.deepEqual(p.errs,[])});
test('새 부품: 등장인물로 검색, 첫 줄에서 멈춰도 이어보기, 마우스를 올려도 단추 바탕이 남는다, 처리 단추 셋',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(F,L.story()));
 const go=p.locator('#bGo'),c=()=>go.evaluate(e=>getComputedStyle(e).backgroundColor),b0=await c();A.match(await go.innerText(),/첫 화 보기/);await go.hover();await p.waitForTimeout(250);A.notEqual(await c(),'rgba(0, 0, 0, 0)');A.equal(typeof b0,'string');
 await go.click();await p.locator('#read').waitFor();await p.click('#back');await p.locator('#book').waitFor();A.match(await go.innerText(),/1화 이어보기/);
 await go.click();await L.note(p,'1화에서 지어낸 2번째',{memo:'하나'});await L.closeAll(p);await p.click('#bNote');await p.locator('#noteL [data-id]').first().locator('.ln,[data-a=go],p').first().click();await p.locator('#walk').waitFor();
 A.equal(await p.locator('#wS button').count(),3);for(const[b,v]of[['hold','true'],['declined','true'],['declined','false']]){await p.click(`#wS [data-s=${b}]`);await p.locator(`#wS [data-s=${b}][aria-pressed=${v}]`).waitFor()}A.equal(await p.locator('#wS [aria-pressed=true]').count(),0);await p.click('#back');await p.locator('#book').waitFor();await p.click('#tC');const n=await p.locator('#cast [data-n]').first().getAttribute('data-n');await p.locator('#cast [data-n]').first().click();await p.locator('#toc').waitFor();A.equal(await p.inputValue('#q'),n);A.ok(await p.locator('#tocL button').count()>0);A.deepEqual(p.errs,[])});
test('얼굴은 앱 전체에서, 읽을 열은 자동이 기본, 대본 삭제는 서재에서',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(F,L.story()));await p.click('#bMore');A.match(await p.innerText('#remap'),/자동/);A.equal(await p.locator('#set').getByText(/삭제|얼굴/).count(),0);
 await p.click('#remap');await p.click('#sX summary');await p.selectOption('#split','60');await p.click('#go');await p.locator('#book').waitFor();await p.click('#bMore');A.match(await p.innerText('#remap'),/직접 설정/);await p.click('#remap');await p.click('#auto');await p.click('#go');await p.locator('#book').waitFor();A.equal(await p.locator('#eps [data-k]').count(),3);await p.click('#bMore');A.match(await p.innerText('#remap'),/자동/);await L.closeAll(p);
 await p.click('#bHome');await p.locator('#home [data-team]').click();await p.click('#tFace');const f=p.locator('#faceL [data-f]').first(),n=await f.getAttribute('data-f'),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
 await L.give(p,()=>p.click('#bulk'),{name:n+'.png',mimeType:'image/png',buffer:png});await p.locator('#faceL [data-r]').waitFor();A.equal(await p.locator('#faceL [data-r]').getAttribute('data-r'),n);await L.closeAll(p);
 await p.locator('#books [data-o]').first().click();await p.click('#bGo');await p.locator('#text .av img').first().waitFor({state:'attached'});A.deepEqual(p.errs,[])});
};
