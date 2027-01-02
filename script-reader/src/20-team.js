// ---- 팀 의견: 표시, 처리, 답글
const STN={applied:'반영함',hold:'보류',declined:'반영 안 함'},fin=T=>T.st==='applied'||T.st==='declined';
// 대본을 다시 읽지 않는 동안 의견 모음을 기억해 둔다. 바뀌면 TH=null
const ths=()=>{if(!TH){const L=threads(),m=new Map,ids=new Map;for(const T of L){ids.set(T.id,T);if(T.i>=0)m.has(T.i)?m.get(T.i).push(T):m.set(T.i,[T])}TH={L,m,ids}}return TH};
const th=()=>ths().L,at=i=>ths().m.get(i)||[],byId=id=>ths().ids.get(id),todo=()=>th().filter(T=>!T.st).length;
// 이름 첫 글자. 같은 성처럼 겹치면 서로 달라지는 글자를 쓴다
const ini=n=>{const all=[...new Set([...th().map(T=>T.by),...th().flatMap(T=>T.replies.map(r=>r.by)),me(),n])].filter(Boolean).map(x=>[...x]),c=[...n];for(let k=0;k<c.length;k++)if(c[k].trim()&&!all.some(o=>o.join('')!==n&&o[k]===c[k]))return c[k];return c[0]||'나'};
// 사람마다 다른 색. 겹치지 않게 이름 순서로 나눈다
const HUE=[215,160,28,285,340,95],tone=n=>{const L=names().filter(x=>x!==me()),i=L.indexOf(n);return HUE[(i<0?L.length:i)%6]};
const face=(n,c='')=>`<i class="pv${c}" style="--h:${tone(n)}" aria-hidden="true">${esc(ini(n||'나'))}</i>`;
const dots=A=>{const m=new Map;for(const T of A)if(!T.mine)m.set(T.by,(m.get(T.by)??true)&&fin(T));if(!m.size)return'';const L=[...m].sort((a,b)=>a[1]-b[1]),s=L.slice(0,3);return`\u00a0<span class="pvs" role="img" aria-label="${esc(L.map(x=>x[0]).join(', '))}의 의견${L.every(x=>x[1])?', 처리함':''}">${s.map(([n,f])=>face(n,f?' ok':'')).join('')}${L.length>3?`<small>+${L.length-3}</small>`:''}</span>`};
const day=t=>{const d=new Date(t||0),n=new Date;return t?`${n-d>15e9?d.getFullYear()+'년 ':''}${d.getMonth()+1}월 ${d.getDate()}일`:''};
// 대본마다 처리할 의견 수. 열지 않은 대본도 센다
const waiting=()=>{const C=Share.core,P=[C.myP(),...C.others().values()],S=new Map,G=new Map,O=new Map,W=new Map;for(const p of P)for(const[k,g]of p.gone)if(!G.get(k))G.set(k,g.to||'');
 const goal=k=>{for(let n=0;n<50&&G.has(k);n++)k=G.get(k);return k};
 for(const p of P){for(const s of p.sts.values()){const k=goal(s.on),q=S.get(k);if(k&&(!q||s.at>q.at||s.at===q.at&&s.st>q.st))S.set(k,s)}for(const o of p.ops.values()){const q=O.get(o.id);if(!q||o.upd>q.upd)O.set(o.id,o)}}
 const n=new Map,own=new Map;for(const o of O.values())if(!G.has(o.id)&&!C.blank(o)&&!S.get(o.id)?.st)n.has(o.book)?n.get(o.book).push(o):n.set(o.book,[o]);
 // 폴더만 다르고 이름이 같은 대본이 있으면 내 의견은 남긴 대본에서만 센다
 for(const b of mem.books.values())for(const N of Object.values(b.notes||{}))for(const o of Object.values(N))own.set(o.id,b);
 for(const b of mem.books.values())W.set(b,(n.get(C.bookKey(b))||[]).filter(o=>(own.get(o.id)||b)===b&&(!b.sheetName||o.sheet===b.sheetName||b.sheets&&!b.sheets.includes(o.sheet))).length);return W};
