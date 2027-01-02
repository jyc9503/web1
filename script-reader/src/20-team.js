// ---- 팀 의견: 표시, 처리, 답글
const STN={applied:'반영함',hold:'보류',declined:'반영 안 함'},fin=T=>T.st==='applied'||T.st==='declined';
// 대본을 다시 읽지 않는 동안 의견 모음을 기억해 둔다. 바뀌면 TH=null
const ths=()=>{if(!TH){const L=threads(),m=new Map,ids=new Map;for(const T of L){ids.set(T.id,T);if(T.i>=0)m.has(T.i)?m.get(T.i).push(T):m.set(T.i,[T])}TH={L,m,ids}}return TH};
const th=()=>ths().L,at=i=>ths().m.get(i)||[],byId=id=>ths().ids.get(id),todo=()=>th().filter(T=>!T.st).length;
// 이름 첫 글자. 같은 성처럼 겹치면 서로 달라지는 글자를 쓴다
const ini=n=>{const all=[...new Set([...th().map(T=>T.by),...th().flatMap(T=>T.replies.map(r=>r.by)),me(),n,'나'])].filter(Boolean).map(x=>[...x]),c=[...n];for(let k=0;k<c.length;k++)if(c[k].trim()&&!all.some(o=>o.join('')!==n&&o[k]===c[k]))return c[k];return c[0]||'나'};
// 사람마다 다른 색. 겹치지 않게 이름 순서로 나눈다
const HUE=[215,160,28,285,340,95],tone=n=>{const L=names().filter(x=>x!==me()),i=L.indexOf(n);return HUE[(i<0?L.length:i)%6]};
const face=(n,c='')=>`<i class="pv${!n||n===me()?' me':''}${c}" style="--h:${tone(n)}" aria-hidden="true">${n?esc(ini(n)):'<svg viewBox="0 0 24 24"><use href="#i-user"/></svg>'}</i>`;
const day=t=>{const d=new Date(t||0),n=new Date;return t?`${n-d>15e9?d.getFullYear()+'년 ':''}${d.getMonth()+1}월 ${d.getDate()}일`:''};
// 대본마다 처리할 의견 수. 열지 않은 대본도, 다른 시트의 것도 센다
const pending=()=>{const C=Share.core,P=[C.mine(),...C.others().values()],S=new Map,G=new Map,A=[];for(const p of P)for(const[k,g]of p.gone)if(!G.get(k))G.set(k,g.to||'');
 const goal=k=>{for(let n=0;n<50&&G.has(k);n++)k=G.get(k);return k};
 for(const p of P)for(const s of p.sts.values()){const k=goal(s.on),q=S.get(k);if(k&&(!q||s.at>q.at||s.at===q.at&&s.st>q.st))S.set(k,s)}
 const who=new Map;for(const p of P)for(const id of p.ops.keys())if(!who.has(id))who.set(id,p.by);for(const[b,L]of C.opsByBook())if(!b.sample)for(const o of L)if(!S.get(o.id)?.st)A.push({b,o,by:who.get(o.id)||me()});return A.sort((x,y)=>(y.o.at||0)-(x.o.at||0))};
const waiting=()=>{const W=new Map;for(const{b}of pending())W.set(b,(W.get(b)||0)+1);return W};
const far=()=>{try{return elsewhere()}catch{return{sheets:[],others:[]}}};
const canXl=()=>!!window.desk&&!!bk?.path,memoOf=T=>`${T.tags.map(t=>`<b>${esc(t)}</b>`).join('')}${esc(T.memo)}`;
const brief=T=>`${face(T.by)}<span>${memoOf(T)}</span>${T.replies.length?`<small>답글 ${T.replies.length}</small>`:''}`;
const openR=new Set,draft=new Map,fresh=new Set;   // fresh: 방금 받은, 아직 열어 보지 않은 의견
// 고칠 것이 없는 칭찬
const nice1=T=>T.tags?.length===1&&T.tags[0]==='좋음'&&!T.memo?.trim();
// full: 답글과 처리 단추를 모두 편 카드, plain: 읽기만 하는 카드(PC 목록), 나머지는 폰 목록
const card=(T,o)=>{const x=txt(T),R=T.replies,open=openR.has(T.id),more=o.full||o.open||open,who=T.by||'나',st=T.st?`<span class="sx${T.st==='hold'?' hold':''}">${STN[T.st]}</span>`:'',
  rp=R.map(r=>`<div class="rp">${face(r.by)}<div><small>${esc(r.by||'나')} · ${day(r.at)}</small><p>${esc(r.text)}</p></div>${r.mine?`<button class="bare" data-a="unrep" data-r="${esc(r.id)}" aria-label="내 답글 지우기">지우기</button>`:''}</div>`).join(''),
  form=`<div data-rf><textarea rows="1" placeholder="${o.full||!T.by||T.by===me()?'답글':esc(who)+'에게 답글'}" aria-label="${esc(who)}의 의견에 답글">${esc(draft.get(T.id)||'')}</textarea><button data-a="send">남기기</button></div>`,
  mv=T.i>=0&&dif?.chg.get(T.i)?'<i class="nw old">대사 바뀜</i>':'',btn=(v,l)=>`<button data-a="st" data-v="${v}">${l}${o.full&&v?`<kbd>${{applied:1,hold:2,declined:3}[v]}</kbd>`:''}</button>`,own=T.i>=0&&at(T.i).some(x=>x.mine),wr=o.full&&T.i>=0&&(T.mine||!own)?`<button class="bare" data-a="edit">${T.mine?'수정':'내 의견 쓰기'}</button>`:'',del=wr+(T.mine&&!o.plain?`<button class="bare" data-a="drop">지우기</button>`:'');
 return`<article class="nt${o.now?' now':''}${o.full?' full':''}" data-id="${esc(T.id)}">${o.quote?`<button class="q" ${T.i<0&&!wide.matches?'disabled':'data-a="go"'}><small>${esc(where(T))}${x.n?' · '+esc(x.n):''}</small><span>${esc(x.t)}</span></button>${o.full&&canXl()&&T.i>=0?'<button class="bare xl" data-a="xl">엑셀에서 열기</button>':''}`:''}
 <div class="who">${face(T.by)}<b>${esc(who)}</b>${fresh.has(T.id)?'<i class="nw">새 의견</i>':''}${mv}<small>${day(T.at)}</small>${st}${del?`<span class="ed">${del}</span>`:''}</div><p class="bd">${memoOf(T)}</p>${more?rp:''}${o.plain?(R.length?`<small class="rc">답글 ${R.length}</small>`:''):`<footer><span class="sb">${T.st?'':!o.full&&nice1(T)?btn('applied','확인'):btn('applied','반영함')+btn('hold','보류')+btn('declined','반영 안 함')}${T.st==='hold'?btn('applied','반영함')+btn('declined','반영 안 함'):''}${T.st?btn('','되돌리기'):''}</span>${o.full?'':`<button class="bare" data-a="rep" aria-expanded="${open}">${open?'취소':'답글'+(R.length?' '+R.length:'')}</button>`}</footer>${T.st&&T.stBy&&T.stBy!==me()?`<small class="rc">${esc(T.stBy)} · ${day(T.stAt)}에 ${STN[T.st]}</small>`:''}${o.full||open?form:''}`}</article>`};
