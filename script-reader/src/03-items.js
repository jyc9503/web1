// ---- 행 -> 읽기 항목
const clean=s=>String(s??'').replace(/\\n|<br\s*\/?>/gi,'\n').replace(/<\/?[a-z][^<>]*>/gi,'').replace(/\{([가-힣 ]+)\}/g,'$1').trim();
const NAR=/^(나레이션|내레이션|해설|지문|narration|narrator|system|시스템|-)$/i;
// 예전에 저장한 열 설정에는 id 가 없다. 제목 줄에서 찾아 채운다
// 세로로 병합된 화자·장면·지문·표정은 대사가 있는 아래 줄에도 적용한다. 대사까지 병합된 줄은 채우지 않아 같은 대사가 되풀이되지 않는다
const build=(R,c)=>{c.map.id??=guessId(R,c.head,c.map);const out=[];let sc='';for(let i=c.head+1;i<R.length;i++){const own=k=>c.map[k]>=0?clean(R[i][c.map[k]]):'',t=own('text'),g=k=>{const v=own(k),f=!v&&t&&k!=='id'&&c.map[k]>=0?R.merged?.get(i+','+c.map[k]):undefined;return f>c.head?clean(R[f][c.map[k]]):v};const d=g('dir'),s=g('scene');let n=g('name').replace(/\s+/g,' ');const ns=s&&s!==sc?s:'';if(!t&&!d&&!ns)continue;if(ns)sc=s;if(NAR.test(n))n='';out.push({row:i+1,id:g('id').slice(0,80),t,d,n,e:g('expr'),s:ns})}return out};
// ---- 버전 비교
const sig=x=>[x.n,x.t,x.d,x.s].join('\u0001');
const grams=s=>{const m=new Map,t=s.replace(/\s/g,'');for(let i=0;i<Math.max(1,t.length-1);i++){const g=t.slice(i,i+2);m.set(g,(m.get(g)||0)+1)}return m};
const alike=(a,b)=>{let c=0,t=0;for(const[g,n]of a){t+=n;c+=Math.min(n,b.get(g)||0)}for(const n of b.values())t+=n;return t?2*c/t:0};
// 표 DP 로 점수가 가장 큰 순서 유지 짝짓기
const align=(n,m,sc)=>{const W=m+1,D=new Float32Array((n+1)*W);for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--){const s=sc(i,j);D[i*W+j]=Math.max(D[(i+1)*W+j],D[i*W+j+1],s?s+D[(i+1)*W+j+1]:0)}const P=[];let i=0,j=0;while(i<n&&j<m){const v=D[i*W+j],s=sc(i,j);if(s&&Math.abs(v-s-D[(i+1)*W+j+1])<1e-3){P.push([i++,j++])}else if(v===D[(i+1)*W+j])i++;else j++}return P};
// 글만 보고 짝짓기
const pairText=(A,B)=>{const a=A.map(sig),b=B.map(sig),pair=new Map,mod=[];
 const walk=(i,ie,j,je)=>{while(i<ie&&j<je&&a[i]===b[j])pair.set(i++,j++);while(i<ie&&j<je&&a[ie-1]===b[je-1])pair.set(--ie,--je);if(i===ie||j===je)return;
  const c=new Map;for(let k=i;k<ie;k++){const o=c.get(a[k])||[0,0,0,0];o[0]++;o[2]=k;c.set(a[k],o)}for(let k=j;k<je;k++){const o=c.get(b[k]);if(o){o[1]++;o[3]=k}}
  const U=[...c.values()].filter(o=>o[0]===1&&o[1]===1),T=[],pv=new Map;for(const o of U){let l=0,h=T.length;while(l<h){const m=l+h>>1;T[m][3]<o[3]?l=m+1:h=m}pv.set(o,T[l-1]);T[l]=o}
  if(T.length){const L=[];for(let o=T[T.length-1];o;o=pv.get(o))L.unshift(o);for(const o of L){walk(i,o[2],j,o[3]);pair.set(o[2],o[3]);i=o[2]+1;j=o[3]+1}return walk(i,ie,j,je)}
  const n=ie-i,m=je-j;if(n*m>1e6)return;const eq=align(n,m,(x,y)=>a[i+x]===b[j+y]?1:0);
  if(eq.length){let pi=i,pj=j;for(const[x,y]of[...eq,[n,m]]){fuzzy(pi,i+x,pj,j+y);if(x<n)pair.set(i+x,j+y);pi=i+x+1;pj=j+y+1}}else fuzzy(i,ie,j,je)};
 const fuzzy=(i,ie,j,je)=>{const n=ie-i,m=je-j;if(n<=0||m<=0||n*m>2e5)return;const tx=x=>x.t||x.d||x.s,ga=A.slice(i,ie).map(x=>grams(tx(x))),gb=B.slice(j,je).map(x=>grams(tx(x))),S=new Float32Array(n*m);
  for(let x=0;x<n;x++)for(let y=0;y<m;y++){const s=alike(ga[x],gb[y]),q=A[i+x].n===B[j+y].n;S[x*m+y]=s>=.35?s+(q?.1:0):n===m&&x===y&&q&&A[i+x].n?.15:0}
  for(const[x,y]of align(n,m,(x,y)=>S[x*m+y])){pair.set(i+x,j+y);mod.push([i+x,j+y])}};
 walk(0,a.length,0,b.length);return{pair,mod}};
