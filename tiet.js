// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Autokatujen geometria perustuu radan metreillä määriteltyihin poikkileikkauksiin.
import { PINTA } from './aineet.js';

const RATA = 3.04, PAINT = '#d9d8d1', AJO = '#505256', NURMI = '#627b47', KIVI = '#a4a39e', LAATTA = '#96958e';
const YLOS = [0, 1, 0], YLOS4 = [YLOS, YLOS, YLOS, YLOS];
const lerp = (a, b, t) => a + (b - a) * t;

function reunat(p, s) {
  let i = 1;
  while (i < p.length - 1 && p[i][0] < s) i++;
  const [a, b] = [p[i-1], p[i]], t = (s - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function leikkaa(p, akseli, raja, suunta) {
  const ulos = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i+1)%p.length], x = (a[akseli]-raja)*suunta, y = (b[akseli]-raja)*suunta;
    if (x >= 0) ulos.push(a);
    if ((x >= 0) !== (y >= 0)) ulos.push(a.map((n,j) => lerp(n,b[j],x/(x-y))));
  }
  return ulos;
}

export function teeTiet(data, rata, d) {
  const tiet = data?.tiet ?? [], aukot = data?.aukot ?? [], suojat = data?.merkit ?? [];
  const lohkot = tiet.flatMap(tie => tie.p.slice(1).map((w,i) => {
    const alku = tie.p[i][0], loppu = w[0], pisteet = [];
    for (let s = alku; s < loppu; s += 20) pisteet.push(rata.kohta(s));
    pisteet.push(rata.kohta(loppu));
    const x = pisteet.map(p=>p[0]), z = pisteet.map(p=>p[2]);
    return {tie, alku, loppu, x0:Math.min(...x)-30, z0:Math.min(...z)-30, x1:Math.max(...x)+30, z1:Math.max(...z)+30};
  }));

  // Muista myös pelin omat laiturien suojatiet ja erikseen piirretyt valoristeykset.
  const varatut = [...aukot, ...(d.katu?.suojatiet ?? []),
    ...d.pysakit.flatMap(({m})=>[[m-30,m-23],[m+23,m+30]]),
    ...suojat.map(([s])=>[s-2.7,s+2.7])];
  const vapaa = (a,b) => !varatut.some(([x,y])=>a < y+1.5 && b > x-1.5);
  const kiskoilla = (a,b) => a < RATA && b > -RATA;

  function piirra(pinnat, merkit, cx, cy, koko, korkeus) {
    const x0=cx-koko/2, z0=-cy-koko/2, x1=x0+koko, z1=z0+koko;
    function verkko(k, mon, vari, laji, pysty = false) {
      let q = mon;
      for (const [i,r,v] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]) {
        q = leikkaa(q,i,r,v);
        if (q.length < 3) return;
      }
      const p = q.map(([x,z,h])=>[x, korkeus(x,-z)+h,z]);
      const uv = q.map(p=>p.slice(3));
      if (p.length === 4) k.nelio(...p,vari,laji,uv,pysty?null:YLOS4);
      else for(let j=1;j+1<p.length;j++) k.nelio(p[0],p[j],p[j+1],p[j+1],vari,laji,
        [uv[0],uv[j],uv[j+1],uv[j+1]],pysty?null:YLOS4);
    }
    function piste(s,w,h) {
      const [x,,z] = rata.kohta(s,w);
      return [x,z,h,w,s];
    }
    function pala(k,a,b,x0,x1,y0,y1,h,vari,laji) {
      if(x1-x0 < .005 && y1-y0 < .005) return;
      verkko(k,[piste(a,x0,h),piste(a,x1,h),piste(b,y1,h),piste(b,y0,h)],vari,laji);
    }
    function kaista(k,a,b,reuna,levea,h,vari,laji) {
      const x=reuna(a),y=reuna(b);
      pala(k,a,b,x-levea/2,x+levea/2,y-levea/2,y+levea/2,h,vari,laji);
    }

    for (const {tie,alku,loppu,...alue} of lohkot) {
      if(alue.x0>=x1 || alue.x1<=x0 || alue.z0>=z1 || alue.z1<=z0) continue;
      const {p,tyyppi,erotus,reunat:viivat} = tie;
      const prof = s=>reunat(p,s);
      const keski = s=>tie.keski??((prof(s)[0]+prof(s)[1])/2);
      const katkot = new Set([alku,loppu]);
      for(let s=Math.ceil(alku/2)*2;s<loppu;s+=2) katkot.add(s);
      for(const [a,b] of [...aukot,...d.sillat]) for(const s of [a,b]) if(s>alku && s<loppu) katkot.add(s);
      const s = [...katkot].sort((a,b)=>a-b);
      for(let i=1;i<s.length;i++){
        const a=s[i-1],b=s[i],m=(a+b)/2;
        if(d.sillat.some(([x,y])=>m>x && m<y) || (d.tunnelit ?? []).some(([x,y])=>m>x && m<y)) continue;
        const x=prof(a), y=prof(b);
        if(tyyppi==='nurmi'){ if(!aukot.some(([p,q])=>m>p && m<q)) pala(pinnat,a,b,x[0],x[1],y[0],y[1],.062,NURMI,PINTA.nurmi); continue; }
        // Kiskot ja nurmirata omassa verkkossaan. Ylikulun piirto jatkuu radan molemmin puolin.
        for(const [lo,hi] of [[-Infinity,-RATA],[RATA,Infinity]]){
          const u=Math.max(lo,Math.min(hi,x[0])),v=Math.max(lo,Math.min(hi,x[1]));
          const f=Math.max(lo,Math.min(hi,y[0])),g=Math.max(lo,Math.min(hi,y[1]));
          if(v-u < .005 && g-f < .005) continue;
          pala(pinnat,a,b,u,v,f,g,.055,AJO,PINTA.asfaltti);
          for(const [j,l] of [[.27,.09],[.73,.075]]) { // kulunut asfaltti varsinaisen renkaan kohdalla
            const c=lerp(u,v,j),e=lerp(f,g,j);
            if(v-u>2 && g-f>2) pala(pinnat,a,b,c-l,c+l,e-l,e+l,.059,'#55575a',PINTA.asfaltti);
          }
        }
        if(tie.piennar && vapaa(a,b)) {
          pala(pinnat,a,b,Math.max(RATA,x[0]-.62),x[0],Math.max(RATA,y[0]-.62),y[0],.053,'#627b47',PINTA.nurmi);
        }
        if(erotus && !aukot.some(([x,y])=>m>x && m<y) &&
          !suojat.some(([x])=>Math.abs(x-m)<2.1)){
          const vasen=erotus==='vasen', j=vasen?0:1, suunta=vasen?-1:1;
          const u=x[j],v=y[j];
          const x2=vasen?Math.max(RATA,u-1.95):Math.min(-RATA,u+1.95);
          const y2=vasen?Math.max(RATA,v-1.95):Math.min(-RATA,v+1.95);
          if(Math.min(Math.abs(u-x2),Math.abs(v-y2))>.25){
            pala(pinnat,a,b,Math.min(u,x2),Math.max(u,x2),Math.min(v,y2),Math.max(v,y2),.148,LAATTA,PINTA.laatta);
            pala(pinnat,a,b,Math.min(u,u+suunta*.13),Math.max(u,u+suunta*.13),Math.min(v,v+suunta*.13),Math.max(v,v+suunta*.13),.154,KIVI,PINTA.graniitti);
            let reuna=[piste(a,u,.052),piste(b,v,.052),piste(b,v,.154),piste(a,u,.154)];
            if(!vasen) reuna.reverse();
            verkko(pinnat,reuna,KIVI,PINTA.graniitti,true);
            // kiskojen ja reunakäytävän väli on nurmea
            const r1=vasen?RATA:x2, r2=vasen?x2:-RATA, r3=vasen?RATA:y2, r4=vasen?y2:-RATA;
            if(Math.max(r2-r1,r4-r3)>.3) pala(pinnat,a,b,r1,r2,r3,r4,.10,NURMI,PINTA.nurmi);
          }
        }
        if(viivat && vapaa(a,b) && !kiskoilla(x[0],x[1]) && !kiskoilla(y[0],y[1])){
          const sivut=viivat==='molemmat'?[0,1]:[x[0]<0?0:1];
          for(const j of sivut) kaista(merkit,a,b,tonni=>prof(tonni)[j]+(j===0?.16:-.16),.10,.071,PAINT,0);
        }
      }
      if(tyyppi==='kaista' || tyyppi==='keski'){
        for(let a=Math.ceil(alku/4)*4;a<loppu;a+=4){
          const b=a+1;
          if(b>p.at(-1)[0] || !vapaa(a,b) || d.sillat.some(([x,y])=>a<y && b>x) ||
             (d.tunnelit ?? []).some(([x,y])=>a<y && b>x)) continue;
          const x=keski(a),y=keski(b), r=prof(a);
          if(Math.min(Math.abs(x),Math.abs(y))<RATA+.24 || x<r[0]+1.25 || x>r[1]-1.25) continue;
          kaista(merkit,a,b,keski,.10,.071,PAINT,0);
        }
      }
      for(const [s,d0,laji] of suojat){
        if(s<alku || s>=loppu || d.sillat.some(([x,y])=>s>x && s<y)) continue;
        const [x,y]=prof(s);
        if(d0<x-.3 || d0>y+.3 || y-x<2.8) continue;
        if(laji==='crossing'){
          for(let w=x+.2; w+.5<y-.15; w+=1){
            if(!kiskoilla(w,w+.5)) pala(merkit,s-1.5,s+1.5,w,w+.5,w,w+.5,.072,PAINT,0);
          }
        } else {
          const keskikohta=(x+y)/2, kapea=tyyppi==='yksi';
          const o=kapea || d0<keskikohta?x:keskikohta, p=kapea || d0>=keskikohta?y:keskikohta;
          if(!kiskoilla(o,p)) pala(merkit,s-.2,s+.2,o+.16,p-.16,o+.16,p-.16,.072,PAINT,0);
        }
      }
    }
  }
  return {piirra};
}
