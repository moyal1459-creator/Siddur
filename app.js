/* סידור עדות המזרח. the text and its sheva marks are prepared in siddur.json: U+E001 before sheva na, U+E003 before a stressed letter, <q k> around words of certain days */
"use strict";
const $=id=>document.getElementById(id),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e};
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('sid:'+k));return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('sid:'+k,JSON.stringify(v))}catch(e){}}};
const I=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
$('menu').innerHTML=I('<path d="M4 6h16M4 12h16M4 18h16"/>');$('find').innerHTML=I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.500 4.500"/>'.replace(/\.500/g,'.5'));$('sideClose').innerHTML=$('qClose').innerHTML=I('<path d="M6 6l12 12M18 6L6 18"/>');
let U=Object.assign({theme:'auto',fs:25,font:'Frank',taam:false,na:true,kk:true,mil:true,rt:true,today:true,kav:false,rmoon:true,romer:true,rweek:true,perek:'כז',rday:true,hour:6,city:'ירושלים',sp:6},store.get('ui',{}));
let D=null,P=[],cur=-1; /* P: all prayers in one row, [name, sections, group, hidden] */
let FAV=store.get('fav',[]);

/* ---------- display ---------- */
const dark=matchMedia('(prefers-color-scheme: dark)');
function look(){const r=document.documentElement;r.dataset.theme=U.theme==='auto'?(dark.matches?'dark':'light'):U.theme;r.style.setProperty('--fs',U.fs+'px');r.style.setProperty('--read',U.taam?'Noto':U.font==='David'?"'David L'":U.font);r.classList.toggle('na',U.na);r.classList.toggle('mil',U.mil&&!U.taam);document.querySelector('meta[name=theme-color]').content=getComputedStyle(r).getPropertyValue('--head').trim()}
dark.addEventListener('change',look);look();
const LET=/([\ue001\ue003\ue004]*)([\u05d0-\u05ea])([\u0591-\u05bd\u05bf-\u05c2\u05c4-\u05c7]*)/g,NAME=/\ue010([^\ue011]*)\ue011/g,TEV=/[\ue012\ue013]| \ue014[^\ue015]*\ue015/g;
/* one paragraph, as the reader chose to see it */
/* U+E012 x U+E013 = a letter of roshei tevot, a little larger; U+E014 note U+E015 = what it means */
function text(s,ta){if(!U.rt)s=s.replace(TEV,'');s=s.replace(NAME,(a,x)=>U.kav?x:(x[0]==='\ue012'?'\ue012יְ\ue013הֹוָ':'יְהֹוָ')+(x.endsWith('\ue013')?'\ue012ה\ue013':'ה'));ta=ta||U.taam;if(!ta)s=s.replace(/[\u0591-\u05af]/g,'').replace(/ ?\u05c0/g,'');if(U.font==='David'&&!ta)s=s.replace(/\u05bd/g,'');
 if(!U.kk)s=s.replace(/\u05c7/g,'\u05b8');
/* U+E003 is a word stressed before its end, U+E004 a word stressed at its end that is easily read otherwise. only where the accents, the Tanakh or the printed siddur say so. the line is a real meteg, so the other metegs give way to it */
 const line=!ta&&U.mil;if(line)s=s.replace(/\u05bd/g,'');
 return s.replace(LET,(a,k,l,m)=>{let c='';if(line&&/[\ue003\ue004]/.test(k)){if(U.font==='David')c+=' s';else m+='\u05bd'}if(k.includes('\ue001'))c+=' n';if(l==='ו'&&m.includes('\u05bc')&&/[\u05b0-\u05bb\u05c7]/.test(m))c+=' v';return c?`<em class="${c.trim()}">${l+m}</em>`:l+m}).replace(/<q k="([^"]+)">/g,(a,k)=>`<span class="w ${act(k)?'on':'off'}">`).replace(/<\/q>/g,'</span>').replace(/\ue012/g,'<span class="rh">').replace(/\ue013/g,'</span>').replace(/\ue014/g,'<i class="rt">(').replace(/\ue015/g,')</i>')}
const plain=s=>s.replace(TEV,'').replace(NAME,'יהוה').replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/[\u0591-\u05bd\u05bf\u05c1-\u05c7\ue001-\ue004]/g,'').replace(/[\u05be\u05c0\-–]/g,' ');

const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z"/></svg>';
/* ---------- the day: Hebrew date, seasons and the times of the sun. always by the clock of Israel ---------- */
/* each city: latitude, longitude, minutes of candle lighting before sunset, height in metres (fitted to the times of the Or HaHaim calendar) */
const TZ='Asia/Jerusalem',DAY=864e5,CITY={'ירושלים':[31.778,35.235,40,825],'בני ברק':[32.084,34.834,20,35],'תל אביב':[32.08,34.78,20,20],'חיפה':[32.794,34.99,30,415],'באר שבע':[31.252,34.791,20,280],'אשדוד':[31.804,34.655,20,30],'אשקלון':[31.669,34.571,20,20],'אילת':[29.558,34.948,20,5],'פתח תקווה':[32.089,34.886,40,50],'ראשון לציון':[31.973,34.792,20,50],'רחובות':[31.894,34.812,20,75],'נתניה':[32.329,34.857,20,30],'חדרה':[32.434,34.919,20,30],'בית שמש':[31.745,34.988,20,330],'מודיעין':[31.898,35.01,20,280],'מודיעין עילית':[31.93,35.042,20,300],'לוד':[31.951,34.888,20,60],'רמלה':[31.929,34.867,20,80],'טבריה':[32.795,35.531,20,0],'צפת':[32.965,35.496,20,850],'קריית שמונה':[33.208,35.571,20,165],'נהריה':[33.006,35.095,20,15],'עפולה':[32.608,35.289,20,60],'בית שאן':[32.497,35.497,20,0],'נתיבות':[31.42,34.59,20,140],'קריית גת':[31.61,34.764,20,130],'דימונה':[31.069,35.033,20,570],'אריאל':[32.105,35.174,20,600],'אלעד':[32.052,34.951,20,150],'בת ים':[32.017,34.745,20,20],'חולון':[32.011,34.774,20,40],'רמת גן':[32.082,34.814,20,50],'גבעתיים':[32.071,34.812,20,75],'הרצליה':[32.166,34.843,20,30],'רעננה':[32.184,34.871,20,50],'כפר סבא':[32.175,34.907,20,50],'הוד השרון':[32.155,34.888,20,40],'ראש העין':[32.095,34.957,20,80],'קריית אונו':[32.063,34.855,20,50],'אור יהודה':[32.03,34.853,20,20],'יבנה':[31.878,34.739,20,40],'נס ציונה':[31.93,34.799,20,50],'גדרה':[31.812,34.779,20,80],'קריית מלאכי':[31.73,34.744,20,70],'אופקים':[31.314,34.62,20,150],'שדרות':[31.525,34.596,20,90],'ערד':[31.259,35.213,20,600],'ירוחם':[30.988,34.93,20,500],'מצפה רמון':[30.61,34.801,20,860],'עכו':[32.928,35.082,20,15],'כרמיאל':[32.915,35.296,20,285],'מעלות':[33.017,35.271,20,505],'נוף הגליל':[32.704,35.327,20,480],'מגדל העמק':[32.675,35.24,20,230],'יקנעם':[32.659,35.11,20,180],'קריית אתא':[32.806,35.106,20,40],'קריית ביאליק':[32.838,35.086,20,15],'קריית מוצקין':[32.837,35.077,20,15],'זכרון יעקב':[32.571,34.954,30,170],'פרדס חנה':[32.473,34.974,20,50],'ביתר עילית':[31.697,35.116,20,720],'אפרת':[31.653,35.15,20,900],'מעלה אדומים':[31.777,35.298,20,590],'גבעת זאב':[31.861,35.171,20,750],'בית אל':[31.943,35.223,20,880],'קריית ארבע':[31.528,35.119,20,930],'עמנואל':[32.161,35.136,20,400],'קרני שומרון':[32.171,35.096,20,330],'קצרין':[32.991,35.69,20,320],'רכסים':[32.749,35.099,20,85],'שוהם':[31.999,34.946,20,90]};
const iso=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}),clk=new Intl.DateTimeFormat('he-IL',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),clock={format:t=>clk.format(Math.floor(t/6e4+.5)*6e4)};/* to the nearest minute, as the calendar does */
if(!CITY[U.city])U.city='ירושלים';
const dayNo=t=>{const[y,m,d]=iso.format(t).split('-');return Date.UTC(+y,m-1,+d)/DAY},wday=n=>(n+4)%7,rad=Math.PI/180;
/* the moment the sun stands at a given height: dir -1 morning, 1 evening, 0 noon */
function sun(n,alt,dir,[la,lo]=CITY[U.city]||CITY['ירושלים']){let t=n*DAY+DAY/2-lo*24e4;for(let i=0;i<4;i++){const T=(t/DAY+2440587.5-2451545)/36525,L=280.46646+T*36000.76983,M=(357.52911+T*35999.05029)*rad,C=(1.914602-.004817*T)*Math.sin(M)+.019993*Math.sin(2*M)+.000289*Math.sin(3*M),O=(125.04-1934.136*T)*rad,lam=(L+C-.00569-.00478*Math.sin(O))*rad,ep=(23.439291-.0130042*T+.00256*Math.cos(O))*rad,dec=Math.asin(Math.sin(ep)*Math.sin(lam)),y=Math.tan(ep/2)**2,l=2*L*rad,e=.016708634-.000042037*T,eq=4/rad*(y*Math.sin(l)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(l)-.5*y*y*Math.sin(2*l)-1.25*e*e*Math.sin(2*M)),noon=n*DAY+DAY/2-lo*24e4-eq*6e4;
 if(!dir)return noon;t=noon+dir*Math.acos((Math.sin(alt*rad)-Math.sin(la*rad)*Math.sin(dec))/(Math.cos(la*rad)*Math.cos(dec)))/rad*24e4}return t}
/* by the rulings of Rav Ovadia Yosef as in the Or HaHaim calendar: sunrise and sunset at the height of the city, and proportional minutes */
const TC=new Map();
function times(n){const id=n+U.city;if(TC.has(id))return TC.get(id);const c=CITY[U.city],dip=Math.acos(6356.9/(6356.9+c[3]/1e3))/rad,r=sun(n,-.8333-dip,-1),s=sun(n,-.8333-dip,1),h=(s-r)/12,a=r-1.2*h,rt=s+1.2*h,m=(rt-a)/12,w=wday(n),noon=(r+s)/2,tz=s+.225*h,yt=ytim(n),flat=sun(n,-.8333,1);
 const z={alot90:sun(n,-19.8,-1),alot:a,talit:r-1.1*h,rise:r,riseF:sun(n,-.8333,-1),shmaM:a+3*m,shma:r+3*h,tefM:a+4*m,tef:r+4*h,hametz:a+4*m,biur:a+5*m,noon,gdola:Math.max(noon+h/2,noon+18e5),ktana:r+9.5*h,plagG:s-1.25*h,plag:tz-1.25*h,light:(w===5||ytim(n+1))&&w!==6&&!yt?flat-c[2]*6e4:0,setF:flat,set:s,tzet:tz,stars:sun(n,-8.5,1),out:(w===6||yt)&&!ytim(n+1)&&w!==5?s+18e5:0,rt,mid:(sun(n,0,0)+sun(n+1,0,0))/2,h,m};TC.set(id,z);return z}