const lineTx=x=>x.t||x.d||x.s,uniqId=L=>{const m=new Map;L.forEach((x,i)=>x.id&&m.set(x.id,m.has(x.id)?-1:i));for(const[k,i]of m)if(i<0)m.delete(k);return m};
// 대사 ID 로 짝짓기. 글이 딴판인데 원래 글이 다른 ID 에 그대로 있는 줄이 많으면 밀리는 번호로 보고 쓰지 않는다
const pairId=(A,B)=>{const b=uniqId(B),T=new Set(B.map(lineTx)),P=[];let far=0,slid=0;for(const[k,x]of uniqId(A)){const y=b.get(k);if(y===undefined)continue;P.push([x,y]);const t=lineTx(A[x]),u=lineTx(B[y]);if(t!==u&&t.length>3&&alike(grams(t),grams(u))<.35){far++;if(T.has(t))slid++}}return far&&slid*2>far?[]:P.sort((p,q)=>p[0]-q[0])};
const compare=(A,B)=>{const pair=new Map,mod=[],P=pairId(A,B),ua=P.length?uniqId(A):new Map,ub=P.length?uniqId(B):ua,hit=new Set;for(const[x,y]of P){pair.set(x,y);hit.add(y);if(sig(A[x])!==sig(B[y]))mod.push([x,y])}
 // 순서가 그대로인 ID 짝을 말뚝으로 삼고, 그 사이에 남은 줄만 글로 짝짓는다. ID 가 없으면 전체가 한 구간이다
 const T=[],pv=new Map;for(const o of P){let l=0,h=T.length;while(l<h){const m=l+h>>1;T[m][1]<o[1]?l=m+1:h=m}pv.set(o,T[l-1]);T[l]=o}const L=[];for(let o=T[T.length-1];o;o=pv.get(o))L.push(o);L.reverse().push([A.length,B.length]);
 let i=0,j=0;for(const[x,y]of L){const p=[],q=[];for(;i<x;i++)if(!pair.has(i))p.push(i);for(;j<y;j++)if(!hit.has(j))q.push(j);i=x+1;j=y+1;if(!p.length||!q.length)continue;const r=pairText(p.map(k=>A[k]),q.map(k=>B[k])),M=new Set(r.mod.map(m=>m[0]));
  // ID 가 서로 다른 두 줄은 글이 많이 닮았을 때만 같은 줄로 본다
  for(const[u,v]of r.pair){const a=A[p[u]],b=B[q[v]];if(M.has(u)){if(ua.has(a.id)&&ub.has(b.id)&&alike(grams(lineTx(a)),grams(lineTx(b)))<.6)continue;mod.push([p[u],q[v]])}pair.set(p[u],q[v])}}
 const chg=new Map,del=new Map,rows=new Map,got=new Set(pair.values());for(const[x,y]of pair)rows.set(A[x].row,B[y].row);for(const[x,y]of mod)chg.set(y,A[x]);B.forEach((_,y)=>{if(!got.has(y))chg.set(y,null)});
 let at=0,nd=0;A.forEach((x,i)=>{if(pair.has(i))at=pair.get(i)+1;else{nd++;del.has(at)?del.get(at).push(x):del.set(at,[x])}});
 return{A,B,pair,rows,chg,del,nm:mod.length,na:chg.size-mod.length,nd}};