// 되돌리기는 다른 알림이 와도 제 시간 동안 남는다. 그 사이 온 알림은 아래 줄에 보이고, 되돌리기가 끝나면 남은 시간만큼 혼자 남는다
const act=(s,l,f)=>{const m=$('msg'),un=l==='되돌리기',b=document.createElement('button');b.textContent=l;b.onclick=()=>{m.hidden=true;f()};if(!un&&undoing&&!m.hidden)return undoing(s,b);
 undoing=null;say(s);const t=document.createElement('span');t.textContent=s;m.replaceChildren(t,b);clearTimeout(mt);let x=null,till=0;const end=()=>{undoing=null;const left=x?till-Date.now():0;if(left<500)return m.hidden=true;m.replaceChildren(x);mt=setTimeout(()=>m.hidden=true,left)};mt=setTimeout(end,8000);
 if(un){b.onclick=()=>{clearTimeout(mt);end();f()};undoing=(t,c)=>{x?.remove();x=document.createElement('p');x.textContent=t;if(c)x.append(c);m.append(x);till=Date.now()+(c?8000:5000)}}};
// 창이 열려 있으면 알림이 그 뒤에 가려지고 눌리지도 않으므로 창 안으로 옮긴다
const msgTo=()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;if(!$('msg').hidden&&$('msg').parentNode!==d)d.append($('msg'));msgAt()};
// 알림은 아래에 고정된 단추와 창 바로 위에 띄운다. 위쪽에 두면 그 밑의 단추를 누르려다 되돌리기가 눌린다
const msgAt=()=>{const m=$('msg');if(m.hidden)return;const d=m.parentNode!==document.body&&m.parentNode,w=wide.matches,up=w?5:d&&d.getBoundingClientRect().top>m.offsetHeight+12?4:0;m.style.top=up?up+'px':'auto';if(up){m.style.bottom='auto';return}let y=innerHeight;for(const e of d?w||d.id==='note'?[]:[d]:[$('walk'),!w&&$('row'),$('book').querySelector('.cta')])if(e&&e.checkVisibility())y=Math.min(y,e.offsetTop);if(!d&&!$('setup').hidden)y=Math.min(y,$('setup').querySelector('.acts').getBoundingClientRect().top);
 m.style.bottom=Math.max(8,Math.min(innerHeight-y+12,innerHeight-m.offsetHeight-8))+'px'};new MutationObserver(msgTo).observe($('msg'),{attributes:true,attributeFilter:['hidden'],childList:true});document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',msgTo));
const reveal=id=>$('noteL').querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block:'nearest'});
// PC: 오른쪽 목록에서 고르면 가운데 본문이 그 대사로 간다
const choose=id=>{unsel();fresh.delete(id);cur=id;const L=shown().filter(T=>T.i>=0).map(T=>({id:T.id,i:T.i})),k=L.findIndex(a=>a.id===id);if(k>=0){walk={t:'note',L,k};hop(L[k].i,true,true)}else{walk=null;paintWalk()}drawNotes();reveal(id)};
const judge=async(id,st,quiet)=>{const T=byId(id);if(!T||T.st===st)return;const old=T.st,B=shown(),k=B.findIndex(x=>x.id===id);
 try{await setState(id,st)}catch{return say('저장하지 못했습니다')}TH=null;const L=shown(),gone=k>=0&&!L.some(x=>x.id===id),list=$('note').open||wide.matches;
 if(gone&&wide.matches&&cur===id&&!$('read').hidden){const n=L[Math.min(k,L.length-1)];if(n)choose(n.id);else{cur='';walk=null}}render();
 if(gone&&list&&!quiet)act(st?STN[st]+(st==='hold'?'로':'으로')+' 표시했습니다':'처리 전으로 되돌렸습니다','되돌리기',async()=>{await judge(id,old,true);if(wide.matches&&byId(id)&&shown().some(x=>x.id===id))choose(id)})};
