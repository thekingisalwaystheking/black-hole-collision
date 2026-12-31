/* Real-time solar system overlay: sun by your local clock, planets on
   their real orbital periods, high-res pre-rendered shaded spheres. */
(function(){
const cv=document.getElementById('sky2'),ctx=cv.getContext('2d');
let W,H;function rs(){W=cv.width=innerWidth*Math.min(devicePixelRatio||1,2);
 H=cv.height=innerHeight*Math.min(devicePixelRatio||1,2);}addEventListener('resize',rs);rs();

/* pre-render a planet at 512px: continents, clouds, terminator baked per-frame via gradient */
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
const PLANETS=[
 {img:makePlanet(['#3d7bd6','#0b2a5e'],'#2e7d4f','#ffffff',12345),period:365.25,phase:0.7,orbit:0.36,size:0.030,name:'Earth-like'},
 {img:makePlanet(['#d98a4a','#6e2f10'],'#a85a28','#ffd9b0',777),period:686.98,phase:2.4,orbit:0.44,size:0.022,name:'Mars-like'},
 {img:makePlanet(['#e8d3ae','#9a7a4e'],'#c4a06a','#fff4e0',4242),period:4332.6,phase:4.1,orbit:0.52,size:0.045,name:'Gas giant'},
];
function frame(){
  requestAnimationFrame(frame);
  ctx.clearRect(0,0,W,H);
  const now=new Date();
  const hours=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600;
  const sunAng=(hours/24)*Math.PI*2-Math.PI/2;          // sun crosses sky by local time
  const sx=W/2+Math.cos(sunAng)*W*0.42, sy=H*0.30+Math.sin(sunAng)*H*0.22;
  const day=Math.max(0.15,Math.min(1,Math.sin(sunAng)*1.7+0.6));
  /* sun */
  let g=ctx.createRadialGradient(sx,sy,0,sx,sy,H*0.16);
  g.addColorStop(0,`rgba(255,246,220,${0.95*day})`);
  g.addColorStop(0.12,`rgba(255,214,150,${0.55*day})`);
  g.addColorStop(1,'rgba(255,190,110,0)');
  ctx.fillStyle=g;ctx.fillRect(sx-H*0.16,sy-H*0.16,H*0.32,H*0.32);
  ctx.fillStyle=`rgba(255,252,240,${day})`;
  ctx.beginPath();ctx.arc(sx,sy,H*0.016,0,7);ctx.fill();

  const epochDays=Date.now()/86400000;
  for(const p of PLANETS){
    const ang=p.phase+(epochDays/p.period)*Math.PI*2;   // real orbital period
    const px=W/2+Math.cos(ang)*W*p.orbit;
    const py=H/2+Math.sin(ang)*H*p.orbit*0.62;
    const r=H*p.size;
    if(Math.hypot(px-W/2,py-H/2)<H*0.20)continue;       // behind the hole
    ctx.drawImage(p.img,px-r,py-r,r*2,r*2);
    /* terminator: darkness opposite the sun */
    const dx=px-sx,dy=py-sy,dl=Math.hypot(dx,dy)||1;
    const tg=ctx.createLinearGradient(px-dx/dl*r,py-dy/dl*r,px+dx/dl*r,py+dy/dl*r);
    tg.addColorStop(0,'rgba(0,0,0,0)');tg.addColorStop(0.55,'rgba(0,0,0,0.25)');
    tg.addColorStop(1,'rgba(0,0,5,0.92)');
    ctx.fillStyle=tg;ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill();
    /* atmosphere rim toward sun */
    ctx.strokeStyle='rgba(150,190,255,0.35)';ctx.lineWidth=Math.max(1,r*0.03);
    ctx.beginPath();ctx.arc(px,py,r*0.99,Math.atan2(-dy,-dx)-1.1,Math.atan2(-dy,-dx)+1.1);ctx.stroke();
  }
  /* meteors */
  const t=performance.now()/1000;
  for(let i=0;i<3;i++){
    const cyc=((t*(0.045+i*0.016)+i*0.37)%1);
    if(cyc>0.14)continue;
    const k=cyc/0.14;
    const x0=W*(0.08+((i*37)%50)/100),y0=H*(0.08+((i*23)%30)/100);
    const x=x0+W*0.34*k,y=y0+H*0.20*k;
    const mg=ctx.createLinearGradient(x-W*0.07,y-H*0.04,x,y);
    mg.addColorStop(0,'rgba(255,255,255,0)');
    mg.addColorStop(1,`rgba(255,250,235,${Math.sin(k*Math.PI)*0.9})`);
    ctx.strokeStyle=mg;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x-W*0.07,y-H*0.04);ctx.lineTo(x,y);ctx.stroke();
  }
}
requestAnimationFrame(frame);
})();
