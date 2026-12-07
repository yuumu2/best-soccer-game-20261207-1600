import { GOAL, PITCH } from './config.js';
import { renderHUD, renderChalkboard, renderResultsBoard, renderOverlay } from './ui.js';

const ink='#151a2d', ivory='#f8ecd2', gold='#ffd477';
const ellipse=(c,x,y,rx,ry,color)=>{
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=color; c.fill();
};
const line=(c,points,color,width=1)=>{
  c.beginPath(); points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
};
const poly=(c,points,color)=>{
  c.beginPath(); points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath(); c.fillStyle=color; c.fill();
};
const rand=n=>((Math.sin(n*81.17+8)*43758.5453)%1+1)%1;

function tower(c,x,flip) {
  line(c,[[x-10,71],[x-5,39],[x+5,39],[x+10,71]],'#6f6581',2);
  line(c,[[x-8,65],[x+7,54],[x-6,49],[x+9,66]],'#453e5d',1);
  c.fillStyle='#141727'; c.fillRect(x-26,39,52,14);
  for (let i=0;i<8;i++) {
    c.fillStyle=i%2 ? '#ffcf80' : '#fff0c6';
    c.fillRect(x-23+i*6,42,4,7);
  }
  const ray=c.createLinearGradient(x,45,x+flip*140,151);
  ray.addColorStop(0,'#ffce863c'); ray.addColorStop(1,'#ffce8600');
  poly(c,[[x-22,45],[x+24,45],[x+flip*340+70,160],[x+flip*340-105,160]],ray);
}

function goal(c,x,dir) {
  const {top,bottom,depth}=GOAL, back=x+dir*depth;
  poly(c,[[x,top],[back,top-8],[back,bottom-8],[x,bottom]],'#b0c9d333');
  for (let y=top;y<=bottom;y+=8) line(c,[[x,y],[back,y-8]],'#d5e2d774');
  for (let i=1;i<=4;i++) {
    const d=i/4;
    line(c,[[x+depth*dir*d,top-d*8],[x+depth*dir*d,bottom-d*8]],'#cedfda75');
  }
  line(c,[[x,bottom],[back,bottom-8],[back,top-8],[x,top]],'#c7d6d7',1.5);
  line(c,[[x,top],[x,bottom]],ivory,2.5);
}

