import { clamp, DECISION_WINDOW, direction, dist, GOAL, PHYSICS, PITCH } from './config.js';
import { averageLegs, finishMatch, giveBall, resetKickoff, stepOtherFixture } from './state.js';
import { chooseOpponentAction, updateTeamAI } from './ai.js';

export const DT=1/60;
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const announce=(m,text,seconds=2)=>{m.notice=text; m.noticeTime=seconds;};

function gain(m,side,amount) {
  const before=m.tempo[side];
  m.tempo[side]=clamp(before+amount,0,100);
  if (amount>0) m.idle[side]=0;
  if (before<100 && m.tempo[side]===100) m.armed[side]=DECISION_WINDOW;
  if (m.tempo[side]<100) m.armed[side]=0;
}

export function activateTempoChoice(m,choice,side=0) {
  if (m.mode!=='play' || m.tempo[side]<100 || !['wave','wind'].includes(choice)) return false;
  m.tempo[side]=0;
  m.armed[side]=0;
  m.boostType[side]=choice;
  m.boost[side]=choice==='wave' ? 10 : 8;
  if (choice==='wind') {
    for (const p of m.players) if (p.side===side && p.role) p.stamina=Math.min(100,p.stamina+45);
    if (side===0) m.cooldown=0;
  }
  announce(m,choice==='wave' ? 'OVERDRIVE WAVE' : 'SECOND WIND');
  m.sound.push('choice');
  return true;
}

export function detectLineBreak(origin,target,defenders) {
  const dx=target.x-origin.x, dy=target.y-origin.y, len=Math.hypot(dx,dy);
  if (len<1e-6) return null;
  const gates=defenders.map(p=>{
    const px=p.x-origin.x,py=p.y-origin.y;
    return {p,along:(px*dx+py*dy)/len,across:(dx*py-dy*px)/len};
  }).filter(q=>q.along>0 && q.along<len && q.along/dist(q.p,origin)>.35 &&
    Math.abs(q.across)>=10 && Math.abs(q.across)<=62);
  for (const a of gates) for (const b of gates) {
    if (a.across<=0 || b.across>=0 || dist(a.p,b.p)>120) continue;
    const along=a.along+(b.along-a.along)*a.across/(a.across-b.across);
    return {x:origin.x+dx*along/len,y:origin.y+dy*along/len};
  }
  return null;
}

function kick(m,p,kind,aim,power=.5) {
  const side=p.side,dir=direction(side), b=m.ball, shot=kind==='shot', loft=kind==='loft';
  const start={x:p.x,y:p.y};
  let angle=Math.atan2(aim.y-p.y,aim.x-p.x), target=null;
  if (!shot) {
    const mates=m.players.filter(q=>q.side===side && q.id!==p.id && dist(p,q)>19 &&
      Math.abs(angleDelta(Math.atan2(q.y-p.y,q.x-p.x),angle))<=Math.PI/15);
    mates.sort((a,c)=>dist(a,aim)-dist(c,aim));
    target=mates[0] ?? null;
    if (target) angle=Math.atan2(target.y-p.y,target.x-p.x);
  }
  const scatter=p.stamina<30 && !shot ? 8 : shot ? 2.8*(p.stride>0 ? .85 : 1) : 0;
  angle+=Math.sin(m.elapsed*149+p.id*7)*scatter*Math.PI/180;
  const wave=m.boost[side]>0 && m.boostType[side]==='wave';
  const wind=m.boost[side]>0 && m.boostType[side]==='wind';
  const base=shot ? 360+150*power : loft ? 275+55*power : 310+60*power;
  const speed=base*(shot && wave ? 1.2 : !shot && wind ? 1.15 : 1);
  const vz=shot ? 85+90*power : loft ? 150+45*power : 0;
  const length=clamp(dist(p,target ?? aim),32,310);
  const endpoint={x:p.x+Math.cos(angle)*length,y:p.y+Math.sin(angle)*length};
  const gate=!shot && detectLineBreak(start,endpoint,m.players.filter(q=>q.side!==side && q.role));
  Object.assign(b,{...start,z:0,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,vz,
    owner:null,pickup:.095,lastSide:side,lastPlayer:p.id,trail:[],
    flight:{side,start,gate,kind,targetId:target?.id,progressive:(endpoint.x-start.x)*dir>28}});
  if (shot) {
    const goalX=side ? PITCH.left : PITCH.right;
    const goalY=p.y+(goalX-p.x)*Math.tan(angle);
    const onTarget=Math.cos(angle)*dir>0 && goalY>GOAL.top && goalY<GOAL.bottom;
    m.shots.push({...start,side,onTarget});
    m.stats[side].shots++;
    if (onTarget) gain(m,side,12);
  }
  m.sound.push(shot ? 'shot' : 'pass');
}