const canXl=()=>!!window.desk&&!!bk?.path,memoOf=T=>`${T.tags.map(t=>`<b>${esc(t)}</b>`).join('')}${esc(T.memo)}`;
const brief=T=>`${face(T.by)}<span>${memoOf(T)}</span>${T.replies.length?`<small>답글 ${T.replies.length}</small>`:''}`;
const openR=new Set,draft=new Map;
// full: 답글과 처리 단추를 모두 편 카드, plain: 읽기만 하는 카드(PC 목록), 나머지는 폰 목록
const card=(T,o)=>{const x=txt(T),R=T.replies,open=openR.has(T.id),more=o.full||o.open||open,who=T.mine?'나':T.by,st=T.st?`<span class="sx${T.st==='hold'?' hold':''}">${STN[T.st]}</span>`:'',
  rp=R.map(r=>`<div class="rp">${face(r.by)}<div><small>${esc(r.mine?'나':r.by)} · ${day(r.at)}</small><p>${esc(r.text)}</p></div>${r.mine?`<button class="bare" data-a="unrep" data-r="${esc(r.id)}" aria-label="내 답글 지우기">지우기</button>`:''}</div>`).join(''),
  form=`<div data-rf><textarea rows="1" placeholder="답글" aria-label="${esc(who)}의 의견에 답글">${esc(draft.get(T.id)||'')}</textarea><button data-a="send">남기기</button></div>`,
  btn=(v,l)=>`<button data-a="st" data-v="${v}">${l}</button>`,del=T.lost&&T.mine&&!o.plain?`<button data-a="drop">지우기</button>`:'';
 return`<article class="nt${o.now?' now':''}${o.full?' full':''}" data-id="${esc(T.id)}">${o.quote?`<button class="q" ${T.i<0&&!wide.matches?'disabled':'data-a="go"'}><small>${esc(where(T))}${x.n?' · '+esc(x.n):''}</small><span>${esc(x.t)}</span></button>${o.full&&canXl()&&T.i>=0?'<button class="bare xl" data-a="xl">엑셀에서 열기</button>':''}`:''}
 <div class="who">${face(T.by)}<b>${esc(who)}</b><small>${day(T.at)}</small>${st}</div><p class="bd">${memoOf(T)}</p>${more?rp:''}${o.plain?(R.length?`<small class="rc">답글 ${R.length}</small>`:''):o.full?
 `<footer>${T.st?'':btn('applied','반영함')+btn('hold','보류')+btn('declined','반영 안 함')}${T.st==='hold'?btn('applied','반영함')+btn('declined','반영 안 함'):''}${T.st?btn('','되돌리기'):''}${del}</footer>${T.st&&T.stBy&&T.stBy!==me()?`<small class="rc">${esc(T.stBy)} · ${day(T.stAt)}에 ${STN[T.st]}</small>`:''}${form}`:
 `<footer><select data-a="sel" aria-label="처리 상태">${[['','처리 전'],...Object.entries(STN)].map(([v,l])=>`<option value="${v}"${v===T.st?' selected':''}>${l}</option>`).join('')}</select><button data-a="rep" aria-expanded="${open}">답글${R.length?' '+R.length:''}</button>${del}</footer>${open?form:''}`}</article>`};
