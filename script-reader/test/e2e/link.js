// 이름이 같은 다른 대본, 이름이 바뀐 대본
const A=require('assert'),L=require('./lib'),{fs,J}=L,W=(p,t)=>p.waitForTimeout(t);
// story 와 대사ID, 화자가 같고 글만 다른 대본
const other=()=>L.story().map(r=>/^E/.test(r[0])&&!/_000$/.test(r[0])?[r[0],r[1],`바닷가에 ${[...r[0]].reverse().join('')} 물결이 친다`,'']:r);
const toHome=async p=>{await L.closeAll(p);if(await p.locator('#read').isVisible())await p.click('#back');await p.click('#bHome');await p.locator('#home').waitFor();await W(p,450)};
const list=async p=>{await p.locator('#book:not([hidden]),#read:not([hidden])').first().waitFor();await L.closeAll(p);await W(p,250);if(!await p.locator('#sideR #noteB').isVisible())for(const b of['#bNote','#bN2'])if(await p.locator(b).isVisible()){await p.click(b);break}await p.locator('#noteT [data-v=""]').click();return(await p.locator('#noteL .bd').allInnerTexts()).sort()};
const undo=p=>p.locator('#msg button').filter({hasText:'되돌리기'}),say=(p,re)=>p.locator('#msg').filter({hasText:re}).waitFor();
const pick=p=>L.give(p,()=>p.locator('#home [data-add], #open').filter({visible:true}).first().click(),p.file);
const shot=(p,n)=>process.env.SHOT&&p.screenshot({path:`${process.env.SHOT}/${n}.png`});
module.exports=test=>{
test('폰에서 이름이 같은 다른 대본: 묻고, 따로 두고, 의견이 섞이지 않는다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book('1장.xlsx',L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:'1부 의견'});await toHome(p);
 // 그만두면 그대로
 p.file=L.book('1장.xlsx',other());await pick(p);await p.locator('#same').waitFor();A.match(await p.locator('#sameN').innerText(),/대사가 많이 다릅니다/);await p.keyboard.press('Escape');await W(p,200);A.equal(await p.locator('#books [data-o]').count(),1);
 await pick(p);await p.click('#sameO');await p.locator('#book').waitFor();A.equal(await p.locator('#bN2').isVisible()&&/[1-9]/.test(await p.locator('#bN2').innerText()),false);
 await p.click('#bGo');await L.note(p,'200_1E',{memo:'2부 의견'});await toHome(p);A.deepEqual((await p.locator('#books b').allInnerTexts()).filter(t=>/1장/.test(t)).sort(),['1장','1장 [2]']);
 // 조금 고친 새 버전은 묻지 않고 글이 맞는 쪽으로 간다
 const V=other();V.splice(6,1);p.file=L.book('1장.xlsx',V);await pick(p);await p.locator('#chg').waitFor();A.deepEqual(await list(p),['2부 의견']);await L.closeAll(p);A.match(await p.locator('#bT').innerText(),/1장 \[2\]/);await toHome(p);
 await p.locator('#books [data-o="1장.xlsx"]').click();A.deepEqual(await list(p),['1부 의견']);await L.closeAll(p);
 // 더보기에서 새 버전이라고 정해서 열면 묻지 않는다. 글이 모두 달라 의견은 못 찾음으로 남는다
 if(await p.locator('#read').isVisible())await p.click('#back');await p.click('#bMore');await L.give(p,()=>p.click('#bUp'),L.book('1장.xlsx',other()));await p.locator('#chg').waitFor();A.equal(await p.locator('#same').isVisible(),false);A.deepEqual(await list(p),['1부 의견']);A.equal(await p.locator('#noteL .lost').count(),1);A.deepEqual(p.errs,[])});

