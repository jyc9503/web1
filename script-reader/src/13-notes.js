// ---- 의견 모아 보기와 내보내기
let nf='',np='',nst='todo',cap=100;
const TAB=[['todo','처리 전',T=>!T.st],['hold','보류',T=>T.st==='hold'],['done','처리함',T=>fin(T)],['','전체',()=>true]];
const pass=T=>(!np||(np==='\0'?T.mine:!T.mine&&T.by===np))&&(!nf||(nf==='\0'?!!T.memo.trim():T.tags.includes(nf)));
const shown=()=>{const f=TAB.find(t=>t[0]===nst)[2];return th().filter(T=>pass(T)&&f(T)).sort((a,b)=>a.lost-b.lost)};
const txt=T=>T.i<0?T.snap:{n:items[T.i].n,t:items[T.i].t||items[T.i].d||items[T.i].s,row:items[T.i].row};
const where=T=>T.i<0?`이전 ${T.snap.row}행`:`${lab(epOf(T.i))} ${items[T.i].row}행`;
// PC: 의견 칸을 접거나 편다. 글이 다시 흘러도 읽던 줄은 제자리에 둔다
const fold=v=>{const R=$('read');if(!wide.matches||R.classList.contains('fold')===v)return;if(v){unsel();walk=null;cur='';drawNotes();paintWalk()}const el=[...$('text').querySelectorAll('.r')].find(e=>e.getBoundingClientRect().bottom>60),y=el?.getBoundingClientRect().top;opt.fold=v;apply();if(el&&!R.hidden)scrollBy(0,el.getBoundingClientRect().top-y)};
const drawNotes=()=>{if(cur)fold(false);const A=th(),by=[...new Set(A.filter(T=>!T.mine).map(T=>T.by))],mn=A.some(T=>T.mine),tg=[...new Set(A.flatMap(T=>T.tags))],mm=A.some(T=>T.memo.trim());
 if(np&&np!=='\0'&&!by.includes(np)||np==='\0'&&!mn)np='';if(nf&&nf!=='\0'&&!tg.includes(nf)||nf==='\0'&&!mm)nf='';
 const P=A.filter(pass);$('noteB').classList.toggle('nil',!A.length);$('noteB').querySelector('.keys').hidden=!A.some(T=>!T.st);$('noteT').hidden=!A.length;$('noteT').innerHTML=TAB.map(([v,l,f])=>`<button data-v="${v}" aria-pressed="${nst===v}">${l} <span>${P.filter(f).length}</span></button>`).join('');
 const sel=(L,v)=>L.map(([k,l])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(l)}</option>`).join('');
 // select 값에는 \0 을 쓸 수 없어 앞에 구분 글자를 붙인다
 $('noteP').innerHTML=sel([['','모든 사람'],...(mn?[['m','내 의견']]:[]),...by.map(n=>['n'+n,n])],np==='\0'?'m':np&&'n'+np);$('noteG').innerHTML=sel([['','모든 분류'],...tg.map(t=>['t'+t,t]),...(mm?[['m','메모 있음']]:[])],nf==='\0'?'m':nf&&'t'+nf);
 $('noteP').hidden=by.length+mn<2;$('noteG').hidden=tg.length+mm<2;$('noteF').hidden=$('noteP').hidden&&$('noteG').hidden||A.length<6&&!np&&!nf;
 const L=shown(),box=wide.matches?$('noteS'):$('note'),y=box.scrollTop,w=wide.matches;if(w)cap=Math.max(cap,L.findIndex(T=>T.id===cur)+20);let g=false;
 // 폰: 방금 받은 의견을 먼저 보여 준다
 const nw=w?0:L.filter(T=>fresh.has(T.id)&&!T.lost).length,V=nw&&nw<L.length?[...L].sort((a,b)=>(fresh.has(b.id)&&!b.lost)-(fresh.has(a.id)&&!a.lost)):L,sep=i=>V!==L&&(!i||i===nw)?`<h3 class="gh3">${i?'다른 의견':`새 의견 ${nw}`}</h3>`:'';
 $('noteL').innerHTML=V.slice(0,cap).map((T,i)=>{const h=T.lost&&!g?`<div class="lost"><b>대사를 찾지 못한 의견 ${L.filter(T=>T.lost).length}</b><small>대본에서 지워졌거나 크게 바뀐 대사입니다</small></div>`:'';g||=T.lost;return h+sep(i)+card(T,{quote:true,full:w&&T.id===cur,now:T.id===cur,plain:w&&T.id!==cur})}).join('')+(L.length>cap?`<button id="noteM">${L.length-cap}개 더 보기</button>`:'')||`<p class="none">${!A.length?'<b>의견이 없습니다</b>대사를 누르면 의견을 쓸 수 있습니다':nst==='todo'&&!np&&!nf?'처리할 의견이 없습니다':'해당하는 의견이 없습니다'}</p>`;box.scrollTop=y;
 $('tagE').innerHTML=opt.tags.map(t=>`<button data-rm="${esc(t)}" aria-label="${esc(t)} 분류 빼기">${esc(t)} ×</button>`).join('')};
const openNotes=()=>{if(!$('read').hidden)unsel();if(wide.matches){fold(false);if($('read').hidden){const p=bk.home??bk.pos??0;delete bk.home;jump(p)}return drawNotes()}cap=100;drawNotes();$('note').showModal();$('note').scrollTop=0};
$('bNote').onclick=()=>wide.matches?fold(!opt.fold):openNotes();
$('noteT').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v===undefined)return;nst=v;cap=100;if(cur&&!shown().some(T=>T.id===cur))cur='';drawNotes();[...$('noteT').children].find(b=>b.dataset.v===v)?.focus()};
$('noteP').onchange=e=>{const v=e.target.value;np=v==='m'?'\0':v.slice(1);drawNotes()};$('noteG').onchange=e=>{const v=e.target.value;nf=v==='m'?'\0':v.slice(1);drawNotes()};
$('tagE').onclick=e=>{const t=e.target.closest('[data-rm]')?.dataset.rm;if(t){opt.tags=opt.tags.filter(x=>x!==t);apply();drawNotes()}};
$('tagA').onclick=()=>{const t=$('tagN').value.trim();if(t&&!opt.tags.includes(t)){opt.tags=[...opt.tags,t];apply()}$('tagN').value='';drawNotes()};
const one=s=>String(s).replace(/\s*\n\s*/g,' ').trim();
const report=()=>{const L=shown(),team=L.some(T=>!T.mine),d=new Date,day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,nm=T=>T.by||'나',rp=T=>T.replies.map(r=>`${r.by||'나'}: ${one(r.text)}`);
 if(opt.fmt==='tsv'){const q=s=>{s=one(s).replace(/\t/g,' ');return/^[=+\-@]/.test(s)?"'"+s:s};return[['화','행','화자','대사','의견 낸 사람','분류','메모','처리','답글'],...L.map(T=>{const x=txt(T);return[T.lost?'찾지 못한 대사':lab(epOf(T.i)),x.row,x.n,x.t,nm(T),T.tags.join(', '),T.memo,STN[T.st]||'',rp(T).join(' / ')]})].map(r=>r.map(q).join('\t')).join('\n')}
 const ln=(T,g)=>{const t=T.tags.filter(x=>x!==g),x=txt(T);return`- ${where(T)}${x.n?' '+x.n:''}: "${one(x.t)}"${t.length?` [${t.join(', ')}]`:''}${T.memo.trim()?' → '+one(T.memo):''}${team?` (${nm(T)})`:''}${T.st?` (${STN[T.st]})`:''}${rp(T).map(r=>'\n  └ '+r).join('')}`};let s=`${bk.name} 검토 의견 ${L.length}건 (${day})\n`;
 if(opt.fmt==='row')return s+'\n'+L.map(T=>ln(T)).join('\n');const G=new Map;L.forEach(T=>{const g=nf&&nf!=='\0'?nf:T.tags[0]||'메모';G.has(g)?G.get(g).push(T):G.set(g,[T])});for(const[g,A]of G)s+=`\n■ ${g} (${A.length})\n${A.map(T=>ln(T,g)).join('\n')}\n`;return s.trimEnd()};
$('fmt').onchange=e=>{opt.fmt=e.target.value;apply()};$('expo').onclick=()=>{const n=shown().length;$('team').close();copyText(report(),`의견 ${n}개를 복사했습니다`)};
