// ---- 작품 페이지: 소개, 등장인물, 화 목록
let rev=false,tab='E';
const title=E=>E.l+(E.t?'. '+E.t:'');
// 지금 볼 화: 읽던 곳. 끝까지 읽고 나왔으면 다음 화
const here=()=>{const p=bk.home??bk.pos??0,c=epOf(p),E=eps[c];return E&&bk.home===undefined&&eps[c+1]&&bk.ended===items[E.s].row?{c:c+1,p:eps[c+1].s,next:true}:{c,p}};
// 그 화가 화면에 안 보이면 가운데로 옮긴다
const aim=()=>{const e=$('eps').querySelector('.cur');bkBtn();if(!e||tab!=='E')return;const r=e.getBoundingClientRect(),low=$('bGo').getBoundingClientRect().top;if(r.top<60||r.bottom>(low>innerHeight*.7?low-16:innerHeight-16))e.scrollIntoView({block:'center'});bkBtn()};
const book=()=>{const{c,p,next}=here(),nn=th().length,td=todo(),nc=dif?dif.chg.size+dif.nd:0,E=eps[c],k=(pickArts(),artOf(bk)),im=$('eyeI'),w=k&&ART[k]!==undefined,i0=key(bk),rd=pct(bk);
 im.style.visibility='';im.src=w?`img/art/${k}.webp`:k?`img/cover/${k}.webp`:`img/key/${i0}.webp`;im.style.objectPosition=`${w?ART[k]:50}% ${w?28:k?8:14}%`;$('eye').style.setProperty('--t',toneOf(bk));
 paintUpd();$('bT').textContent=nice(bk.name);$('bS').textContent=[num(len(items)),parts(bk.name).who,rd?rd+'% 읽음':''].filter(Boolean).join(' · ');$('bP').hidden=!rd;$('bP').firstChild.style.width=rd+'%';$('bGo').hidden=!E;if(E)$('bGo').textContent=next?`${E.l} 보기`:began(bk)?`${E.l} 이어보기`:'첫 화 보기';
 $('tE').setAttribute('aria-selected',tab==='E');$('tC').setAttribute('aria-selected',tab==='C');$('pE').hidden=tab!=='E';$('cast').hidden=tab!=='C';
 const C=eps.map(castOf),say1=n=>items.find(x=>x.n===n&&x.t)?.t||'';$('cast').innerHTML=bk.cast.map(n=>`<button data-n="${esc(n)}">${av(n)}<span><b>${esc(n)}</b><small>대사 ${(bk.who?.[n]||0).toLocaleString('ko-KR')}개</small><small>${C.filter(W=>W.includes(n)).length}개 화</small><q>${esc(say1(n))}</q></span><u>대사 보기</u></button>`).join('')||'<p>등장인물이 없습니다</p>';$('bN2').hidden=!nn;$('bN2').textContent=td?`처리할 의견 ${td}`:`의견 ${nn}`;$('bC2').hidden=!dif;$('bC2').textContent=`변경 ${nc}`;
 drawSheets(nn);const sp=eps.filter(E=>E.x),one=new Set(sp.map(E=>E.l)).size===1;$('eH').textContent=sp.length?`총 ${eps.length-sp.length}화 · ${one?sp[0].l:'번호 없는 장'} ${sp.length}개`:`총 ${eps.length}화`;$('eF').setAttribute('aria-pressed',!rev);$('eO').setAttribute('aria-pressed',rev);
 const R=eps.map((E,k)=>{let n=0,v=0;for(let i=E.s;i<E.e;i++){n+=at(i).length;if(dif?.chg.has(i))v++;v+=dif?.del.get(i)?.length||0}
  const W=castOf(E),ok=bk.done?.includes(items[E.s].row),cur=k===c&&(began(bk)||next);
  return`<button class="er${cur?' cur':ok?' ok':''}" data-k="${k}"${cur?' aria-current="true"':''}><span class="th">${faces3(W)}</span><span class="et"><b>${E.x&&E.h?`<i>${esc(E.l)}</i>${E.hh||esc(E.h)}`:esc(title(E))}</b><small>${[n?`<strong>의견 ${n}</strong>`:'',v?`변경 ${v}`:'',num(len(items.slice(E.s,E.e))),n||v?'':esc(pick3(W).join(', '))+(W.length>3?` 외 ${W.length-3}명`:'')].filter(Boolean).join(' · ')}</small></span><em>${cur?`<b>${next?'다음 화':'읽는 중'}</b>`:ok?'읽음':''}</em></button>`});
 $('eps').innerHTML=(rev?R.reverse():R).join('')||'<p>표시할 대사가 없습니다. 더보기에서 읽을 열을 확인하세요.</p>';bk.at2=E?title(E):'';show('book')};