const act=(s,l,f)=>{say(s);const b=document.createElement('button');b.textContent=l;b.onclick=()=>{$('msg').hidden=true;f()};$('msg').append(b);clearTimeout(mt);mt=setTimeout(()=>$('msg').hidden=true,8000)};
// 창이 열려 있으면 알림이 그 뒤에 가려지고 눌리지도 않으므로 창 안으로 옮긴다
const msgTo=()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;if(!$('msg').hidden&&$('msg').parentNode!==d)d.append($('msg'))};new MutationObserver(msgTo).observe($('msg'),{attributes:true,attributeFilter:['hidden'],childList:true});document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',msgTo));
const reveal=id=>$('noteL').querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block:'nearest'});
// PC: 오른쪽 목록에서 고르면 가운데 본문이 그 대사로 간다
const choose=id=>{unsel();cur=id;const L=shown().filter(T=>T.i>=0).map(T=>({id:T.id,i:T.i})),k=L.findIndex(a=>a.id===id);if(k>=0){walk={t:'note',L,k};hop(L[k].i,true,true)}else{walk=null;paintWalk()}drawNotes();reveal(id)};
const judge=async(id,st,quiet)=>{const T=byId(id);if(!T||T.st===st)return;const old=T.st,B=shown(),k=B.findIndex(x=>x.id===id);
 try{await setState(id,st)}catch{return say('저장하지 못했습니다')}TH=null;const L=shown(),gone=k>=0&&!L.some(x=>x.id===id),list=$('note').open||wide.matches&&$('row').hidden;
 if(gone&&wide.matches&&cur===id&&!$('read').hidden){const n=L[Math.min(k,L.length-1)];if(n)choose(n.id);else{cur='';walk=null}}render();
 if(gone&&list&&!quiet)act(st?STN[st]+(st==='hold'?'로':'으로')+' 표시했습니다':'처리 전으로 되돌렸습니다','되돌리기',async()=>{await judge(id,old,true);if(wide.matches&&byId(id)&&shown().some(x=>x.id===id))choose(id)})};
const cards=box=>{box.addEventListener('click',async e=>{if(e.target.closest('#noteM')){cap+=100;return drawNotes()}const el=e.target.closest('[data-id]');if(!el)return;const id=el.dataset.id,T=byId(id),b=e.target.closest('[data-a]'),a=b?.dataset.a;if(!T)return;
  if(a==='send')return send(id);if(a==='st')return judge(id,b.dataset.v);if(a==='xl')return openXl(items[T.i].row);
  if(a==='rep'){openR.has(id)?openR.delete(id):openR.add(id);box===$('rowL')?drawRow():drawNotes();if(openR.has(id))box.querySelector(`[data-id="${CSS.escape(id)}"] textarea`)?.focus();return}
  if(a==='unrep'){await delReply(b.dataset.r);TH=null;return render()}
  if(a==='drop'){dropNote(T.sheet,T.key);TH=null;save();render();return changed()}
  if(a==='go'&&!wide.matches){const L=shown().filter(T=>T.i>=0).map(T=>({id:T.id,i:T.i}));$('note').close();return startWalk('note',L,Math.max(0,L.findIndex(x=>x.id===id)))}
  if(box===$('noteL')&&wide.matches&&cur!==id&&!String(getSelection()))choose(id)});
 box.addEventListener('change',e=>{if(e.target.dataset.a==='sel')judge(e.target.closest('[data-id]').dataset.id,e.target.value)});
 box.addEventListener('input',e=>{const t=e.target.closest('[data-rf] textarea');if(t){draft.set(t.closest('[data-id]').dataset.id,t.value);t.style.height='auto';t.style.height=Math.min(160,t.scrollHeight+2)+'px'}});
 box.addEventListener('keydown',e=>{if(!e.target.closest('[data-rf] textarea'))return;if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.target.closest('[data-id]').dataset.id)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e.target.blur()}});
 const send=async id=>{const t=(draft.get(id)||'').trim();if(!t||!await askName())return;draft.delete(id);openR.delete(id);if(!wide.matches&&box===$('noteL'))openR.add(id);document.activeElement?.blur();try{await addReply(id,t)}catch{draft.set(id,t);say('저장하지 못했습니다')}TH=null;render()};
 box.addEventListener('focusout',()=>setTimeout(()=>{if(late&&!typing()){late=false;render()}},0))};