test('이름 바뀐 대본 잇기와 되돌리기, 팀원의 의견도 따라온다',async()=>{
 const R=J('link');fs.mkdirSync(R);const put=(n,S)=>fs.writeFileSync(`${R}/${n}.xlsx`,L.xlsx(S)),mine=n=>JSON.parse(fs.readFileSync(`${R}/_의견/${n}.json`,'utf8'));put('옛 이름',L.story());put('딴 대본',other());
 const[g,n]=await Promise.all([L.desk('lg',R),L.desk('ln',R)]);for(const[p,who]of[[g,'가람'],[n,'나래']]){if(!await p.locator('#who').isVisible()){await p.locator('#home [data-team]').click();await p.click('#tName')}await L.setName(p,who);await L.closeAll(p);await L.openScript(p,'옛 이름');await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:who+' 의견'});await W(p,1500);await toHome(p)}
 fs.renameSync(`${R}/옛 이름.xlsx`,`${R}/새 이름.xlsx`);for(const p of[g,n]){await p.reload();await p.locator('#fl [data-p]').filter({hasText:'새 이름'}).waitFor();await p.locator('#hLink').filter({hasText:'2개'}).waitFor()}
 const before=mine('가람'),sel=g.locator('#linkL select'),go=async t=>{await g.click('#hLink');A.equal(await g.locator('#linkL .lk').count(),1,'같은 대본은 한 줄');await sel.selectOption({label:t});await g.locator('#linkL [data-i]').click()};
 // 글이 안 맞는 대본이면 먼저 묻는다
 await go('딴 대본');await g.locator('#odd').waitFor();await shot(g,'odd');A.match(await g.locator('#oddN').innerText(),/2개 가운데 글이 맞는 것이 없습니다/);await g.locator('#odd [data-x]').click();await L.closeAll(g);
 // 잇고 되돌린다
 const setup=async()=>{if(await Promise.race([g.locator('#setup').waitFor().then(()=>1),g.locator('#book').waitFor().then(()=>0)]))await g.click('#go');await say(g,/2개를 연결했습니다/)};
 await go('새 이름');await setup();await undo(g).click();await say(g,/되돌렸습니다/);if(!await g.locator('#home').isVisible())await toHome(g);await g.locator('#hLink').filter({hasText:'2개'}).waitFor();await W(g,2600);A.deepEqual(mine('가람'),before);
 // 다시 잇고 그대로 둔다. 되돌릴 수 있는 동안은 팀에 나가지 않는다
 await go('새 이름');await setup();A.deepEqual(await list(g),['가람 의견','나래 의견']);await W(g,1500);A.deepEqual(mine('가람'),before);await g.waitForTimeout(8200);A.equal(mine('가람').links[0].to,'새 이름');A.deepEqual(mine('가람').opinions,before.opinions);await toHome(g);await g.locator('#hLink').waitFor({state:'hidden'});
 // 잇지 않은 나래도 자기 의견이 새 이름의 대본에서 보인다
 await n.locator('#hLink').waitFor({state:'hidden'});await L.openScript(n,'새 이름');A.deepEqual(await list(n),['가람 의견','나래 의견']);await L.closeAll(n);await toHome(n);await n.locator('#hLink').waitFor({state:'hidden'});A.deepEqual([...g.errs,...n.errs],[])});

