// on the emulator: the siddur opens, hands over its list, and a reminder due in a few seconds really pops up
const WebSocket=require('ws'),{execSync}=require('child_process');const sh=c=>execSync('adb shell '+c,{timeout:30000}).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let bad=0;const ok=(n,v)=>{console.log((v?'PASS ':'FAIL ')+n);if(!v)bad++};let pg;for(let i=0;i<20&&!pg;i++){try{pg=(await(await fetch('http://127.0.0.1:9222/json')).json()).find(x=>x.type==='page')}catch(e){}await wait(2000)}
const ws=new WebSocket(pg.webSocketDebuggerUrl);await new Promise(r=>ws.on('open',r));let id=0;const Q={};ws.on('message',m=>{m=JSON.parse(m);if(Q[m.id])Q[m.id](m.result)});const ev=e=>new Promise(r=>{Q[++id]=r;ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:e,awaitPromise:true,returnByValue:true}}))}).then(r=>r.result&&r.result.value);
for(let i=0;i<20&&!await ev("!!document.querySelector('.hero')");i++)await wait(1500);
console.log(await ev('location.href+" "+navigator.userAgent'));ok('siddur opened',await ev("!!document.querySelector('.hero')"));ok('list ready',await ev('reminders().length>60'));ok('notifications allowed',await ev('Phone.allowed()'));
const al=sh('dumpsys alarm');ok('next reminder is in the clock',/com\.siddur\.edothamizrach/.test(al));console.log((al.match(/.*RTC_WAKEUP.*siddur[^]*?\n\n/)||[''])[0].slice(0,500));
await ev("(()=>{const L=[{t:Date.now()+12000,id:'x1',a:'הלילה: ברכת הלבנה',b:'אפשר לברך מהשעה 17:43. הזמן האחרון הוא ליל ט״ו בחודש.',go:'moon'},{t:Date.now()+45000,id:'x2',a:'ספירת העומר',b:'הלילה סופרים 20 יום לעומר, שהם שני שבועות ושישה ימים.',go:'omer'}];reminders=()=>L;syncRing()})()");
sh('input keyevent HOME');await wait(20000);let n=sh('dumpsys notification --noredact');ok('first popped up with the app in the background',n.includes('הלילה: ברכת הלבנה'));ok('second not early',!n.includes('הלילה סופרים 20'));
await wait(32000);n=sh('dumpsys notification --noredact');ok('second followed by itself',n.includes('הלילה סופרים 20'));
// the Sunday reminder: waits while the phone is locked, counts from the opening, comes once
ok('Sunday reminder in the list',await ev("reminders().filter(x=>x.after).length>45"));
sh('locksettings set-pin 1234');sh('input keyevent SLEEP');await wait(3000);
const seen=()=>sh('dumpsys notification --noredact').includes('איגרת הרמב״ן ופרק כ״ז'),run=()=>/ServiceRecord.*Watch/.test(sh('dumpsys activity services com.siddur.edothamizrach'));
console.log('set',await ev("(()=>{const L=[{t:Date.now()+8000,end:Date.now()+36e5,after:25000,id:'sTest',a:'איגרת הרמב״ן ופרק כ״ז',b:'יום ראשון היום. לחיצה כאן פותחת את האיגרת, ואחריה פרק כ״ז בתהילים.',go:'letter'}];reminders=()=>L;syncRing();return 1})()"));
await wait(45000);ok('waits while the phone is locked',run()&&!seen());
sh('input keyevent WAKEUP');await wait(1500);sh('wm dismiss-keyguard');await wait(2000);sh('input text 1234');sh('input keyevent ENTER');await wait(6000);
ok('the opening was noticed and the watch ended',!run());ok('not at once',!seen());await wait(30000);ok('came after the time passed',seen());
sh('cmd statusbar collapse');await ev('syncRing()');await wait(3000);ok('no second watch',!run());sh('locksettings clear --old 1234');process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e);process.exit(1)});
