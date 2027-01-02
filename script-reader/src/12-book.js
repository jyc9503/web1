// ---- 작품 페이지: 소개, 등장인물, 화 목록
let rev=false,tab='E';
const title=E=>E.l+(E.t?'. '+E.t:'');
const book=()=>{const p=bk.home??bk.pos??0,c=epOf(p),nn=th().length,td=todo(),nc=dif?dif.chg.size+dif.nd:0,E=eps[c],k=lead(bk),im=$('eyeI');
 im.style.visibility='';im.src=k?ART[k]!==undefined?`img/art/${k}.webp`:`img/eye/${k}.webp`:`img/key/${key(bk)}.webp`;im.style.objectPosition=k?`${ART[k]??50}% 30%`:'50% 20%';
 paintUpd();$('bT').textContent=nice(bk.name);$('bS').textContent=`${num(len(items))}${p?` · ${pct(bk)}% 읽음`:''}`;$('bGo').hidden=!E;if(E)$('bGo').textContent=p?`${E.l} 이어보기`:'첫 화 보기';
 $('tE').setAttribute('aria-selected',tab==='E');$('tC').setAttribute('aria-selected',tab==='C');$('pE').hidden=tab!=='E';$('cast').hidden=tab!=='C';
 $('cast').innerHTML=bk.cast.map(n=>`<div>${av(n)}${esc(n)}</div>`).join('')||'<p>등장인물이 없습니다</p>';$('bN2').hidden=!nn;$('bN2').textContent=td?`처리할 의견 ${td}`:`의견 ${nn}`;$('bC2').hidden=!dif;$('bC2').textContent=`변경 ${nc}`;$('bC2').className=nn?'':'sp';
 $('eH').textContent=`총 ${eps.length}화`;$('eF').setAttribute('aria-pressed',!rev);$('eO').setAttribute('aria-pressed',rev);let last='';
 const R=eps.map((E,k)=>{const w={};let n=0,v=0;for(let i=E.s;i<E.e;i++){const x=items[i];if(x.n&&x.t)w[fk(x.n)]=(w[fk(x.n)]||0)+1;n+=at(i).length;if(dif?.chg.has(i))v++;v+=dif?.del.get(i)?.length||0}
  // 썸네일: 그 화에서 대사가 많은 인물. 앞 화와 같은 그림이 이어지면 다음으로 많은 인물을 쓴다
  const W=Object.entries(w).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),K=W.filter(kit),m=K.find(x=>x!==last)||K[0]||W.find(x=>x!==last)||W[0]||'';last=m;const f=kit(m),u=f?`img/eye/${f}.webp`:url(m),ok=bk.done?.includes(items[E.s].row),cur=k===c&&p>0;
  return`<button class="er${cur?' cur':ok?' ok':''}" data-k="${k}"><span class="th" style="background:${m?`hsl(${hue(m)} 22% 34%)`:'#4a4046'}">${esc([...m][0]||'')}${u?`<img src="${u}" alt="" loading="lazy">`:''}</span><span><b>${esc(title(E))}</b><small>${num(len(items.slice(E.s,E.e)))}${n?` · 의견 ${n}`:''}${v?` · 변경 ${v}`:''}</small></span><em>${cur?'읽는 중':ok?'읽음':''}</em></button>`});
 $('eps').innerHTML=(rev?R.reverse():R).join('')||'<p>표시할 대사가 없습니다. 더보기에서 읽을 열을 바꿔 보세요.</p>';bk.at2=E?title(E):'';show('book')};