// 새 버전에서 밀린 행에 맞춰 의견, 위치, 나눈 화를 옮긴다
// 찾는 단서(글, ID)가 바뀌었으면 새 줄의 것으로 고친다. 시각을 지금으로 하면 다른 기기에서 나중에 고친 메모를 덮으므로 1만 올린다
const follow=(v,x)=>{if(!v.id||!x)return v;const t=lineTx(x);return v.n===x.n&&v.t===t&&(x.id?v.lid===x.id:v.r===x.row)?v:{...v,n:x.n,t,lid:x.id||v.lid||'',r:x.row,upd:(v.upd||0)+1}};
const migrate=(D,from,to)=>{Share.core.tidy(bk);const at=new Map(D.B.map(x=>[x.row,x]));const o=(bk.notes||{})[from]||{},n={};for(const k in o){const v=o[k];if(v.gone||!D.rows.has(+k))n[v.gone?k:`x${k}-${Date.now()}`]={...v,gone:true,row:v.row??+k};else n[D.rows.get(+k)]=follow(v,at.get(D.rows.get(+k)))}bk.notes={...bk.notes};delete bk.notes[from];for(const[k,v]of Object.entries(bk.notes[to]||{}))n[v.gone?k:`x${k}-${v.id}`]={...v,gone:true,row:v.row??+k};bk.notes[to]=n;Share.core.mark(bk,to);
 const c={};for(const k in bk.cuts||{})if(D.rows.has(+k))c[D.rows.get(+k)]=bk.cuts[k];bk.cuts=c;bk.done=(bk.done||[]).map(k=>D.rows.get(k)).filter(Boolean);let p=Math.min(bk.pos||0,D.A.length-1);while(p>0&&!D.pair.has(p))p--;bk.pos=D.pair.get(p)??0;bk.pend=false};
const mid=(a,b)=>{const x=[...a],y=[...b];let i=0,j=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;while(j<x.length-i&&j<y.length-i&&x[x.length-1-j]===y[y.length-1-j])j++;const f=(z,t)=>{const m=z.slice(i,z.length-j).join('');return esc(z.slice(0,i).join(''))+(m?`<${t}>${esc(m)}</${t}>`:'')+esc(z.slice(z.length-j).join(''))};return[f(x,'del'),f(y,'ins')]};
const was=(o,x)=>[o.n!==x.n?`이전 화자: ${esc(o.n||'없음')}`:'',o.t!==x.t?`이전: ${mid(o.t,x.t)[0]||'(없음)'}`:'',o.d!==x.d?`이전 지문: ${mid(o.d,x.d)[0]||'(없음)'}`:'',o.s!==x.s?`이전 장면: ${esc(o.s||'없음')}`:''].filter(Boolean).join('<br>');
// ---- 예시
const S=[['장면','화자','표정','대사','지문'],['1장. 막차','','','비가 그친 승강장에는 아무도 없었다. 전광판만 혼자 깜빡였다.',''],['','서윤','','…막차, 간 거 아니지?','우산을 털며 계단을 내려온다'],['','도하','','안 갔어. 아직은.',''],['','서윤','놀람','깜짝이야! 언제부터 거기 있었어?',''],['','도하','','네가 전광판한테 말 걸 때부터.',''],['','','','멀리서 선로가 낮게 울리기 시작했다.',''],['','서윤','','저거, 우리가 탈 열차 맞아?',''],['','도하','','글쎄. 시간표에는 없는 열차인데.','전광판의 글자가 하나씩 꺼진다'],['2장. 빈 객차','','','문이 열렸다. 안쪽은 이상할 만큼 따뜻했다.',''],['','역무원','','표는 내릴 때 받겠습니다.','모자를 깊이 눌러쓴 채'],['','서윤','','어디서 내리는데요?',''],['','역무원','','그건 손님이 정하시는 거지요.','']];
const sample={id:'sample',name:'막차',sample:true};