// 시트가 여럿이면 여기서 바꾼다. 다른 시트에 의견이 있으면 수를 보여 준다
const scripts=async(S,now)=>{const on=new Set,N=S.names.map((_,i)=>i).filter(i=>!aux(S,i));try{const all=!(await look(S,now)).sure;for(const i of N)if(all||(await look(S,i)).sure)on.add(i)}catch{}return on};
// 대본으로 보이는 시트만 고르게 한다. 나머지는 '읽을 열 바꾸기'에 있다
const drawSheets=nn=>{const L=src.names,now=bk.cfg.sheet,S=src;if(!S.scr){S.scr=new Set;if(L.length>1)scripts(S,now).then(r=>{S.scr=r;if(src===S&&bk&&!$('book').hidden)drawSheets(th().length)})}const M=new Map(far().sheets.map(s=>[s.name,s.count])),o=L.reduce((s,n,i)=>s+(i===now?0:M.get(n)||0),0),V=L.map((n,i)=>i).filter(i=>i===now||S.scr.has(i)||M.get(L[i]));$('shF').hidden=V.length<2;
 $('shS').innerHTML=V.map(i=>{const n=L[i],c=i===now?nn:M.get(n)||0;return`<option value="${i}"${i===now?' selected':''}>${esc(n)}${c?` · 의견 ${c}`:''}</option>`}).join('');$('shN').textContent=o?`다른 시트에 의견 ${o}개`:''};