const dropT=T=>{const o=bk.notes?.[T.sheet]?.[T.key];if(!o)return;const old=snap0(o);o.tags=[];o.memo='';o.old=old;touch(o);save();return erase(T.id,old)};
const cards=box=>{box.addEventListener('click',async e=>{if(e.target.closest('#noteM')){cap+=100;return drawNotes()}const el=e.target.closest('[data-id]');if(!el)return;const id=el.dataset.id,T=byId(id),b=e.target.closest('[data-a]'),a=b?.dataset.a;if(!T)return;
  if(a==='send')return send(id);if(a==='st')return judge(id,b.dataset.v);if(a==='xl')return openXl(items[T.i].row);
  if(a==='rep'){openR.has(id)?openR.delete(id):openR.add(id);box===$('rowL')?drawRow():drawNotes();if(openR.has(id))box.querySelector(`[data-id="${CSS.escape(id)}"] textarea`)?.focus();return}
  if(a==='unrep'){await delReply(b.dataset.r);TH=null;return render()}
  if(a==='drop'){if(box===$('rowL'))closeRow();return dropT(T)}
  if(a==='edit'){const g=()=>$('text').querySelector(`[data-i="${T.i}"]`);if(!g())jump(T.i,true);const r=g();return r&&pick(r,true)}
  if(a==='go'&&!wide.matches){const L=shown().filter(T=>T.i>=0).map(T=>({id:T.id,i:T.i}));$('note').close();return startWalk('note',L,Math.max(0,L.findIndex(x=>x.id===id)))}
  if(box===$('noteL')&&wide.matches&&cur!==id&&!String(getSelection()))choose(id)});
 box.addEventListener('input',e=>{const t=e.target.closest('[data-rf] textarea');if(t){draft.set(t.closest('[data-id]').dataset.id,t.value);t.style.height='auto';t.style.height=Math.min(160,t.scrollHeight+2)+'px'}});
 box.addEventListener('keydown',e=>{if(!e.target.closest('[data-rf] textarea'))return;if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.target.closest('[data-id]').dataset.id)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e.target.blur()}});
 const send=async id=>{const t=(draft.get(id)||'').trim();if(!t||!await askName())return;draft.delete(id);openR.delete(id);if(!wide.matches&&box===$('noteL'))openR.add(id);document.activeElement?.blur();try{await addReply(id,t)}catch{draft.set(id,t);say('저장하지 못했습니다')}TH=null;render()};
 box.addEventListener('focusout',()=>setTimeout(()=>{if(late&&!typing()){late=false;render()}},0))};
cards($('noteL'));cards($('rowL'));
// 답글을 쓰는 중에는 입력이 끊기지 않게 다시 그리기를 미룬다
let late=false,rt;const typing=()=>!!document.activeElement?.closest?.('[data-rf]')&&!!document.activeElement.value;
const render=()=>{if(typing()){late=true;return}TH=null;if(!bk){if(!$('home').hidden)drawHome();return}if(!items.length||!$('setup').hidden)return;if(!$('book').hidden){const y=scrollY;book();scrollTo(0,y);if($('note').open)drawNotes();return}if($('read').hidden)return;repaint();if(wide.matches||$('note').open)drawNotes();if(wide.matches)toc();if(!$('row').hidden)drawRow();paintWalk()};
const changed=()=>{clearTimeout(rt);rt=setTimeout(()=>{render();paintGit()},80);writeSoon()};
onShareChange(()=>{TH=null;changed()});
// ---- 내 이름
// 이미 있는 이름을 고르면 그 사람의 의견이 내 것으로 합쳐지고 되돌릴 수 없어 한 번 더 묻는다
const whoV=()=>$('whoN').value.normalize('NFC').trim().replace(/\s+/g,' ');let sure='';const whoAsk=n=>{sure=n;$('whoW').hidden=!n;$('whoW').textContent=n?`'${n}' 이름으로 받은 의견이 이미 있습니다. 본인이 맞나요? 다른 사람의 이름이면 그 사람의 의견이 내 의견으로 합쳐지고 되돌릴 수 없습니다.`:'';$('whoY').textContent=n?'본인입니다':'확인'};
const askName=again=>new Promise(r=>{if(me()&&!again)return r(me());$('whoN').value=me();$('who').returnValue='';whoAsk('');$('who').showModal();$('whoN').focus();$('who').onclose=async()=>{const n=whoV();if($('who').returnValue!=='ok'||!n)return r('');if(n!==me()){await setMe(n);if(window.desk&&root)await pullPeople()}paintGit();TH=null;changed();r(n)}});
$('whoN').oninput=()=>{if(sure)whoAsk('')};// form 전송은 막힌 iframe 에서 동작하지 않아 직접 처리한다
$('whoY').onclick=()=>{const n=whoV();if(!n)return $('whoN').focus();if(n!==me()&&n!==sure&&names().includes(n))return whoAsk(n);$('who').close('ok')};$('whoN').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('whoY').click()}};
// ---- 보내기와 받기
const framed=(()=>{try{return window.top!==window.self}catch{return true}})();
const stamp=()=>{const d=new Date;return`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`};
// 공유 창이 되면 그것으로, 안 되면 내려받기. 안드로이드 크롬은 .json 공유를 막아 .txt 로도 시도한다
const dls=window.claude?.use?window.claude.use('downloads').catch(()=>null):null;
const deliver=async(name,body,text)=>{const mob=matchMedia('(pointer:coarse)').matches;if(mob&&navigator.canShare)for(const f of[new File([body],name,{type:body.type||'application/json'}),...(text?[new File([text],name.replace(/\.\w+$/,'.txt'),{type:'text/plain'})]:[])]){let ok=false;try{ok=navigator.canShare({files:[f]})}catch{}if(ok)try{await navigator.share({files:[f],title:name});return say('보냈습니다')}catch(x){if(x.name==='AbortError')return;break}}
 // claude.ai 링크 안에서는 일반 내려받기가 막혀 있어 전용 저장 기능을 쓴다
 // 정해진 확장자만 받으므로 백업은 .txt 로 저장한다(복원은 내용으로 판단한다)
 const dl=await Promise.race([dls,new Promise(r=>setTimeout(r,1500))]);if(dl){const n=/\.(json|txt|zip)$/.test(name)?name:name.replace(/\.\w+$/,'.txt');try{await dl.save({filename:n,data:body});return say(`${n} 파일을 저장했습니다`)}catch(x){if(x?.code==='declined')return say('저장하지 않았습니다');const m='여기서는 파일을 저장할 수 없습니다';return text?act(m,'내용 복사',()=>copyText(text,'복사했습니다. 받는 쪽에서 붙여 넣으세요')):say(m+'. 브라우저에서 열어 다시 시도하세요')}}
 const u=URL.createObjectURL(body),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
 const m=framed?'파일이 저장되지 않으면 내용을 복사해 보내세요':`${name} 파일을 저장했습니다`;text?act(m,'내용 복사',()=>copyText(text,'복사했습니다. 받는 쪽에서 붙여 넣으세요')):say(m)};