cards($('noteL'));cards($('rowL'));
// 답글을 쓰는 중에는 입력이 끊기지 않게 다시 그리기를 미룬다
let late=false,rt;const typing=()=>!!document.activeElement?.closest?.('[data-rf]')&&!!document.activeElement.value;
const render=()=>{if(typing()){late=true;return}TH=null;if(!bk){if(!$('home').hidden)drawHome();return}if(!items.length||!$('setup').hidden)return;if(!$('book').hidden){const y=scrollY;book();scrollTo(0,y);return}if($('read').hidden)return;repaint();if(wide.matches||$('note').open)drawNotes();if(wide.matches)toc();if(!$('row').hidden)drawRow();paintWalk()};
const changed=()=>{clearTimeout(rt);rt=setTimeout(render,80);writeSoon()};
onShareChange(()=>{TH=null;changed()});
// ---- 내 이름
// 이미 있는 이름을 고르면 그 사람의 의견이 내 것으로 합쳐지고 되돌릴 수 없어 한 번 더 묻는다
const whoV=()=>$('whoN').value.normalize('NFC').trim().replace(/\s+/g,' ');let sure='';const whoAsk=n=>{sure=n;$('whoW').hidden=!n;$('whoW').textContent=n?`'${n}' 이름으로 받은 의견이 이미 있습니다. 본인이 맞나요? 다른 사람의 이름이면 그 사람의 의견이 내 의견으로 합쳐지고 되돌릴 수 없습니다.`:'';$('whoY').textContent=n?'본인입니다':'확인'};
const askName=again=>new Promise(r=>{if(me()&&!again)return r(me());$('whoN').value=me();$('who').returnValue='';whoAsk('');$('who').showModal();$('whoN').focus();$('who').onclose=async()=>{const n=whoV();if($('who').returnValue!=='ok'||!n)return r('');if(n!==me()){await setMe(n);if(window.desk&&root)await pullPeople()}TH=null;changed();r(n)}});
$('whoN').oninput=()=>{if(sure)whoAsk('')};// form 전송은 막힌 iframe 에서 동작하지 않아 직접 처리한다
$('whoY').onclick=()=>{const n=whoV();if(!n)return $('whoN').focus();if(n!==me()&&n!==sure&&names().includes(n))return whoAsk(n);$('who').close('ok')};$('whoN').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('whoY').click()}};
// ---- 보내기와 받기
const framed=(()=>{try{return window.top!==window.self}catch{return true}})();
const stamp=()=>{const d=new Date;return`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`};
// 공유 창이 되면 그것으로, 안 되면 내려받기. 안드로이드 크롬은 .json 공유를 막아 .txt 로도 시도한다
const deliver=async(name,body,text)=>{const mob=matchMedia('(pointer:coarse)').matches;if(mob&&navigator.canShare)for(const f of[new File([body],name,{type:body.type||'application/json'}),...(text?[new File([text],name.replace(/\.\w+$/,'.txt'),{type:'text/plain'})]:[])]){let ok=false;try{ok=navigator.canShare({files:[f]})}catch{}if(ok)try{await navigator.share({files:[f],title:name});return say('보냈습니다')}catch(x){if(x.name==='AbortError')return;break}}
 const u=URL.createObjectURL(body),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
 const m=framed?'파일이 저장되지 않으면 내용을 복사해 보내세요':`${name} 파일을 저장했습니다`;text?act(m,'내용 복사',()=>copyText(text,'복사했습니다. 받는 쪽에서 붙여 넣으세요')):say(m)};
const tally=t=>{let j={};try{j=JSON.parse(t)}catch{}const n=k=>(j[k]||[]).length;return{n:n('opinions')+n('replies')+n('states')+n('gone'),s:[['opinions','의견'],['replies','답글'],['states','처리']].filter(([k])=>n(k)).map(([k,l])=>`${l} ${n(k)}개`).join(' · ')}};
// 폰에서 같은 파일을 다시 받으면 이름 끝에 (1)이 붙는다
const askSame=b=>new Promise(r=>{$('sameN').textContent=`서재에 있는 '${nice(b.name)}'과 이름이 거의 같습니다. 새 버전으로 열면 의견과 읽던 위치가 이어집니다.`;$('same').returnValue='';$('same').showModal();$('same').onclose=()=>r($('same').returnValue)});
$('sameY').onclick=()=>$('same').close('up');$('sameO').onclick=()=>$('same').close('new');
const sendMine=async()=>{const n=await askName();if(!n)return;if(bk)await save();const t=exportMine();if(!tally(t).n)return say('보낼 의견이 없습니다');await deliver(`의견_${n.replace(/[\\/:*?"<>|]/g,'_')}_${stamp()}.json`,new Blob([t],{type:'application/json'}),t)};
const take=async L=>{const who=new Set,bad=[];let a=0,u=0;for(const[n,f]of L)try{const r=await importText(await f());r.people.forEach(p=>who.add(p));a+=r.added;u+=r.updated}catch(x){bad.push([n,x.message])}TH=null;changed();
 const o=who.size?(a||u?`${[...who].slice(0,3).join(', ')}${who.size>3?` 외 ${who.size-3}명`:''}의 의견을 받았습니다. ${[a&&`새 의견 ${a}개`,u&&`바뀐 의견 ${u}개`].filter(Boolean).join(', ')}`:'새로 받은 의견이 없습니다'):'';say([o,bad.length&&(L.length>1?`열지 못한 파일: ${bad.map(x=>x[0]).join(', ')}`:bad[0][1]||'의견 파일이 아닙니다')].filter(Boolean).join('. '));return who.size>0};
