// 시나리오 팀 엑셀 모양의 지어낸 대본: 열 선택 없이 열리고, 타입대로 보이고, 이름이 달라도 팀 의견이 붙는다
const A=require('assert'),L=require('./lib'),{fs,J}=L,W=(p,t)=>p.waitForTimeout(t);
const body=[['CHAPTER','','1화<br><br>낡은 등대'],['EMPTY','(연출용 비고)','// 화면이 어두워진다'],['LOCATION','','바닷가 마을, 아침'],['CAPTION','(나레이션)','파도가 높았다.'],['','가온','저기 {주인공} 맞지?<br>정말 <i>오랜만</>이야.','반갑게'],['CHOICE','{주인공}','그래, 나야.'],
 ...Array.from({length:14},(_,i)=>['',['가온','나루'][i%2],`지어낸 긴 대사를 ${i+1}번째로 이어서 말한다.`]),['서머리','({주인공})','어디로 갈까?'],['선택지 1','','[등대로 간다]'],['선택지 2','','[마을에 남는다]'],['ENDING','','To be continued...'],['CHAPTER','','엔딩<br><br>꺼진 불빛'],['','가온','다 끝났네.'],['ENDING','','[END]<br>"꺼진 불빛"']];
const main=[['','memo_1'],['스테이지','유나 키','string','텍스트 타입','인물','녹음용 이름','대사','녹음 여부','비고'],[],[],...body.map(([t,n,x,m],i)=>['',`part1_ch0101_${i+1}`,'',t,n,n,x,'',m||''])],cast=[['◆'],['번호','챕터','대사수','녹음용 이름','설명'],...Array.from({length:8},(_,i)=>[i+1,1,i*9+3,'인물'+i,'지어낸 인물 설명입니다'])],xl=L.xlsx({'등장인물 목록':cast,'등대 이야기':main});
const NAME='1234_누구_-_등대_이야기 (1).xlsx';
module.exports=test=>{
test('팀 엑셀: 열 선택 없이 열고, 제목만 보이고, 타입대로 읽힌다',async()=>{
 const p=await L.phone();await L.give(p,()=>p.locator('#home [data-add], #open').filter({visible:true}).first().click(),L.book(NAME,xl));await p.locator('#book').waitFor();A.equal(await p.locator('#bT').innerText(),'등대 이야기');A.match(await p.locator('#eH').innerText(),/총 1화 · 엔딩 1개/);A.deepEqual(await p.locator('#eps b').allInnerTexts(),['1화. 낡은 등대','엔딩꺼진 불빛']);await W(p,400);A.equal(await p.locator('#shF').isVisible(),false);
 await p.click('#bMore');A.ok((await p.locator('#setF').innerText()).includes(NAME.replace('.xlsx','')));await L.closeAll(p);await W(p,300);await p.click('#bGo');const T=p.locator('#text');
 A.equal(await T.locator('.loc').innerText(),'바닷가 마을, 아침');A.equal(await T.locator('.mm').innerText(),'화면이 어두워진다');A.equal(await T.locator('em').innerText(),'오랜만');A.equal(await T.locator('.br').count(),3);A.equal(await T.locator('.en').innerText(),'To be continued...');A.equal(await T.locator('.ask').count(),1);A.ok(!/[{}<>]|나레이션|연출용/.test(await T.innerText()));
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/form.png',fullPage:true});
 await p.click('#bToc');await p.fill('#q','정말 오랜만이야');A.equal(await p.locator('#tocL [data-j]').count(),1);A.deepEqual(p.errs,[])});

test('일감번호가 붙어 이름이 달라도 ID와 글이 맞으면 팀 의견이 저절로 붙는다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book(NAME,xl));await p.click('#bGo');await L.note(p,'지어낸 긴 대사를 3번째',{memo:'폰 의견'});await p.locator('#bNote').click();await p.locator('#noteB [data-team]').click();const sent=await L.save(p,async()=>{await p.click('#tSend');await L.setName(p,'가람')});
 const R=J('form');fs.mkdirSync(R);fs.writeFileSync(R+'/등대 1장.xlsx',xl);const g=await L.desk('form',R);if(!await g.locator('#who').isVisible()){await g.locator('#home [data-team]').click();await g.click('#tName')}await L.setName(g,'나래');await L.closeAll(g);
 await L.openScript(g,'등대 1장');await g.click('#bGo');await L.note(g,'지어낸 긴 대사를 5번째',{memo:'PC 의견'});await g.locator('#noteB [data-team]').click();await L.give(g,()=>g.click('#tGet'),sent);await g.locator('#noteL').filter({hasText:'폰 의견'}).waitFor();await L.closeAll(g);await g.locator('#noteB [data-team]').click();const all=await L.save(g,()=>g.click('#tAll'));
 await L.closeAll(p);await p.locator('#bNote').click();await p.locator('#noteB [data-team]').click();await L.give(p,()=>p.click('#tGet'),all);await p.locator('#msg').waitFor();A.ok(!/연결되지/.test(await L.msg(p)));await L.closeAll(p);await W(p,300);await p.locator('#bNote').click();await p.locator('#noteL').filter({hasText:'PC 의견'}).waitFor();A.deepEqual([...p.errs,...g.errs],[])});
};
