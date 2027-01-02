// ---- xlsx 읽기 (라이브러리 없이 zip + xml)
const unzip=async buf=>{const v=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder;let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('엑셀 파일이 아닙니다');
 let p=v.getUint32(e+16,true),n=v.getUint16(e+10,true);const m={};
 while(n--){const k=v.getUint16(p+28,true),off=v.getUint32(p+42,true);m[td.decode(u.subarray(p+46,p+46+k))]={z:v.getUint16(p+10,true),c:v.getUint32(p+20,true),off};p+=46+k+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
 return async f=>{const x=m[f];if(!x)return null;const s=x.off+30+v.getUint16(x.off+26,true)+v.getUint16(x.off+28,true),b=u.subarray(s,s+x.c);
  const t=x.z?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():td.decode(b);return new DOMParser().parseFromString(t,'text/xml')}};
const els=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const rich=n=>els(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('').replace(/_x000D_/g,'').replace(/\r\n?/g,'\n');
const csv=t=>{const R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c)q=true;else if(h===','){r.push(c);c=''}else if(h==='\n'){r.push(c);R.push(r);r=[];c=''}else if(h!=='\r')c+=h}r.push(c);R.push(r);return R};
// 결과: {names, rows(i)->[[셀...]...]} rows 의 인덱스 + 1 = 엑셀 행 번호
const parse=async buf=>{const h=new Uint8Array(buf,0,Math.min(4,buf.byteLength));
 if(h[0]===0xD0&&h[1]===0xCF)throw Error('암호나 문서보안이 걸린 파일, 옛 .xls 파일은 열 수 없습니다');
 if(h[0]!==0x50||h[1]!==0x4B){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{t=new TextDecoder('euc-kr').decode(buf)}if(t.slice(0,2000).includes('\0')||/[\x01-\x08]/.test(t.slice(0,2000)))throw Error('열 수 없는 파일입니다. 문서보안이 걸려 있는지 확인하세요.');const R=csv(t.replace(/^\ufeff/,''));return{names:['CSV'],rows:async()=>R}}
 const get=await unzip(buf),wb=await get('xl/workbook.xml'),rl=await get('xl/_rels/workbook.xml.rels');if(!wb||!rl)throw Error('엑셀 파일이 아닙니다');
 const ssx=await get('xl/sharedStrings.xml'),ss=ssx?els(ssx,'si').map(rich):[],rel={};els(rl,'Relationship').forEach(r=>rel[r.getAttribute('Id')]=r.getAttribute('Target'));
 const sh=els(wb,'sheet').map(s=>({n:s.getAttribute('name'),t:rel[[...s.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value]||''})).filter(s=>/worksheets/.test(s.t)),cache={};
 return{names:sh.map(s=>s.n),rows:async i=>{if(cache[i])return cache[i];const t=sh[i].t,x=await get(t[0]==='/'?t.slice(1):'xl/'+t),R=[];let rn=0;
  for(const r of els(x,'row')){rn=+r.getAttribute('r')||rn+1;const a=[];let cn=-1;for(const c of r.children){const ref=(c.getAttribute('r')||'').match(/^[A-Z]+/);cn=ref?[...ref[0]].reduce((s,h)=>s*26+h.charCodeAt()-64,0)-1:cn+1;const ty=c.getAttribute('t');const v=els(c,'v')[0]?.textContent??'';a[cn]=ty==='s'?ss[+v]??'':ty==='inlineStr'?rich(c):ty==='e'?'':v}R[rn-1]=a}
  return cache[i]=Array.from(R,r=>Array.from(r||[],c=>c??''))}}};
// ---- 열 추측
const F=[['text','대사','읽을 본문',/대사|텍스트|본문|text|dialog|script|한국어|korean|^kr$|^ko|내용/i],['name','화자','화자가 없는 줄은 지문으로 표시됩니다',/화자|발화|캐릭터|이름|인물|speaker|character|^name|actor/i],['dir','지문·연출','없으면 선택하지 않아도 됩니다',/지문|연출|상황|디렉|direction|비고|메모|note/i],['scene','장면 구분','장면이 바뀌는 곳에서 화를 나눌 때 사용합니다',/씬|장면|scene|챕터|chapter|에피소드|episode|스테이지|막/i],['expr','표정','표정별 이미지를 쓸 때만 선택하세요',/표정|감정|emotion|face|expression/i]];
const hit=(h,re)=>re.test(h)?(/(id|key|코드|번호|파일|사운드|voice)$/i.test(h.trim())?1:h.trim().length<8?3:2):0;
const guessHead=R=>{let b=0,bs=0;R.slice(0,30).forEach((r,i)=>{const s=F.filter(f=>r.some(c=>c.length<30&&hit(c,f[3])>1)).length;if(s>bs){bs=s;b=i}});return bs?b:Math.max(0,R.findIndex(r=>r.filter(Boolean).length>1))};
const guess=(R,h)=>{const H=R[h]||[],m={},used=new Set,body=R.slice(h+1,h+300),w=Math.max(0,...R.slice(h,h+300).map(r=>r.length)),fill=i=>body.some(r=>r[i]);
 for(const[k,,,re]of F){let b=-1,bs=0;for(let i=0;i<w;i++){const s=used.has(i)?0:hit(H[i]||'',re)+(fill(i)?.5:-1);if(s>bs&&hit(H[i]||'',re)){bs=s;b=i}}
  if(k==='text'&&b<0){let L=0;for(let i=0;i<w;i++){const l=body.reduce((s,r)=>s+(/[가-힣]/.test(r[i]||'')?r[i].length:0),0);if(l>L){L=l;b=i}}}
  m[k]=b;if(b>=0)used.add(b)}return m};
