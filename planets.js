/* Sun + planets as real 3D bodies in the same world as the black hole.
   Projected through the actual camera every frame: move/turn/fly and
   they parallax, grow, shrink and pass behind the hole like real objects.
   Orbits use real periods; the sun's direction follows your local clock. */
(function(){
const cv=document.getElementById('sky2'),ctx=cv.getContext('2d');
let W,H;function rs(){W=cv.width=innerWidth*Math.min(devicePixelRatio||1,2);
 H=cv.height=innerHeight*Math.min(devicePixelRatio||1,2);}addEventListener('resize',rs);rs();
function makePlanet(base,land,cloud,seed){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const x=c.getContext('2d');
  const g=x.createRadialGradient(380,380,80,512,512,512);
  g.addColorStop(0,base[0]);g.addColorStop(1,base[1]);
  x.fillStyle=g;x.beginPath();x.arc(512,512,512,0,7);x.fill();
  x.save();x.beginPath();x.arc(512,512,512,0,7);x.clip();
  let s=seed;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  x.fillStyle=land;
  for(let i=0;i<46;i++){const a=rnd()*7,r=Math.sqrt(rnd())*220;
    x.beginPath();x.ellipse(512+Math.cos(a)*r*2,512+Math.sin(a)*r*2,36+rnd()*140,24+rnd()*88,rnd()*3,0,7);
    x.globalAlpha=0.55+rnd()*0.4;x.fill();}
  x.fillStyle=cloud;
  for(let i=0;i<70;i++){const a=rnd()*7,r=Math.sqrt(rnd())*240;
    x.beginPath();x.ellipse(512+Math.cos(a)*r*2,512+Math.sin(a)*r*2,52+rnd()*160,12+rnd()*32,rnd()*0.6-0.3,0,7);
    x.globalAlpha=0.10+rnd()*0.25;x.fill();}
  x.restore();x.globalAlpha=1;return c;
}
/* world units = M (same as camera). Orbit radii far outside the disk. */
const SUN_TEX=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;
 const x=c.getContext('2d');const g=x.createRadialGradient(256,256,20,256,256,256);
 g.addColorStop(0,'#fffbe8');g.addColorStop(0.55,'#ffd977');g.addColorStop(0.85,'#ff9a2e');g.addColorStop(1,'#e85d04');
 x.fillStyle=g;x.fillRect(0,0,512,512);
 let sd=99;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
 for(let i=0;i<2600;i++){const a=rnd()*7,rr=Math.sqrt(rnd())*250;
   x.fillStyle=rnd()>0.5?'rgba(255,255,230,0.20)':'rgba(210,90,10,0.20)';
   x.beginPath();x.arc(256+Math.cos(a)*rr,256+Math.sin(a)*rr,2+rnd()*9,0,7);x.fill();}
 for(let i=0;i<26;i++){const a=rnd()*7,rr=Math.sqrt(rnd())*210;
   x.fillStyle='rgba(120,45,5,0.35)';x.beginPath();
   x.ellipse(256+Math.cos(a)*rr,256+Math.sin(a)*rr,5+rnd()*16,3+rnd()*8,rnd()*3,0,7);x.fill();}
 return c;})();