$('opin').onchange=async e=>{const L=[...e.target.files];e.target.value='';if(!L.length)return;if(await take(L.map(f=>[f.name.normalize('NFC'),()=>f.text()])))$('team').close()};
$('pasteY').onclick=async()=>{const t=$('pasteT').value.trim();if(t&&await take([['붙여 넣은 내용',async()=>t]])){$('pasteT').value='';$('team').close()}};
const drawTeam=()=>{const D=!!window.desk&&!!root,n=bk&&items.length?shown().length:0;$('teamH').textContent=bk?'의견 공유':'더보기';$('tSend').hidden=D;$('tAll').hidden=!D;$('tGet').firstChild.textContent=D?'폰에서 보낸 의견 받기':'의견 받기';$('tName').querySelector('small').textContent=me()||'정하지 않음';$('tCopy').hidden=!bk||!th().length;$('expo').textContent=`${n}개 복사`;$('expo').disabled=!n;$('fmt').value=opt.fmt;
 $('tDesk').hidden=!window.desk||!!bk;$('tRoot').querySelector('small').textContent=root||'';$('tBack').hidden=!!bk};
const openTeam=()=>{drawTeam();$('team').showModal();$('team').scrollTop=0};
document.querySelectorAll('[data-team]').forEach(b=>b.onclick=openTeam);
$('tSend').onclick=()=>{$('team').close();sendMine()};$('tGet').onclick=()=>$('opin').click();$('tName').onclick=async()=>{await askName(true);drawTeam()};
$('tAll').onclick=async()=>{if(!await askName())return;$('team').close();const t=exportAll();deliver(`의견_모두_${stamp()}.json`,new Blob([t],{type:'application/json'}),t)};
$('tFile').onclick=()=>{$('team').close();pickFile(null)};$('tRoot').onclick=()=>{$('team').close();pickRoot()};
// ---- 백업
$('tSave').onclick=async()=>{$('team').close();say('백업 파일을 만드는 중입니다');try{const b=await makeBackup();await deliver(`대본리더_백업_${stamp()}.${/zip/.test(b.type)?'zip':/json/.test(b.type)?'json':'srbackup'}`,b)}catch(x){say(x.message||'백업 파일을 만들지 못했습니다')}};
$('tLoad').onclick=()=>$('bak').click();
$('bak').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say('복원하는 중입니다');try{const r=await restoreBackup(f);$('team').close();urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();home();say(`대본 ${r.books}개, 의견 ${r.notes}개, 얼굴 ${r.faces}개를 복원했습니다`);writeSoon()}catch(x){say(x.message||'백업 파일이 아닙니다')}};
// ---- PC: 대본 폴더
let root=null,files=null,ready=false,wrote='',wq=Promise.resolve(),wt,git=null,busy='',gmsg='';
const stem=f=>f.name.normalize('NFC').replace(/\.\w+$/,''),dirOf=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const fileBook=f=>{const B=[...mem.books.values()];return B.find(b=>b.path===f.path)||(files.filter(x=>stem(x)===stem(f)).length===1?B.find(b=>!b.path&&Share.core.bookKey(b)===stem(f)):null)||null};
const shelf=(L,W)=>L.filter(b=>b.pos||W.get(b)||!b.path).sort((a,b)=>!!W.get(b)-!!W.get(a)||b.at-a.at).slice(0,8);
// 읽던 대본으로 한 줄이 차지 않으면 최근에 바뀐 대본의 표지로 채운다
const recent=L=>(files||[]).filter(f=>!L.includes(fileBook(f))).sort((a,b)=>b.mtime-a.mtime||a.path.localeCompare(b.path,'ko',{numeric:true})).slice(0,Math.max(0,4-L.length)).map(f=>`<button data-n="${esc(f.path)}">${cover(fileBook(f)||{name:stem(f),fresh:true})}<b>${esc(nice(stem(f)))}</b><small>${esc(dirOf(f.path).normalize('NFC')||'대본 폴더')}</small><small>${day(f.mtime)} 수정</small></button>`).join('');
const openFile=async f=>{const b=fileBook(f);if(b&&b.path===f.path&&b.mtime===f.mtime&&mem.files.has(b.id))return openBook(b);if(bk)await save();let buf;try{buf=await desk.read(f.path)}catch(x){if(b&&mem.files.has(b.id)){await openBook(b);return say('바뀐 파일을 읽지 못해 지난번 내용을 열었습니다')}return say(x?.message||'파일을 읽지 못했습니다')}await ingest(buf,f.name.normalize('NFC'),b?.id||f.path,{path:f.path,mtime:f.mtime})};
const drawDesk=()=>{const D=!!window.desk;$('deskB').hidden=!D||!root;$('deskE').hidden=!D||!!root;$('deskL').hidden=!D||!root;if(D&&root)drawFiles();paintGit()};
const shut=new Map;
const drawFiles=()=>{const W=waiting(),q=$('fq').value.trim().toLowerCase(),L=(files||[]).filter(f=>!q||f.path.normalize('NFC').toLowerCase().includes(q)),G=new Map;for(const f of L){const d=dirOf(f.path);G.has(d)?G.get(d).push(f):G.set(d,[f])}const K=[...G.keys()].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}));$('fq').hidden=!files?.length;
 $('fl').innerHTML=!files?'<p class="none">폴더를 읽는 중입니다</p>':K.map(d=>`<details data-d="${esc(d)}"${q||(shut.get(d)??(K.length<4||L.length<30))?' open':''}><summary><b>${esc(d.normalize('NFC')||'대본 폴더')}</b><small>${G.get(d).length}</small></summary>${G.get(d).sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true})).map(f=>{const b=fileBook(f),s=b?[b.path===f.path&&b.mtime!==f.mtime?'수정됨':'',W.get(b)?`처리할 의견 ${W.get(b)}`:'',b.pos?pct(b)+'% 읽음':''].filter(Boolean).join(' · '):'';return`<button class="fr" data-p="${esc(f.path)}"><span>${esc(nice(stem(f)))}</span>${s?`<small>${s}</small>`:''}<small class="dt">${day(f.mtime)}</small></button>`}).join('')}</details>`).join('')||`<p class="none">${q?'검색 결과가 없습니다':'이 폴더에 엑셀 파일이 없습니다'}</p>`};
