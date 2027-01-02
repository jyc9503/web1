// ---- 작품 페이지: 소개, 등장인물, 화 목록
let rev=false,tab='E';
const title=E=>E.l+(E.t?'. '+E.t:'');
const book=()=>{const p=bk.home??bk.pos??0,c=epOf(p),N=notes(),nn=Object.keys(N).length,nc=dif?dif.chg.size+dif.nd:0,E=eps[c],k=lead(bk),im=$('eyeI');
 im.style.visibility='';im.src=k?ART[k]!==undefined?`img/art/${k}.webp`:`img/eye/${k}.webp`:`img/key/${key(bk)}.webp`;im.style.objectPosition=k?`${ART[k]??50}% 30%`:'50% 20%';
 $('bT').textContent=nice(bk.name);$('bS').textContent=`${num(len(items))}${p?` · ${pct(bk)}% 읽음`:''}`;$('bGo').hidden=!E;if(E)$('bGo').textContent=p?`${E.l} 이어보기`:'첫 화 보기';
 $('tE').setAttribute('aria-selected',tab==='E');$('tC').setAttribute('aria-selected',tab==='C');$('pE').hidden=tab!=='E';$('cast').hidden=tab!=='C';
 $('cast').innerHTML=bk.cast.map(n=>`<div>${av(n)}${esc(n)}</div>`).join('')||'<p>등장인물이 없습니다</p>';$('bN2').hidden=!nn;$('bN2').textContent=`의견 ${nn}`;$('bC2').hidden=!dif;$('bC2').textContent=`변경 ${nc}`;$('bC2').className=nn?'':'sp';
 $('eH').textContent=`총 ${eps.length}화`;$('eF').setAttribute('aria-pressed',!rev);$('eO').setAttribute('aria-pressed',rev);let last='';
 const R=eps.map((E,k)=>{const w={};let n=0,v=0;for(let i=E.s;i<E.e;i++){const x=items[i];if(x.n&&x.t)w[fk(x.n)]=(w[fk(x.n)]||0)+1;if(N[x.row])n++;if(dif?.chg.has(i))v++;v+=dif?.del.get(i)?.length||0}
  // 썸네일: 그 화에서 대사가 많은 인물. 앞 화와 같은 그림이 이어지면 다음으로 많은 인물을 쓴다
  const W=Object.entries(w).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),K=W.filter(kit),m=K.find(x=>x!==last)||K[0]||W.find(x=>x!==last)||W[0]||'';last=m;const f=kit(m),u=f?`img/eye/${f}.webp`:url(m),ok=bk.done?.includes(items[E.s].row),cur=k===c&&p>0;
  return`<button class="er${cur?' cur':ok?' ok':''}" data-k="${k}"><span class="th" style="background:${m?`hsl(${hue(m)} 22% 34%)`:'#4a4046'}">${esc([...m][0]||'')}${u?`<img src="${u}" alt="" loading="lazy">`:''}</span><span><b>${esc(title(E))}</b><small>${num(len(items.slice(E.s,E.e)))}${n?` · 의견 ${n}`:''}${v?` · 변경 ${v}`:''}</small></span><em>${cur?'읽는 중':ok?'읽음':''}</em></button>`});
 $('eps').innerHTML=(rev?R.reverse():R).join('')||'<p>표시할 대사가 없습니다. 더보기에서 읽을 열을 바꿔 보세요.</p>';bk.at2=E?title(E):'';show('book')};