const tally=t=>{let j={};try{j=JSON.parse(t)}catch{}const n=k=>(j[k]||[]).length;return{n:n('opinions')+n('replies')+n('states')+n('gone'),s:[['opinions','의견'],['replies','답글'],['states','처리']].filter(([k])=>n(k)).map(([k,l])=>`${l} ${n(k)}개`).join(' · ')}};
// 폰에서 같은 파일을 다시 받으면 이름 끝에 (1)이 붙는다
const askSame=(b,twin,fn)=>new Promise(r=>{$('sameF').textContent=fn;$('sameB').textContent=full(b.name);$('sameN').textContent=`이름${twin?'은 같지만 대사가 많이 다릅니다':'이 거의 같습니다'}. 새 버전으로 열면 의견과 읽던 위치가 이어집니다.${twin?' 다른 대본이면 따로 추가하세요.':''}`;$('same').returnValue='';$('same').showModal();$('same').onclose=()=>r($('same').returnValue)});
$('sameY').onclick=()=>$('same').close('up');$('sameO').onclick=()=>$('same').close('new');
// 보낼 것이 없으면 이름을 묻기 전에 알린다
const canSend=()=>{bury();const P=Share.core.myP(),n=P.ops.size+P.reps.size+P.sts.size+P.gone.size;if(bk?.sample)say('예시 대본의 의견은 보낼 수 없습니다');else if(!n)say('보낼 의견이 없습니다');return!!n&&!bk?.sample};
const sendMine=async()=>{if(!canSend())return;const n=await askName();if(!n)return;if(bk)await save();const t=exportMine();if(!tally(t).n)return say('보낼 의견이 없습니다');await deliver(`의견_${n.replace(/[\\/:*?"<>|]/g,'_')}_${stamp()}.json`,new Blob([t],{type:'application/json'}),t)};
const take=async L=>{const old=new Set(bk&&items.length?th().map(T=>T.id):[]),who=new Set,bad=[],C={added:0,updated:0,replies:0,states:0};for(const[n,f]of L)try{const r=await importText(await f());r.people.forEach(p=>who.add(p));for(const k in C)C[k]+=r[k]||0}catch(x){bad.push([n,x.message])}TH=null;changed();const nw=bk&&items.length?th().filter(T=>!T.mine&&!old.has(T.id)):[];nw.forEach(T=>fresh.add(T.id));
 const N=[['added','새 의견'],['updated','바뀐 의견'],['replies','답글'],['states','처리']].filter(([k])=>C[k]).map(([k,l])=>`${l} ${C[k]}개`).join(', '),o=who.size?(N?`${[...who].slice(0,3).join(', ')}${who.size>3?` 외 ${who.size-3}명`:''}의 의견을 받았습니다. ${N}`:'새로 받은 의견이 없습니다'):'';const X=who.size?loose().filter(g=>g.names.some(n=>who.has(n)||n===me())):[],t=X.reduce((s,g)=>s+g.count,0),m=([o,bad.length&&(L.length>1?`열지 못한 파일: ${bad.map(x=>x[0]).join(', ')}`:bad[0][1]||'의견 파일이 아닙니다')].filter(Boolean).join('. '));
 t?act(`${m}. ${X.length>1?`대본 ${X.length}개`:`'${nice(X[0].key)}' 대본`}의 의견 ${t}개는 아직 연결되지 않았습니다`,'대본 고르기',openLink):wide.matches&&nw.some(T=>T.i>=0)&&!$('read').hidden?act(m,'보기',()=>{nst='todo';nf=np='';choose(nw.sort((a,b)=>a.i-b.i).find(T=>T.i>=0).id)}):say(m);return who.size>0};
// ---- 맞는 대본이 없는 의견을 잇기. lost 는 파일이 폴더에서 없어진 대본. 한 대본의 것은 한 줄로 묶는다(L)
// 경로 없는 의견은 그 이름의 경로가 하나뿐일 때만 그쪽에 묶는다. 경로가 서로 다르면 다른 대본일 수 있다
const loose=()=>{if(window.desk&&root&&!files)return[];const A=far().others,M=new Map;for(const g of A){const P=[...new Set(A.filter(x=>x.key===g.key&&x.path).map(x=>x.path))],path=g.path||(P.length===1?P[0]:''),k=g.key+'\0'+path,o=M.get(k)||{key:g.key,path,count:0,names:[],L:[],dir:P.length>1?dirOf(path):''};M.set(k,o);o.count+=g.count;o.L.push({key:g.key,path:g.path});for(const n of g.names)if(!o.names.includes(n))o.names.push(n)}
 return[...M.values()].map(g=>{const lost=[...mem.books.values()].find(b=>b!==bk&&isLost(b)&&b.path===g.path&&Share.core.bookKey(b)===g.key);return{...g,lost,sub:[g.dir,g.names.map(n=>n||'나').join(', '),lost&&'파일을 찾지 못함'].filter(Boolean).join(' · ')}})};
let links=[],join=null;
const drawLink=()=>{links=loose();const B=[...mem.books.values()].filter(b=>!isLost(b)).sort((a,b)=>(b===bk)-(a===bk)||b.at-a.at),F=(files||[]).filter(f=>!fileBook(f));
 const O=[...B.map(b=>['b'+b.id,nice(b.name)+(B.some(x=>x!==b&&x.name===b.name)&&b.path?` (${dirOf(b.path)||'대본 폴더'})`:'')]),...F.map(f=>['f'+f.path,nice(stem(f))+(dirOf(f.path)?` (${dirOf(f.path)})`:'')])];
 $('linkL').innerHTML=links.map((g,i)=>`<section class="lk"><b>${esc(nice(g.key))}</b><small>의견 ${g.count}개 · ${esc(g.sub)}</small>${O.length?`<div class="two"><select aria-label="${esc(nice(g.key))}에 이을 대본"><option value="">대본 선택</option>${O.map(([v,l])=>`<option value="${esc(v)}"${bk&&!bk.sample&&v==='b'+bk.id?' selected':''}>${esc(l)}</option>`).join('')}</select><button data-i="${i}">연결</button></div>`:''}</section>`).join('')+(O.length?'':'<p class="none">먼저 대본을 추가하세요</p>')||'<p class="none">모두 연결되었습니다</p>'};