const HF=new Intl.DateTimeFormat('en-u-ca-hebrew',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}),MON=['Tishri','Heshvan','Kislev','Tevet','Shevat','Adar I','Adar','Nisan','Iyar','Sivan','Tamuz','Av','Elul'],MONH=['תשרי','חשוון','כסלו','טבת','שבט','אדר א׳','אדר','ניסן','אייר','סיוון','תמוז','אב','אלול'];
function heb(n){const p=HF.formatToParts(n*DAY),g=t=>p.find(x=>x.type===t).value,q=g('month');return{d:+g('day'),m:MON.indexOf(q==='Adar II'?'Adar':q),y:+g('year'),two:q==='Adar II',w:wday(n)}}
const FC=new Map();
/* everything that is special in one Hebrew day (n is the civil day on which its daylight falls) */
function facts(n){const id=n+U.city;if(FC.has(id))return FC.get(id);const{d,m,y,w,two}=heb(n),f={d,m,y,w,two,n},is=(M,a,b=a)=>m===M&&d>=a&&d<=b;
 f.rc=d===30||d===1&&m!==0;for(let k=0;k<8;k++){const h=heb(n-k);if(h.m===2&&h.d===25)f.chanuka=k+1}
 f.purim=U.city==='ירושלים'?is(6,15):is(6,14);f.aseret=is(0,1,10);f.rh=is(0,1,2);f.hr=is(0,21);f.hmp=is(7,16,20);f.hms=is(0,16,21);f.hm=f.hmp||f.hms;f.pesach=is(7,15,21);f.shavuot=is(9,6);f.sukkot=is(0,15,21);f.atzeret=is(0,22);f.yk1=is(0,11);
 f.yt=f.rh||is(0,10)||is(0,15)||f.atzeret||is(7,15)||is(7,21)||f.shavuot;f.shabbat=w===6;f.fri=w===5;
 f.gd=is(0,3)&&w!==6||is(0,4)&&w===0;f.tevet=is(3,10);f.gdl=f.gd||f.tevet;f.tamuz=is(10,17)&&w!==6||is(10,18)&&w===0;f.av9=is(11,9)&&w!==6||is(11,10)&&w===0;f.esther=is(6,13)&&w!==6||is(6,11)&&w===4;f.fast=f.gdl||f.tamuz||f.av9||f.esther;
 f.motzash=w===0;f.omer=is(7,16,30)?d-15:m===8?d+15:is(9,1,5)?d+44:0;
 f.horef=is(0,22,30)||m>0&&m<7||is(7,1,15);f.kayitz=!f.horef;f.matar=is(1,7,30)||m>1&&m<7||is(7,1,14);f.tal=!f.matar;FC.set(id,f);f.mz=f.motzash||!!heb&&ytim(n-1);
 f.yk=is(0,10);f.mt=w===1||w===4;f.musaf=f.shabbat||f.rc||f.yt||f.hm;f.kt=f.mt||f.musaf||f.chanuka>0||f.purim||f.fast;f.fh=f.chanuka>0||f.sukkot||f.atzeret||f.shavuot||is(7,15);for(let k=1;k<8;k++)f['s'+k]=is(0,14+k);
 /* no Tachanun: in Shacharit, in Mincha (also on the eve, but not before the eves of Rosh Hashana and Yom Kippur), and in Mincha of Shabbat as if it were a weekday */
 const nt=quiet(n),eve=quiet(n+1)&&!is(12,28)&&!is(0,8);f.nts=nt||eve;f.nt=nt||w===6;f.ntm=nt||eve||w>4;
 f.mev=f.htam=f.htev=false;if(w===6)for(let k=1;k<8;k++){const h=heb(n+k);if(h.d===30||h.d===1&&h.m!==0)f.mev=true;if(h.m===10&&(h.d===17&&h.w!==6||h.d===18&&h.w===0))f.htam=true;if(h.m===3&&h.d===10)f.htev=true}
 return f}
const quiet=n=>{const{d,m,w}=heb(n),is=(M,a,b=a)=>m===M&&d>=a&&d<=b;for(let k=0;k<8;k++){const h=heb(n-k);if(h.m===2&&h.d===25)return true}
 return d===30||d===1||is(0,1,2)||is(0,9,30)||is(4,15)||is(5,14,15)||is(6,14,15)||m===7||is(8,14)||is(8,18)||is(9,1,12)||is(11,9)||is(11,10)&&w===0||is(11,15)||is(12,29)};
/* the blessing of the moon: from seven full days after the molad until the end of the night of the 15th; not on the nights of Shabbat and holidays, in Tishrei after Yom Kippur and in Av after the fast */
const MOLAD=-2092590*DAY-6*36e5+5*36e5+204*1e4/3-(2*3600+20*60+56)*1e3,MONTH=(29*24+12)*36e5+793*1e4/3,moladOf=n=>{/* of the Hebrew month in which day n is */const d=heb(n).d;const t=(n-d+1)*DAY;return MOLAD+Math.round((t-MOLAD)/MONTH)*MONTH};
const moonNight=k=>{const{d,m,w}=heb(k);if(d<7||d>15||w===6||ytim(k)||m===0&&d<11||m===11&&(d<10||d===10&&w===0))return 0;const from=Math.max(moladOf(k)+7*DAY,times(k-1).tzet);return from<times(k-1).mid?from:0};
function moon(n){let k=n;while(heb(k).d>15||heb(k).d<7)k++;for(let j=0;j<40;j++){let a=k;while(heb(a).d>1)a--;let first=0,best=0,last=0;for(let i=a+5;i<a+16&&heb(i).d<16&&heb(i).m===heb(a).m;i++)if(moonNight(i)){first=first||i;last=i;if(!best&&heb(i).w===0)best=i}if(last>=n&&first)return{first,best:best||first,last,from:moonNight(first),at:moonNight(best||first)};k=a+36;while(heb(k).d<7||heb(k).d>15)k++}return null}
/* ---------- reminders for the phone. the Android app takes this list and rings by itself, also with no internet ---------- */
const OM=n=>{const w=n/7|0,d=n%7,W=['','שבוע אחד','שני שבועות','שלושה שבועות','ארבעה שבועות','חמישה שבועות','שישה שבועות','שבעה שבועות'],Q=['','יום אחד','שני ימים','שלושה ימים','ארבעה ימים','חמישה ימים','שישה ימים'];return w?W[w]+(d?' ו'+Q[d]:''):''};
/* what the date changes in the prayers of day n: [key, name, lines]. an ordinary Shabbat is not a change */
const MN=h=>h.m===6&&h.two?'אדר ב׳':MONH[h.m];
function change(n){const f=facts(n),{d,m,w}=f,K=[],N=[],L=[],sh=w===6,add=(k,name)=>{K.push(k);if(name)N.push(name)},is=(M,a,b=a)=>m===M&&d>=a&&d<=b;
 if(f.yt){const t=f.rh?'ראש השנה':f.yk?'יום כיפור':is(0,15)?'סוכות':f.atzeret?'שמיני עצרת ושמחת תורה':is(7,15)?'פסח':is(7,21)?'שביעי של פסח':'שבועות';add(t,t);L.push('מתפללים את תפילות החג, עם מוסף');if(!f.rh&&!f.yk)L.push(is(7,21)?'חצי הלל':'הלל שלם');if(f.atzeret)L.push('ממוסף: ״משיב הרוח ומוריד הגשם״');if(is(7,15))L.push('ממוסף: ״מוריד הטל״');return{K,N,L}}
 if(f.rc)add('rc','ראש חודש '+MN(d===30?heb(n+1):f));if(f.chanuka)add('ch','חנוכה, יום '+GEM(f.chanuka));if(f.purim)add('pu',U.city==='ירושלים'?'פורים בירושלים':'פורים');
 if(f.hr)add('hr','הושענא רבה');else if(f.hm)add('hm','חול המועד '+(f.hmp?'פסח':'סוכות'));
 if(f.fast)add('fast',f.av9?'תשעה באב':f.gd?'צום גדליה':f.tevet?'עשרה בטבת':f.tamuz?'צום י״ז בתמוז':'תענית אסתר');if(f.aseret)add('as',f.fast||d===9?'':'עשרת ימי תשובה');if(is(0,9))add('ek','ערב יום כיפור');
 if(f.rc||f.hm)L.push('״יעלה ויבוא״ בעמידה ובברכת המזון');if(f.chanuka||f.purim)L.push('״על הניסים״ בעמידה ובברכת המזון');if(f.aseret)L.push('בעמידה: ״המלך הקדוש״, ״המלך המשפט״ ותוספות עשרת ימי תשובה');
 if(f.fast)L.push(f.av9?'״נחם״ ו״עננו״ בעמידה, וקינות':'״עננו״ בעמידה, וסליחות');
 if(f.chanuka||f.hms)L.push('הלל שלם');else if(f.rc||f.hmp)L.push('חצי הלל');if(f.hr)L.push('סדר הושענות');
 if(f.purim&&!sh)L.push('מגילת אסתר, בערב ובבוקר');if(!sh&&(f.rc||f.hm||f.chanuka||f.purim||f.fast))L.push('קריאת התורה');if(f.rc||f.hm)L.push(sh&&f.rc?'מוסף של שבת וראש חודש, ״אתה יצרת״':'מוסף');if(is(0,9))L.push('במנחה: וידוי בסוף העמידה');
 if(f.av9)L.push(`הצום לפי ${U.city}: מאתמול בשקיעה, ${clock.format(times(n-1).set)}, עד צאת הכוכבים, ${clock.format(times(n).tzet)}`);else if(f.fast)L.push(`הצום לפי ${U.city}: מעלות השחר, ${clock.format(times(n).alot)}, עד צאת הכוכבים, ${clock.format(times(n).tzet)}`);
 if(is(7,16)){add('tal','');L.push('מעכשיו: ״ברכנו״ במקום ״ברך עלינו״','ממשיכים ״מוריד הטל״')}
 if(is(0,23)){add('rain','אחרי החג');L.push('ממשיכים ״משיב הרוח ומוריד הגשם״')}
 if(is(1,7)&&!sh||is(1,8)&&w===0){add('matar','שאלת גשמים');L.push('מעכשיו: ״ברך עלינו״ במקום ״ברכנו״, בעמידה של חול')}
 if(is(12,2)&&!sh||is(12,3)&&w===0){add('sel','מתחילים סליחות');L.push('סליחות בכל יום חול עד יום כיפור')}
 if(!sh){const q=quiet(n),long=k=>[1,2,3,4,5].every(i=>quiet(k-i));if(q){const one=is(4,15)?'ט״ו בשבט':is(5,14)?'פורים קטן':is(5,15)?'שושן פורים קטן':is(6,14,15)?(d===14?'פורים בערי הפרזות':'שושן פורים'):is(8,14)?'פסח שני':is(8,18)?'ל״ג בעומר':is(11,15)?'ט״ו באב':is(12,29)?'ערב ראש השנה':'';if(one&&!f.purim)add('q'+d,one);if(K.length)L.push(is(7,1)?'בלי תחנון, מהיום ועד סוף ניסן':is(9,1)?'בלי תחנון, מהיום ועד י״ב בסיוון':is(0,9)||is(0,23)?'בלי תחנון, עד סוף תשרי':'בלי תחנון')}
  else if(long(n)||w===0&&long(n-1)&&!quiet(n-1)){add('back','חוזרים לומר תחנון');L.push('מהיום אומרים שוב תחנון')}}
 return K.length?{K,N,L}:null}