const toBook=()=>{clearTimeout(sv);walk=back=null;cur='';book();save();const c=$('eps').querySelector('.cur');if(c&&c.getBoundingClientRect().top>innerHeight-120)c.scrollIntoView({block:'center'})};
$('eps').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const E=eps[+b.dataset.k],p=bk.home??bk.pos??0;delete bk.home;jump(p>=E.s&&p<E.e?p:E.s)};
$('bGo').onclick=()=>{const p=bk.home??bk.pos??0;delete bk.home;jump(p)};$('bHome').onclick=()=>{save();home()};$('bMore').onclick=()=>$('bSet').click();$('bN2').onclick=()=>openNotes();$('bC2').onclick=()=>changes();
const stay=f=>()=>{const y=scrollY;f();book();scrollTo(0,y)};$('eO').onclick=stay(()=>rev=true);$('eF').onclick=stay(()=>rev=false);$('tE').onclick=stay(()=>tab='E');$('tC').onclick=stay(()=>tab='C');$('cast').onclick=e=>{const f=e.target.closest('[data-f]');if(f)faces(f.dataset.f)};
const again=()=>{if($('read').hidden){const y=scrollY;$('text').innerHTML='';book();scrollTo(0,y)}else{const p=bk.pos||0;draw();jump(p)}};
const prog=()=>{const m=document.documentElement.scrollHeight-innerHeight;$('prog').style.width=(m>0?Math.min(1,scrollY/m)*100:100)+'%'};
let st,sv;addEventListener('scroll',()=>{if($('read').hidden||st)return;st=setTimeout(()=>{st=0;if($('read').hidden||!bk||!$('nav'))return;prog();const r=[...$('text').querySelectorAll('.r')].findLast(e=>e.getBoundingClientRect().top<=90);let i=r?+r.dataset.i:eps[ce].s;if($('nav').getBoundingClientRect().top<innerHeight){markDone();if(ce===eps.length-1)i=items.length-1}bk.pos=i;if(back!==null&&!walk&&Math.abs(i-hopAt)>40)settle();if(eps[ce]&&back===null)bk.at2=title(eps[ce]);clearTimeout(sv);sv=setTimeout(save,600)},150)},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden&&save());
$('back').onclick=toBook;
// 분류와 메모를 모두 비운 의견은 입력 창을 닫을 때 지운다. 고치는 중에 지우면 달린 답글이 떨어진다
let empty=null;const sweep=()=>{const e=empty;empty=null;if(!e||e.b!==bk||!bk)return;const o=bk.notes?.[e.s]?.[e.r];if(o&&!o.tags.length&&!o.memo.trim()){dropNote(e.s,e.r);TH=null;changed()}};
const unsel=()=>{sweep();$('text').querySelector('.on')?.classList.remove('on');$('row').hidden=true;$('noteB').inert=false};
const mineAt=()=>at(sel).find(T=>T.mine);
const paintTags=()=>{const o=notes()[items[sel].row],T=mineAt();$('tags').innerHTML=[...new Set([...opt.tags,...(o?.tags||[])])].map(t=>`<button data-t="${esc(t)}" aria-pressed="${!!o?.tags.includes(t)}">${esc(t)}</button>`).join('')};
// 이 줄의 의견. 내 것은 답글이나 처리 상태가 있을 때만 카드로 보이고, 평소에는 아래 분류와 메모가 그 자리를 맡는다
const drawRow=()=>{const A=at(sel),T=A.find(T=>T.mine),L=A.filter(x=>!x.mine||x.replies.length||x.st&&x.st!=='applied'||A.length>1),S=$('rowL').scrollTop;$('rowL').hidden=!L.length;$('row').classList.toggle('has',!!L.length);$('rowL').innerHTML=L.map(x=>card(x,{full:wide.matches,open:true})).join('');$('rowL').scrollTop=S;
 $('rowOk').hidden=!T||L.includes(T);$('rowOk').setAttribute('aria-pressed',!!T?.st);$('rowM').setAttribute('aria-label',L.length?'내 의견':'의견');paintTags()};