const openLink=()=>{drawLink();$('link').showModal();$('link').scrollTop=0};$('tLink').onclick=$('hLink').onclick=openLink;
const askOdd=r=>new Promise(y=>{$('oddN').textContent=`의견 ${r.n}개 가운데 글이 맞는 것이 ${r.hit?r.hit+'개뿐입니다':'없습니다'}. 다른 대본일 수 있습니다.`;$('odd').returnValue='';$('odd').onclose=()=>y($('odd').returnValue==='ok');$('odd').showModal()});$('oddY').onclick=()=>$('odd').close('ok');
$('linkL').onclick=async e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;const g=links[+b.dataset.i],v=b.previousSibling.value;if(!v)return b.previousSibling.focus();
 const id=v.slice(1),B=v[0]==='b'?mem.books.get(id):null,f=v[0]==='f'?files.find(f=>f.path===id):B&&fileOf(B),on=bk&&bk===B&&items.length;
 b.disabled=true;let r=null;try{r=await Share.core.fit(g.L,on?src:await parse(f?await desk.read(f.path):mem.files.get(id)||B.buf),B)}catch{}b.disabled=false;if(r?.n&&r.hit*4<r.n&&!await askOdd(r))return;
 bury();for(const d of['link','team','note'])if($(d).open)$(d).close();const j=join={L:g.L,n:g.count,id:B?.id,f:f?.path};if(on){await linkNow();return render()}
 // 파일 이름이나 자리가 바뀐 대본은 읽던 위치까지 새 파일로 잇고, 이미 연 대본이면 의견만 옮긴다
 if(g.lost&&!B){const o=g.lost,k=Share.core.bookKey(o);j.h=Share.core.hold();j.full=o.id;for(const N of Object.values(o.notes||{}))for(const n of Object.values(N))n.book||=k;o.key=Share.core.key(stem(f));o.path=f.path;delete o.mtime}
 await(f?openFile(f):openBook(B));if(join!==j)return;j.h?.end();if($('setup').hidden)unjoin()};
// 잇지 못하고 끝나면 옛 대본을 처음대로 둔다
const unjoin=()=>{const j=join;join=null;if(j?.h)j.h.undo(j.full).then(()=>{if(!bk)drawHome()})};
// 고른 대본이 열리면 잇는다. 되돌릴 수 있는 동안(held)은 내 의견 파일을 내보내지 않는다
let held=null;const seal=()=>{const d=held;if(!d)return;held=null;clearTimeout(d.t);if(d.b?.isConnected)$('msg').hidden=true};
const linkNow=async()=>{const j=join;if(!j||!(j.id?bk.id===j.id:bk.path===j.f))return;join=null;const h=j.h||Share.core.hold();for(const l of j.L)await linkBook(l.key,l.path);h.end();TH=null;const d=held={h,full:j.full};act(`의견 ${j.n}개를 연결했습니다`,'되돌리기',()=>unlink(d));d.b=$('msg').querySelector('button');d.t=setTimeout(()=>{if(held===d)held=null},8200)};
const unlink=async d=>{if(held!==d)return;clearTimeout(d.t);if(d.full)home();else if(!$('row').hidden)unsel();try{await d.h.undo(d.full)}finally{held=null}TH=null;render();writeSoon();say('잇기 전으로 되돌렸습니다')};
$('opin').onchange=async e=>{const L=[...e.target.files];e.target.value='';if(!L.length)return;if(await take(L.map(f=>[f.name.normalize('NFC'),()=>f.text()])))$('team').close()};
$('pasteY').onclick=async()=>{const t=$('pasteT').value.trim();if(t&&await take([['붙여 넣은 내용',async()=>t]])){$('pasteT').value='';$('team').close()}};
const when=t=>{const d=new Date(t);return`${day(t)} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`};
const drawTeam=()=>{const D=!!window.desk&&!!root,n=bk&&items.length?shown().length:0;$('tShare').classList.toggle('noname',!me());$('teamH').textContent=!bk?'더보기':'의견 공유';$('tName').hidden=D&&!!bk;$('tH').textContent=D&&bk?'폰과 주고받기':'팀 의견';$('team').classList.toggle('all',!bk);$('tSend').hidden=D;$('tAll').hidden=!D;$('tGet').querySelector('span').textContent=D?'폰에서 보낸 의견 받기':'의견 파일 받기';$('tName').querySelector('small').textContent=me()||'정하지 않음';$('tCopy').hidden=!bk||!th().length;$('expo').textContent=`의견 ${n}개 복사`;$('expo').disabled=!n;$('fmt').value=opt.fmt;const X=loose().reduce((s,g)=>s+g.count,0);$('tLink').hidden=!X;$('tLink').querySelector('small').textContent=X||'';
 $('tDesk').hidden=!window.desk||!!bk;$('tApp').hidden=!!bk;$('tDel').hidden=!mineBooks().length;$('tRoot').querySelector('small').textContent=root||'';$('tBack').hidden=$('ver').hidden=!!bk};