/* no ringing on Shabbat or a holiday: whatever falls then comes 25 minutes before the candles */
function ringAt(t){let n=dayNo(t);const holy=k=>heb(k).w===6||ytim(k),inside=t<times(n).set?holy(n)&&n:holy(n+1)?n+1:holy(n)&&t<times(n).tzet+20*6e4?n:0;if(!inside)return t;let a=inside;while(holy(a-1))a--;return times(a-1).set-65*6e4}
function reminders(from=NOW(),days=400){const o=[],n0=dayNo(from),holy=k=>heb(k).w===6||ytim(k),add=(t,id,a,b,go)=>{const at=ringAt(t);if(at>from)o.push({t:Math.round(at),id,a,b,go})},T=k=>holy(k-1)?times(k-1).set+40*6e4:times(k-1).tzet;/* the evening on which day k begins */
 if(U.rmoon)for(let n=n0;n<n0+days;){const m=moon(n);if(!m)break;const sh=heb(m.best).w===0,bn=sh?'במוצאי שבת':'בליל יום '+WD[heb(m.best).w],h=clock.format(Math.max(m.at,T(m.best)));
  if(m.first!==m.best)add(T(m.first),'m'+m.first,'מהלילה אפשר לברך ברכת הלבנה',`מהשעה ${clock.format(m.from)}. עדיף לברך ${bn}.`,'moon');
  add(sh?times(m.best-2).set-65*6e4:T(m.best-1),'b'+m.best,sh?'במוצאי שבת: ברכת הלבנה':'מחר בלילה: ברכת הלבנה',`אפשר לברך מהשעה ${h}.`,'moon');
  add(T(m.best),'d'+m.best,'הלילה: ברכת הלבנה',`אפשר לברך מהשעה ${h}.${m.last>m.best?' הזמן האחרון הוא ליל ט״ו בחודש.':' זה הלילה האחרון שאפשר.'}`,'moon');n=m.last+1}
 if(U.romer)for(let n=n0;n<n0+days;n++){const f=facts(n+1);if(!f.omer)continue;const t=T(n+1),x=OM(f.omer);add(t,'o'+(n+1),ringAt(t)===t?'ספירת העומר':'ספירת העומר, הערב אחרי צאת הכוכבים',`הלילה סופרים ${f.omer===1?'יום אחד':f.omer===2?'שני ימים':f.omer+(f.omer<11?' ימים':' יום')} לעומר${x?', שהם '+x:''}.`,'omer')}
 /* Sundays: an hour after the phone is first opened, from four in the morning until sunset. the app itself watches for the opening */
 if(U.rweek&&weekly())for(let n=n0;n<n0+days;n++){if(wday(n)!==0||holy(n))continue;const z=times(n),[h,m]=clock.format(z.noon).split(':'),t=Math.floor(z.noon/6e4)*6e4-(h*60+ +m-240)*6e4;if(z.set>from)o.push({t,end:Math.round(z.set),after:36e5,id:'s'+n,a:'איגרת הרמב״ן ופרק '+PRK(U.perek),b:`יום ראשון היום. לחיצה כאן פותחת את האיגרת, ואחריה פרק ${PRK(U.perek)} בתהילים.`,go:'letter'})}
 /* days that change the prayers: at noon the day before, in time for Mincha, and in the morning. a run of days is announced once, and again only when something is added */
 if(U.rday)for(let n=n0;n<n0+days;n++){const c=change(n);if(!c)continue;const p=change(n-1),at=(k,h)=>{const z=times(k).noon,[H,M]=clock.format(z).split(':');return Math.round(z/6e4)*6e4-(H*60+ +M-h*60)*6e4},f=facts(n),name=c.N.join(', '),L=c.L.map(x=>'• '+x).join('\n'),was=p?p.K:[];
  if(c.K.some(k=>k!=='rain'&&!was.includes(k))){const h=holy(n-1),day=(f.w===6?'':'יום ')+WD[f.w];add(at(n-1,12),'e'+n,(h?day:'מחר')+': '+name,(c.K.every(k=>/^(fast|sel|back|q\d+)$/.test(k))&&!f.av9?'':`מתחילים כבר בערבית, ${h?'אור ל'+day:'הערב'}.\n`)+(f.av9?L.replace('מאתמול בשקיעה','מהערב בשקיעה'):L).replace(/מעכשיו/g,'מהערבית').replace(/מהיום/g,h?'מ'+day:'ממחר')+(facts(n-1).nts&&!quiet(n-1)&&wday(n-1)<5&&!h?'\n• כבר במנחה של היום אין תחנון':''),'')}
  if(!holy(n))add(at(n,U.hour),'a'+n,'היום: '+name,L,'')}
 return o.sort((a,b)=>a.t-b.t)}
const weekly=()=>{try{return!!window.Phone&&Phone.version()>2}catch(e){return false}},PRK=t=>t.replace(/^[א-ת]+/,w=>w.length>1?w.slice(0,-1)+'״'+w.slice(-1):w+'׳'),LETTER='איגרת הרמב״ן והפרק שלי';
const psalms=()=>P.filter(p=>p[0].startsWith('תהילים, ספר')).flatMap(p=>p[1]),setPerek=()=>{const L=psalms(),k=L.find(k=>D.s[k][0]===U.perek)||L[26];P.find(p=>p[0]===LETTER)[1]=[D.s.findIndex(s=>s[0]==='איגרת הרמב״ן'),k]};
const syncRing=()=>{if(window.Phone&&D)try{Phone.set(JSON.stringify(reminders()))}catch(e){console.error(e)}};
const ytim=n=>{const{d,m}=heb(n);return m===0&&[2,10,15,22].includes(d)||m===7&&(d===15||d===21)||m===9&&d===6};
let NOW=()=>Date.now();
const hebNow=()=>{const t=NOW(),n=dayNo(t);return t<times(n).set?n:n+1};
/* which day a prayer belongs to: the evening prayer to the night that comes, the Shabbat prayers to the nearest Shabbat */
function dayOf(name,group){const t=NOW(),n=dayNo(t),z=times(n),def=t<z.set?n:n+1;
 if(name==='מנחה')return[n];if(name==='ערבית'||name==='קריאת שמע שעל המיטה')return[t<z.alot?n:n+1];
 const next=(a,ok)=>{for(let k=a;k<a+400;k++)if(ok(facts(k)))return k;return a};
 /* the festival pages open on the coming festival, Hallel on the coming day of Hallel */
 if(name==='שלוש רגלים')return[next(def,f=>f.pesach||f.shavuot||f.sukkot||f.atzeret||f.rh)];if(name==='ראש חודש והלל')return[next(def,f=>f.rc||f.fh||f.hm||f.pesach)];
 if(name==='הדלקת נרות')return[next(t<z.tzet?n+1:n+2,f=>f.shabbat||f.yt)];
 if(name==='הבדלה ומוצאי שבת')return[ytim(def-1)&&!ytim(def)&&wday(def)!==6?def:n+(6-wday(n))+1];if(group==='שבת'&&name!=='שיר השירים'&&ytim(def)&&wday(def)!==6)return[def];if(group==='שבת'){const k=n+(6-wday(n));return[wday(n)===6&&t>z.set+36e5?k+7:k]}
 if(/המזון|מעין/.test(name)&&t>z.set&&t<z.set+108e5)return[def,n];return[def]}
let T=null;/* the facts the shown prayer is fitted to */
const act=k=>!T||!U.today||k.split(',').some(a=>T.some(f=>a.split('&').every(x=>x[0]==='!'?!f[x.slice(1)]:/^d\d$/.test(x)?f.w===+x[1]:/^o\d+$/.test(x)?!f.omer||f.omer===+x.slice(1):!!f[x])));
const NIGHT=/^(ערבית|קריאת שמע שעל המיטה|ערבית של שבת|קבלת שבת|ליל שבת וקידוש)$/;
const WD=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
function extras(f){const o=[];if(f.rc)o.push('ראש חודש');if(f.chanuka)o.push('חנוכה, יום '+GEM(f.chanuka));if(f.purim)o.push('פורים');if(f.rh)o.push('ראש השנה');else if(f.aseret)o.push('עשרת ימי תשובה');if(f.hmp)o.push('חול המועד פסח');if(f.hr)o.push('הושענא רבה');else if(f.hms)o.push('חול המועד סוכות');if(f.fast)o.push(f.av9?'תשעה באב':'תענית');if(f.yt&&!f.rh)o.push(f.yk?'יום כיפור':f.pesach?'פסח':f.shavuot?'שבועות':f.sukkot?'סוכות':'שמיני עצרת');if(!f.shabbat&&!f.yt&&cur>=0&&(P[cur][0]==='שחרית'&&f.nt||P[cur][0]==='מנחה'&&f.ntm))o.push('בלי תחנון');if(f.omer)o.push(f.omer+' לעומר');return o}
const dayName=(n,night)=>{const f=facts(n);return(night?'ליל ':f.w===6?'':'יום ')+WD[f.w]+', '+hebDate(n)};

