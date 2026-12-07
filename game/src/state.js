import { CLUBS, DECISION_WINDOW, FORMATIONS, HALF, PITCH, direction } from './config.js';

export function createCupState() {
  return { round:0, rows:CLUBS.map((club,id)=>({id,club,played:0,gd:0,lb:0,points:0})),
    fixtures:[], formation:'2-2-1' };
}

export function recordFixture(cup, home, away, score, breaks) {
  const gd = score[0]-score[1];
  for (const [side,id] of [home,away].entries()) {
    const row = cup.rows[id], margin = gd * direction(side);
    row.played++;
    row.gd += margin;
    row.lb += breaks[side];
    row.points += margin > 0 ? 3 : margin === 0 ? 1 : 0;
  }
  cup.fixtures.push({home,away,score:[...score]});
}

export function standings(cup) {
  return [...cup.rows].sort((a,b)=>b.points-a.points || b.gd-a.gd || b.lb-a.lb || a.id-b.id);
}

export function anchor(m,p) {
  if (p.role === 0) return {x:p.side ? 690 : 78,y:260};
  const [x,y]=FORMATIONS[m.formations[p.side]][p.role-1];
  return {x:384+direction(p.side)*(x*540-270),y:PITCH.top+30+y*292};
}

export function giveBall(m,p) {
  Object.assign(m.ball,{owner:p.id,lastSide:p.side,lastPlayer:p.id,z:0,vx:0,vy:0,vz:0,composure:100,flight:null});
  m.lastPossession=p.side;
  if (p.side === 0 && p.role) m.controlled=p.id;
}

export function resetKickoff(m,side) {
  for (const p of m.players) {
    Object.assign(p,anchor(m,p),{angle:p.side ? Math.PI : 0,press:false,stumble:0,stride:0,dive:0});
  }
  const p=m.players[side*6+5];
  Object.assign(p,{x:384-direction(side)*8,y:260});
  giveBall(m,p);
  Object.assign(m.ball,{x:p.x+direction(side)*8,y:p.y,trail:[],pickup:0});
  m.controlled=5;
  m.restart=.65;
  m.chain=[0,0];
  m.chainTime=[0,0];
  m.wedges=[];
}

export function createMatchState(cup=createCupState()) {
  const opponent=cup.round+1;
  const m={
    cup, opponent, clubs:[CLUBS[0],CLUBS[opponent]], formations:[cup.formation,CLUBS[opponent].formation],
    mode:'play', half:1, clock:HALF, elapsed:0, score:[0,0], goals:[], shots:[],
    stats:[0,1].map(()=>({poss:0,shots:0,breaks:0,traps:0})),
    players:Array.from({length:12},(_,id)=>({id,role:id%6,side:Math.floor(id/6),stamina:100})),
    ball:{}, tempo:[0,0], idle:[0,0], armed:[0,0], boost:[0,0], boostType:['',''],
    talk:'save', talkLocked:false, shout:'', shoutTime:0, cooldown:0,
    notice:'', noticeTime:0, eruption:0, shake:0, goalPause:0, ribbons:[], wedges:[], decision:0, sound:[],
    otherFixture: {
      clubs:[1,2,3].filter(id=>id!==opponent), score:[0,0], breaks:[0,0], tick:0,
    },
  };
  resetKickoff(m,0);
  return m;
}

export function startSecondHalf(m) {
  m.half=2;
  m.clock=HALF;
  m.mode='play';
  m.talkLocked=true;
  m.cup.formation=m.formations[0];
  for (const p of m.players) p.stamina=Math.min(100,p.stamina+(p.side===0 && m.talk==='save' ? 55 : 35));
  if (m.talk==='press') {
    m.tempo[0]=Math.min(100,m.tempo[0]+20);
    if (m.tempo[0]===100) m.armed[0]=DECISION_WINDOW;
    m.idle[0]=0;
  }
  resetKickoff(m,1);
}

export function finishMatch(m) {
  if (m.mode==='results') return;
  m.mode='results';
  recordFixture(m.cup,0,m.opponent,m.score,m.stats.map(s=>s.breaks));
  const other=m.otherFixture;
  recordFixture(m.cup,...other.clubs,other.score,other.breaks);
}

export function stepOtherFixture(m) {
  const fixture=m.otherFixture;
  if (m.elapsed<(fixture.tick+1)*10) return;
  const tick=++fixture.tick;
  fixture.clubs.forEach((id,side)=>{
    const attack=CLUBS[id].weights[2];
    const roll=(salt)=>((Math.sin(tick*133+id*57+salt)*47361)%1+1)%1;
    if (roll(8)<.06+attack*.085) fixture.score[side]++;
    if (roll(52)<.12+attack*.16) fixture.breaks[side]++;
  });
}

export function averageLegs(m,side) {
  return m.players.filter(p=>p.side===side && p.role).reduce((sum,p)=>sum+p.stamina,0)/5;
}