const openTeam=()=>{drawTeam();$('team').showModal();$('team').scrollTop=0};
document.querySelectorAll('[data-team]').forEach(b=>b.onclick=openTeam);
$('tSend').onclick=()=>{$('team').close();sendMine()};$('tGet').onclick=()=>$('opin').click();$('tName').onclick=async()=>{await askName(true);drawTeam()};
$('tAll').onclick=async()=>{bury();if(!await askName())return;$('team').close();const t=exportAll();deliver(`의견_모두_${stamp()}.json`,new Blob([t],{type:'application/json'}),t)};
$('tFace').onclick=()=>{$('team').close();faces()};$('tFile').onclick=()=>{$('team').close();pickFile(null)};$('tRoot').onclick=()=>{$('team').close();pickRoot()};
// ---- 백업
$('tSave').onclick=async()=>{seal();$('team').close();say('백업 파일을 만드는 중입니다');try{const b=await makeBackup();await deliver(`대본리더_백업_${stamp()}.${/zip/.test(b.type)?'zip':/json/.test(b.type)?'json':'srbackup'}`,b)}catch(x){say(x.message||'백업 파일을 만들지 못했습니다')}};
$('tLoad').onclick=()=>$('bak').click();
$('bak').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;bury();say('복원하는 중입니다');try{const r=await restoreBackup(f);await Share.core.probe();$('team').close();urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();home();say(`대본 ${r.books}개, 의견 ${r.notes}개, 얼굴 ${r.faces}개를 복원했습니다`);writeSoon()}catch(x){say(x.message||'백업 파일이 아닙니다')}};
// ---- PC: 대본 폴더
let root=null,files=null,ready=false,wrote='',wq=Promise.resolve(),wt,git=null,busy='',gmsg='';
const stem=f=>f.name.normalize('NFC').replace(/\.\w+$/,''),dirOf=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const fileBook=f=>{const B=[...mem.books.values()];return B.find(b=>b.path===f.path)||(files.filter(x=>stem(x)===stem(f)).length===1?B.find(b=>(!b.path||isLost(b))&&Share.core.bookKey(b)===stem(f)):null)||null};
// 폴더에서 파일이 없어진 대본. 다른 폴더로 옮겼으면 fileOf 가 새 자리를 찾는다
const isLost=b=>!!window.desk&&!!root&&!!files&&!!b.path&&!files.some(f=>f.path===b.path),fileOf=b=>b.path?files?.find(f=>f.path===b.path)||(isLost(b)?files.find(f=>fileBook(f)===b):null):null;
// 폴더의 엑셀을 뒤에서 하나씩 읽어 대본인지, 누가 나오는지 알아 둔다. 바뀐 파일만 다시 읽는다
let SC={};try{SC=JSON.parse(localStorage.getItem('sr-scan')||'{}')||{}}catch{}let scanning=false;
const known=f=>{const c=SC[f.path];return c&&c.m===f.mtime?c:null};
const scan=async()=>{if(scanning||!files||!Gate.mine())return;scanning=true;const r0=root;let n=0,t=0;try{for(const f of[...files].sort((a,b)=>b.mtime-a.mtime).slice(0,300)){if(root!==r0||!files)break;if(known(f))continue;let c={m:f.mtime,s:0,k:[]};
   try{const S=await parse(await desk.read(f.path)),q=await pickCfg(S);if(q){const w={};for(const x of build(await S.rows(q.sheet),q))if(x.n&&x.t)w[fk(x.n)]=(w[fk(x.n)]||0)+1;c.s=1;c.k=[...new Set(Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>kit(x[0])).filter(Boolean))].slice(0,4)}}catch{c.e=1}
   SC[f.path]=c;n++;if(Date.now()-t>800&&!bk&&!$('home').hidden){t=Date.now();drawFiles()}await new Promise(r=>setTimeout(r,bk?400:30))}}finally{scanning=false}
  if(n){const keep=new Set((files||[]).map(f=>f.path));for(const p in SC)if(!keep.has(p))delete SC[p];try{localStorage.setItem('sr-scan',JSON.stringify(SC))}catch{}if(!bk&&!$('home').hidden)drawHome()}};
const openFile=async f=>{const b=fileBook(f);if(b&&b.path===f.path&&b.mtime===f.mtime&&mem.files.has(b.id))return openBook(b);if(bk)await save();let buf;try{buf=await desk.read(f.path)}catch(x){if(b&&mem.files.has(b.id)){await openBook(b);return say('바뀐 파일을 읽지 못해 지난번 내용을 열었습니다')}return say(x?.message||'파일을 읽지 못했습니다')}await ingest(buf,f.name.normalize('NFC'),b?.id||freeId(f.path),{path:f.path,mtime:f.mtime})};
const drawDesk=()=>{const D=!!window.desk;$('deskB').hidden=!D||!root;$('deskE').hidden=!D||!!root;$('deskE').classList.toggle('slim',mem.books.size>0);$('deskL').hidden=!D||!root;if(D&&root)drawFiles();paintGit()};
const shut=new Map;
const drawFiles=()=>{const W=waiting(),q=$('fq').value.trim().toLowerCase(),F=(files||[]).filter(f=>!q||(f.path+' '+parts(stem(f)).t).normalize('NFC').toLowerCase().includes(q)),G=new Map,other=[],N=new Map(F.map(f=>[f,nice(stem(f))])),name=(a,b)=>N.get(a).localeCompare(N.get(b),'ko',{numeric:true})||a.path.localeCompare(b.path,'ko',{numeric:true}),by=opt.sort==='name'?name:(a,b)=>b.mtime-a.mtime||name(a,b);
 for(const f of F){const b=fileBook(f),c=known(f);if(c&&!c.s&&!b?.cfg){other.push(f);continue}const d=dirOf(f.path);G.has(d)?G.get(d).push(f):G.set(d,[f])}const K=[...G.keys()].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true})),n=F.length-other.length;pickArts();
 const row=f=>{const b=fileBook(f),c=known(f);return rowOf(`data-p="${esc(f.path)}"`,stem(f),ARTS.get(b?aid(b):f.path),b,W.get(b),{day:day(f.mtime),fresh:b&&b.path===f.path&&b.mtime!==f.mtime})},open=(d,y)=>q||(shut.get(d)??y)?' open':'';
 $('fqB').hidden=!files?.length;$('fN').textContent=files?n:'';for(const b of $('fS').children)b.setAttribute('aria-pressed',b.dataset.s===(opt.sort||'new'));
 $('fl').innerHTML=!files?'<p class="none">폴더를 읽는 중입니다</p>':(!n&&other.length&&!q&&!scanning?'<p class="none">대본으로 보이는 파일이 없습니다. 아래에서 골라 여세요</p>':'')+(K.length===1&&!K[0]?`<div class="gr">${G.get('').sort(by).map(row).join('')}</div>`:K.map(d=>`<details data-d="${esc(d)}"${open(d,K.length<4||F.length<30)}><summary><b>${esc(d.normalize('NFC')||'대본 폴더')}</b><small>${G.get(d).length}</small></summary><div class="gr">${G.get(d).sort(by).map(row).join('')}</div></details>`).join(''))+(other.length?`<details class="ot" data-d="*"${open('*',!n)}><summary><b>다른 엑셀</b><small>${other.length}</small></summary><div class="gr">${other.sort(by).map(f=>`<button class="fr" data-p="${esc(f.path)}"><span>${esc(N.get(f))}</span><small class="dt">${day(f.mtime)}</small></button>`).join('')}</div></details>`:'')||`<p class="none">${q?'검색 결과가 없습니다':'이 폴더에 엑셀 파일이 없습니다'}</p>`};