$('shS').onchange=async e=>{await toSheet(+e.target.value);if(bk&&!$('book').hidden)book()};
const toBook=()=>{clearTimeout(sv);walk=back=null;cur='';book();save();aim()};
$('eps').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const E=eps[+b.dataset.k],p=bk.home??bk.pos??0;delete bk.home;jump(p>=E.s&&p<E.e?p:E.s)};
$('bGo').onclick=()=>{const{p}=here();delete bk.home;jump(p)};$('bBk').onclick=$('bHome').onclick=()=>{save();home()};
// 그림이 위로 넘어가면 그 위의 뒤로 가기도 안 보이므로 탭 줄에 하나 둔다
const bkBtn=()=>{if(!$('book').hidden)$('bBk').hidden=$('bHome').getBoundingClientRect().bottom>0};addEventListener('scroll',bkBtn,{passive:true});
// 등장인물을 누르면 그 사람이 나오는 줄을 찾아 준다
$('cast').onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(!n)return;if(wide.matches){const{p}=here();delete bk.home;jump(p)}$('q').value=n;toc();if(!wide.matches){$('toc').showModal();$('toc').scrollTop=0}};
$('bMore').onclick=()=>$('bSet').click();$('bN2').onclick=()=>openNotes();$('bC2').onclick=()=>changes();
const stay=f=>()=>{const y=scrollY;f();book();scrollTo(0,y)};$('eO').onclick=stay(()=>rev=true);$('eF').onclick=stay(()=>rev=false);$('tE').onclick=stay(()=>tab='E');$('tC').onclick=stay(()=>tab='C');
const again=()=>{if($('read').hidden){const y=scrollY;$('text').innerHTML='';book();scrollTo(0,y)}else{const p=bk.pos||0;draw();jump(p)}};
const prog=()=>{const m=document.documentElement.scrollHeight-innerHeight;$('prog').style.width=(m>0?Math.min(1,scrollY/m)*100:100)+'%'};
let st,sv;addEventListener('scroll',()=>{if($('read').hidden||st)return;st=setTimeout(()=>{st=0;if($('read').hidden||!bk||!$('nav'))return;prog();const r=[...$('text').querySelectorAll('.r')].findLast(e=>e.getBoundingClientRect().top<=90);let i=r?+r.dataset.i:eps[ce].s;delete bk.ended;if($('nav').getBoundingClientRect().top<innerHeight){markDone();if(document.documentElement.scrollHeight-innerHeight-scrollY<24)bk.ended=items[eps[ce].s].row;if(ce===eps.length-1)i=items.length-1}bk.pos=i;if(back!==null&&!walk&&Math.abs(i-hopAt)>40)settle();if(eps[ce]&&back===null)bk.at2=title(eps[ce]);clearTimeout(sv);sv=setTimeout(save,600)},150)},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden&&save());addEventListener('pagehide',()=>save());
// 폰: 읽어 내려가면 위쪽 단추를 숨기고, 조금 올리면 다시 보인다. 손으로 움직인 때만 숨긴다
let topY=0,drag=0;const barUp=v=>$('bar').classList.toggle('up',v);addEventListener('touchmove',()=>drag=Date.now(),{passive:true});
addEventListener('scroll',()=>{if($('read').hidden)return;const m=document.documentElement.scrollHeight-innerHeight,y=Math.max(0,Math.min(m,scrollY)),d=y-topY;if(y<80||m-y<80||d<-8)barUp(false);else if(d>8&&!wide.matches&&Date.now()-drag<3000)barUp(true);if(Math.abs(d)>8)topY=y},{passive:true});
$('back').onclick=toBook;
// 분류와 메모를 모두 비운 의견은 입력 창을 닫을 때 지운다. 지운 기록은 되돌릴 수 없으므로,
// 알림이 떠 있는 동안은 빈 채로 두었다가 그 뒤에 지운다. 그동안 되돌리면 답글도 그대로 있다
let empty=null,dead=null,was0=null;const isBlank=o=>!o.tags?.length&&!o.memo?.trim(),snap0=o=>o&&!isBlank(o)?{tags:[...o.tags],memo:o.memo}:null;
const inBook=(b,f)=>{const p=bk;bk=b;try{return f()}finally{bk=p}};
const spot=(b,id)=>{for(const s in b.notes||{})for(const k in b.notes[s])if(b.notes[s][k]?.id===id)return{s,k,o:b.notes[s][k]}};
// 이 의견에 남이 단 답글 수
const repsOn=id=>{const C=Share.core,P=[C.mine(),...C.others().values()],to=new Map;for(const p of P)for(const[k,g]of p.gone)if(g.to)to.set(k,g.to);let n=0;for(const p of P.slice(1))for(const r of p.reps.values()){let k=r.on;for(let i=0;i<50&&to.has(k);i++)k=to.get(k);if(k===id)n++}return n};
const sweep=()=>{dry();const e=empty;empty=null;if(!e||e.b!==bk||!bk)return;const o=bk.notes?.[e.s]?.[e.r];if(!o||!isBlank(o))return;if(o.old)return erase(o.id,o.old);dropNote(e.s,e.r);TH=null;changed()};
const erase=(id,old)=>{bury();const d={b:bk,id,old},n=repsOn(id);TH=null;changed();if(!n)return offer(d);$('askN').textContent=`다른 사람이 단 답글 ${n}개도 함께 보이지 않게 됩니다.`;$('ask').returnValue='';$('ask').onclose=()=>$('ask').returnValue==='ok'?offer(d):revive(d);$('ask').showModal()};
const offer=d=>{dead=d;act('의견을 지웠습니다','되돌리기',()=>revive(d));d.t=setTimeout(()=>dead===d&&bury(),8200)};
const bury=()=>{seal();const d=dead;dead=null;if(!d)return;clearTimeout(d.t);const p=Gate.mine()&&spot(d.b,d.id);if(p&&isBlank(p.o)){inBook(d.b,()=>dropNote(p.s,p.k));TH=null;changed()}};
const revive=d=>{if(dead===d){clearTimeout(d.t);dead=null}const p=spot(d.b,d.id);if(!p||!isBlank(p.o))return;Object.assign(p.o,d.old);delete p.o.old;inBook(d.b,()=>{touch(p.o);save()});TH=null;changed()};
$('askY').onclick=()=>$('ask').close('ok');
// 알림이 끝나기 전에 앱이 닫혀 빈 채로 남은 것. 남의 답글이 있으면 살려 둔다
const settleBlank=()=>{for(const b of mem.books.values())for(const s in b.notes||{})for(const[k,o]of Object.entries(b.notes[s]))if(o&&isBlank(o))inBook(b,()=>{if(o.old&&repsOn(o.id)){Object.assign(o,o.old);delete o.old;touch(o);save()}else dropNote(s,k)})};
const unsel=()=>{sweep();$('text').querySelector('.on')?.classList.remove('on');$('row').hidden=true};
const mineAt=()=>at(sel).find(T=>T.mine);
const paintTags=()=>{const o=notes()[items[sel].row];$('rowGo').disabled=!o||isBlank(o);$('tags').innerHTML=[...new Set([...opt.tags,...(o?.tags||[])])].map(t=>`<button data-t="${esc(t)}" aria-pressed="${!!o?.tags.includes(t)}">${esc(t)}</button>`).join('')+(wide.matches?'<button class="ed" data-ed>편집</button>':'')};
// 이 줄의 의견. 내 것은 답글이나 처리 상태가 있을 때만 카드로 보이고, 평소에는 아래 분류와 메모가 그 자리를 맡는다
const drawRow=()=>{const A=at(sel),T=A.find(T=>T.mine),L=wide.matches?[]:A.filter(x=>!x.mine||x.replies.length||x.st&&x.st!=='applied'||A.length>1),S=$('rowL').scrollTop;$('rowL').hidden=!L.length;$('row').classList.toggle('has',!!L.length);$('row').classList.add('wr');$('memo').placeholder=L.length?'새 의견을 쓰세요':'의견을 쓰세요';$('rowL').innerHTML=L.map(x=>card(x,{open:true})).join('');$('rowL').scrollTop=S;
 $('rowDel').hidden=!T;$('rowOk').hidden=!T||wide.matches||L.includes(T);$('rowOk').setAttribute('aria-pressed',!!T?.st);$('rowM').setAttribute('aria-label',L.length?'내 의견':'의견');paintTags()};