/* ---------- pages ---------- */
function go(hash){if(location.hash==='#'+hash)route();else location.hash=hash}
function route(){const rg={'#r-moon':'ברכת הלבנה','#r-omer':'ספירת העומר','#r-letter':LETTER}[location.hash];if(rg){const n=at(rg);history.replaceState(null,'','#'+n+(rg===LETTER?`-${P[+n.slice(1)][1][0]}-0`:''))}closeAll();$('toast').hidden=true;rollStop();$('main').classList.remove('all');const m=location.hash.match(/^#p(\d+)(?:-(\d+)-(\d+))?$/);if(m&&P[+m[1]]&&!P[+m[1]][1])torah(+m[1]);else if(m&&P[+m[1]])prayer(+m[1],m[2]===undefined?null:[+m[2],+m[3]]);else if(location.hash==='#zmanim')zmanim();else if(location.hash==='#tehilim')tehilim();else if(/^#parasha(-\d+)?$/.test(location.hash))parasha(location.hash.slice(9));else home()}
function setBar(t){$('title').textContent=t;document.querySelectorAll('#list button').forEach(b=>b.classList.toggle('on',b.dataset.p===String(cur)))}
const GEM=n=>{const o=['','א','ב','ג','ד','ה','ו','ז','ח','ט'],t=['','י','כ','ל'];const s=n===15?'טו':n===16?'טז':t[Math.floor(n/10)]+o[n%10];return s.length>1?s.slice(0,-1)+'״'+s.slice(-1):s+'׳'};
function hebDate(n){const{d,m,y,two}=heb(n),h=[400,300,200,100].reduce((a,v)=>{while(a[1]>=v){a[0]+={400:'ת',300:'ש',200:'ר',100:'ק'}[v];a[1]-=v}return a},['',y%1000]);
 const r=h[1],tail=r===15?'טו':r===16?'טז':['','י','כ','ל','מ','נ','ס','ע','פ','צ'][Math.floor(r/10)]+['','א','ב','ג','ד','ה','ו','ז','ח','ט'][r%10],w=h[0]+tail;return GEM(d)+' ב'+MONH[m]+(two?' ב׳':'')+' '+w.slice(0,-1)+'״'+w.slice(-1)}
function suggest(){const t=NOW(),n=dayNo(t),z=times(n),w=wday(n);if(t<z.alot)return'קריאת שמע שעל המיטה';if(w===5&&t>z.plag)return t<z.set?'קבלת שבת':'ערבית של שבת';if(w===6)return t<z.noon?'שחרית של שבת':t<z.set?'מנחה של שבת':'הבדלה ומוצאי שבת';return t<z.noon?'שחרית':t<z.set?'מנחה':t<z.set+18e6?'ערבית':'קריאת שמע שעל המיטה'}
/* a favourite is a prayer, or one psalm: its name leads to its place */
const PSN=new Map(),PSK=new Map();
const favTo=n=>{const i=P.findIndex(p=>p[0]===n);return i>=0?'p'+i:PSN.get(n)||null};
const favSet=n=>{FAV=FAV.includes(n)?FAV.filter(x=>x!==n):FAV.concat(n);store.set('fav',FAV);side()};
function psStar(k){const n=PSK.get(k)||'תהילים '+D.s[k][0].replace(/^מזמור /,'');if(!PSN.has(n))return null;const b=el('button','pf'),w=()=>{const on=FAV.includes(n);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',(on?'הסרה מהמועדפים: ':'הוספה למועדפים: ')+n)};b.innerHTML=STAR;w();b.onclick=()=>{favSet(n);w()};return b}
const at=name=>'p'+P.findIndex(p=>p[0]===name);
const link=(t,small,to,c)=>{const b=el('button',c||'');b.append(t);if(small)b.append(el('small','',small));b.onclick=()=>{words='';go(to)};return b};
function home(){cur=-1;T=null;$('chips').hidden=true;$('roll').hidden=true;setBar('סידור עדות המזרח');const m=$('main'),t=NOW(),n=dayNo(t),z=times(n),hn=hebNow(),f=facts(hn),night=t>z.set||t<z.alot,s=suggest(),last=store.get('lastp',null);m.dataset.p='';m.replaceChildren();
 const x=extras(f),h=el('div','hero',`<img src="logo.webp" alt="סידור, נוסח עדות המזרח" width="420" height="420"><div class="date">${dayName(hn,night)}</div>${x.length?`<div class="spec">${x.join(' · ')}</div>`:''}`);
 h.append(link(s,'לפי השעה עכשיו',at(s),'now'));if(last&&last!==s&&P.some(p=>p[0]===last))h.append(link('להמשיך: '+last,'',at(last),'cont'));m.append(h);
 const q=el('div','quick'),nx=[['נץ החמה',z.rise],['סוף זמן קריאת שמע',t<z.shmaM?z.shmaM:z.shma],['סוף זמן תפילה',z.tef],['חצות היום',z.noon],['מנחה גדולה',z.gdola],['שקיעה',z.set],['צאת הכוכבים',z.tzet]].sort((a,b)=>a[1]-b[1]).find(a=>a[1]>t)||['נץ החמה מחר',times(n+1).rise];
 q.append(link(nx[0]+' '+clock.format(nx[1]),'כל זמני היום ב'+U.city,'zmanim'),link('תהילים להיום','לפי החודש או השבוע','tehilim'),link('שניים מקרא ואחד תרגום',weekName(hn),'parasha'));
 const add=(c,a,b,k)=>{if(c)q.append(link(a,b,at(k)))};const mn=moon(hn),mb=mn&&(heb(mn.best).w===0?'עדיף במוצאי שבת':'');if(mn&&mn.first-hn<2)add(1,'ברכת הלבנה',mn.first>hn?'אפשר ממחר בלילה, מ־'+clock.format(mn.from):mn.best>hn?'כבר אפשר, '+mb:mn.best===hn&&t<mn.at?'הלילה, מ־'+clock.format(mn.at):'אפשר עד ליל ט״ו','ברכת הלבנה');add(f.omer,'ספירת העומר','היום '+f.omer+' לעומר','ספירת העומר');add(f.rc,'ראש חודש','הלל ומוסף','ראש חודש והלל');add(f.chanuka,'חנוכה','נר '+f.chanuka,'חנוכה');add(f.purim,'פורים','המגילה וסדר היום','פורים');add(f.fast&&!f.av9,'תענית היום','סליחות וקריאה','סליחות וקריאה לתענית');add(f.pesach||f.sukkot||f.shavuot||f.atzeret,'תפילות החג','','שלוש רגלים');m.append(q);
 const grp=(t,L)=>{const d=el('div','grp'),r=el('div','grid');d.append(el('h2','',t));L.forEach(n=>r.append(link(n,'',favTo(n))));d.append(r);m.append(d)};
 if(BM.length){const d=el('div','grp');d.append(el('h2','','הסימניות שלי'));BM.forEach(b=>{const n=P.findIndex(p=>p[0]===b.n);if(n<0)return;const e=el('button','bmk'),x=el('span','',`<b>${b.n}</b>${b.s!==b.n?`<small>${b.s}</small>`:''}`),w=el('span','x');w.textContent=b.x;x.append(w);e.append(el('span','rib',RIB),x);e.onclick=()=>{words='';go(`p${n}-${b.k}-${b.i}`)};d.append(e)});m.append(d)}
 const fv=FAV.filter(favTo);if(fv.length)grp('המועדפים שלי',fv);D.menu.forEach(([g,L])=>grp(g,L.map(p=>p[0])));
 m.append(el('div','foot','הטקסט: סידור נוסח עדות המזרח, Shaliehsaboo Edition מאתר <a href="https://www.sefaria.org/Siddur_Edot_HaMizrach" target="_blank" rel="noopener">ספריא</a>, ברישיון CC0. התהילים: מקרא על פי המסורה, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.he" target="_blank" rel="noopener">CC BY-SA</a>, עם תוספת סימנים. התפילות של תיקון הכללי: מאתר ספריא, במקור rabenubook.com. איגרת הרמב״ן: ויקיטקסט, CC BY-SA, עם השלמת ניקוד. הניקוד של גילוי הדעת נוסף כאן. סימון השווא, הקמץ הקטן וההטעמה, וההתאמה לתאריך, נעשו בחישוב ועשויות להיות בהם טעויות. בכל שאלה של נוסח או הלכה יש לשאול רב.<br>יש כאן שמות קודש: אין להיכנס עם המכשיר הפתוח לבית הכיסא.'));
 scrollTo(0,0)}
function city(f){const l=el('div','city'),lb=el('label','','העיר שלי'),s=el('select');lb.htmlFor=s.id='city';for(const c of Object.keys(CITY).sort((a,b)=>a.localeCompare(b,'he'))){const o=el('option');o.textContent=o.value=c;s.append(o)}s.value=U.city;const set=c=>{U.city=c;store.set('ui',U);f()};s.onchange=()=>set(s.value);l.append(lb,s);
 if(navigator.geolocation){const g=el('button','near','לפי המיקום שלי');g.onclick=()=>{g.textContent='מחפש...';navigator.geolocation.getCurrentPosition(p=>{const d=c=>((c[0]-p.coords.latitude)**2+((c[1]-p.coords.longitude)*.85)**2),k=Object.keys(CITY).sort((a,b)=>d(CITY[a])-d(CITY[b]))[0];if(d(CITY[k])>.25)g.textContent='לא נמצאה עיר קרובה';else set(k)},()=>{g.textContent='אין גישה למיקום. בחרו עיר'},{timeout:12e3,maximumAge:6e5})};l.append(g)}return l}
let zd=0;const left=ms=>{const m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60),k=m%60;return'בעוד '+(h?(h===1?'שעה':h===2?'שעתיים':h+' שעות')+(k?' ו־':''):'')+(k?(k===1&&!h?'דקה':k+' דקות'):'')};
function zmanim(keepDay){if(!keepDay)zd=0;T=null;cur='z';setBar('זמני היום');cur=-1;$('chips').hidden=true;$('roll').hidden=true;const m=$('main'),n=dayNo(NOW())+zd,z=times(n),t=NOW(),hh=heb(n),f=facts(n),c=x=>clock.format(x);m.dataset.p='';m.replaceChildren();
 const h=el('div','zhead'),b=(x,d)=>{const e=el('button','',x);e.onclick=()=>{zd+=d;zmanim(1)};return e};h.append(b('היום הקודם',-1),el('div','',`<b>${dayName(n)}</b><small>${new Intl.DateTimeFormat('he',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(n*DAY)}</small>`),b('היום הבא',1));m.append(h,city(()=>zmanim(1)));
 const hm=x=>{const k=Math.round(x/6e4);return Math.floor(k/60)+':'+String(k%60).padStart(2,'0')},P1=[['שחרית',`מהנץ ${c(z.rise)}`,`עד ${c(z.tef)}`,z.rise,z.tef],['מנחה',`מ־${c(z.gdola)}`,`עד השקיעה ${c(z.set)}`,z.gdola,z.set],['ערבית',`מצאת הכוכבים ${c(z.tzet)}`,`לכתחילה עד חצות ${c(z.mid)}`,z.tzet,z.mid]],q=el('div','quick three');
 P1.forEach(([a,x,y,s,e])=>q.append(el('div',zd===0&&t>=s&&t<e?'tf on':'tf',`<b>${a}</b><small>${x}</small><small>${y}</small>`)));m.append(q);
 const erev=hh.m===7&&hh.d===14,G=[['לפנות בוקר',[['עלות השחר לחומרה','90 דקות לפי מעלות, למשל לתחילת צום',z.alot90],['עלות השחר','72 דקות זמניות לפני הנץ',z.alot],['זמן טלית ותפילין','66 דקות זמניות לפני הנץ',z.talit],['נץ החמה','לפי גובה העיר',z.rise],['זריחה במישור','לפי גובה פני הים',z.riseF]]],
 ['בוקר',[['סוף זמן קריאת שמע, מגן אברהם','לכתחילה',z.shmaM],['סוף זמן קריאת שמע, הגר״א','',z.shma],['סוף זמן תפילה, מגן אברהם','',z.tefM],['סוף זמן תפילה, הגר״א','',z.tef],['סוף זמן אכילת חמץ','מגן אברהם',erev?z.hametz:0],['סוף זמן ביעור חמץ','מגן אברהם',erev?z.biur:0]]],
 ['צהריים',[['חצות היום','',z.noon],['מנחה גדולה','חצי שעה אחרי חצות',z.gdola],['מנחה קטנה','',z.ktana],['פלג המנחה, הגר״א','שעה ורבע זמניות לפני השקיעה',z.plagG],['פלג המנחה, ילקוט יוסף','שעה ורבע זמניות לפני צאת הכוכבים',z.plag]]],
 ['ערב ולילה',[['הדלקת נרות',CITY[U.city][2]+' דקות לפני השקיעה במישור',z.light],['שקיעה במישור','לפי גובה פני הים',z.setF],['שקיעה','לפי גובה העיר',z.set],['צאת הכוכבים','13.5 דקות זמניות אחרי השקיעה',z.tzet],['צאת שלושה כוכבים קטנים','לחומרה, 8.5 מעלות',z.stars],[f.yt&&hh.w!==6?'צאת החג':'צאת השבת','30 דקות אחרי השקיעה, לוח אור החיים',z.out],['צאת הכוכבים, רבנו תם','72 דקות זמניות אחרי השקיעה',z.rt],['חצות הלילה','',z.mid]]]];
 let nx=zd===0?Math.min(...G.flatMap(g=>g[1].map(r=>r[2])).filter(v=>v>t)):0;
 G.forEach(([g,R])=>{const d=el('div','ztab');d.append(el('h2','',g));R.filter(r=>r[2]).sort((a,b)=>a[2]-b[2]).forEach(([a,s,v])=>{const on=v===nx;d.append(el('div',on?'next1':zd===0&&v<t?'past':'',`<span>${a}${on?`<small>${left(v-t)}${s?' · '+s:''}</small>`:s?`<small>${s}</small>`:''}</span><b>${c(v)}</b>`))});m.append(d)});
 m.append(el('p','lead sm',`שעה זמנית: ${hm(z.h)} לפי הגר״א, ${hm(z.m)} לפי מגן אברהם`),el('p','foot','החישוב לפי שיטת לוח אור החיים, על פי פסקי הרב עובדיה יוסף: הנץ והשקיעה לפי גובה העיר, ודקות זמניות. הזמנים מעוגלים לדקה הקרובה. לוחות אחרים, שמחשבים לפי גובה פני הים או לפי הנץ הנראה מעל ההרים, יכולים להיות שונים בכמה דקות. לא להמתין לדקה האחרונה, ובכניסת שבת וצאתה ללכת לפי הלוח של בית הכנסת.'));scrollTo(0,0)}
function tehilim(){cur='t';T=null;setBar('תהילים');cur=-1;$('chips').hidden=true;$('roll').hidden=true;const m=$('main'),hn=hebNow(),f=facts(hn),i=f.d-1,last=f.d===29&&heb(hn+1).d===1,q=el('div','quick');m.dataset.p='';m.replaceChildren(el('p','lead',dayName(hn)));
 const span=L=>{const a=D.s[L[0]][0].split(',')[0],b=D.s[L[L.length-1]][0].split(',')[0];return L.length<2?D.s[L[0]][0]:a+' עד '+b};
 q.append(link('להיום בחודש','פרקים '+span(D.month[i])+(last?' וגם '+span(D.month[29]):''),at('תהילים ל'+GEM(f.d)+' בחודש')),link('להיום בשבוע','פרקים '+span(D.week[f.w]),at('תהילים ליום '+WD[f.w])),link('תיקון הכללי','עשרת המזמורים',at('תיקון הכללי')));m.append(q);
 if(last)m.append(el('p','lead','החודש הזה חסר, ולכן היום אומרים גם את הפרקים של ל׳ בחודש.'),link('פרקי ל׳ בחודש','',at('תהילים לל׳ בחודש'),'cont dark'));
 const mine=FAV.filter(n=>PSN.has(n)),fd=el('div','grp');fd.append(el('h2','','הפרקים המועדפים שלי'));if(mine.length){const r=el('div','nums wide');mine.forEach(n=>r.append(link(n.slice(7),'',PSN.get(n))));fd.append(r)}else fd.append(el('p','lead sm','פותחים פרק ולוחצים על הכוכב שליד שם הפרק, והוא יופיע כאן.'));m.append(fd);
 P.forEach((p,k)=>{if(!p[0].startsWith('תהילים, ספר'))return;const d=el('div','grp'),r=el('div','nums');d.append(el('h2','',p[0].slice(8)));p[1].forEach(s=>r.append(link(D.s[s][0],'',`p${k}-${s}-0`)));d.append(r);m.append(d)});scrollTo(0,0)}
function para(s,i,key){if(s[0]==='\ue023'){const p=el('p','t perek',s.slice(1));p.dataset.i=i;return p}if(s[0]>='\ue020'&&s[0]<='\ue022'){const p=el('p','t '+{'\ue020':'ps ta','\ue021':'rs','\ue022':'ps'}[s[0]],text(s.slice(1),s[0]==='\ue020'));p.dataset.i=i;return p}const only=/^(<i>[^]*?<\/i>|<br>|\s|[.:])+$/.test(s),p=el('p','t'+(/^<i>[א-ת]{1,3}<\/i> /.test(s)?' ps':'')+(only?/^<i><b>[^<]*<\/b><\/i>$/.test(s)?' note sub':' note':''),text(s));p.dataset.i=i;if(key)p.classList.add('w',act(key)?'on':'off');return p}
/* the line above each prayer: favourite, and the day it is fitted to */
/* ---------- twice the verses and once the targum: by aliyah, all the verses, then all the targum, then Rashi ---------- */
const PAR='בראשית|נח|לך לך|וירא|חיי שרה|תולדות|ויצא|וישלח|וישב|מקץ|ויגש|ויחי|שמות|וארא|בא|בשלח|יתרו|משפטים|תרומה|תצוה|כי תשא|ויקהל|פקודי|ויקרא|צו|שמיני|תזריע|מצורע|אחרי מות|קדושים|אמור|בהר|בחוקתי|במדבר|נשא|בהעלותך|שלח|קרח|חקת|בלק|פנחס|מטות|מסעי|דברים|ואתחנן|עקב|ראה|שופטים|כי תצא|כי תבוא|נצבים|וילך|האזינו|וזאת הברכה'.split('|'),ALN=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שביעי','הפטרה'],HUM=[['בראשית',0,12],['שמות',12,23],['ויקרא',23,33],['במדבר',33,43],['דברים',43,54]];let T0=0;
const CY=new Map();
/* the portions of one Shabbat (day number), by the order of the Land of Israel */
function portion(s){let a=s-1;for(;;a--){const h=heb(a);if(h.m===0&&h.d===22)break}if(!CY.has(a)){const pre=[],mid=[],late=[],tish=[],M=new Map(),off=[];let leap=false,s=a+1;while(wday(s)!==6)s++;
 for(;;s+=7){const{m,d}=heb(s);if(m===5)leap=true;if(m===0&&d>=15&&d<=22&&s>a+30){off.push(s);M.set(s,[53]);if(heb(s+7).d>22||d===22)break;continue}if(m===0&&d>22&&s>a+30)break;if(m===7&&d>=15&&d<=21||m===9&&d===6||m===0&&(d<3||d===10)&&s>a+30){off.push(s);continue}(m===0&&s>a+30?tish:m===11&&d>9||m===12?late:m>7||m===7&&d>21?mid:pre).push(s)}
 let p=0;const lay=(L,end,pairs)=>{const need=end-p-L.length,J=pairs.filter(x=>x>=p).slice(0,Math.max(0,need));for(const s of L){const j=J.includes(p);M.set(s,j?[p,p+1]:[p]);p+=j?2:1}};
 lay(pre,leap?pre.length:25,[21]);lay(mid,44,[41,26,28,31]);lay(late,tish.length>1?51:52,[50]);lay(tish,53,[]);for(const s of off)if(!M.has(s)){let k=s+7;while(!M.has(k)&&k<s+30)k+=7;M.set(s,M.get(k)||[53])}CY.set(a,M)}return CY.get(a).get(s)||[53]}
const thisWeek=n=>portion(n+6-wday(n)),weekName=n=>'פרשת '+thisWeek(n).map(i=>PAR[i]).join(' ו');
const HB={};function humash(b){return HB[b]=HB[b]||fetch('torah/'+b+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{delete HB[b];throw e})}
/* makes the sections of one aliyah when it is first opened */
function torah(n){const g=n-T0,i=Math.floor(g/8),b=HUM.findIndex(h=>i<h[2]);cur=-1;setBar(P[n][0]);$('chips').hidden=true;$('roll').hidden=true;$('main').dataset.p='';$('main').replaceChildren(el('p','lead','הפרשה נטענת...'));
 const fail=()=>{$('main').replaceChildren(el('p','lead','הפרשה לא נטענה. צריך אינטרנט בפעם הראשונה שפותחים אותה.'))};
 if(g%8===7)return humash('h').then(h=>{const k=1e5+g*10,S=[],sp=special(i),add=(j,t,x)=>{D.s[k+j]=[t,x];S.push(k+j)};if(sp)add(1,'הפטרה ל'+sp[1],h.x[sp[0]]);add(0,sp?'ההפטרה הרגילה של הפרשה':'הפטרת '+PAR[i],h.r[i]);P[n][1]=S;if(location.hash.startsWith('#p'+n))route()}).catch(fail);
 humash(b).then(B=>{const[ref,mk,tg,rs]=B[i-HUM[b][1]][1][g%8],k=1e5+g*10,S=[];const add=(j,t,x)=>{D.s[k+j]=[t,x];S.push(k+j)};add(0,'מקרא',mk);add(2,'תרגום אונקלוס',tg.map(s=>s[0]==='\ue023'?s:'\ue022'+s));if(rs.length)add(3,'רש״י',rs.map(s=>s[0]==='\ue023'?s:'\ue021'+s));P[n][1]=S;P[n][4]=ref;if(location.hash.startsWith('#p'+n))route()}).catch(fail)}
/* the haftarah that replaces the regular one on this week's Shabbat, by the Sephardi custom: [key, name] or null */
function haftOf(s,i){const{m,d}=heb(s),f=facts(s),fd=(M,D)=>{for(let k=s-8;k<s+40;k++){const h=heb(k);if(h.m===M&&h.d===D)return k}return-99};if(f.chanuka)return f.chanuka===8?['han2','שבת שנייה של חנוכה']:['han1','שבת חנוכה'];
 const A=fd(6,1),N=fd(7,1);let hs=N;while(N>0&&wday(hs)!==6)hs--;let sh=A;while(A>0&&wday(sh)!==6)sh--;if(A>0&&s===sh)return['shek','שבת שקלים'];if(m===6&&d>=7&&d<=13||m===6&&d===15&&U.city==='ירושלים')return['zach',d===15?'שבת פורים בירושלים':'שבת זכור'];if(N>0&&s===hs)return['hahod','שבת החודש'];if(N>0&&s===hs-7)return['para','שבת פרה'];if(m===7&&d>=8&&d<=14)return['gadol','שבת הגדול'];if(m===0&&d<10)return['shuva','שבת תשובה'];
 if(i===40&&d>17)return['pin','שבת אחרי י״ז בתמוז'];if(m===11||m===12)return i===42&&d===1?['masrc','ראש חודש אב']:null;if(f.rc)return['rc','שבת ראש חודש'];if(d===29)return['machar','ערב ראש חודש'];return null}
const comingShabbat=n=>{let s=n+6-wday(n);for(let k=0;k<5;k++,s+=7){const f=facts(s);if(!f.yt&&!f.hm)return s}return s};
const special=i=>{const s=comingShabbat(hebNow());return portion(s).includes(i)?haftOf(s,i):null};
/* of two joined portions the second one's haftarah is read, but Nitzavim keeps its own */
const haftPar=wk=>wk[0]===50?50:wk[wk.length-1];
function parasha(x){T=null;cur='r';setBar('שניים מקרא ואחד תרגום');cur=-1;$('chips').hidden=true;$('roll').hidden=true;const m=$('main'),hn=hebNow(),wk=thisWeek(hn),L=x?[+x]:wk,now=!x||wk.includes(+x),w=wday(hn),q=el('div','quick');if(!PAR[L[0]])return go('parasha');m.dataset.p='';m.replaceChildren(el('p','lead',now?'פרשת השבוע':'פרשה שבחרת'),el('h2','ptitle',L.map(i=>PAR[i]).join(' ו')));
 if(now){const t=wk.length>1?[2*w,2*w+1]:[w];t.forEach(j=>{const i=wk[Math.floor(j/7)];q.append(link((w===6?'לשבת: ':'ליום '+WD[w]+': ')+(wk.length>1?PAR[i]+', ':'')+ALN[j%7],wk.length>1?'השבוע שתי עליות ליום':'עלייה אחת ליום','p'+(T0+i*8+j%7)))});const hp=haftPar(wk),sp=special(hp);q.append(link('הפטרת השבת',sp?sp[1]:'של פרשת '+PAR[hp],'p'+(T0+hp*8+7)));m.append(q)}
 L.forEach(i=>{const d=el('div','grp'),r=el('div','grid');d.append(el('h2','',L.length>1?PAR[i]:'העליות'));ALN.forEach((a,j)=>r.append(link(a,'','p'+(T0+i*8+j))));d.append(r);m.append(d)});
 m.append(el('p','lead sm','בכל עלייה: כל הפסוקים, אחריהם כל התרגום, ואחריו רש״י. בסוף הפרשה ההפטרה, לפי מנהג הספרדים ועדות המזרח.'));
 HUM.forEach(([n,a,b])=>{const d=el('div','grp'),r=el('div','nums wide');d.append(el('h2','','חומש '+n));for(let i=a;i<b;i++)r.append(link(PAR[i],'','parasha-'+i,wk.includes(i)?'on':''));d.append(r);m.append(d)});
 m.append(el('div','foot','מקרא: מקרא על פי המסורה, CC BY-SA. תרגום אונקלוס: תורת אמת. רש״י: מהדורת רוזנבאום וזילברמן, 1929 עד 1934. שניהם נחלת הכלל. הכול דרך ספריא, עם תוספת סימנים. החלוקה לעליות לפי ספריא, וטבלת ההפטרות לפי hebcal. יש קהילות שמנהגן שונה.'));scrollTo(0,0)}
/* ---------- bookmarks: a long press on a passage hangs a silk ribbon on it, another long press takes it off ---------- */
let BM=store.get('bm',[]);
const RIB='<svg viewBox="0 0 30 74" aria-hidden="true"><path d="M3 0h24v70L15 59 3 70Z" fill="url(#rb)"/><path d="M3 0h24v9H3Z" fill="#000" fill-opacity=".28"/><path d="M5.2 0v62M24.8 0v62" fill="none" stroke="var(--r4)" stroke-width="1" stroke-dasharray="2.6 2"/><g fill="none" stroke="var(--r4)" stroke-width="1.25" stroke-linecap="round"><path d="M15 22v19M7.5 22v1a7.5 7.5 0 0 0 15 0v-1M10 22v1a5 5 0 0 0 10 0v-1M12.5 22v1a2.5 2.5 0 0 0 5 0v-1"/><path d="M11 42.5h8M12.5 40.3h5" stroke-width="1.5"/></g><g fill="var(--r4)"><path d="M7.5 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M10 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M12.5 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M15 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M17.5 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M20 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/><path d="M22.5 17.4c1.3 1.7 1 3.1 0 3.1s-1.3-1.4 0-3.1Z"/></g></svg>';
document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="rb" x1="0" x2="1" y1="0" y2=".12"><stop offset="0" stop-color="var(--r3)"/><stop offset=".22" stop-color="var(--r2)"/><stop offset=".42" stop-color="var(--r1)"/><stop offset=".62" stop-color="var(--r2)"/><stop offset="1" stop-color="var(--r3)"/></linearGradient></svg><div id="toast" role="status" hidden></div>');
const bmAt=(k,i)=>BM.findIndex(b=>b.k==k&&b.i==i&&cur>=0&&b.n===P[cur][0]);
function ribbon(p,fresh){const r=el('span','rib'+(fresh?' new':''),RIB);r.setAttribute('role','img');r.setAttribute('aria-label','סימניה');p.prepend(r);p.classList.add('bm')}
function ribbons(){BM.forEach(b=>{if(b.n!==P[cur][0])return;const p=$('main').querySelector(`.sec[data-k="${b.k}"] [data-i="${b.i}"]`);if(p&&!p.classList.contains('bm'))ribbon(p)})}
let tt=0;function toast(t,undo){const x=$('toast');x.replaceChildren(el('span','',t));const b=el('button','','ביטול');b.onclick=()=>{undo();x.hidden=true};x.append(b);x.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{x.hidden=true},4500)}
const firstWords=p=>{const a=[...p.childNodes].map(x=>x.nodeName==='I'?'':x.textContent).join('').trim();return a.length>70?a.slice(0,a.lastIndexOf(' ',70))+' ...':a};
function mark(p,quiet){const k=+p.closest('.sec').dataset.k,i=+p.dataset.i,j=bmAt(k,i);
 if(j>=0){const old=BM[j];BM=BM.filter(b=>b!==old);p.querySelector('.rib').remove();p.classList.remove('bm')}
 else{const x=firstWords(p);BM=[{n:P[cur][0],k,i,s:D.s[k][0],x}].concat(BM);ribbon(p,!quiet)}
 store.set('bm',BM);if(navigator.vibrate)try{navigator.vibrate(18)}catch(e){}if(!quiet)toast(j>=0?'הסימניה הוסרה':'הסימניה נשמרה',()=>mark(p,1))}
let lp=0,lx=0,ly=0,lpEl=null;const lpEnd=()=>{clearTimeout(lp);if(lpEl)lpEl.classList.remove('press');lpEl=null};
$('main').addEventListener('pointerdown',e=>{lpEnd();const p=e.target.closest('.sec .t');if(!p||e.button||cur<0)return;lx=e.clientX;ly=e.clientY;lpEl=p;p.classList.add('press');lp=setTimeout(()=>{lpEnd();mark(p)},520)});
addEventListener('pointermove',e=>{if(lpEl&&Math.hypot(e.clientX-lx,e.clientY-ly)>10)lpEnd()},{passive:true});for(const e of['pointerup','pointercancel','scroll'])addEventListener(e,lpEnd,{passive:true});
$('main').addEventListener('contextmenu',e=>{if(e.pointerType!=='mouse'&&e.target.closest('.sec .t'))e.preventDefault()});
function headOf(n,days){const[name,secs]=P[n],d=el('div','ptop'),b=el('button','fav'),w=()=>{const on=FAV.includes(name);b.innerHTML=STAR+(on?'במועדפים':'הוספה למועדפים');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)};w();b.onclick=()=>{favSet(name);w()};d.append(b);
 if(U.today&&secs.some(k=>D.w[k]||D.s[k][1].some(s=>s.includes('<q k')))){const f=T[0],e=el('div','fit',`<span>מותאם ל${dayName(days[0],NIGHT.test(name))}<small>${[...new Set(T.flatMap(extras))].concat(f.horef?'חורף':'קיץ').join(' · ')}</small></span>`),a=el('button','','להציג הכול');a.onclick=()=>{const k=place(),on=$('main').classList.toggle('all');a.textContent=on?'רק מה שאומרים':'להציג הכול';back(k)};e.append(a);d.append(e)}return d}
function prayer(n,at){const same=cur===n&&$('main').dataset.p===String(n)&&$('main').dataset.t===dayOf(P[n][0],P[n][2])+'|'+U.city+U.today;cur=n;const[name,secs,group]=P[n],m=$('main');setBar(name);$('roll').hidden=false;const days=dayOf(name,group),tk=days+'|'+U.city+U.today;T=days.map(facts);
 if(!same){m.replaceChildren(headOf(n,days));m.dataset.p=n;m.dataset.t=tk;secs.forEach(k=>{const[t,x]=D.s[k],d=el('section','sec');d.dataset.k=k;const hd=el('h2','',t),pf=psStar(k);if(pf)hd.append(pf);d.append(hd);x.forEach((s,i)=>{if(i===0&&plain(s).trim()===t)return;d.append(para(s,i,(D.w[k]||{})[i]))});if([...d.children].slice(1).every(e=>e.classList.contains('off')))d.classList.add('off','none');m.append(d)});
  ribbons();
  const nx=el('div','next');for(const[o,l]of[[n-1,'הקודם'],[n+1,'הבא']])if(P[o]&&P[o][3]===P[n][3]){const b=el('button','',`<small>${l}</small>${P[o][0]}`);b.onclick=()=>go('p'+o);nx.append(b)}m.append(nx);
  const c=$('chips');c.replaceChildren();c.hidden=secs.length<2;secs.forEach(k=>{const b=el('button');b.textContent=D.s[k][0];b.dataset.k=k;if(m.querySelector(`.sec[data-k="${k}"]`).classList.contains('none'))b.className='none';b.onclick=()=>m.querySelector(`.sec[data-k="${k}"]`).scrollIntoView();c.append(b)})}
 if(at){const p=m.querySelector(`.sec[data-k="${at[0]}"] [data-i="${at[1]}"]`)||m.querySelector(`.sec[data-k="${at[0]}"]`);if(p&&(p.classList.contains('off')||p.querySelector('.off'))){m.classList.add('all');const x=m.querySelector('.fit button');if(x)x.textContent='רק מה שאומרים'}found(p);return}
 clearFound();const y=store.get('pos',{})[name];scrollTo(0,0);if(y)document.fonts.ready.then(()=>{const p=m.querySelector(`.sec[data-k="${y[0]}"] [data-i="${y[1]}"]`);if(p&&cur===n)p.scrollIntoView()});track()}

/* where the reader stands: remembered for each prayer, and shown in the section row */
let tick=0;function track(){if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(cur<0)return;const top=$('chips').hidden?113:168;let s=null;for(const x of document.querySelectorAll('.sec')){if(!x.offsetHeight)continue;if(x.getBoundingClientRect().top<=top+30)s=x;else break}
 if(!s)s=document.querySelector('.sec');if(!s)return;const k=s.dataset.k;document.querySelectorAll('#chips button').forEach(b=>{const on=b.dataset.k===k;if(on&&!b.classList.contains('on'))$('chips').scrollTo({left:b.offsetLeft-$('chips').clientWidth/2+b.offsetWidth/2,behavior:'smooth'});b.classList.toggle('on',on)});
 if(!track.t)track.t=setTimeout(keepPlace,400)})}