export function drawPitchAndStadium(c,m) {
  const sky=c.createLinearGradient(0,34,0,104);
  sky.addColorStop(0,'#222744'); sky.addColorStop(1,'#59435d');
  c.fillStyle=sky; c.fillRect(0,0,768,480);
  c.fillStyle='#252a46'; c.fillRect(0,46,768,33);
  const level=Math.max(...m.tempo), roaring=level===100 || m.eruption>0, standing=level>=75 || roaring;
  for (let row=0;row<4;row++) {
    c.fillStyle=['#3e3858','#302e4b','#45405b','#333551'][row];
    c.fillRect(0,45+row*7,768,7);
    for (let col=0;col<112;col++) {
      const n=row*112+col, x=col*7+rand(n)*4;
      if (rand(n+998)<.14) continue;
      const bob=(roaring ? 3.8 : standing ? 2.7 : level>=50 ? 1.4 : 0)*Math.sin(n*.81+m.elapsed*11);
      const y=49+row*7+bob;
      const palette=['#b27367','#666487','#d8a480','#405c7d','#e3ccb1','#a08aa1','#485277'];
      c.fillStyle=palette[Math.floor(rand(n+4)*palette.length)];
      c.fillRect(x-1,y-1,4,standing ? 4 : 3);
      c.fillStyle='#e0b296'; c.fillRect(x,y-2,2,2);
      if (level>=50 && rand(n+53)<(roaring ? .28 : .08)) {
        line(c,[[x-3,y-3],[x+5,y-4+bob*.5]],n%2 ? '#fbc77e' : '#65cee5',1.5);
      }
      if (standing && rand(n+74)>.99 && Math.sin(n+m.elapsed*9)>.1) {
        line(c,[[x-4,y],[x+4,y],[x,y],[x,y-5],[x,y+5]],'#fff4cc',1);
      }
    }
  }
  c.fillStyle='#252c42'; c.fillRect(0,79,768,401);
  for (let y=88;y<436;y+=6) {
    c.fillStyle=y%12===4 ? '#343950' : '#2c3449';
    c.fillRect(0,y,768,2);
  }
  const {left,top,right,bottom,cx,cy}=PITCH;
  c.fillStyle='#151c2e'; c.fillRect(left-5,top-3,650,360);
  for (let i=0;i<10;i++) {
    c.fillStyle=i%2 ? '#2c7a48' : '#236b3e';
    c.fillRect(left+i*64,top,64,bottom-top);
  }
  c.strokeStyle='#e4ebc1d5'; c.lineWidth=1.5;
  c.strokeRect(left+.5,top+.5,right-left-1,bottom-top-1);
  c.strokeRect(left,cy-88,96,176); c.strokeRect(right-96,cy-88,96,176);
  c.strokeRect(left,cy-44,34,88); c.strokeRect(right-34,cy-44,34,88);
  line(c,[[cx,top],[cx,bottom]],'#e4ebc1d5',1.5);
  c.beginPath(); c.arc(cx,cy,47,0,Math.PI*2); c.stroke();
  c.beginPath(); c.arc(left+67,cy,46,-.89,.89); c.stroke();
  c.beginPath(); c.arc(right-67,cy,46,Math.PI-.89,Math.PI+.89); c.stroke();
  for (const x of [left+67,cx,right-67]) ellipse(c,x,cy,2.2,2.2,ivory);
  goal(c,left,-1); goal(c,right,1);
  tower(c,91,1); tower(c,677,-1);
  if (m.boost[0]>0) {
    const light=c.createLinearGradient(0,42,0,174);
    light.addColorStop(0,m.boostType[0]==='wave' ? '#ffc27152' : '#67d9ff65');
    light.addColorStop(1,'#ffffff00');
    c.fillStyle=light; c.fillRect(0,39,768,138);
  }
  const banner=m.banner || (level===100 ? 'TEMPO MAX — MAKE THE CALL' :
    m.eruption>0 ? 'GOAL • FLOODLIGHT CUP' : m.noticeTime>0 ? m.notice : 'FLOODLIGHT CUP');
  const boards=['LUX RADIO','PENUMBRA',banner,'PIVOT SPORT','NIGHT HARBOR'];
  const spans=[[45,108],[155,113],[270,228],[500,113],[615,108]];
  c.font='bold 8px monospace'; c.textAlign='center'; c.textBaseline='middle';
  boards.forEach((label,i)=>{
    const [x,w]=spans[i];
    const flash=level===100 && Math.cos(m.elapsed*13+i*Math.PI)>.05;
    c.fillStyle=flash ? (i===2 ? '#fff3bb' : '#8de9f4') :
      i===2 ? (m.eruption>0 ? '#efb86d' : '#edca8d') : '#36374f';
    c.fillRect(x,72,w,10); c.fillStyle=flash || i===2 ? ink : '#d1c1cf';
    c.fillText(label,x+w/2,77);
  });
  for (const [x,y,outward,inward] of [
    [left,top,-1,1],[right,top,1,1],[left,bottom,-1,-1],[right,bottom,1,-1],
  ]) {
    const tip=y+13*inward;
    line(c,[[x,y],[x,tip]],ink,3);
    line(c,[[x,y],[x,tip]],ivory,1.4);
    poly(c,[[x,tip],[x+11*outward,tip-4*inward],[x,tip-8*inward]],ink);
    poly(c,[[x,tip-inward],[x+9*outward,tip-4*inward],[x,tip-7*inward]],gold);
  }
}