$('fS').onclick=e=>{const v=e.target.closest('[data-s]')?.dataset.s;if(v){opt.sort=v;apply();drawFiles()}};
$('fq').oninput=drawFiles;$('fl').onclick=e=>{const p=e.target.closest('[data-p]')?.dataset.p,d=e.target.closest('summary')?.parentNode;if(d&&!$('fq').value.trim())shut.set(d.dataset.d,!d.open);const f=p&&files.find(f=>f.path===p);if(f)openFile(f)};
const openXl=async row=>{let r;try{r=await desk.openRow(bk.path,bk.sheetName,row)}catch(x){r=x}if(!r?.ok)say(r?.message||'엑셀을 열지 못했습니다');else if(r.how!=='excel')say(r.message||`파일을 열었습니다. ${row}행으로 이동하세요`)};
const paintUpd=()=>{const f=bk?.path&&files?.find(f=>f.path===bk.path);document.querySelectorAll('.upd').forEach(b=>{b.hidden=!f||f.mtime===bk.mtime;if(f)b.firstChild.textContent=`${when(f.mtime)}에 엑셀 파일이 수정되었습니다`})};
const listFiles=async()=>{try{files=(await desk.list()).filter(f=>!f.name.startsWith('~$'))}catch{files||=[];gmsg='대본 폴더를 읽지 못했습니다'}paintUpd();if(!bk&&!$('home').hidden)drawHome();scan()};
document.querySelectorAll('.upd').forEach(b=>b.onclick=()=>{const f=files.find(f=>f.path===bk.path);if(f){unsel();openFile(f)}});
// 폴더의 의견 파일을 먼저 합친 뒤에만 내 파일을 쓴다. 내 파일을 못 읽었으면 덮어쓰지 않는다
const pullPeople=async()=>{let L;try{L=await desk.people()}catch(x){ready=false;return say(x?.message||'의견 폴더를 읽지 못했습니다')}const bad=[];for(const p of L)try{await importText(p.text)}catch{bad.push(p.file)}ready=!bad.some(f=>f.normalize('NFC').replace(/^.*[\\/]/,'').replace(/\.json$/i,'')===me());if(bad.length)say(`읽지 못한 의견 파일이 있습니다: ${bad.join(', ')}`);TH=null;changed()};
const flush=()=>wq=wq.then(async()=>{clearTimeout(wt);wt=0;const n=me();if(!window.desk||!Gate.mine()||!root||!ready||!n)return false;const t=exportMine();if(n+t===wrote)return true;if(!wrote&&!tally(t).n)return true;try{await desk.writeMine(n,t);wrote=n+t;gitSoon();return true}catch(x){say(x?.message||'의견을 저장하지 못했습니다');return false}});
const writeSoon=()=>{if(!window.desk||!root||!ready||!me())return;clearTimeout(wt);wt=setTimeout(()=>held?writeSoon():flush(),1200)};
addEventListener('pagehide',()=>{if(wt&&!held)flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&wt&&!held)flush()});
// ---- PC: 새로 받기, 의견 올리기
let gt;const gitSoon=()=>{clearTimeout(gt);gt=setTimeout(readGit,500)};
const readGit=async()=>{if(!window.desk?.git||!root)return git=null;try{git=await desk.git()}catch{git=null}paintGit();return git};
const paintGit=()=>{const on=!!window.desk&&!!root&&!!git?.ok;document.querySelectorAll('[data-g]').forEach(b=>{const p=b.dataset.g==='pull';b.hidden=!on||!p&&!bk&&!git?.mine&&!Share.core.myP().ops.size;b.disabled=!!busy;b.textContent=p?busy==='pull'?'받는 중':'새로 받기':busy==='push'?'올리는 중':'의견 올리기';b.classList.toggle('new',!busy&&(p?git?.behind>0:!!git?.mine))});
 const s=gmsg||(on&&!busy?[git.behind>0&&'새로 받을 내용이 있습니다',bk&&git.mine&&'올리지 않은 의견이 있습니다'].filter(Boolean).join(' · '):'');const ops=Share.core.myP().ops.size,nm=!gmsg&&!!window.desk&&!!root&&!me()&&!!ops;document.querySelectorAll('[data-g=push]').forEach(b=>b.classList.toggle('idle',!git?.mine&&!nm));document.querySelectorAll('.gs').forEach(e=>{e.textContent=nm?'이름을 정하면 팀에 올릴 수 있습니다':s;e.hidden=!s&&!nm;if(nm){const b=document.createElement('button');b.className='bare';b.textContent='이름 정하기';b.onclick=()=>askName();e.append(b)}})};
const during=async(k,f)=>{if(busy)return;busy=k;gmsg='';paintGit();const t=setTimeout(()=>{gmsg='연결이 느립니다. 끝날 때까지 기다려 주세요';paintGit()},8000);let r;try{r=await f()}catch(x){r={ok:false,message:x?.message}}clearTimeout(t);busy='';gmsg=r?.ok?'':r?.message||'연결하지 못했습니다. 잠시 뒤 다시 시도하세요';await readGit();paintGit();return r};
const pullNow=async()=>{seal();const r=await during('pull',async()=>{await flush();const r=await desk.pull();await pullPeople();await listFiles();await flush();return r});if(r)say(r.ok?r.message||'새로 받았습니다':gmsg)};
const pushNow=async()=>{if(busy)return;if(bk?.sample)return say('예시 대본의 의견은 보낼 수 없습니다');bury();if(!await askName())return;busy='push';paintGit();const ok=await flush();await readGit();busy='';paintGit();if(!ok)return say('의견 파일을 저장하지 못해 올릴 수 없습니다');if(!git?.ok)return say(git?.message||'연결하지 못했습니다');if(!git.mine)return say('새로 올릴 의견이 없습니다');
 $('upN').textContent=me();$('upB').textContent=`팀 저장소 (${git.branch||''})`;$('upC').textContent=tally(exportMine()).s||'지운 의견';$('up').returnValue='';$('up').showModal()};