$('fq').oninput=drawFiles;$('fl').onclick=e=>{const p=e.target.closest('[data-p]')?.dataset.p,d=e.target.closest('summary')?.parentNode;if(d&&!$('fq').value.trim())shut.set(d.dataset.d,!d.open);const f=p&&files.find(f=>f.path===p);if(f)openFile(f)};
const openXl=async row=>{let r;try{r=await desk.openRow(bk.path,bk.sheetName,row)}catch(x){r=x}if(!r?.ok)say(r?.message||'엑셀을 열지 못했습니다');else if(r.how!=='excel')say(r.message||`파일을 열었습니다. ${row}행으로 이동하세요`)};
const paintUpd=()=>{const f=bk?.path&&files?.find(f=>f.path===bk.path);document.querySelectorAll('.upd').forEach(b=>b.hidden=!f||f.mtime===bk.mtime)};
const listFiles=async()=>{try{files=(await desk.list()).filter(f=>!f.name.startsWith('~$'))}catch{files||=[];gmsg='대본 폴더를 읽지 못했습니다'}paintUpd();if(!bk&&!$('home').hidden)drawHome()};
document.querySelectorAll('.upd').forEach(b=>b.onclick=()=>{const f=files.find(f=>f.path===bk.path);if(f){unsel();openFile(f)}});
// 폴더의 의견 파일을 먼저 합친 뒤에만 내 파일을 쓴다. 내 파일을 못 읽었으면 덮어쓰지 않는다
const pullPeople=async()=>{let L;try{L=await desk.people()}catch(x){ready=false;return say(x?.message||'의견 폴더를 읽지 못했습니다')}const bad=[];for(const p of L)try{await importText(p.text)}catch{bad.push(p.file)}ready=!bad.some(f=>f.normalize('NFC').replace(/^.*[\\/]/,'').replace(/\.json$/i,'')===me());if(bad.length)say(`읽지 못한 의견 파일이 있습니다: ${bad.join(', ')}`);TH=null;changed()};
const flush=()=>wq=wq.then(async()=>{clearTimeout(wt);wt=0;const n=me();if(!window.desk||!root||!ready||!n)return false;const t=exportMine();if(n+t===wrote)return true;if(!wrote&&!tally(t).n)return true;try{await desk.writeMine(n,t);wrote=n+t;gitSoon();return true}catch(x){say(x?.message||'의견을 저장하지 못했습니다');return false}});
const writeSoon=()=>{if(!window.desk||!root||!ready||!me())return;clearTimeout(wt);wt=setTimeout(flush,1200)};
addEventListener('pagehide',()=>{if(wt)flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&wt)flush()});
// ---- PC: 새로 받기, 의견 올리기
let gt;const gitSoon=()=>{clearTimeout(gt);gt=setTimeout(readGit,500)};
const readGit=async()=>{if(!window.desk?.git||!root)return git=null;try{git=await desk.git()}catch{git=null}paintGit();return git};
const paintGit=()=>{const on=!!window.desk&&!!root&&!!git?.ok;document.querySelectorAll('[data-g]').forEach(b=>{const p=b.dataset.g==='pull';b.hidden=!on;b.disabled=!!busy;b.textContent=p?busy==='pull'?'받는 중':'새로 받기':busy==='push'?'올리는 중':'의견 올리기';b.classList.toggle('new',!busy&&(p?git?.behind>0:!!git?.mine))});
 const s=gmsg||(on&&!busy?[git.behind>0&&'새로 받을 내용이 있습니다',git.mine&&'올리지 않은 의견이 있습니다'].filter(Boolean).join(' · '):'');document.querySelectorAll('.gs').forEach(e=>{e.textContent=s;e.hidden=!s})};