function keepPlace(){track.t=0;if(cur<0||!P[cur])return;const k=place(),y=store.get('pos',{}),n=P[cur][0];if(scrollY<60||!k)delete y[n];else y[n]=[+k[0],+k[1]];store.set('pos',y);if(!P[cur][3]||P[cur][3]==='tor')store.set('lastp',n)}
addEventListener('scroll',track,{passive:true});

/* ---------- search: by word or by the name of a prayer, with or without vowels ---------- */
const FIN={ך:'כ',ם:'מ',ן:'נ',ף:'פ',ץ:'צ'},norm=s=>plain(s).replace(/[ךםןףץ]/g,c=>FIN[c]).replace(/[^\u05d0-\u05ea ]/g,' ').replace(/ +/g,' '),loose=s=>s.replace(/(?<=[^ ])[וי](?=[^ ])/g,'');
let X=null,words='',scope='all';
/* one entry: [page, section, line, its letters, its letters without vav and yud, the lines, where it is written, kind] */
const SCOPE={p:'תפילות',m:'מקרא',o:'אונקלוס',r:'רש״י',h:'הפטרות'},SC={p:'בתפילות',m:'בחומש',o:'בתרגום אונקלוס',r:'ברש״י',h:'בהפטרות'},VERSE=/^[\ue020-\ue023]?<i>([א-ת]{1,3})<\/i> /;
const letters=s=>' '+norm(s.replace(VERSE,'')).trim()+' ';
function index(){if(X)return;X=[];const seen=new Set();P.forEach(([n,secs,,hid],p)=>!hid&&secs.forEach(k=>!seen.has(k)&&seen.add(k)&&D.s[k][1].forEach((s,i)=>X.push([p,k,i,letters(s),null,D.s[k][1],P[p][0]+(P[p][1].length>1?' · '+D.s[k][0]:''),'p']))))}
/* the Humash, the Targum, Rashi and the haftarot join the search in small steps, so typing stays smooth */
let XT=null,torState='';
const rest=()=>new Promise(r=>setTimeout(r));
async function indexTorah(){if(torState==='on'||torState==='ok')return;torState='on';const out=[],add=(n,k,a,kind,head)=>{let pr='',v='';a.forEach((s,i)=>{if(s[0]==='\ue023'){pr=s.slice(1);v='';return}const m=s.match(VERSE);if(m)v=m[1];out.push([n,k,i,letters(s),null,a,(pr.startsWith('פרק')?head+', ':head?head+' · ':'')+pr+(v?', '+v:''),kind])})};
 try{for(let b=0;b<5;b++){const B=await humash(b);for(let i=HUM[b][1];i<HUM[b][2];i++){B[i-HUM[b][1]][1].forEach(([,mk,tg,rs],j)=>{const n=T0+i*8+j,k=1e5+(i*8+j)*10;add(n,k,mk,'m',HUM[b][0]);add(n,k+2,tg,'o',HUM[b][0]);add(n,k+3,rs,'r',HUM[b][0])});await rest()}}
  const h=await humash('h'),seen=new Set();h.r.forEach((a,i)=>{const t=a.join();if(!seen.has(t)){seen.add(t);add(T0+i*8+7,1e5+(i*8+7)*10,a,'h','')}});XT=out;torState='ok'}catch(e){torState='no'}
 if(!$('search').hidden)results()}
