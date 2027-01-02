// 오프라인 준비. 앱을 다시 볼 때마다 새 버전이 있는지 확인한다
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});