const during=async(k,f)=>{if(busy)return;busy=k;gmsg='';paintGit();const t=setTimeout(()=>{gmsg='연결이 느립니다. 끝날 때까지 기다려 주세요';paintGit()},8000);let r;try{r=await f()}catch(x){r={ok:false,message:x?.message}}clearTimeout(t);busy='';gmsg=r?.ok?'':r?.message||'연결하지 못했습니다. 잠시 뒤 다시 시도하세요';await readGit();paintGit();return r};
const pullNow=async()=>{const r=await during('pull',async()=>{await flush();const r=await desk.pull();await pullPeople();await listFiles();await flush();return r});if(r)say(r.ok?r.message||'새로 받았습니다':gmsg)};
const pushNow=async()=>{if(busy||!await askName())return;busy='push';paintGit();const ok=await flush();await readGit();busy='';paintGit();if(!ok)return say('의견 파일을 저장하지 못해 올릴 수 없습니다');if(!git?.ok)return say(git?.message||'연결하지 못했습니다');if(!git.mine)return say('새로 올릴 의견이 없습니다');
 $('upB').textContent=git.branch||'';$('upC').textContent=tally(exportMine()).s||'지운 의견';$('up').returnValue='';$('up').showModal()};
$('upY').onclick=()=>$('up').close('ok');
$('up').onclose=async()=>{if($('up').returnValue!=='ok')return;const r=await during('push',async()=>{await flush();const was=exportMine();let r=await desk.push();await pullPeople();
  // 폰이나 다른 PC에서 먼저 올린 내 의견과 합친 뒤 한 번만 다시 올린다
  if(!r.ok&&(r.merge||exportMine()!==was)){wrote='';if(await flush()){r=await desk.push();await pullPeople()}}return r});if(r)say(r.ok?r.message||'의견을 올렸습니다':gmsg)};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>b.dataset.g==='pull'?pullNow():pushNow());