function find(q){index();const w=norm(q).trim(),out={names:[],by:{}};if(w.length<2)return out;const nm=s=>loose(norm(s.replace(/["״]/g,'')).trim()),ws=nm(q).split(' '),all=n=>{n=nm(n);return ws.every(x=>x.length>1&&n.includes(x))};
 PAR.forEach((n,i)=>{const t=' פרשת '+n;if(norm(t).includes(w)||norm(' שניים מקרא ואחד תרגום '+n).includes(w)&&(w.length>5||i===0))out.names.push(['פרשת '+n,'parasha-'+i,'שניים מקרא ואחד תרגום'])});if(out.names.length>8)out.names=[['שניים מקרא ואחד תרגום','parasha','פרשת השבוע']];
 P.forEach((p,i)=>{if(p[3])return;if((' '+norm(p[0])).includes(' '+w)||norm(p[0]).includes(w)||all(p[0]))out.names.push([p[0],'p'+i,p[2]]);p[1].forEach(k=>{if(p[1].length>1&&norm(D.s[k][0]).length>3&&(' '+norm(D.s[k][0])).includes(w))out.names.push([D.s[k][0],`p${i}-${k}-0`,p[0]])})});
 /* in each book: whole words first, then parts of words. if there is nothing, the same word with or without vav and yud */
 const v=loose(w);for(const c in SCOPE){const L=c==='p'?X:XT?XT.filter(x=>x[7]===c):[],whole=[],part=[];for(const x of L)if(x[3].includes(w))(x[3].includes(' '+w+' ')?whole:part).push(x);let hits=whole.concat(part),lo=false;
  if(!hits.length&&v.length>1){hits=L.filter(x=>(x[4]=x[4]||loose(x[3])).includes(v)).sort((a,b)=>b[4].includes(' '+v+' ')-a[4].includes(' '+v+' '));lo=hits.length>0}out.by[c]={hits,lo}}
 return out}
/* the found words inside a shown paragraph */
function ranges(node,q,lo){const w=norm(q).trim(),v=lo?loose(w):w,map=[];let s='';const tw=document.createTreeWalker(node,4);let sp=true;for(let t;t=tw.nextNode();)if(t.parentNode.className!=='rt')for(let i=0;i<t.data.length;i++){let c=t.data[i];if(/[\u0591-\u05bd\u05bf\u05c1-\u05c7]/.test(c))continue;c=FIN[c]||c;if(!/[\u05d0-\u05ea]/.test(c)){if(sp)continue;c=' ';sp=true}else sp=false;s+=c;map.push([t,i])}
 if(lo){let o='',m=[];for(let i=0;i<s.length;i++){if(/[וי]/.test(s[i])&&i&&s[i-1]!==' '&&s[i+1]&&s[i+1]!==' ')continue;o+=s[i];m.push(map[i])}s=o;map.splice(0,map.length,...m)}
 const out=[];for(let i=s.indexOf(v);i>=0&&out.length<40;i=s.indexOf(v,i+v.length)){const r=document.createRange(),a=map[i],b=map[i+v.length-1];r.setStart(a[0],a[1]);let e=b[1]+1;while(/[\u0591-\u05bd\u05bf\u05c1-\u05c7]/.test(b[0].data[e]||''))e++;r.setEnd(b[0],e);out.push(r)}return out}
function clearFound(){document.querySelectorAll('.hit').forEach(x=>x.classList.remove('hit'));if(window.CSS&&CSS.highlights)CSS.highlights.delete('found')}
let lo=false;function found(p){clearFound();if(!p)return;const r=words?ranges(p,words,lo):[];if(r.length&&window.CSS&&CSS.highlights){CSS.highlights.set('found',new Highlight(...r))}else if(words)p.classList.add('hit');
 document.fonts.ready.then(()=>{const top=(r[0]||p).getBoundingClientRect().top;scrollTo(0,scrollY+top-Math.min(innerHeight*.32,230));track()})}
function snippet(raw,q,l){const d=el('div','',text(raw.replace(VERSE,'').replace(/^[\ue020-\ue023]/,'')).replace(/<br>/g,' '));const r=ranges(d,q,l)[0];const f=document.createElement('span');if(!r){f.textContent=d.textContent.slice(0,110);return f}
 const all=d.textContent,pre=document.createRange();pre.setStart(d,0);pre.setEnd(r.startContainer,r.startOffset);const a=pre.toString().length,b=a+r.toString().length;let s=Math.max(0,a-45),e=Math.min(all.length,b+75);if(s){const z=all.indexOf(' ',s);if(z>=0&&z<a)s=z+1}if(e<all.length){const z=all.lastIndexOf(' ',e);if(z>b)e=z}
 const mk=el('mark');mk.textContent=all.slice(a,b);f.append((s?'... ':'')+all.slice(s,a),mk,all.slice(b,e)+(e<all.length?' ...':''));return f}
function results(limit=40){const q=$('q').value,R=$('res'),top=R.scrollTop;R.replaceChildren();if(norm(q).trim().length<2){R.append(el('p','','כתבו לפחות שתי אותיות, עם ניקוד או בלי. החיפוש עובר על התפילות, החומש, אונקלוס, רש״י וההפטרות. למשל: אשרי, גשם, ויאמר יעקב.'));return}
 if(!torState||torState==='no'&&navigator.onLine&&!results.t){results.t=torState==='no';indexTorah()}
 const f=find(q),by=f.by,n=c=>by[c].hits.length,sum=Object.keys(SCOPE).reduce((a,c)=>a+n(c),0),num=x=>x.toLocaleString('he-IL');
 const tabs=el('div','scp');for(const[c,t,x]of[['all','הכול',sum]].concat(Object.entries(SCOPE).map(([c,t])=>[c,t,n(c)]))){const wait=c!=='all'&&c!=='p'&&!XT,b=el('button','',`${t}<small>${wait?(torState==='no'?'-':'...'):num(x)}</small>`);b.setAttribute('aria-pressed',scope===c);b.onclick=()=>{scope=c;R.scrollTop=0;results()};tabs.append(b)}R.append(tabs);
 if(scope==='all'&&f.names.length){R.append(el('h3','','מעבר מהיר'));f.names.slice(0,8).forEach(([n,h,g])=>{const b=el('button','r');b.append(n,el('small','',g));b.onclick=()=>{words='';openAt(h)};R.append(b)})}
 const row=(x,l)=>{const b=el('button','r');b.append(el('small','',x[6]),snippet(x[5][x[2]],q,l));b.onclick=()=>{words=q;lo=l;openAt(`p${x[0]}-${x[1]}-${x[2]}`)};R.append(b)},more=(t,fn)=>{const b=el('button','r more');b.textContent=t;b.onclick=fn;R.append(b)};
 if(!XT&&scope!=='p')R.append(el('p','',torState==='no'?'החומש לא נטען. צריך אינטרנט בפעם הראשונה.':'מחפש גם בחומש, בתרגום וברש״י...'));
 if(scope==='all'){for(const c in SCOPE){const{hits,lo:l}=by[c];if(!hits.length)continue;R.append(el('h3','',`${SC[c]}${l?', מילים דומות':''}: ${num(hits.length)}`));hits.slice(0,4).forEach(x=>row(x,l));if(hits.length>4)more(`כל ${num(hits.length)} התוצאות ${SC[c]}`,()=>{scope=c;R.scrollTop=0;results()})}if(!sum&&XT)R.append(el('h3','','המילה לא נמצאה'))}
 else{const{hits,lo:l}=by[scope];if(hits.length||scope==='p'||XT)R.append(el('h3','',hits.length?`${SC[scope]}${l?', מילים דומות':''}: ${num(hits.length)}`:'המילה לא נמצאה '+SC[scope]));hits.slice(0,limit).forEach(x=>row(x,l));if(hits.length>limit)more(`עוד ${num(hits.length-limit)} תוצאות`,()=>results(limit+80))}
 if(limit>40||results.q===q+scope)R.scrollTop=top;results.q=q+scope}
function openAt(h){$('search').hidden=true;go(h)}
let qt=0;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(results,140)};$('q').onkeydown=e=>{if(e.key==='Enter'){clearTimeout(qt);results();$('q').blur()}};
$('find').onclick=()=>{$('search').hidden=false;$('q').focus();$('q').select();results()};$('qClose').onclick=()=>{$('search').hidden=true;$('find').focus()};

/* ---------- display sheet ---------- */
function sheet(){rollStop();const s=$('set'),st=s.hidden?0:s.scrollTop;s.replaceChildren();const top=el('div','top','<h2>תצוגה</h2>'),x=el('button','ic',$('qClose').innerHTML);x.setAttribute('aria-label','סגירה');x.onclick=closeAll;top.append(x);s.append(top);
 const redo=()=>{store.set('ui',U);look()},again=()=>{redo();if(cur>=0){track.now=1;const k=document.querySelector('.sec .t')&&place();$('main').dataset.p='';prayer(cur,null);back(k)}};
 const seg=(t,k,o,f)=>{s.append(el('h3','',t));const g=el('div','seg');for(const[v,n]of o){const b=el('button');b.textContent=n;b.setAttribute('aria-pressed',U[k]===v);b.onclick=()=>{U[k]=v;f();sheet()};g.append(b)}s.append(g)};
 seg('צבע','theme',[['light','בז׳ בהיר'],['dark','שחור'],['auto','לפי הטלפון']],redo);
 s.append(el('h3','','גודל הכתב'));const r=el('input');r.type='range';r.min=17;r.max=48;r.value=U.fs;r.id='fs';r.setAttribute('aria-label','גודל הכתב');let k0=null;r.oninput=()=>{k0=k0||(cur>=0&&place());U.fs=+r.value;redo();back(k0)};r.onchange=()=>{k0=null};s.append(r);
 seg('גופן','font',[['Frank','פרנק־ריהל'],['David','דוד'],['Noto','סידור']],again);
 s.append(el('h3','','סימונים'));const sw=(k,t,d,f)=>{const l=el('label','sw',`<span>${t}<small>${d}</small></span>`),i=el('input');i.type='checkbox';i.id='o-'+k;i.checked=U[k];i.onchange=()=>{U[k]=i.checked;f()};l.append(i);s.append(l)};
 const smp=(c,w)=>`<b class="smp">${c?'<em class="n">'+w+'</em>':w}</b>`;s.append(el('p','key',`<span>${smp(1,'בְ')} שווא נע, מרובע</span><span>${smp(0,'בְ')} שווא נח, עגול</span><span>${smp(0,'בּ')} דגש, נקודה גדולה</span><span>${smp(0,'חׇ')} קמץ קטן, רגל ארוכה</span><span class="kmil"><b class="smp">מֶֽלֶךְ</b> הטעמה, קו קטן</span>`));
 sw('today','רק מה שאומרים היום','מסתיר קטעים שלא שייכים ליום הזה',again);sw('na','הבדלה בין שווא נע לנח','כשזה כבוי, כל השוואים עגולים',redo);sw('kk','קמץ קטן','קמץ שקוראים כמו חולם, כמו בחוכמה',again);sw('mil','הטעמה, מלעיל ומלרע','קו קטן ליד ההברה המודגשת, במלעיל, ובמלרע שקל לטעות בו. לפי הטעמים, התנ״ך והסידור המודפס. לא מוצג יחד עם טעמי המקרא',again);sw('taam','טעמי המקרא','בפסוקים, כמו קריאת שמע ותהילים',again);sw('rt','ראשי תיבות','אותיות קצת יותר גדולות, ולידן בסוגריים קטנים מה יוצא מהן',again);sw('kav','ניקוד השם לפי הכוונות','כפי שמופיע במקור, בעמידה',again);
 if(window.Phone){s.append(el('h3','','תזכורות בטלפון'));if(!Phone.allowed()){const b=el('button','near','לאשר תזכורות בטלפון');b.onclick=()=>{Phone.ask();closeAll()};s.append(b)}
  const save=()=>{store.set('ui',U);syncRing()};sw('rmoon','ברכת הלבנה','כשמתחיל הזמן, ערב לפני, ובמוצאי שבת המתאים',save);sw('romer','ספירת העומר','כל ערב בצאת הכוכבים. בערב שבת וחג, לפני הדלקת נרות',save);if(weekly()){sw('rweek','איגרת הרמב״ן והפרק שלי','ביום ראשון, שעה אחרי שפותחים את הטלפון בבוקר',save);const l=el('div','city'),lb=el('label','','הפרק שלי בתהילים'),e=el('select');lb.htmlFor=e.id='perek';psalms().forEach(k=>{const o=el('option');o.value=D.s[k][0];o.textContent=PRK(o.value);e.append(o)});e.value=U.perek;e.onchange=()=>{U.perek=e.value;setPerek();save()};l.append(lb,e);s.append(l)}
  sw('rday','ימים שמשנים את התפילה','ראש חודש, חנוכה, צומות, חגים ועוד: יום לפני בצהריים, ובבוקר של אותו יום',save);{const l=el('div','city'),lb=el('label','','ההודעה של הבוקר בשעה'),e=el('select');lb.htmlFor=e.id='hour';for(let h=4.5;h<=9;h+=.5){const o=el('option');o.value=h;o.textContent=(h|0)+(h%1?':30':':00');e.append(o)}e.value=U.hour;e.onchange=()=>{U.hour=+e.value;save()};l.append(lb,e);s.append(l)}
  const b=el('button','near','לשלוח תזכורת לניסיון');b.onclick=()=>Phone.test();s.append(b)}
 s.append(city(()=>{FC.clear();again();if(cur<0)route();sheet();syncRing()}));s.hidden=false;$('shade').hidden=false;s.scrollTop=st}
function place(){for(const x of document.querySelectorAll('.t')){const b=x.getBoundingClientRect();if(b.height&&b.bottom>130)return[x.closest('.sec').dataset.k,x.dataset.i,b.top]}return null}
function back(k){if(!k)return;const x=document.querySelector(`.sec[data-k="${k[0]}"] [data-i="${k[1]}"]`);if(x)scrollTo(0,scrollY+x.getBoundingClientRect().top-k[2])}
$('aa').onclick=sheet;
function closeAll(){$('side').classList.remove('open');$('shade').hidden=true;$('set').hidden=true;$('search').hidden=true}
$('menu').onclick=()=>{$('side').classList.add('open');$('shade').hidden=false;const o=$('list').querySelector('.on');if(o)o.scrollIntoView({block:'center'})};$('sideClose').onclick=$('shade').onclick=closeAll;
addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});

function side(){const L=$('list');L.replaceChildren();const b=(t,to,id)=>{const x=el('button');x.textContent=t;x.dataset.p=id;x.onclick=()=>{words='';go(to)};L.append(x)};b('דף הבית','',-1);b('זמני היום','zmanim','z');b('תהילים להיום','tehilim','t');b('שניים מקרא ואחד תרגום','parasha','r');
 const fv=FAV.filter(favTo);if(fv.length){L.append(el('h3','','המועדפים שלי'));fv.forEach(n=>b(n,favTo(n),favTo(n).slice(1)))}let g='';P.forEach((p,i)=>{if(p[3])return;if(p[2]!==g){g=p[2];L.append(el('h3','',g))}b(p[0],'p'+i,i)});L.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.p===String(cur)))}