test('PC 묶음을 받은 폰: 열기 전에도 맞는 의견은 세고, 다른 폴더의 것만 알린다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book('1장.xlsx',other()));await toHome(p);const op=(i,S,k,path)=>({id:'op-'+path.length+'-'+i,book:'1장',path,sheet:'대본',lid:S[k][0],row:k+1,n:S[k][1],t:S[k][2],tags:[],memo:path,at:1,upd:1});
 await p.setInputFiles('#opin',{name:'의견.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'script-reader',v:1,by:'나래',opinions:[op(1,L.story(),3,'1부/1장.xlsx'),op(2,L.story(),4,'1부/1장.xlsx'),op(3,other(),3,'이부/1장.xlsx')],replies:[],states:[],gone:[]}))});
 await say(p,/의견 2개는 아직 연결되지 않았습니다/);await p.locator('#books').filter({hasText:'처리할 의견 1'}).waitFor();await p.locator('#hLink').filter({hasText:'2개'}).waitFor();await p.locator('#books [data-o]').first().click();A.deepEqual(await list(p),['이부/1장.xlsx']);A.deepEqual(p.errs,[])});

test('이미 연 대본에 잇고 되돌리기, 잇다가 열 선택에서 그만두기',async()=>{
 const p=await L.phone();await L.addBook(p,L.book('새 이름.xlsx',L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:'내 것'});await toHome(p);const S=L.story(),op=(i,k)=>({id:'op-none-'+i,book:'옛 이름',sheet:'대본',lid:S[k][0],row:k+1,n:S[k][1],t:S[k][2],tags:[],memo:'남 '+i,at:1,upd:1}),link=async()=>{await p.click('#hLink');await p.locator('#linkL select').selectOption({label:'새 이름'});await shot(p,'link');await p.locator('#linkL [data-i]').click();await say(p,/2개를 연결했습니다/)};
 await p.setInputFiles('#opin',{name:'의견.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'script-reader',v:1,by:'나래',opinions:[op(1,3),op(2,4)],replies:[],states:[],gone:[]}))});await p.locator('#hLink').filter({hasText:'2개'}).waitFor();await L.closeAll(p);await shot(p,'home');
 await link();await undo(p).click();await say(p,/되돌렸습니다/);A.deepEqual(await list(p),['내 것']);await toHome(p);await p.locator('#hLink').filter({hasText:'2개'}).waitFor();await link();A.deepEqual(await list(p),['남 1','남 2','내 것']);
 const R=J('stop');fs.mkdirSync(R);fs.writeFileSync(R+'/옛 이름.xlsx',L.xlsx(S));const g=await L.desk('stop',R);if(!await g.locator('#who').isVisible()){await g.locator('#home [data-team]').click();await g.click('#tName')}await L.setName(g,'가람');await L.closeAll(g);await L.openScript(g,'옛 이름');await g.click('#bGo');await L.note(g,'1화에서 지어낸 2번째',{memo:'내 것'});await W(g,1500);await toHome(g);
 // 열 이름이 달라져 열 선택이 나온다
 fs.rmSync(R+'/옛 이름.xlsx');fs.writeFileSync(R+'/새 이름.xlsx',L.xlsx(S.map((r,i)=>i?r:['가','나','다','라'])));await g.reload();await g.locator('#hLink').filter({hasText:'1개'}).waitFor();const go=async()=>{await g.click('#hLink');await g.locator('#linkL select').selectOption({label:'새 이름'});await g.locator('#linkL [data-i]').click();if(await Promise.race([g.locator('#odd').waitFor().then(()=>1),g.locator('#setup').waitFor().then(()=>0)]))await g.click('#oddY');await g.locator('#setup').waitFor()};
 await go();await g.click('#cancel');await g.locator('#hLink').filter({hasText:'1개'}).waitFor();await go();await g.selectOption('#m-text','2');await g.click('#go');await say(g,/1개를 연결했습니다/);A.deepEqual(await list(g),['내 것']);A.deepEqual([...p.errs,...g.errs],[])});

test('되돌리기는 다른 알림이 와도 남는다',async()=>{
 const p=await L.phone();await L.addBook(p,L.book('1장.xlsx',L.story()));await p.click('#bGo');await L.note(p,'1화에서 지어낸 2번째',{memo:'지울 것'});await L.line(p,'1화에서 지어낸 2번째').locator('p,div').last().click();await p.fill('#memo','');await p.click('#rowX');await undo(p).waitFor();
 await p.setInputFiles('#opin',{name:'깨짐.json',mimeType:'application/json',buffer:Buffer.from('{')});await say(p,/아닙니다/);await shot(p,'msg');await undo(p).click();await W(p,400);A.deepEqual(await list(p),['지울 것']);A.deepEqual(p.errs,[])});
};
