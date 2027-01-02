// node script-reader/test/unit/run.js   (브라우저 시험까지: --browser)
const fs=require('fs'),path=require('path');const T=[];global.test=(n,f)=>T.push([n,f]);
const browser=process.argv.includes('--browser');for(const f of fs.readdirSync(__dirname).filter(f=>browser?f==='browser.js':/^t-.*\.js$/.test(f)).sort())require(path.join(__dirname,f));
(async()=>{let bad=0;for(const[n,f]of T)try{await f();console.log('  ok',n)}catch(e){bad++;console.log('FAIL',n,'\n',e.stack)}console.log(`${T.length-bad}/${T.length} 통과`);process.exit(bad?1:0)})();