export function drawTacticalOverlays(c,m) {
  for (const {x,y,angle,reach,half,on} of m.wedges) {
    c.beginPath(); c.moveTo(x,y); c.arc(x,y,reach,angle-half,angle+half); c.closePath();
    c.fillStyle=on ? '#ff426b70' : '#f75b7533'; c.fill();
    c.strokeStyle=on ? '#ff95a6' : '#fa8d9a75'; c.lineWidth=1.25; c.stroke();
    c.save(); c.translate(x,y); c.rotate(angle);
    for (const d of [18,30,42]) line(c,[[d,-5],[d+5,0],[d,5]],'#ffc2cb',1.5);
    c.restore();
  }
  for (const r of m.ribbons) {
    c.save(); c.globalAlpha=Math.min(1,r.life*1.7);
    const path=[[r.start.x,r.start.y],[r.end.x,r.end.y]];
    line(c,path,'#ffe08342',12); line(c,path,gold,4); line(c,path,'#fff0b2',1);
    const {x,y}=r.gate;
    poly(c,[[x,y-9],[x+9,y],[x,y+9],[x-9,y]],ink);
    poly(c,[[x,y-6],[x+6,y],[x,y+6],[x-6,y]],gold);
    c.font='bold 9px monospace'; c.textAlign='center'; c.fillStyle='#fff2b5';
    c.fillText('LINE BREAK',x,y-14);
    c.restore();
  }
  const b=m.ball;
  const trail=b.trail.map(p=>[p.x,p.y]);
  if (trail.length>1 && b.owner===null) {
    const airborne=b.z>2;
    const goalFlight=m.stage===1;
    line(c,trail,goalFlight ? '#ff884b66' : airborne ? '#ffc85e48' : '#e9eff64b',goalFlight ? 13 : 8);
    line(c,trail,goalFlight ? '#ff9e53' : airborne ? '#ffd27abf' : '#f5edd7bd',goalFlight ? 3 : 4);
  }
}

function shirt(c,p,club) {
  const keeper=p.role===0, fill=keeper ? p.side ? '#fdc477' : '#91d2ef' : club.shirt;
  const shape=[[-10,-8],[-6,-12],[6,-12],[10,-8],[8,-3],[6,-4],[6,1],[-6,1],[-6,-4],[-8,-3]];
  poly(c,shape,fill);
  c.save(); c.clip();
  if (!keeper) {
    c.fillStyle=club.trim;
    if (club.pattern==='halves') c.fillRect(0,-13,11,15);
    if (club.pattern==='hoops') for (const y of [-10,-5]) c.fillRect(-10,y,20,2.5);
    if (club.pattern==='stripes') for (const x of [-8,-2,4]) c.fillRect(x,-13,2.5,15);
    if (club.pattern==='sash') poly(c,[[-8,-12],[-4,-13],[8,1],[3,2]],club.trim);
  }
  c.restore();
  line(c,[...shape,shape[0]],ink,1.2);
}