$('rowOk').onclick=()=>{const T=mineAt();if(T)judge(T.id,T.st?'':'applied')};
const seen=el=>{if(wide.matches)return;const o=el.getBoundingClientRect().bottom+16-$('row').getBoundingClientRect().top;if(o>0)scrollBy(0,o);rowY=scrollY};
// PC: 의견이 있는 줄을 누르면 오른쪽 목록에서 그 의견을 펴고, 없는 줄이면 목록 아래에 쓰는 칸을 연다. 목록은 늘 보인다
const point=T=>{if(!shown().some(x=>x.id===T.id)){nst=T.st==='hold'?'hold':T.st?'done':'todo';if(!pass(T))nf=np=''}walk=null;cur=T.id;drawNotes();paintWalk();reveal(T.id)};
const pick=(el,write)=>{fold(false);unsel();sel=+el.dataset.i;el.classList.add('on');const A=at(sel);if(wide.matches){if(A.length&&!write)return point(A.find(T=>T.id===cur)||A.find(T=>!T.st)||A[0]);if(!A.some(T=>T.id===cur)){walk=null;cur='';drawNotes();paintWalk()}}const x=items[sel];$('rowT').textContent=`엑셀 ${x.row}행${x.n?' · '+x.n:''}`;$('rowXl').hidden=!canXl();was0=snap0(notes()[x.row]);$('memo').value=notes()[x.row]?.memo||'';$('rowQ').textContent=x.t||x.d||x.s;$('rowL').scrollTop=0;$('row').classList.remove('wr');drawRow();$('row').hidden=false;grow();seen(el);$('tags').scrollLeft=0;if(wide.matches){$('memo').focus({preventScroll:true});if(cur)reveal(cur)}};
const grow=()=>{const m=$('memo');m.style.height='auto';m.style.height=Math.min(132,m.scrollHeight+2)+'px'};
let rowY=0;addEventListener('scroll',()=>{if(!wide.matches&&!$('row').hidden&&document.activeElement.tagName!=='TEXTAREA'&&Math.abs(scrollY-rowY)>60)unsel()},{passive:true});$('memo').onblur=()=>rowY=scrollY;$('memo').onfocus=()=>$('row').classList.add('wr');
$('text').onclick=e=>{const g=e.target.closest('[data-e]');if(g){const d=+g.dataset.e;if(d>=0)markDone();if(d&&back!==null&&!walk)settle();return d?jump(eps[ce+d].s):toBook()}const r=e.target.closest('.r');if(!r||String(getSelection()))return;if(!r.classList.contains('on'))return pick(r);unsel();if(wide.matches&&cur){cur='';drawNotes()}};
$('text').onkeydown=e=>{if(e.key==='Enter'&&e.target.classList.contains('r')){e.preventDefault();pick(e.target);if(!$('row').hidden&&!wide.matches)$('tags').querySelector('button')?.focus()}};
$('row').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closeRow()}};
const closeRow=()=>{const i=sel;unsel();$('text').querySelector(`[data-i="${i}"]`)?.focus({preventScroll:true})};
// 의견은 누르는 즉시 저장한다. 분류도 메모도 없으면 지운다. 내용을 고치면 다시 처리할 의견이 된다
const edit=(fn,soon)=>{const x=items[sel],N=notes(),had=N[x.row],o=had||{tags:[],memo:'',at:Date.now()},st=mineAt()?.st;fn(o);const full=!isBlank(o);if(full)delete o.old;else if(was0)o.old=was0;if(full||had){N[x.row]=o;touch(o,x);jotDown(src.names[bk.cfg.sheet],x.row,o);if(st&&full)setState(o.id,'')}empty=full?null:{b:bk,s:src.names[bk.cfg.sheet],r:x.row};
 TH=null;repaint();drawRow();const el=$('text').querySelector(`[data-i="${sel}"]`);if(el)seen(el);soon?saveSoon():save();changed()};
