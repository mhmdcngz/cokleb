// Pikselleri ürün rengine çevirir (ağırlık haritası bulanıklaştırılır; gürültü leke yapmasın).
// sutlu: koyu çikolata -> sütlü (kırılma). kremali: karamel -> leblebi kreması (kırılma). kalipK: kalıp sahnesi -> sütlü çikolata + karamel katmanı.
const yum=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
function bul(a,W,H,r){const t=new Float32Array(a.length),n=2*r+1;for(let y=0;y<H;y++){let s=0;const o=y*W;for(let x=-r;x<=r;x++)s+=a[o+Math.min(W-1,Math.max(0,x))];for(let x=0;x<W;x++){t[o+x]=s/n;s+=a[o+Math.min(W-1,x+r+1)]-a[o+Math.max(0,x-r)]}}
 for(let x=0;x<W;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(H-1,Math.max(0,y))*W+x];for(let y=0;y<H;y++){a[y*W+x]=s/n;s+=t[Math.min(H-1,y+r+1)*W+x]-t[Math.max(0,y-r)*W+x]}}return a}
const ara=(T,f)=>{let i=0;while(i<T.length-2&&f>T[i+1][0])i++;const A=T[i],B=T[i+1],k=Math.min(1,Math.max(0,(f-A[0])/(B[0]-A[0])));return A.slice(1).map((v,j)=>v+(B[j+1]-v)*k)};
const IC=[[12,.47,.5,.5,.53],[20,.44,.5,.5,.55],[27,.40,.505,.52,.58],[34,.345,.505,.515,.625],[41,.29,.508,.515,.692],[48,.25,.502,.517,.76],[55,.212,.488,.532,.803],[61,.19,.485,.53,.813],[75,.19,.493,.533,.82]];
const IP=[[0,.2],[4,.25],[9,.30],[13,.345],[17,.41],[21,.47],[26,.523],[30,.575],[34,.627],[38,.712],[43,.745],[47,.70]];
function cevir(d,mod,W,H,f){const N=W*H,w=new Float32Array(N),w2=new Float32Array(N),w3=new Float32Array(N),q=W/1280,ic=ara(IC,f);
 let ip=null;if(mod==='kalipK'&&f>=3){const e=ara(IP,f)[0];ip=[[0,.09],[.09,.19]].map(([a,b])=>{const x0=Math.max(0,Math.floor((e-.06)*W)),x1=Math.min(W-1,Math.ceil((e+.06)*W)),k=[];for(let x=x0;x<=x1;x++){let s=0,n=0;for(let y=Math.floor(a*H);y<b*H;y+=2){const i=(y*W+x)*4;s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;n++}k.push(s/n)}
   const mn=Math.min(...k),sira=[...k].sort((a,b)=>a-b),zem=sira[Math.floor(k.length*.7)];if(zem-mn<6)return null;const i0=k.indexOf(mn);let l=i0,r=i0;const es=(mn+zem)/2;while(l>0&&k[l]<es)l--;while(r<k.length-1&&k[r]<es)r++;return[(x0+l)/W,(x0+r)/W]})}
 for(let p=0,i=0;p<N;p++,i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,M=Math.max(r,g,b),m=Math.min(r,g,b),c=M-m,x=(p%W)/W,y=(p/W|0)/H;
  let h=c<.002?0:M===r?((g-b)/c)*60:M===g?120+((b-r)/c)*60:240+((r-g)/c)*60;if(h>200)h-=360;const s=M?c/M:0;
  if(mod==='sutlu'){const icte=f>=12?Math.max(yum(ic[0]-.012,ic[0]+.008,x)*(1-yum(ic[1]-.008,ic[1]+.012,x)),yum(ic[2]-.012,ic[2]+.008,x)*(1-yum(ic[3]-.008,ic[3]+.012,x))):0;
   const yuz=f>=12?Math.max(yum(ic[0]-.04,ic[0]-.015,x)*(1-yum(ic[1]+.005,ic[1]+.025,x)),yum(ic[2]-.03,ic[2]-.01,x)*(1-yum(ic[3]+.01,ic[3]+.04,x)))*yum(.22,.27,y)*(1-yum(.765,.80,y)):0;const esik=yum(.035,.13,M)*(1-yuz)+yum(.008,.05,M)*yuz;
   const dolgu=icte*yum(11,18,h)*yum(.35,.47,M); // krema, karamel, leblebi: dokunma
   w[p]=yum(-40,-12,h)*(1-yum(34,44,h))*yum(.03,.14,s)*esik*(1-yum(.56,.72,M))*(1-.78*yum(.75,.84,y))*yum(.22,.31,y)*(1-dolgu)}
  else if(mod==='kremali'){const icte=Math.max(yum(ic[0]-.006,ic[0]+.01,x)*(1-yum(ic[1]-.01,ic[1]+.006,x)),yum(ic[2]-.006,ic[2]+.01,x)*(1-yum(ic[3]-(f<52?-.006:.012),ic[3]+(f<52?.022:.002),x)))*(f>=14?1:0);
   w[p]=icte*yum(13,21,h)*(1-yum(40,46,h))*yum(.48,.66,s)*yum(.24,.40,M)*(1-yum(.67,.71,y))*yum(.22,.26,y)}
  else{const t=Math.min(1,Math.max(0,(y-.19)/.68)),k0=.185-.075*t,k1=.805+.075*t;const kalip=yum(.185,.205,y)*(1-yum(.855,.885,y))*yum(k0-.01,k0+.012,x)*(1-yum(k1-.012,k1+.01,x));
   w[p]=kalip*yum(-40,-12,h)*(1-yum(26,34,h))*yum(.24,.42,s)*yum(.02,.09,M)*(1-yum(.50,.66,M));
   let bant=null;if(ip&&y<.40){const A=ip[0]||ip[1],B=ip[1]||ip[0];if(A){const k=Math.min(1.35,Math.max(0,(y-.045)/.095));bant=[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k]}}if(bant&&y<.40){const e2=1;const e=.0022;w[p]=Math.max(w[p],(yum(bant[0]-e,bant[0]+e,x)*(1-yum(bant[1]-e,bant[1]+e,x)))*e2);w3[p]=(yum(bant[0]-e,bant[0]+e,x)*(1-yum(bant[1]-e,bant[1]+e,x)))*(1-yum(.33,.40,y))}
   w2[p]=kalip*yum(.355,.375,y)*(1-yum(.535,.552,y))*yum(23,29,h)*(1-yum(50,60,h))*yum(.07,.16,s)*yum(.38,.54,M)}}
 const R=n=>Math.max(1,Math.round(n*q));
 if(mod==='sutlu'){bul(w,W,H,R(3));bul(w,W,H,R(3))}else if(mod==='kremali')bul(w,W,H,R(2));else{bul(w,W,H,R(1.5));bul(w2,W,H,R(1.5))}
 for(let p=0,i=0;p<N;p++,i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,y=.3*r+.59*g+.11*b;let o,a=Math.min(1,w[p]*(mod==='sutlu'?1.3:1.1));
  if(mod==='kremali'){const L=Math.min(.97,.24+y*.84);o=[L*1.19,L*.945,L*.645]}else{const L=Math.pow(y,.60)*.86;o=[L*1.46,L*.86,L*.54]; if(mod==='sutlu'){const e=.045*a;o=[o[0]+e*1.46,o[1]+e*.86,o[2]+e*.54]}if(w3[p]>.01){const e=w3[p]*.13;o=[o[0]+e*1.46,o[1]+e*.86,o[2]+e*.54]}}
  let R_=r+(o[0]-r)*a,G=g+(o[1]-g)*a,B=b+(o[2]-b)*a;
  if(w2[p]>.004){const c=Math.min(1,w2[p]*1.1),s=(r-b)/(r||1),le=yum(.42,.54,s); // leblebi parçaları daha doygun: daha az boya
   const L=Math.pow(y,1.5),k=c*(1-.72*le);R_+=(Math.min(1,.22+L*.92)-R_)*k;G+=(.05+L*.64-G)*k;B+=(.02+L*.20-B)*k}
  d[i]=Math.min(255,Math.max(0,R_*255));d[i+1]=Math.min(255,Math.max(0,G*255));d[i+2]=Math.min(255,Math.max(0,B*255))}}