export function drawEntities(c,m) {
  const b=m.ball;
  const carrier=m.players[b.owner];
  const pressed=m.wedges.some(w=>w.on);
  ellipse(c,b.x,b.y,5.6,2.6,'#10172988');
  for (const p of [...m.players].sort((a,d)=>a.y-d.y)) {
    const selected=p.id===m.controlled;
    ellipse(c,p.x+2,p.y+2,11,4,'#142a3088');
    if (selected) ellipse(c,p.x,p.y+3,13,5,'#b8e6e554');
    c.save();
    c.translate(p.x,p.y);
    const stageStumble=m.stage===3 && p.stumble>0;
    c.rotate(p.dive || (stageStumble ? .68 : p.stumble>0 ? -.25 : 0));
    const stride=p.sprinting ? Math.sin(m.elapsed*24+p.id)*2.4 : 0;
    line(c,[[-4,-1],[-4+stride,4]],ink,3); line(c,[[4,-1],[4-stride,4]],ink,3);
    shirt(c,p,m.clubs[p.side]);
    ellipse(c,0,-13,4.75,4.5,ink);
    ellipse(c,0,-13,3.6,3.5,['#e6b191','#ad7262','#f3c3a0'][p.id%3]);
    line(c,[[Math.cos(p.angle)*2,-13+Math.sin(p.angle)*2],[Math.cos(p.angle)*5,-13+Math.sin(p.angle)*5]],ivory,1.35);
    c.restore();
    if (stageStumble) {
      line(c,[[p.x+16,p.y-14],[p.x+22,p.y-17]],'#ffe9aa',1.5);
      line(c,[[p.x+18,p.y-8],[p.x+26,p.y-9]],'#ffe9aa',1.5);
      line(c,[[p.x+18,p.y-2],[p.x+22,p.y]],'#ffe9aa',1.5);
    }
    if (p.role) {
      c.save();
      c.globalAlpha=selected || (pressed && p===carrier) || p.stamina<45 || (m.stage===2 && p.press) ? 1 : .35;
      const lowStage=m.stage===3 && p.stamina<30;
      const color=p.stamina>60 ? '#7ceaf3' : p.stamina>=30 ? '#ffc563' : Math.sin(m.elapsed*15)>0 ? '#ff446e' : '#fb7890';
      if (lowStage) {
        c.beginPath(); c.ellipse(p.x,p.y+8,13,5,0,.18,Math.PI-.18);
        c.strokeStyle=ink; c.lineWidth=5; c.stroke();
        c.strokeStyle='#a42949'; c.lineWidth=3; c.stroke();
        const half=(Math.PI-.36)*p.stamina/200;
        c.beginPath(); c.ellipse(p.x,p.y+8,13,5,0,Math.PI/2-half,Math.PI/2+half);
        c.strokeStyle=color; c.lineWidth=4; c.stroke();
      } else {
        c.beginPath(); c.ellipse(p.x,p.y+4,8,4,0,.16,Math.PI-.16);
        c.strokeStyle='#17293a'; c.lineWidth=3.3; c.stroke();
        c.beginPath(); c.ellipse(p.x,p.y+4,8,4,0,.16,.16+(Math.PI-.32)*Math.max(.035,p.stamina/100));
        c.strokeStyle=color; c.lineWidth=2.5; c.stroke();
      }
      c.restore();
    }
    if (selected) {
      const color=p.stride>0 ? gold : '#9ef1ff', y=p.y-25;
      poly(c,[[p.x-5,y-4],[p.x+5,y-4],[p.x,y+2]],color);
    }
  }
  if (pressed && carrier) {
    const x=carrier.x-12,y=Math.max(PITCH.top+3,carrier.y-27);
    c.fillStyle=ink; c.fillRect(x-2,y-2,28,8);
    for (let i=0;i<6;i++) {
      c.fillStyle='#503a4a'; c.fillRect(x+i*4,y,3,4);
      c.fillStyle=b.composure<26 ? '#ff6483' : '#ffda92';
      c.fillRect(x+i*4,y,3*Math.max(0,Math.min(1,b.composure*.06-i)),4);
    }
    if (b.composure<26) {
      const left=x-89>=PITCH.left+2;
      const badgeX=left ? x-89 : x+30;
      c.font='bold 9px monospace'; c.textAlign='left'; c.textBaseline='middle';
      c.fillStyle='#261d32df'; c.fillRect(badgeX,y-2,84,12);
      c.fillStyle='#ffd5d7'; c.fillText(`${Math.round(b.composure)}% CRACKING!`,badgeX+4,y+4);
    }
  }
  const radius=4+b.z/28*1.5,y=b.y-b.z;
  if (b.z>10) line(c,[[b.x,b.y-3],[b.x,y+radius]],'#f9efb15e',1);
  ellipse(c,b.x,y,radius+1,radius+1,ink);
  ellipse(c,b.x,y,radius,radius,'#fff7df');
  poly(c,[[b.x-1.4,y-1.4],[b.x+1.1,y-1.8],[b.x+2,y],[b.x+.4,y+1.8],[b.x-1.4,y+.8]],'#243452');
  ellipse(c,b.x-2.1,y+2.2,.75,.7,'#243452');
}

export function renderFrame(c,m,input={}) {
  c.save();
  if (m.shake>0) c.translate(Math.sin(m.elapsed*260)*4,Math.cos(m.elapsed*210)*2);
  drawPitchAndStadium(c,m);
  drawTacticalOverlays(c,m);
  drawEntities(c,m);
  if (m.mode==='play' && !m.paused && !m.stage && input.charge>0 && input.aim &&
      m.players[m.ball.owner]?.side===0) {
    const {x,y}=m.ball;
    const angle=Math.atan2(input.aim.y-y,input.aim.x-x);
    c.setLineDash([3,5]);
    line(c,[[x+Math.cos(angle)*14,y+Math.sin(angle)*14],
      [x+Math.cos(angle)*49,y+Math.sin(angle)*49]],'#ffe6a6c9',1.5);
    c.setLineDash([]);
  }
  c.restore();
  renderHUD(c,m,input);
  if (m.mode==='halftime') renderChalkboard(c,m);
  if (m.mode==='results') renderResultsBoard(c,m);
  if (m.mode==='intro' || m.paused) renderOverlay(c,m);
}
