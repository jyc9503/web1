// ---- xlsx 읽기 (라이브러리 없이 zip + xml)
const unzip=async buf=>{const v=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder;let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('엑셀 파일이 아닙니다');
 let p=v.getUint32(e+16,true),n=v.getUint16(e+10,true);const m={};
 while(n--){const k=v.getUint16(p+28,true),off=v.getUint32(p+42,true);m[td.decode(u.subarray(p+46,p+46+k))]={z:v.getUint16(p+10,true),c:v.getUint32(p+20,true),off};p+=46+k+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
 return async f=>{const x=m[f];if(!x)return null;const s=x.off+30+v.getUint16(x.off+26,true)+v.getUint16(x.off+28,true),b=u.subarray(s,s+x.c);
  const t=x.z?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():td.decode(b);return new DOMParser().parseFromString(t,'text/xml')}};
const els=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const rich=n=>els(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('').replace(/_x000D_/g,'').replace(/\r\n?/g,'\n');
const csv=t=>{const R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c)q=true;else if(h===','){r.push(c);c=''}else if(h==='\n'){r.push(c);R.push(r);r=[];c=''}else if(h!=='\r')c+=h}r.push(c);R.push(r);return R};
// rows 의 merged: 세로 병합으로 비어 있는 칸 '행,열' -> 값이 있는 첫 행(모두 0부터)
// 결과: {names, hidden(숨긴 시트인지), rows(i)->[[셀...]...]} rows 의 인덱스 + 1 = 엑셀 행 번호
const parse=async buf=>{if(!buf?.byteLength)throw Error('빈 파일입니다');const h=new Uint8Array(buf,0,Math.min(4,buf.byteLength));
 if(h[0]===0xD0&&h[1]===0xCF)throw Error('암호나 문서보안이 걸린 파일, 옛 .xls 파일은 열 수 없습니다');
 if(h[0]!==0x50||h[1]!==0x4B){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{t=new TextDecoder('euc-kr').decode(buf)}if(t.slice(0,2000).includes('\0')||/[\x01-\x08]/.test(t.slice(0,2000)))throw Error('열 수 없는 파일입니다. 문서보안이 걸려 있는지 확인하세요.');const R=csv(t.replace(/^\ufeff/,''));return{names:['CSV'],rows:async()=>R}}
 const get=await unzip(buf),wb=await get('xl/workbook.xml'),rl=await get('xl/_rels/workbook.xml.rels');if(!wb||!rl)throw Error('엑셀 파일이 아닙니다');
 const ssx=await get('xl/sharedStrings.xml'),ss=ssx?els(ssx,'si').map(rich):[],rel={};els(rl,'Relationship').forEach(r=>rel[r.getAttribute('Id')]=r.getAttribute('Target'));
 const sh=els(wb,'sheet').map(s=>({n:s.getAttribute('name'),h:/hidden/i.test(s.getAttribute('state')||''),t:rel[[...s.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value]||''})).filter(s=>/worksheets/.test(s.t)),cache={};
 return{names:sh.map(s=>s.n),hidden:sh.map(s=>s.h),rows:async i=>{if(cache[i])return cache[i];const t=sh[i].t,x=await get(t[0]==='/'?t.slice(1):'xl/'+t),R=[];let rn=0;
  for(const r of els(x,'row')){rn=+r.getAttribute('r')||rn+1;const a=[];let cn=-1;for(const c of r.children){const ref=(c.getAttribute('r')||'').match(/^[A-Z]+/);cn=ref?[...ref[0]].reduce((s,h)=>s*26+h.charCodeAt()-64,0)-1:cn+1;const ty=c.getAttribute('t');const v=els(c,'v')[0]?.textContent??'';a[cn]=ty==='s'?ss[+v]??'':ty==='inlineStr'?rich(c):ty==='e'?'':v}R[rn-1]=a}
  const Q=Array.from(R,r=>Array.from(r||[],c=>c??'')),cn=s=>[...s].reduce((a,h)=>a*26+h.charCodeAt()-64,0)-1;Q.merged=new Map;for(const m of els(x,'mergeCell')){const a=(m.getAttribute('ref')||'').match(/^([A-Z]+)(\d+):[A-Z]+(\d+)$/);if(a)for(let r=+a[2];r<Math.min(+a[3],Q.length);r++)Q.merged.set(r+','+cn(a[1]),a[2]-1)}
  return cache[i]=Q}}};
// ---- 열 추측
const F=[['text','대사','읽을 본문'],['name','화자','화자가 없는 줄은 지문으로 표시됩니다'],['dir','지문·연출','없으면 선택하지 않아도 됩니다'],['type','텍스트 타입','화 제목, 장소, 선택지를 구분하는 열'],['show','표시 이름','화자와 다른 이름으로 나오는 줄이 있을 때만 선택하세요'],['scene','장면 구분','장면이 바뀌는 곳에서 화를 나눌 때 사용합니다'],['expr','표정','표정별 이미지를 쓸 때만 선택하세요'],['id','대사 ID','있으면 대본이 수정되어도 의견이 같은 대사에 남습니다']];
// 제목이 그 열에 얼마나 맞는가. 5 는 틀림없는 이름, 1 은 다른 것이 없을 때만
const RK={text:[[0,/대사\s*(수|량)|타입|유형|type|여부|총계|개수/i],[5,/^(대사|본문|텍스트|text|dialogue?|script|대본|내용|한국어|korean|kor?|kr)$/i],[3,/대사|텍스트|본문|text|dialog|script|한국어|korean|^kr$|^ko|내용/i]],
 name:[[1,/^(출력|표시)\s*이름$|^(display|output)[\s_]?name$/i],[2,/^녹음용\s*이름$/],[5,/^(화자|발화자|인물|캐릭터|talker|speaker|character|연출용\s*이름)$/i],[4,/^(이름|name|actor)$/i],[3,/화자|발화|캐릭터|이름|인물|speaker|talker|character|^name|actor/i]],
 dir:[[0,/이름/],[5,/지문/],[4,/^녹음용\s*(비고|메모)/],[1,/^연출용\s*(비고|메모)/],[3,/연출|상황|디렉|direction|비고|메모|note|memo/i]],
 type:[[5,/^((텍스트|대사|text|line)[\s_]*)?(타입|유형|type|종류|구분)$/i]],show:[[5,/^(출력|표시)\s*이름$|^(display|output)[\s_]?name$/i],[4,/^name$/i]],
 scene:[[3,/씬|장면|scene|챕터|chapter|에피소드|episode|스테이지|막/i]],expr:[[3,/표정|감정|emotion|face|expression/i]],
 id:[[3,/^(대사|텍스트|라인|고유|유나|yuna|text|line|string|dialog(ue)?|unique)?[\s_-]*(u?id|guid|key|키|아이디|고유\s*(번호|코드|값|키))$/i]]};
const rank=(k,h)=>{h=clean(h);if(!h||h.length>=30)return 0;const r=RK[k].find(x=>x[1].test(h))?.[0]||0;return k!=='id'&&r>1&&/(id|key|코드|번호|파일|사운드|voice)$/i.test(h)?1:r===3&&k!=='id'&&h.length>=8?2:r};
// 제목이 두세 줄에 나뉘어 있으면(자료형, 설명, 키 이름) 비어 있는 칸은 바로 위 줄들에서 찾는다
const heads=(R,h)=>{const H=R[h]||[],w=Math.max(H.length,...R.slice(Math.max(0,h-3),h).map(r=>r.length));return Array.from({length:w},(_,i)=>{for(let k=h;k>=0&&k>h-4;k--){const t=clean(R[k]?.[i]);if(t)return t.length<30?t:''}return''})};
const guessHead=R=>{let b=0,bs=0;R.slice(0,30).forEach((r,i)=>{const s=F.filter(([k])=>r.some(c=>rank(k,c)>1)).length;if(s===1&&!r.some(c=>F.some(([k])=>rank(k,c)>2)))return;if(s>bs){bs=s;b=i}});return bs?b:Math.max(0,R.findIndex(r=>r.filter(Boolean).length>1))};
// 텍스트 타입 -> 보여 주는 방식. 모르는 것은 보통 글이다
const KIND={CHAPTER:'ch',ENDING:'end',LOCATION:'loc',CAPTION:'cap',NARRATION:'cap',CHOICE:'ask',EMPTY:'memo',서머리:'sum',SUMMARY:'sum'},kindOf=v=>{const u=clean(v).toUpperCase();return Object.hasOwn(KIND,u)?KIND[u]:/^선택지\s*\d+$/.test(u)?'opt':''};
// 줄이 늘면 같이 밀리는 순번인가: 숫자만 있고 행 번호와 차이가 일정하거나 1씩 늘어난다. L=[[번호, 행]]
const serial=L=>{const N=L.filter(([v])=>/^\d{1,15}(\.0+)?$/.test(v));if(N.length<2||N.length<L.length*.95)return false;const c=new Map;let up=0;N.forEach(([v,r],i)=>{c.set(v-r,(c.get(v-r)||0)+1);if(i&&v-N[i-1][0]===1)up++});return Math.max(...c.values())>=N.length*.95||up>=(N.length-1)*.95};
// 대사 ID 열: 제목이 맞는 열 중 거의 채워지고 겹치지 않는 것. 제목으로 못 찾으면 값만 보고 고르되 순번은 뺀다
const guessId=(R,h,m)=>{const B=R.slice(h+1).map((r,i)=>[r,h+i+2]).filter(([r])=>m.text<0||clean(r[m.text])),used=new Set(Object.entries(m).filter(([k,v])=>k!=='id'&&v>=0).map(x=>x[1])),w=Math.max(0,...R.slice(h,h+300).map(r=>r.length)),named=RK.id[0][1],T=heads(R,h);if(!B.length)return-1;let b=-1,bs=0;
 for(let i=0;i<w;i++){if(used.has(i))continue;const t=T[i]||'',V=B.map(([r,n])=>[clean(r[i]),n]).filter(x=>x[0]),s=named.test(t)?3:/(^|[\s_-])(id|key)$|[a-z가-힣](ID|Id|Key|KEY|키)$|고유/.test(t)?2:1;
  // 제목이 분명하면 빈 칸과 겹침이 조금 있어도 쓴다. 겹친 번호는 쓰는 쪽(uniqId, locate)에서 하나씩 거른다
  const q=s===3?.9:.98;if(s<=bs||V.length<B.length*.9-(s===3)||new Set(V.map(x=>x[0])).size<V.length*q-(s===3)||V.some(x=>x[0].length>80))continue;
  if(s===1&&(V.length<5||V.length<B.length*.98||/번호|순번|순서|^no\.?$|^#$|index|order|시간|날짜|time|date/i.test(t)||V.some(x=>!/^[\w.:/#-]{2,40}$/.test(x[0]))||!V.every(x=>/\d/.test(x[0]))||serial(V)))continue;b=i;bs=s}return b};
// 열마다 값의 모양: n 값이 있는 줄, avg 평균 길이, ko 한글이 든 비율, num 숫자뿐인 비율, kind 텍스트 타입 값, uniq 서로 다른 값의 비율
const shape=(R,h,i)=>{let n=0,l=0,ko=0,num=0,kind=0;const S=new Set;for(let r=h+1;r<R.length;r++){const v=String(R[r][i]??'').trim();if(!v)continue;n++;l+=Math.min(v.length,200);if(/[가-힣]/.test(v))ko++;if(/^[\d.,\s-]+$/.test(v))num++;if(kindOf(v))kind++;S.add(v)}return{n,avg:n?l/n:0,ko:n?ko/n:0,num:n?num/n:0,kind:n?kind/n:0,uniq:n?S.size/n:0}};
const guess=(R,h)=>{const T=heads(R,h),w=Math.max(0,T.length,...R.slice(h,h+300).map(r=>r.length)),Z=Array.from({length:w},(_,i)=>shape(R,h,i)),m={},used=new Set,top=(k,ok)=>{let b=-1,bs=0;for(let i=0;i<w;i++){if(used.has(i))continue;const r=rank(k,T[i]);if(!r)continue;const s=r*ok(Z[i])+(Z[i].n?.5:-1);if(s>bs){bs=s;b=i}}m[k]=b;if(b>=0)used.add(b);return b};
 top('text',z=>z.num>.5||z.kind>.5?.1:1);if(m.text<0){let L=0,b=-1;Z.forEach((z,i)=>{const l=z.kind>.5?0:z.ko*z.n*z.avg;if(l>L){L=l;b=i}});m.text=b;if(b>=0)used.add(b)}
 const nt=Z[m.text]?.n||0;top('type',z=>z.kind>0&&z.uniq<.5||z.kind>.5?1:-9);
 // 화자 열은 대사 줄의 상당수에 값이 있다. 드물게 찬 열은 밀린다
 top('name',z=>z.n<nt*.05?.15:z.avg>20||z.num>.5?.2:1);
 m.show=-1;if(rank('name',T[m.name])>3)top('show',z=>z.n&&z.avg<=20?1:-9);
 for(const k of['dir','scene','expr'])top(k,z=>z.n?1:.2);m.id=guessId(R,h,m);return m};
// 이 시트가 대본이라고 확신할 수 있나: 대사와 화자를 제목으로 찾았고 값도 그렇게 생겼다
const sureOf=(R,c)=>{const T=heads(R,c.head),t=c.map.text<0?null:shape(R,c.head,c.map.text),n=c.map.name<0?null:shape(R,c.head,c.map.name);return!!t&&!!n&&rank('text',T[c.map.text])>4&&t.n>2&&t.avg>=5&&t.num<.3&&t.kind<.3&&t.uniq>.4&&rank('name',T[c.map.name])>1&&n.n>=t.n*.15&&n.avg<=20};
// 대본이 아닌 시트: 숨긴 것, 등장인물 목록 같은 것, 지난 것
const aux=(S,i)=>!!S.hidden?.[i]||/등장\s*인물|(인물|캐릭터)\s*(목록|리스트|표)|voice|effect|기능|리스트|백업|backup|(^|[^a-z])old([^a-z]|$)|구버전|목차/i.test(S.names[i]);
const look=async(S,i)=>{const M=S.looks||=new Map;if(!M.has(i))M.set(i,(async()=>{const R=await S.rows(i),h=guessHead(R),c={sheet:i,head:h,map:guess(R,h)},sure=sureOf(R,c);return{c,sure,n:(sure?1e6:0)+F.filter(([k])=>c.map[k]>=0&&rank(k,heads(R,h)[c.map[k]])>1).length*1e4+Math.min(R.length,9999)}})());return M.get(i)};
// 가장 대본 같은 시트와 열. 곁가지 시트는 다른 데서 못 찾았을 때만 본다
const best=async S=>{let b=null;for(const x of[false,true]){for(const i of S.names.map((_,i)=>i).filter(i=>aux(S,i)===x).slice(0,12)){let l;try{l=await look(S,i)}catch{continue}if(!b||l.n>b.n)b=l}if(b?.sure||b&&!x&&b.n%1e6>2e4)break}return b&&{cfg:structuredClone(b.c),sure:b.sure}};
// 예전 앱이 잘못 고른 설정인가: 대사 열이 '대사수'나 '텍스트 타입'이거나, 값이 CHAPTER 같은 타입 이름이나 숫자뿐이다
const wrong=(R,c)=>{const z=c.map.text<0?null:shape(R,c.head,c.map.text),t=heads(R,c.head)[c.map.text]||'';return!z||/대사\s*수|타입|유형|type/i.test(t)&&!rank('text',t)||z.n>0&&(z.kind>.8||z.num>.8)};
const repair=async(c,S)=>{let R;try{R=await S.rows(c.sheet)}catch{return c}if(!wrong(R,c))return c;const b=await best(S);return b?.sure?b.cfg:c};
