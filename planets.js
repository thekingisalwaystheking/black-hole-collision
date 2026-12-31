/* Sun + planets as real 3D bodies in the same world as the black hole.
   Projected through the actual camera every frame: move/turn/fly and
   they parallax, grow, shrink and pass behind the hole like real objects.
   Orbits use real periods; the sun's direction follows your local clock. */
(function(){
const cv=document.getElementById('sky2'),ctx=cv.getContext('2d');
let W,H;function rs(){W=cv.width=innerWidth*Math.min(devicePixelRatio||1,2);
 H=cv.height=innerHeight*Math.min(devicePixelRatio||1,2);}addEventListener('resize',rs);rs();
function makePlanet(base,land,cloud,seed){
  const c=document.createElement('canvas');c.width=c.height=512;
  const x=c.getContext('2d');
  const g=x.createRadialGradient(190,190,40,256,256,256);
  g.addColorStop(0,base[0]);g.addColorStop(1,base[1]);
  x.fillStyle=g;x.beginPath();x.arc(256,256,256,0,7);x.fill();
  x.save();x.beginPath();x.arc(256,256,256,0,7);x.clip();
  let s=seed;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  x.fillStyle=land;
  for(let i=0;i<46;i++){const a=rnd()*7,r=Math.sqrt(rnd())*220;
    x.beginPath();x.ellipse(256+Math.cos(a)*r,256+Math.sin(a)*r,18+rnd()*70,12+rnd()*44,rnd()*3,0,7);
    x.globalAlpha=0.55+rnd()*0.4;x.fill();}
  x.fillStyle=cloud;
  for(let i=0;i<70;i++){const a=rnd()*7,r=Math.sqrt(rnd())*240;
    x.beginPath();x.ellipse(256+Math.cos(a)*r,256+Math.sin(a)*r,26+rnd()*80,6+rnd()*16,rnd()*0.6-0.3,0,7);
    x.globalAlpha=0.10+rnd()*0.25;x.fill();}
  x.restore();x.globalAlpha=1;return c;
}
/* world units = M (same as camera). Orbit radii far outside the disk. */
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
  const occluded=(pr)=>hole&&pr.dist>holeDist&&
    Math.hypot(pr.sx-hole.sx,pr.sy-hole.sy)<(14/pr.z)/pr.tanY*H/2;

  /* sun (3D, far away) */
  const sp=project(cam,sunPos);
  if(sp&&!occluded(sp)){
    const r=Math.max(6,(16/sp.z)/sp.tanY*H/2);
    const g=ctx.createRadialGradient(sp.sx,sp.sy,0,sp.sx,sp.sy,r*7);
    g.addColorStop(0,'rgba(255,246,220,0.95)');g.addColorStop(0.14,'rgba(255,214,150,0.5)');
    g.addColorStop(1,'rgba(255,190,110,0)');
    ctx.fillStyle=g;ctx.fillRect(sp.sx-r*7,sp.sy-r*7,r*14,r*14);
    ctx.fillStyle='#fffdf2';ctx.beginPath();ctx.arc(sp.sx,sp.sy,r,0,7);ctx.fill();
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