const PLANETS=[
 {img:makePlanet(['#3d7bd6','#0b2a5e'],'#2e7d4f','#ffffff',12345),period:365.25,phase:2.768,orbit:210,radius:6, incl:0.10},
 {img:makePlanet(['#d98a4a','#6e2f10'],'#a85a28','#ffd9b0',777),  period:686.98,phase:1.691,orbit:300,radius:5,incl:-0.06},
 {img:makePlanet(['#e8d3ae','#9a7a4e'],'#c4a06a','#fff4e0',4242), period:4332.6,phase:3.425,orbit:400,radius:11, incl:0.16},
];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function project(cam,P){
  const d=[P[0]-cam.pos[0],P[1]-cam.pos[1],P[2]-cam.pos[2]];
  const {fwd,right,up}=cam.axes;
  const z=dot(d,fwd); if(z<2)return null;
  const tanY=Math.tan(cam.fovY/2),tanX=tanY*W/H;
  const x=dot(d,right)/(z*tanX), y=dot(d,up)/(z*tanY);
  if(Math.abs(x)>1.3||Math.abs(y)>1.3)return null;
  return {sx:(x*0.5+0.5)*W, sy:(0.5-y*0.5)*H, dist:Math.hypot(...d), z, tanY};
}
function frame(){
  requestAnimationFrame(frame);
  ctx.clearRect(0,0,W,H);
  const cam=window.__gargCam; if(!cam)return;
  const now=new Date();
  const hours=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600;
  const sunAng=(hours/24)*Math.PI*2;                    // sun direction by local time
  const sunPos=[Math.cos(sunAng)*1200,Math.sin(sunAng)*1200,260];
  const hole=project(cam,[0,0,0]);
  const holeDist=Math.hypot(...cam.pos);
  const occluded=(pr)=>{ if(!hole||pr.dist<=holeDist) return false;
    const diskPx=(27/holeDist)/hole.tanY*H/2;           // accretion disk angular radius
    const dx=Math.abs(pr.sx-hole.sx), dy=Math.abs(pr.sy-hole.sy);
    return dx<diskPx && dy<diskPx*0.42; };              // behind disk plane/shadow: hidden

  /* sun (3D, far away) */
  const sp=project(cam,sunPos);
  if(sp&&!occluded(sp)){
    const r=Math.max(6,(16/sp.z)/sp.tanY*H/2);
    const t=performance.now()/1000;
    /* corona: layered glow + rotating streamer rays */
    const g=ctx.createRadialGradient(sp.sx,sp.sy,0,sp.sx,sp.sy,r*8);
    g.addColorStop(0,'rgba(255,240,205,0.95)');g.addColorStop(0.13,'rgba(255,205,130,0.55)');
    g.addColorStop(0.35,'rgba(255,160,70,0.18)');g.addColorStop(1,'rgba(255,140,50,0)');
    ctx.fillStyle=g;ctx.fillRect(sp.sx-r*8,sp.sy-r*8,r*16,r*16);
    ctx.save();ctx.translate(sp.sx,sp.sy);ctx.rotate(t*0.01);
    for(let i=0;i<28;i++){const a=i/28*Math.PI*2+Math.sin(t*0.3+i)*0.05;
      const len=r*(2.2+1.6*Math.abs(Math.sin(i*7.3+t*0.22)));
      const rg=ctx.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);
      rg.addColorStop(0,'rgba(255,215,150,0.35)');rg.addColorStop(1,'rgba(255,160,70,0)');
      ctx.strokeStyle=rg;ctx.lineWidth=Math.max(1,r*0.05);
      ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.9,Math.sin(a)*r*0.9);
      ctx.lineTo(Math.cos(a)*len,Math.sin(a)*len);ctx.stroke();}
    ctx.restore();
    /* granulated fiery surface (pre-rendered, slowly rotating) */
    ctx.save();ctx.beginPath();ctx.arc(sp.sx,sp.sy,r,0,7);ctx.clip();
    ctx.drawImage(SUN_TEX,sp.sx-r,sp.sy-r,r*2,r*2);
    const limb=ctx.createRadialGradient(sp.sx,sp.sy,r*0.55,sp.sx,sp.sy,r);
    limb.addColorStop(0,'rgba(255,255,240,0.25)');limb.addColorStop(0.8,'rgba(255,170,60,0.05)');
    limb.addColorStop(1,'rgba(200,80,10,0.55)');
    ctx.fillStyle=limb;ctx.fillRect(sp.sx-r,sp.sy-r,r*2,r*2);
    ctx.restore();
  }
  const epochDays=Date.now()/86400000;
  const bodies=PLANETS.map(p=>{
    const ang=p.phase+(epochDays/p.period)*Math.PI*2;   // real orbital period
    const P=[Math.cos(ang)*p.orbit,Math.sin(ang)*p.orbit,Math.sin(ang+p.incl*7)*p.orbit*p.incl];
    return {p,P,pr:project(cam,P)};
  }).filter(b=>b.pr&&!occluded(b.pr)).sort((a,b)=>b.pr.dist-a.pr.dist);

  for(const {p,P,pr} of bodies){
    const r=Math.max(2,(p.radius/pr.z)/pr.tanY*H/2);
    ctx.drawImage(p.img,pr.sx-r,pr.sy-r,r*2,r*2);
    /* terminator faces away from the real sun position */
    const sd=sp?[sp.sx-pr.sx,sp.sy-pr.sy]:[1,0];
    const dl=Math.hypot(...sd)||1,ux=sd[0]/dl,uy=sd[1]/dl;
    const tg=ctx.createLinearGradient(pr.sx+ux*r,pr.sy+uy*r,pr.sx-ux*r,pr.sy-uy*r);
    tg.addColorStop(0,'rgba(0,0,0,0)');tg.addColorStop(0.55,'rgba(0,0,0,0.25)');
    tg.addColorStop(1,'rgba(0,0,5,0.94)');
    ctx.fillStyle=tg;ctx.beginPath();ctx.arc(pr.sx,pr.sy,r,0,7);ctx.fill();
    ctx.strokeStyle='rgba(150,190,255,0.35)';ctx.lineWidth=Math.max(1,r*0.03);
    const sa=Math.atan2(uy,ux);
    ctx.beginPath();ctx.arc(pr.sx,pr.sy,r*0.99,sa-1.1,sa+1.1);ctx.stroke();
  }
}
requestAnimationFrame(frame);
})();