/* ---------- slow scrolling by itself ---------- */
let raf=0,rt=0,rem=0,held=false;const lines=()=>2+U.sp*1.6;/* lines in a minute */
function rollShow(){$('play').innerHTML=I(raf?'<path d="M8 5v14M16 5v14"/>':'<path d="M12 4v14M6 13l6 6 6-6"/>');$('play').setAttribute('aria-label',raf?'עצירת הגלילה':'גלילה אוטומטית');$('pace').hidden=!raf;$('spv').textContent=U.sp;$('sp').value=U.sp}
function rollStop(){if(raf)cancelAnimationFrame(raf);raf=0;rollShow()}
function rollStep(t){const dt=Math.min(100,t-rt);rt=t;if(!held){rem+=dt*lines()*U.fs*1.72/6e4;const u=1/devicePixelRatio,k=Math.floor(rem/u)*u;if(k>0){scrollBy(0,k);rem-=k}if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)return rollStop()}raf=requestAnimationFrame(rollStep)}
$('play').onclick=()=>{if(raf)return rollStop();rt=performance.now();rem=0;raf=requestAnimationFrame(rollStep);rollShow()};
const pace=v=>{U.sp=Math.max(1,Math.min(20,v));store.set('ui',U);rollShow()};$('slow').onclick=()=>pace(U.sp-1);$('fast').onclick=()=>pace(U.sp+1);$('sp').oninput=()=>pace(+$('sp').value);
addEventListener('touchstart',e=>{held=!e.target.closest('#roll')},{passive:true});for(const n of['touchend','touchcancel'])addEventListener(n,()=>{held=false},{passive:true});rollShow();

