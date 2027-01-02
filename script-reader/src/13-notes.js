// ---- 의견 모아 보기와 내보내기
let nf='';
const allNotes=()=>{const ix=new Map(items.map((x,i)=>[x.row,i]));return Object.entries(notes()).map(([k,o])=>{const i=o.gone?undefined:ix.get(+k);return{k,o,i,row:o.row??+k,x:i===undefined?{n:o.n,t:o.t}:{n:items[i].n,t:items[i].t||items[i].d||items[i].s},ep:i===undefined?'':lab(epOf(i))}}).sort((a,b)=>(a.i??1e9)-(b.i??1e9)||a.row-b.row)};
const shown=()=>allNotes().filter(a=>(!opt.hideOk||!a.o.done)&&(!nf||(nf==='\0'?a.o.memo.trim():a.o.tags.includes(nf))));
const where=a=>a.i===undefined?`삭제된 줄 (이전 ${a.row}행)`:`${a.ep} ${a.row}행`;
const drawNotes=()=>{const A=allNotes().filter(a=>!opt.hideOk||!a.o.done),c=new Map;A.forEach(a=>a.o.tags.forEach(t=>c.set(t,(c.get(t)||0)+1)));const m=A.filter(a=>a.o.memo.trim()).length;if(nf&&nf!=='\0'&&!c.has(nf)||nf==='\0'&&!m)nf='';
 $('noteF').innerHTML=[['','전체',A.length],...[...c].map(([t,n])=>[t,t,n]),...(m?[['\0','메모 있음',m]]:[])].map(([v,l,n])=>`<button data-v="${v==='\0'?'memo':'t'+esc(v)}" aria-pressed="${nf===v}">${esc(l)} ${n}</button>`).join('');
 const any=allNotes().length;$('noteF').hidden=$('noteX').hidden=!any;const L=shown();$('expo').textContent=`${L.length}개 복사하기`;$('expo').disabled=!L.length;$('hideOk').checked=opt.hideOk;$('fmt').value=opt.fmt;
 $('noteL').innerHTML=L.map(a=>`<div class="nt"><button class="li" ${a.i===undefined?'disabled':`data-j="${a.i}"`}><small>${esc(where(a))}${a.x.n?' · '+esc(a.x.n):''}</small><br>${esc(a.x.t.slice(0,90))}</button>${mkd(a.o)}<footer><label><input type="checkbox" data-ok="${esc(a.k)}"${a.o.done?' checked':''}>처리함</label>${a.i===undefined?`<button data-del="${esc(a.k)}">지우기</button>`:''}</footer></div>`).join('')||`<p style="padding:20px 0">${any?'모두 처리했습니다':'아직 남긴 의견이 없습니다'}</p>`;
 $('tagE').innerHTML=opt.tags.map(t=>`<button data-rm="${esc(t)}" aria-label="${esc(t)} 분류 빼기">${esc(t)} ×</button>`).join('')};
$('bNote').onclick=()=>{if(!$('read').hidden)unsel();drawNotes();$('note').showModal();$('note').scrollTop=0};
$('noteF').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v===undefined)return;nf=v==='memo'?'\0':v.slice(1);drawNotes()};
$('noteL').onclick=e=>{const j=e.target.closest('[data-j]'),d=e.target.closest('[data-del]');if(j){const L=shown().filter(a=>a.i!==undefined).map(a=>({k:a.k,i:a.i}));$('note').close();startWalk('note',L,Math.max(0,L.findIndex(a=>a.i===+j.dataset.j)))}if(d){delete notes()[d.dataset.del];save();drawNotes()}};
$('noteL').onchange=e=>{const k=e.target.dataset.ok;if(!k)return;notes()[k].done=e.target.checked;save();setDone(k,e.target.checked);drawNotes();if($('read').hidden)again()};
$('hideOk').onchange=e=>{opt.hideOk=e.target.checked;apply();drawNotes()};$('fmt').onchange=e=>{opt.fmt=e.target.value;apply()};
$('tagE').onclick=e=>{const t=e.target.closest('[data-rm]')?.dataset.rm;if(t){opt.tags=opt.tags.filter(x=>x!==t);apply();drawNotes()}};
$('tagA').onclick=()=>{const t=$('tagN').value.trim();if(t&&!opt.tags.includes(t)){opt.tags=[...opt.tags,t];apply()}$('tagN').value='';drawNotes()};
const one=s=>String(s).replace(/\s*\n\s*/g,' ').trim();
const report=()=>{const L=shown(),d=new Date,day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 if(opt.fmt==='tsv'){const q=s=>{s=one(s).replace(/\t/g,' ');return/^[=+\-@]/.test(s)?"'"+s:s};return[['화','행','화자','대사','분류','메모','처리'],...L.map(a=>[a.ep||'삭제된 줄',a.row,a.x.n,a.x.t,a.o.tags.join(', '),a.o.memo,a.o.done?'처리함':''])].map(r=>r.map(q).join('\t')).join('\n')}
 const ln=(a,g)=>{const t=a.o.tags.filter(x=>x!==g);return`- ${where(a)}${a.x.n?' '+a.x.n:''}: "${one(a.x.t)}"${t.length?` [${t.join(', ')}]`:''}${a.o.memo.trim()?' → '+one(a.o.memo):''}${a.o.done?' (처리함)':''}`};let s=`${bk.name} 검토 의견 ${L.length}건 (${day})\n`;
 if(opt.fmt==='row')return s+'\n'+L.map(a=>ln(a)).join('\n');const G=new Map;L.forEach(a=>{const g=nf&&nf!=='\0'?nf:a.o.tags[0]||'메모';G.has(g)?G.get(g).push(a):G.set(g,[a])});for(const[g,A]of G)s+=`\n■ ${g} (${A.length})\n${A.map(a=>ln(a,g)).join('\n')}\n`;return s.trimEnd()};
$('expo').onclick=()=>copyText(report(),`의견 ${shown().length}개를 복사했습니다`);