export function updatePressTraps(m,dt) {
  const carrier=m.players[m.ball.owner];
  m.wedges=[];
  for (const p of m.players) {
    if (!p.press || p.stumble>0 || !carrier || p.side===carrier.side) continue;
    const wave=m.boost[p.side]>0 && m.boostType[p.side]==='wave';
    const reach=(wave ? 68 : 56)*(p.side===0 && m.talkLocked && m.talk==='save' ? .85 : 1);
    const half=(wave ? 26 : 21)*Math.PI/180;
    const on=dist(carrier,p)<=reach && Math.abs(angleDelta(Math.atan2(carrier.y-p.y,carrier.x-p.x),p.angle))<=half;
    m.wedges.push({x:p.x,y:p.y,angle:p.angle,reach,half,on,side:p.side});
  }
  const hits=m.wedges.filter(w=>w.on);
  if (!hits.length) return;
  const b=m.ball, side=1-carrier.side;
  const trap=hits.length>=2 || Math.min(carrier.y-PITCH.top,PITCH.bottom-carrier.y)<=26;
  let drain=trap ? 54 : 22;
  if (side===0 && m.talkLocked && m.talk==='press') drain*=1.25;
  if (m.boost[carrier.side]>0 && m.boostType[carrier.side]==='wind') drain/=1.3;
  b.composure=Math.max(0,b.composure-drain*dt);
  if (b.composure>0) return;
  const angle=Math.atan2(260-carrier.y,384-carrier.x)+.3;
  Object.assign(b,{owner:null,flight:null,pickup:.23,vx:Math.cos(angle)*190,vy:Math.sin(angle)*190,z:0,vz:44,trail:[]});
  carrier.stumble=.65;
  if (trap) {
    gain(m,side,18);
    m.stats[side].traps++;
  }
  announce(m,trap ? 'TRAP SPRUNG!' : 'POKED LOOSE!');
  m.sound.push('trap');
}

function receive(m,p) {
  const b=m.ball, flight=b.flight, from=m.lastPossession;
  if (flight?.side===p.side && p.id!==b.lastPlayer && flight.kind!=='shot') {
    if (flight.progressive && (p.x-flight.start.x)*direction(p.side)>22) {
      m.chain[p.side]=Math.min(5,m.chain[p.side]+1);
      m.chainTime[p.side]=3.2;
      gain(m,p.side,4);
    }
    if (flight.gate) {
      m.stats[p.side].breaks++;
      gain(m,p.side,14+4*Math.max(1,m.chain[p.side]));
      p.stride=.9;
      m.ribbons.push({start:flight.start,end:{x:p.x,y:p.y},gate:flight.gate,life:1.8});
      announce(m,'LINE BREAK');
      m.sound.push('break');
    }
  } else if (from!==p.side) {
    gain(m,p.side,10);
    m.chain[from]=0;
    m.chainTime[from]=0;
  }
  giveBall(m,p);
  m.decision=.36;
}

function scoreGoal(m,side) {
  m.score[side]++;
  m.goals.push({time:m.elapsed,side});
  gain(m,side,25);
  gain(m,1-side,-30);
  m.eruption=2.2;
  m.shake=.12;
  m.goalPause=1.25;
  m.goalSide=side;
  announce(m,`GOAL • ${m.clubs[side].name.toUpperCase()}`,2.2);
  m.sound.push('goal');
}

function updateBall(m,dt) {
  const b=m.ball, owner=m.players[b.owner];
  if (owner) {
    b.x=clamp(owner.x+Math.cos(owner.angle)*8,PITCH.left+1,PITCH.right-1);
    b.y=clamp(owner.y+Math.sin(owner.angle)*8,PITCH.top+1,PITCH.bottom-1);
    if (b.trail.length) b.trail.shift();
    return;
  }
  const previousX=b.x;
  b.pickup-=dt;
  b.x+=b.vx*dt;
  b.y+=b.vy*dt;
  if (b.z>0 || b.vz>0) {
    b.z+=b.vz*dt;
    b.vz-=PHYSICS.gravity*dt;
    if (b.z<=0) {
      b.z=0;
      b.vz=b.vz < -37 ? -b.vz*PHYSICS.bounce : 0;
    }
    b.z=Math.min(b.flight?.kind==='loft' ? 26 : 28,b.z);
  }
  const drag=Math.pow(b.z>0 ? PHYSICS.air : PHYSICS.friction,dt*60);
  b.vx*=drag;
  b.vy*=drag;
  b.trail.push({x:b.x,y:b.y-b.z});
  if (b.trail.length>11) b.trail.shift();
  if (b.x<PITCH.left || b.x>PITCH.right) {
    const side=b.x>PITCH.right ? 0 : 1;
    const post=Math.min(Math.abs(b.y-GOAL.top),Math.abs(b.y-GOAL.bottom))<5;
    const inside=b.y>GOAL.top && b.y<GOAL.bottom;
    if (post || (inside && Math.abs(b.z-GOAL.bar)<3)) {
      b.x=previousX;
      b.vx*=-.68;
      m.shake=.12;
      m.sound.push('post');
      announce(m,'WOODWORK!');
      return;
    }
    if (inside && b.z<GOAL.bar) {
      scoreGoal(m,side);
      return;
    }
  }
  if (b.x<PITCH.left || b.x>PITCH.right || b.y<PITCH.top || b.y>PITCH.bottom) {
    const side=1-b.lastSide;
    const p=m.players.filter(q=>q.side===side && q.role).sort((a,c)=>dist(a,b)-dist(c,b))[0];
    p.x=clamp(b.x,PITCH.left+9,PITCH.right-9);
    p.y=clamp(b.y,PITCH.top+9,PITCH.bottom-9);
    receive(m,p);
    announce(m,'BALL OUT • RESTART',1.2);
    return;
  }
  if (b.pickup>0) return;
  const players=m.players.filter(p=>p.stumble<=0 && b.z<(p.role ? 10 : 23) &&
    dist(p,b)<(p.role ? 10 : 13) && !(p.id===b.lastPlayer && Math.hypot(b.vx,b.vy)>52));
  players.sort((a,c)=>dist(a,b)-dist(c,b));
  if (players.length) receive(m,players[0]);
}