const toBook=()=>{clearTimeout(sv);walk=back=null;book();save();const c=$('eps').querySelector('.cur');if(c&&c.getBoundingClientRect().top>innerHeight-120)c.scrollIntoView({block:'center'})};
$('eps').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const E=eps[+b.dataset.k],p=bk.home??bk.pos??0;delete bk.home;jump(p>=E.s&&p<E.e?p:E.s)};
$('bGo').onclick=()=>{const p=bk.home??bk.pos??0;delete bk.home;jump(p)};$('bHome').onclick=()=>{save();home()};$('bMore').onclick=()=>$('bSet').click();$('bN2').onclick=()=>$('bNote').click();$('bC2').onclick=()=>changes();
const stay=f=>()=>{const y=scrollY;f();book();scrollTo(0,y)};$('eO').onclick=stay(()=>rev=true);$('eF').onclick=stay(()=>rev=false);$('tE').onclick=stay(()=>tab='E');$('tC').onclick=stay(()=>tab='C');$('cast').onclick=e=>{const f=e.target.closest('[data-f]');if(f)faces(f.dataset.f)};
const again=()=>{if($('read').hidden){const y=scrollY;$('text').innerHTML='';book();scrollTo(0,y)}else{const p=bk.pos||0;draw();jump(p)}};
const prog=()=>{const m=document.documentElement.scrollHeight-innerHeight;$('prog').style.width=(m>0?Math.min(1,scrollY/m)*100:100)+'%'};
let st,sv;addEventListener('scroll',()=>{if($('read').hidden||st)return;st=setTimeout(()=>{st=0;if($('read').hidden||!bk||!$('nav'))return;prog();const r=[...$('text').querySelectorAll('.r')].findLast(e=>e.getBoundingClientRect().top<=90);let i=r?+r.dataset.i:eps[ce].s;if($('nav').getBoundingClientRect().top<innerHeight){markDone();if(ce===eps.length-1)i=items.length-1}bk.pos=i;if(back!==null&&!walk&&Math.abs(i-hopAt)>40)settle();if(eps[ce]&&back===null)bk.at2=title(eps[ce]);clearTimeout(sv);sv=setTimeout(save,600)},150)},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden&&save());
$('back').onclick=toBook;
const unsel=()=>{$('text').querySelector('.on')?.classList.remove('on');$('row').hidden=true};
const paintTags=()=>{const o=notes()[items[sel].row];$('tags').innerHTML=[...new Set([...opt.tags,...(o?.tags||[])])].map(t=>`<button data-t="${esc(t)}" aria-pressed="${!!o?.tags.includes(t)}">${esc(t)}</button>`).join('');$('rowOk').hidden=!o;$('rowOk').setAttribute('aria-pressed',!!o?.done)};
$('rowOk').onclick=()=>{const k=items[sel].row;setDone(k,!notes()[k].done);paintTags()};
const seen=el=>{const o=el.getBoundingClientRect().bottom+16-$('row').getBoundingClientRect().top;if(o>0)scrollBy(0,o);rowY=scrollY};
const pick=(el)=>{unsel();sel=+el.dataset.i;el.classList.add('on');const x=items[sel],at=eps[ce].s===sel;$('rowT').textContent=`엑셀 ${x.row}행${x.n?' · '+x.n:''}`;paintTags();$('memo').value=notes()[x.row]?.memo||'';$('cut').hidden=!sel;$('cut').textContent=at?'앞 화와 합치기':'여기서 새 화';$('row').hidden=false;seen(el)};
let rowY=0;addEventListener('scroll',()=>{if(!$('row').hidden&&document.activeElement!==$('memo')&&Math.abs(scrollY-rowY)>60)unsel()},{passive:true});$('memo').onblur=()=>rowY=scrollY;
$('text').onclick=e=>{const g=e.target.closest('[data-e]');if(g){const d=+g.dataset.e;if(d>=0)markDone();if(d&&back!==null&&!walk)settle();return d?jump(eps[ce+d].s):toBook()}const f=e.target.closest('[data-f]');if(f)return faces(f.dataset.f);const r=e.target.closest('.r');if(!r||String(getSelection()))return;r.classList.contains('on')?unsel():pick(r)};
$('text').onkeydown=e=>{if(e.key==='Enter'&&e.target.classList.contains('r')){e.preventDefault();pick(e.target);$('tags').querySelector('button')?.focus()}};
$('row').onkeydown=e=>{if(e.key==='Escape')closeRow()};
const closeRow=()=>{const i=sel;unsel();$('text').querySelector(`[data-i="${i}"]`)?.focus({preventScroll:true})};
// 의견은 누르는 즉시 저장한다. 분류도 메모도 없으면 지운다
const edit=fn=>{const x=items[sel],N=notes(),o=N[x.row]||{tags:[],memo:'',at:Date.now()};fn(o);Object.assign(o,{n:x.n,t:x.t||x.d||x.s,done:false});if(o.tags.length||o.memo.trim())N[x.row]=o;else delete N[x.row];const el=$('text').querySelector(`[data-i="${sel}"]`);el.outerHTML=html(x,sel);const ne=$('text').querySelector(`[data-i="${sel}"]`);ne.classList.add('on');seen(ne);clearTimeout(sv);sv=setTimeout(save,300)};
$('tags').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;edit(o=>o.tags=o.tags.includes(t)?o.tags.filter(y=>y!==t):[...o.tags,t]);paintTags();[...$('tags').children].find(b=>b.dataset.t===t)?.focus()};
$('memo').oninput=e=>{edit(o=>o.memo=e.target.value);paintTags()};$('memo').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)closeRow()};
$('cut').onclick=()=>{const r=items[sel].row,at=eps[ce].s===sel;bk.cuts={...bk.cuts,[r]:at?0:1};bk.pos=sel;resplit();say(at?'앞 화와 합쳤습니다':`여기부터 ${lab(ce)}입니다`)};
const copyText=async(t,ok)=>{try{await navigator.clipboard.writeText(t);say(ok)}catch{$('cpT').value=t;$('cp').showModal();$('cpT').select()}};
$('rowX').onclick=closeRow;$('copy').onclick=()=>{const x=items[sel];copyText(`[${x.row}행] ${x.n?x.n+': ':''}${x.t||x.d||x.s}`,'복사했습니다');unsel()};