/* ---------- the arrow at the side: a tap goes to the start of the section, a drag runs through the whole prayer ---------- */
const DR={on:false,y0:0,at:0,moved:false,f:0};
const dragTop=()=>$('chips').hidden?121:179,dragLen=()=>Math.max(60,innerHeight-dragTop()-170),pageLen=()=>document.documentElement.scrollHeight-innerHeight;
function dragPlace(){DR.f=0;const h=$('roll').hidden||pageLen()<innerHeight*.6;$('drag').hidden=h;if(h||DR.on)return;$('drag').style.transform=`translateY(${dragTop()+dragLen()*Math.min(1,Math.max(0,scrollY/pageLen()))}px)`}
const dragSoon=()=>{if(!DR.f)DR.f=requestAnimationFrame(dragPlace)};addEventListener('scroll',dragSoon,{passive:true});addEventListener('resize',dragSoon);
const headLine=()=>$('chips').hidden?113:168,secNow=()=>{let s=null;for(const x of document.querySelectorAll('.sec')){if(!x.offsetHeight)continue;if(x.getBoundingClientRect().top<=headLine()+30)s=x;else break}return s};
function toStart(){const s=secNow();if(!s)return scrollTo(0,0);const L=[...document.querySelectorAll('.sec')],i=L.indexOf(s),top=x=>x.getBoundingClientRect().top+scrollY-headLine();/* already at the start: one section back */
 if(scrollY-top(s)>40)scrollTo(0,top(s));else if(i>0)scrollTo(0,top(L[i-1]));else scrollTo(0,0)}
$('up').addEventListener('pointerdown',e=>{if(e.button)return;rollStop();DR.on=true;DR.moved=false;DR.y0=e.clientY;DR.at=$('drag').getBoundingClientRect().top;$('up').setPointerCapture(e.pointerId);e.preventDefault()});
$('up').addEventListener('pointermove',e=>{if(!DR.on)return;const d=e.clientY-DR.y0;if(!DR.moved&&Math.abs(d)<6)return;DR.moved=true;const y=Math.min(dragTop()+dragLen(),Math.max(dragTop(),DR.at+d));$('drag').style.transform=`translateY(${y}px)`;$('drag').classList.add('go');scrollTo(0,(y-dragTop())/dragLen()*pageLen());const s=secNow();$('where').textContent=s?s.querySelector('h2').textContent:'ההתחלה';$('where').hidden=false});
const dragEnd=e=>{if(!DR.on)return;DR.on=false;$('where').hidden=true;$('drag').classList.remove('go');if(!DR.moved&&e.type==='pointerup')toStart();dragSoon()};$('up').addEventListener('pointerup',dragEnd);$('up').addEventListener('pointercancel',dragEnd);
$('up').onclick=e=>{if(e.detail===0)toStart()};/* keyboard */
new MutationObserver(dragSoon).observe($('main'),{childList:true});

/* ---------- start ---------- */
let awake=null;async function keep(){try{if(navigator.wakeLock&&!document.hidden&&(!awake||awake.released))awake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{keep();if(document.hidden){keepPlace();return}if(!D)return;/* a new day may have begun */if(cur>=0){const k=place();if($('main').dataset.t!==dayOf(P[cur][0],P[cur][2])+'|'+U.city+U.today){prayer(cur,null);back(k)}}else if(!location.hash)home()});document.addEventListener('click',keep,{once:true});
if('scrollRestoration'in history)history.scrollRestoration='manual';
$('main').append(el('p','','הסידור נטען...'));
fetch('siddur.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{D=d;d.menu.forEach(([g,L])=>L.forEach(([n,s])=>P.push([n,s,g])));
 d.month.forEach((s,i)=>P.push(['תהילים ל'+GEM(i+1)+' בחודש',s,'תהילים',1]));d.week.forEach((s,i)=>P.push(['תהילים ליום '+WD[i],s,'תהילים',2]));P.forEach((p,i)=>{if(p[0].startsWith('תהילים, ספר'))p[1].forEach(k=>{const n='תהילים '+D.s[k][0];PSN.set(n,`p${i}-${k}-0`);PSK.set(k,n)})});P.push([LETTER,[],'תהילים',3]);setPerek();T0=P.length;PAR.forEach(n=>ALN.forEach(a=>P.push(['פרשת '+n+', '+a,null,'פרשת השבוע','tor'])));side();
 const F=U.taam?'Noto':U.font==='David'?'David L':U.font,ready=Promise.all(['Frank',F].flatMap(f=>[document.fonts.load(`20px "${f}"`,'אָ'),document.fonts.load(`700 20px "${f}"`,'אָ')])).catch(()=>{});
 return Promise.race([ready,new Promise(r=>setTimeout(r,2500))]).then(()=>{addEventListener('hashchange',route);route();syncRing();addEventListener('visibilitychange',syncRing)})}).catch(e=>{console.error(e);$('main').replaceChildren(el('p','','הסידור לא נטען. בדקו את החיבור ורעננו את הדף.'))});
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='127.0.0.1'))navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>setTimeout(async()=>{/* keeps the Torah for use without a connection */for(const i of[0,1,2,3,4,'h'])if(!await caches.match('torah/'+i+'.json'))await fetch('torah/'+i+'.json')},9000)).catch(()=>{});