export function stepMatch(m,input={},dt=DT) {
  if (m.mode!=='play' || m.paused) return;
  m.elapsed+=dt;
  stepOtherFixture(m);
  m.clock=Math.max(0,m.clock-dt);
  if (m.clock<1e-6) {
    if (m.half===1) m.mode='halftime';
    else finishMatch(m);
    m.sound.push('whistle');
    return;
  }
  for (const key of ['noticeTime','eruption','shake','restart','decision','shoutTime','cooldown']) m[key]=Math.max(0,m[key]-dt);
  for (const side of [0,1]) {
    m.idle[side]+=dt;
    m.boost[side]=Math.max(0,m.boost[side]-dt);
    m.chainTime[side]=Math.max(0,m.chainTime[side]-dt);
    if (!m.chainTime[side]) m.chain[side]=0;
    if (m.armed[side]>0) {
      m.armed[side]=Math.max(0,m.armed[side]-dt);
      if (side===1 && m.armed[side]<9) activateTempoChoice(m,averageLegs(m,side)<55 ? 'wind' : 'wave',side);
      if (!m.armed[side] && m.tempo[side]===100) gain(m,side,-2.5*dt);
    } else if (m.idle[side]>5) gain(m,side,-2.5*dt);
  }
  for (const ribbon of m.ribbons) ribbon.life-=dt;
  m.ribbons=m.ribbons.filter(r=>r.life>0);
  if (m.goalPause>0) {
    m.goalPause-=dt;
    if (m.goalPause<=0) resetKickoff(m,1-m.goalSide);
    return;
  }
  if (m.restart>0) return;
  const keys=input.pressed ?? new Set();
  if (!m.cooldown && (keys.has('KeyQ') || keys.has('KeyE'))) {
    m.shout=keys.has('KeyQ') ? 'push' : 'drop';
    m.cooldown=16;
    m.shoutTime=8;
    announce(m,m.shout==='push' ? 'PUSH UP' : 'DROP SHAPE');
  }
  for (const e of input.releases ?? []) {
    const p=m.players[m.ball.owner];
    if (p?.side===0) {
      if (e.button===0) kick(m,p,e.held>=.18 ? 'loft' : 'pass',e,e.held>=.18 ? clamp((e.held-.18)/.37,0,1) : .5);
      if (e.button===2) kick(m,p,'shot',e,clamp((e.held-.10)/.55,0,1));
    } else if (e.button===0 && e.held<.18) {
      m.controlled=m.players.filter(q=>q.side===0 && q.role).sort((a,b)=>dist(a,e)-dist(b,e))[0].id;
    }
  }
  for (const p of m.players) {
    p.stumble=Math.max(0,p.stumble-dt);
    p.stride=Math.max(0,p.stride-dt);
    p.dive*=.91;
  }
  updateTeamAI(m,input,dt);
  const p=m.players[m.ball.owner];
  if (p) {
    m.stats[p.side].poss+=dt;
    if (p.side===1 && !m.decision) {
      const action=chooseOpponentAction(m,p);
      if (action) kick(m,p,action.kind,action.target,action.power);
      m.decision=.56;
    }
  }
  updatePressTraps(m,dt);
  for (const p of m.players) {
    if (!p.role) continue;
    const modifier=p.side===0 && m.talkLocked ? m.talk==='save' ? .75 : 1.2 : 1;
    const wave=m.boost[p.side]>0 && m.boostType[p.side]==='wave';
    const effort=p.press || p.called ? 16 : p.sprinting ? 13 : 0;
    const drop=p.side===0 && m.shout==='drop' && m.shoutTime>0 && m.ball.owner!==p.id;
    p.stamina=clamp(p.stamina+dt*(effort ? (wave ? 0 : -effort*modifier) : 4+(drop ? 9 : 0)),0,100);
  }
  updateBall(m,dt);
}
