import fs from 'node:fs';const T=import.meta.dirname+'/ham/kareler/tam/',C=import.meta.dirname+'/../';const l=[];const no=f=>String(f).padStart(3,'0');
for(const [dir,w] of [['genis',1280],['mobil',800]]){for(let f=0;f<48;f++)l.push({src:T+`kalip-${no(f)}.webp`,dst:`${C}kareler/v1/${dir}/kalip-karamel-${no(f)}.webp`,mod:'kalipK',f,w,q:.5});
 for(let f=0;f<76;f++){for(const [u,mod] of [['bitter','kremali'],['karamel','sutlu']])l.push({src:T+`kirilma-${no(f)}.webp`,dst:`${C}kareler/v1/${dir}/kirilma-${u}-${no(f)}.webp`,mod,f,w,q:.5})}}
for(const [u,mod] of [['bitter','kremali'],['karamel','sutlu']])l.push({src:T+'kirilma-075.webp',dst:`${C}kareler/v1/kesit-${u}.webp`,mod,f:75,w:1920,q:.72},{src:T+'kirilma-000.webp',dst:`${import.meta.dirname}/bar-${u}.webp`,mod,f:0,w:1280,q:.9});
fs.writeFileSync('hepsi.json',JSON.stringify({l}));console.log(l.length)
