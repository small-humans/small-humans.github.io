// Train du croquis : tout est calculé en mètres sur la carte (geo.json), puis projeté. Aucune position dessinée à la main.
(function(g){
const F=156,CX=430,HZ=268;
const pr=(X,Y,Z)=>[CX+F*X/Z,HZ-F*Y/Z];
const n=v=>v.toFixed(1), poly=(p,f,s,w)=>`<path d="M${p.map(q=>n(q[0])+','+n(q[1])).join('L')}Z" fill="${f}" stroke="${s||'none'}" stroke-width="${w||0}"/>`;
function fabrique(G){
  const V=G.voie, HAUT=G.haut+1.2; // rail à 1,2 m au-dessus du tablier
  const at=s=>{s=Math.max(0,Math.min(V.length-1.001,s));const i=Math.floor(s),q=s-i,a=V[i],b=V[i+1];return[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]};
  // une caisse : segment de voie [a,b], largeur 2,6 m ; renvoie le côté tourné vers nous et le bout visible
  function caisse(a,b,bas,haut,larg){
    const A=at(a),B=at(b),d=Math.hypot(B[0]-A[0],B[1]-A[1])||1,u=[(B[1]-A[1])/d*larg/2,-(B[0]-A[0])/d*larg/2];
    const q=(M,e,y)=>pr(M[0]+u[0]*e,HAUT+y,M[1]+u[1]*e);
    const cote=[q(A,1,bas),q(B,1,bas),q(B,1,haut),q(A,1,haut)];
    const dx=(B[0]-A[0])/d,dz=(B[1]-A[1])/d, vuA=dx*A[0]+dz*A[1]>0, vuB=dx*B[0]+dz*B[1]<0, M=vuA?A:vuB?B:null;
    const bout=M?[q(M,1,bas),q(M,-1,bas),q(M,-1,haut),q(M,1,haut)]:null;
    const sur=(t,y)=>[A[0]+(B[0]-A[0])*t+u[0],A[1]+(B[1]-A[1])*t+u[1],y];
    return{cote,bout,p:(t,y)=>{const m=sur(t,y);return pr(m[0],HAUT+y,m[1])}};
  }
  // s = position de la tête, sens = -1 vers l'encoche (il arrive), +1 vers le lointain (il part) ; [va,vb] : tronçon visible
  function rame(s,sens,va,vb,h,face){          // face : pont vu de face, on ne voit que le profil des wagons
    const C=[['loco',9]].concat(Array(G.wagons).fill(['wagon',9.2])); let out=[],fen='',pos=0;
    for(const[k,L]of C){
      let a=s-sens*pos,b=a-sens*L; pos+=L+.7; const lo=Math.min(a,b),hi=Math.max(a,b),x0=Math.max(lo,va),x1=Math.min(hi,vb); if(x1-x0<.3)continue;
      let o=''; const T=t=>(Math.max(x0,Math.min(x1,t))), seg=(p,q,y0,y1,l)=>{ // p,q : mètres depuis la tête de la caisse
        const u=T(a-sens*p),v=T(a-sens*q); return Math.abs(u-v)<.15?null:caisse(Math.min(u,v),Math.max(u,v),y0,y1,l)};
      const met=(c,f1,f2,w)=>{if(!c)return;if(c.bout&&!face)o+=poly(c.bout,f2,'#2b2a28',w);o+=poly(c.cote,f1,'#2b2a28',w)};
      const rond=(m,y,r,f)=>{const t=a-sens*m;if(t<x0||t>x1)return;const c=caisse(t-.05,t+.05,0,1,2.6).p(.5,y),e=F/at(t)[1];o+=`<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r*e)}" fill="${f}" stroke="#2b2a28" stroke-width=".5"/>`};
      if(k==='loco'){
        met(seg(5.9,9,.5,3.7,2.6),'#2f2d2b','#4a4643',.8); met(seg(.4,5.9,1.1,2.9,1.9),'#3b3835','#55504b',.8); met(seg(5.7,9.2,3.7,4,3),'#8c3a2e','#8c3a2e',.6);
        met(seg(1,1.7,2.9,4.5,.8),'#2b2a28','#2b2a28',.6); met(seg(3.1,3.8,2.9,3.5,.8),'#b08a4a','#b08a4a',.5); met(seg(0,.5,.3,1,2.2),'#a53a2e','#a53a2e',.5);
        const w=seg(6.7,8.2,2.2,3.3,2.62); if(w){o+=poly(w.cote,h==='nuit'?'#ffd98a':'#f6d98a');fen+=poly(w.cote,'#ffd98a')}
        for(const m of[1.6,3,4.4,7.4])rond(m,.65,.62,'#d9cdb8');
      }else{
        met(seg(0,L,.8,3.4,2.6),'#fbf7ee','#d9cdb8',.8); met(seg(0,L,.8,1.7,2.62),'#a53a2e','#7d2c23',.5); met(seg(-.1,L+.1,3.4,3.75,2.8),'#5d5a52','#5d5a52',.6);
        for(let i=0;i<5;i++){const w=seg(.9+i*1.6,1.9+i*1.6,2.05,3,2.64); if(w){o+=poly(w.cote,h==='nuit'?'#ffd98a':'#f6d98a','#2b2a28',.3);fen+=poly(w.cote,'#ffd98a')}}
        for(const m of[1.7,7.5])rond(m,.5,.5,'#2b2a28');
      }
      out.push([Math.max(...[a,b].map(t=>at(t)[1])),o]);
    }
    return{o:out.sort((x,y)=>y[0]-x[0]).map(x=>x[1]).join(''),fen};
  }
  // fumée : une bouffée tous les 1,1 m ; elle naît à la cheminée, monte et grossit ; rien ne sort dans les tunnels
  function fumee(hist,h){
    let a='',b=''; const c=h==='nuit'?'#cdd7ec':'#fff';
    for(const[s,age,sens]of hist){
      if(!G.vus.some(v=>s>v[0]&&s<v[1]))continue;
      const M=at(s-sens*1.35),i=Math.round(s*7)%5,X=M[0]+age*1.1,Y=HAUT+4.6+2.3*Math.pow(age,.8)+Math.sin(i*2.1)*.35*age*.5,r=(.5+.8*Math.pow(age,.75))*(F/M[1]),p=pr(X,Y,M[1]),o=Math.max(0,1-Math.pow(age/5,2.2));
      a+=`<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r+.45)}" fill="#a39c90" opacity="${o.toFixed(2)}"/>`; b+=`<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r)}" fill="${c}" opacity="${o.toFixed(2)}"/>`;
    }
    return a+b;
  }
  const VIT=15, A0=G.vus[0][0]-6, B0=G.vus[1][1]+50, L=B0-A0, D=L/VIT, PAUSE=2.5, CYCLE=2*(D+PAUSE);
  // à l'instant t : il vient du pont vers l'encoche, puis repart de l'encoche vers le lointain
  const ou=t=>{t=((t%CYCLE)+CYCLE)%CYCLE; return t<D+PAUSE?[B0-Math.min(t,D)*VIT-0,-1]:[A0-0+Math.min(t-D-PAUSE,D)*VIT,1]};
  const etat=(t,h)=>{const[s,sens]=ou(t),H=[]; for(let k=64;k>=0;k--){const pas=.085,q=Math.floor(t/pas)*pas-k*pas; if(t-q>5)continue; const[z,e]=ou(q); if(e===sens||true)H.push([z,t-q,e])}
    const N=rame(s,sens,...G.vus[0],h),R=rame(s,sens,...G.vus[1],h,true),f=fumee(H,h); return{N:f+N.o,R:f+R.o,NF:N.fen,RF:R.fen}};
  return{etat,CYCLE,D,PAUSE,ou};
}
g.fabriqueTrain=fabrique;
})(typeof module!=='undefined'?module.exports:window);