const useRoot=async()=>{files=null;git=null;ready=false;wrote='';if(!bk)drawHome();await pullPeople();await listFiles();if(!bk)drawHome();readGit();writeSoon()};
const pickRoot=async()=>{let r;try{r=await desk.pickRoot()}catch(x){return say(x?.message||'폴더를 열지 못했습니다')}if(!r)return;root=r;await useRoot();if(!me())askName()};
$('deskP').onclick=()=>pickRoot();
const startDesk=async()=>{if(!window.desk)return;try{root=await desk.root()}catch{}drawHome();if(root)await useRoot();let t;desk.onChange(()=>{clearTimeout(t);t=setTimeout(async()=>{if(!root||busy)return;await pullPeople();await listFiles();gitSoon()},300)})};
// ---- PC 폭: 왼쪽 목차, 가운데 본문, 오른쪽 의견. 창에 있던 내용을 옆 칸으로 옮긴다
const wide=matchMedia('(min-width:1100px)');
const dock=()=>{const w=wide.matches;for(const d of['toc','note'])if($(d).open)$(d).close();if(bk&&!$('read').hidden)unsel();(w?$('sideL'):$('toc')).append($('tocB'));(w?$('sideR'):$('note')).append($('noteB'));(w?$('sideR'):document.body).append($('row'));if(bk&&!$('read').hidden){if(w){drawNotes();toc()}else cur='';paintWalk()}};
wide.onchange=dock;
// 한글 입력 상태에서도 되도록 글자가 아니라 키 자리로 알아본다
addEventListener('keydown',e=>{if(!wide.matches||!bk||$('read').hidden||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select'))return;
 const c=e.code,ok=()=>{e.preventDefault();return true};if(c==='Escape'){if(!$('row').hidden)closeRow();else if(cur){cur='';walk=null;drawNotes();paintWalk()}return}
 if(c==='KeyJ'||c==='KeyK'){ok();const L=shown(),d=c==='KeyJ'?1:-1;if(!L.length)return;let k=L.findIndex(T=>T.id===cur);if(k<0){const p=$('row').hidden?bk.pos||0:sel,a=L.findIndex(T=>T.i>=p);k=d>0?a<0?0:a:a<0?L.length-1:Math.max(0,a-1)}else k=Math.min(L.length-1,Math.max(0,k+d));return choose(L[k].id)}
 const A=$('row').hidden?[]:at(sel),T=$('row').hidden?byId(cur):A.length===1?A[0]:null;if(!T)return;const v={Digit1:'applied',Digit2:'hold',Digit3:'declined',Digit0:'',Numpad1:'applied',Numpad2:'hold',Numpad3:'declined',Numpad0:''}[c];
 if(v!==undefined){ok();judge(T.id,v)}else if(c==='KeyR'){const t=($('row').hidden?$('noteL'):$('rowL')).querySelector(`[data-id="${CSS.escape(T.id)}"] textarea`);if(t){ok();t.focus()}}else if(c==='KeyO'&&canXl()&&T.i>=0){ok();openXl(items[T.i].row)}});
dock();
// ---- 시작
apply();home();Promise.all([load('books'),load('faces'),load('files')]).then(async()=>{for(const b of mem.books.values())if(b.buf&&await put('files',b.id,b.buf)){delete b.buf;put('books',b.id,b)}for(const[k,v]of[...mem.faces])if(fk(k)!==k){if(!mem.faces.has(fk(k)))put('faces',fk(k),v);rm('faces',k)}if(!bk)home();startDesk()});