$('tags').onclick=e=>{if(e.target.closest('[data-ed]')){const d=$('tagE').closest('details');d.open=!d.open;if(d.open)d.scrollIntoView({block:'nearest'});return}const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;edit(o=>o.tags=o.tags.includes(t)?o.tags.filter(y=>y!==t):[...o.tags,t]);[...$('tags').children].find(b=>b.dataset.t===t)?.focus({preventScroll:true})};
$('memo').oninput=e=>{edit(o=>o.memo=e.target.value,true);grow()};$('memo').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();finish()}};
// 완료: 의견은 이미 저장되어 있다. 누가 남겼는지 보이도록 이름이 없으면 처음 한 번 묻는다
let asked=false;const finish=async()=>{const T=mineAt();closeRow();if(!T)return;if(!me()&&!bk.sample&&!asked){asked=true;await askName();TH=null;repaint()}const n=at(T.i).find(x=>x.mine);if(n&&wide.matches)point(n)};
$('rowGo').onclick=finish;$('rowDel').onclick=()=>{const T=mineAt();closeRow();if(T)dropT(T)};
const copyText=async(t,ok)=>{try{await navigator.clipboard.writeText(t);say(ok)}catch{$('cpT').value=t;$('cp').showModal();$('cpT').select()}};
$('rowX').onclick=closeRow;$('copy').onclick=()=>{const x=items[sel];copyText(`[${x.row}행] ${x.n?x.n+': ':''}${x.t||x.d||x.s}`,'복사했습니다');unsel()};$('rowXl').onclick=()=>openXl(items[sel].row);