$('rowOk').onclick=()=>{const T=mineAt();if(T)judge(T.id,T.st?'':'applied')};
const seen=el=>{if(wide.matches)return;const o=el.getBoundingClientRect().bottom+16-$('row').getBoundingClientRect().top;if(o>0)scrollBy(0,o);rowY=scrollY};
const pick=el=>{unsel();sel=+el.dataset.i;el.classList.add('on');if(wide.matches&&walk?.t==='note'){walk=null;cur='';drawNotes();paintWalk()}const x=items[sel],a=eps[ce].s===sel;$('rowT').textContent=`엑셀 ${x.row}행${x.n?' · '+x.n:''}`;$('rowXl').hidden=!canXl();$('memo').value=notes()[x.row]?.memo||'';$('cut').hidden=!sel;$('cut').textContent=a?'앞 화와 합치기':'여기서 새 화';$('rowL').scrollTop=0;drawRow();$('row').hidden=false;$('noteB').inert=wide.matches;grow();seen(el)};
const grow=()=>{const m=$('memo');m.style.height='auto';m.style.height=Math.min(132,m.scrollHeight+2)+'px'};
let rowY=0;addEventListener('scroll',()=>{if(!wide.matches&&!$('row').hidden&&document.activeElement.tagName!=='TEXTAREA'&&Math.abs(scrollY-rowY)>60)unsel()},{passive:true});$('memo').onblur=()=>rowY=scrollY;
$('text').onclick=e=>{const g=e.target.closest('[data-e]');if(g){const d=+g.dataset.e;if(d>=0)markDone();if(d&&back!==null&&!walk)settle();return d?jump(eps[ce+d].s):toBook()}const f=e.target.closest('[data-f]');if(f)return faces(f.dataset.f);const r=e.target.closest('.r');if(!r||String(getSelection()))return;r.classList.contains('on')?unsel():pick(r)};
$('text').onkeydown=e=>{if(e.key==='Enter'&&e.target.classList.contains('r')){e.preventDefault();pick(e.target);$('tags').querySelector('button')?.focus()}};
$('row').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closeRow()}};
const closeRow=()=>{const i=sel;unsel();$('text').querySelector(`[data-i="${i}"]`)?.focus({preventScroll:true})};
// 의견은 누르는 즉시 저장한다. 분류도 메모도 없으면 지운다. 내용을 고치면 다시 처리할 의견이 된다
const edit=fn=>{const x=items[sel],N=notes(),had=N[x.row],o=had||{tags:[],memo:'',at:Date.now()},st=mineAt()?.st;fn(o);const full=o.tags.length||o.memo.trim();if(full||had){N[x.row]=o;touch(o,x);if(st&&full)setState(o.id,'')}empty=full?null:{b:bk,s:src.names[bk.cfg.sheet],r:x.row};
 TH=null;repaint();drawRow();const el=$('text').querySelector(`[data-i="${sel}"]`);if(el)seen(el);clearTimeout(sv);sv=setTimeout(save,300);changed()};
$('tags').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;edit(o=>o.tags=o.tags.includes(t)?o.tags.filter(y=>y!==t):[...o.tags,t]);[...$('tags').children].find(b=>b.dataset.t===t)?.focus({preventScroll:true})};
$('memo').oninput=e=>{edit(o=>o.memo=e.target.value);grow()};$('memo').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();closeRow()}};
$('cut').onclick=()=>{const r=items[sel].row,a=eps[ce].s===sel;bk.cuts={...bk.cuts,[r]:a?0:1};bk.pos=sel;resplit();say(a?'앞 화와 합쳤습니다':`여기부터 ${lab(ce)}입니다`)};
const copyText=async(t,ok)=>{try{await navigator.clipboard.writeText(t);say(ok)}catch{$('cpT').value=t;$('cp').showModal();$('cpT').select()}};
$('rowX').onclick=closeRow;$('copy').onclick=()=>{const x=items[sel];copyText(`[${x.row}행] ${x.n?x.n+': ':''}${x.t||x.d||x.s}`,'복사했습니다');unsel()};$('rowXl').onclick=()=>openXl(items[sel].row);