$('upY').onclick=()=>$('up').close('ok');
$('up').onclose=async()=>{if($('up').returnValue!=='ok')return;const r=await during('push',async()=>{await flush();const was=exportMine();let r=await desk.push();await pullPeople();
  // 폰이나 다른 PC에서 먼저 올린 내 의견과 합친 뒤 한 번만 다시 올린다
  if(!r.ok&&(r.merge||exportMine()!==was)){wrote='';if(await flush()){r=await desk.push();await pullPeople()}}return r});if(r)say(r.ok?r.message||'의견을 올렸습니다':gmsg)};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>b.dataset.g==='pull'?pullNow():pushNow());
const useRoot=async()=>{files=null;git=null;ready=false;wrote='';if(!bk)drawHome();await pullPeople();await listFiles();if(!bk)drawHome();readGit();writeSoon()};
const pickRoot=async()=>{let r;try{r=await desk.pickRoot()}catch(x){return say(x?.message||'폴더를 열지 못했습니다')}if(!r)return;root=r;await useRoot();if(!me())askName()};
$('deskP').onclick=()=>pickRoot();
// ---- PC: 앱 업데이트. 열려 있는 창은 새로 켜진 앱에 저절로 이어진다
const nextV=async ask=>{if(!window.desk?.checkUpdate)return;let r;try{r=await desk.checkUpdate()}catch(x){if(ask)say(x.message);return}$('verB').hidden=!r.on;$('newV').hidden=!r.version;if(r.version)$('newV').querySelector('span').textContent=`새 버전 ${r.version}이 나왔습니다`;if(ask){if(r.version)$('team').close();else say('최신 버전입니다')}};
$('verB').onclick=()=>nextV(true);
$('newV').querySelector('button').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='받는 중';try{seal();await flush();const r=await desk.update();b.textContent='다시 켜는 중';try{sessionStorage.setItem('sr-new',r.version)}catch{}
 // 새 앱이 켜지면 예전 쿠키를 거절한다(403). 그때 받은 열쇠로 들어간다
 for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,500));let c=0;try{c=(await fetch('/icon.png',{cache:'no-store'})).status}catch{}if(c===403)return location.replace('/?k='+encodeURIComponent(r.key))}
 say('업데이트했습니다. 창을 닫고 대본 리더를 다시 실행하세요')}catch(x){say(x?.message||'업데이트하지 못했습니다');b.disabled=false;b.textContent='업데이트'}};
const startDesk=async()=>{if(!window.desk)return;try{const v=sessionStorage.getItem('sr-new');sessionStorage.removeItem('sr-new');if(v)say(`${v}으로 업데이트했습니다`)}catch{}nextV();try{root=await desk.root()}catch{}drawHome();if(root)await useRoot();let t;desk.onChange(()=>{clearTimeout(t);t=setTimeout(async()=>{if(!root||busy||!Gate.mine())return;await pullPeople();await listFiles();gitSoon()},300)})};
// ---- PC 폭: 왼쪽 목차, 가운데 본문, 오른쪽 의견. 창에 있던 내용을 옆 칸으로 옮긴다
const wide=matchMedia('(min-width:1100px)');
const dock=()=>{const w=wide.matches;if(!bk&&!$('home').hidden)drawHome();for(const d of['toc','note'])if($(d).open)$(d).close();if(bk&&!$('read').hidden)unsel();(w?$('sideL'):$('toc')).append($('tocB'));(w?$('sideR'):$('note')).append($('noteB'));(w?$('sideR'):document.body).append($('row'));if(bk&&!$('read').hidden){if(w){drawNotes();toc()}else cur='';paintWalk()}};
wide.onchange=()=>{apply();dock()};
// 한글 입력 상태에서도 되도록 글자가 아니라 키 자리로 알아본다
addEventListener('keydown',e=>{if(!wide.matches||!bk||$('read').hidden||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select'))return;
 const c=e.code,ok=()=>{e.preventDefault();return true};if(c==='Escape'){if(!$('row').hidden)closeRow();else if(cur){unsel();cur='';walk=null;drawNotes();paintWalk()}return}
 if(c==='KeyJ'||c==='KeyK'){ok();const L=shown(),d=c==='KeyJ'?1:-1;if(!L.length)return;let k=L.findIndex(T=>T.id===cur);if(k<0){const p=$('row').hidden?bk.pos||0:sel,a=L.findIndex(T=>T.i>=p);k=d>0?a<0?0:a:a<0?L.length-1:Math.max(0,a-1)}else k=Math.min(L.length-1,Math.max(0,k+d));return choose(L[k].id)}
 const A=$('row').hidden?[]:at(sel),T=byId(cur)||(A.length===1?A[0]:null);if(!T)return;const v={Digit1:'applied',Digit2:'hold',Digit3:'declined',Digit0:'',Numpad1:'applied',Numpad2:'hold',Numpad3:'declined',Numpad0:''}[c];
 if(v!==undefined){ok();judge(T.id,v)}else if(c==='KeyR'){const t=$('noteL').querySelector(`[data-id="${CSS.escape(T.id)}"] textarea`);if(t){ok();t.focus()}}else if(c==='KeyO'&&canXl()&&T.i>=0){ok();openXl(items[T.i].row)}});
dock();
{const o=new ResizeObserver(msgAt);[$('msg'),$('walk'),$('row'),...document.querySelectorAll('dialog,main')].forEach(e=>o.observe(e));addEventListener('resize',msgAt)}
// ---- 시작
Gate.leave=async()=>{seal();save();await flush()};
// 저장된 대본을 읽기 전에 예시가 잠깐 보이지 않게 한다. 읽기가 늦어지면 먼저 그린다
apply();show('home');const late1=setTimeout(()=>bk||home(),1500);Promise.all([load('books'),load('faces'),load('files'),Share.ready]).then(async()=>{await replay();settleBlank();for(const b of mem.books.values())if(b.buf&&await put('files',b.id,b.buf)){delete b.buf;put('books',b.id,b)}for(const[k,v]of[...mem.faces])if(fk(k)!==k){if(!mem.faces.has(fk(k)))put('faces',fk(k),v);rm('faces',k)}clearTimeout(late1);if(!bk)home();startDesk()});
