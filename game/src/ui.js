import { CLUBS, FORMATIONS } from './config.js';
import { averageLegs, standings } from './state.js';

const ink='#15182a', slate='#202638', white='#f7ecd5', pale='#b6bdd2', gold='#ffd482', cyan='#8de9f4', rose='#ff91a7';
const formations=['2-2-1','1-3-1','3-1-1'];
const tempoCards=[[134,441,299,34],[442,441,310,34]];
const talkCards=[[375,250,324,39],[375,292,324,39]];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const border=(c,x,y,w,h,color)=>{c.strokeStyle=color;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);};
const text=(c,value,x,y,size=12,color=white,weight=700,align='left',face='sans-serif')=>{
  c.font=`${weight} ${size}px ${face}`; c.fillStyle=color; c.textAlign=align; c.textBaseline='middle'; c.fillText(value,x,y);
};
const mono=(c,value,x,y,size=10,color=pale,align='left')=>text(c,value,x,y,size,color,700,align,'monospace');
const time=seconds=>`${Math.floor(Math.ceil(seconds)/60)}:${String(Math.ceil(seconds)%60).padStart(2,'0')}`;
const crowd=m=>m.eruption>0 || Math.max(...m.tempo)>=100 ? 'ROAR' : Math.max(...m.tempo)>=75 ?
  'ON THEIR FEET' : Math.max(...m.tempo)>=50 ? 'RESTLESS' : 'SEATED';

function button(c,x,y,w,h,title,detail,selected,accent=gold) {
  rect(c,x,y,w,h,selected ? '#394050' : '#282e42');
  border(c,x,y,w,h,selected ? accent : '#555e76');
  if (selected) rect(c,x,y,3,h,accent);
  text(c,title,x+11,y+(detail ? 13 : h/2),12,selected ? accent : white);
  if (detail) mono(c,detail,x+11,y+h-8,9,pale);
}

function mark(c,club,x,y) {
  rect(c,x,y,11,11,club.shirt); rect(c,x+6,y,4,11,club.trim);
  border(c,x,y,11,11,'#0d1429');
}

export function renderHUD(c,m,input) {
  rect(c,0,0,768,38,ink); rect(c,0,37,768,1,'#696580');
  text(c,'LINEBREAKER',16,13,14,white,900);
  mono(c,`FLOODLIGHT CUP  /  ${m.cup.round+1} OF 3`,17,28,8,gold);
  rect(c,157,5,208,28,'#292e43');
  mark(c,m.clubs[0],165,13); mono(c,m.clubs[0].code,180,19,11,white);
  rect(c,211,7,66,24,'#121626');
  text(c,`${m.score[0]}  –  ${m.score[1]}`,244,19,16,white,900,'center');
  mark(c,m.clubs[1],285,13); mono(c,m.clubs[1].code,300,19,11,white);
  mono(c,m.mode==='halftime' ? 'HT' : m.mode==='results' ? 'FT' : `${m.half}H`,355,13,9,gold,'right');
  mono(c,time(m.clock),355,25,9,white,'right');
  const value=Math.floor(m.tempo[0]);
  mono(c,'TEMPO',383,10,9,gold);
  mono(c,value===100 ? '100/100  MAX' : `${value}/100`,562,10,10,white,'right');
  rect(c,383,19,179,8,'#3d4053'); rect(c,383,19,179*value/100,8,value===100 ? gold : '#e7a560');
  for (let i=1;i<10;i++) rect(c,383+17.9*i,19,1,8,'#1d25378a');
  rect(c,581,7,87,23,m.chain[0] ? '#624a39' : '#292e43');
  mono(c,m.chain[0] ? `CHAIN ×${m.chain[0]}` : 'MOVE CHAIN',624,19,10,m.chain[0] ? gold : pale,'center');
  mono(c,'CROWD',752,10,8,pale,'right'); mono(c,crowd(m),752,24,9,white,'right');
  if (m.stage===1 && m.eruption>0) {
    rect(c,561,103,118,44,'#15182aec');
    rect(c,561,103,118,2,gold);
    text(c,'GOAL',620,122,23,gold,900,'center');
    mono(c,'NORTHLIGHT FC',620,138,9,white,'center');
  }
  rect(c,0,437,768,43,ink);
  if (m.mode==='halftime') return;
  if (m.tempo[0]===100 && m.mode==='play') {
    rect(c,0,437,768,43,'#171c30');
    rect(c,0,437,768,1,gold);
    mono(c,'TEMPO MAX',17,451,12,gold);
    mono(c,m.stage ? 'MAKE THE CALL' : `CHOOSE  /  ${Math.ceil(m.armed[0])}s`,17,467,9,white);
    button(c,...tempoCards[0],'[1]  OVERDRIVE WAVE','10s / SPRINT • SHOT • PRESS BOOST • ZERO STAMINA DRAIN',true,gold);
    button(c,...tempoCards[1],'[2]  SECOND WIND','+45 LEGS • SHOUT RESET / 8s COMPOSURE & PASS SPEED',true,cyan);
    return;
  }
  rect(c,0,437,768,1,'#72718a');
  mono(c,'MOVE  WASD / ↑↓←→',16,450,9,white);
  mono(c,'SHIFT  SPRINT',16,467,9,pale);
  mono(c,'LMB  PASS / SWITCH',150,450,9,white);
  mono(c,'HOLD  LOFT / PRESS',150,467,9,pale);
  mono(c,'RMB  CHARGE SHOT',280,450,9,white);
  mono(c,'HOLD  CALL PRESSER',280,467,9,pale);
  rect(c,410,445,1,24,'#4f526a');
  mono(c,m.cooldown>0 ? `SHOUT LOCK  ${Math.ceil(m.cooldown)}s` : 'TOUCHLINE SHOUTS',424,450,9,gold);
  mono(c,'Q  PUSH UP   E  DROP SHAPE',424,467,9,pale);
  mono(c,m.muted ? 'P  PAUSE   M  UNMUTE' : 'P  PAUSE    M  MUTE',752,450,9,white,'right');
  if (input.charge>0 && m.players[m.ball.owner]?.side===0) {
    mono(c,'SHOT POWER',646,468,9,gold,'right');
    rect(c,652,465,100,4,'#4b4150'); rect(c,652,465,Math.min(1,input.charge)*100,4,gold);
  } else if (m.shoutTime>0) mono(c,`${m.shout==='push' ? 'PUSH UP' : 'DROP SHAPE'}  ${Math.ceil(m.shoutTime)}s`,752,467,9,cyan,'right');
  if (m.noticeTime>0 && !m.stage) {
    const width=Math.max(132,m.notice.length*8+25);
    rect(c,384-width/2,98,width,23,'#181d31e8');
    mono(c,m.notice,384,110,11,m.notice.includes('TRAP') ? rose : gold,'center');
  }
}

function panel(c,x,y,w,h) {
  rect(c,0,38,768,442,'#101322a6');
  rect(c,x+5,y+6,w,h,'#0b1021a8'); rect(c,x,y,w,h,slate);
  border(c,x,y,w,h,'#857d87');
  border(c,x+5,y+5,w-10,h-10,'#3b4155');
}

function table(c,cup,x,y,w) {
  const widths=[w-144,w-107,w-67,w-16];
  mono(c,'FLOODLIGHT CUP  /  TABLE',x,y,10,gold);
  ['P','GD','LB','PTS'].forEach((label,i)=>mono(c,label,x+widths[i],y,10,pale,'right'));
  standings(cup).forEach((row,i)=>{
    const ry=y+10+i*16;
    rect(c,x-3,ry,w+3,15,row.id===0 ? '#3a4051' : i%2 ? '#262d41' : '#21293c');
    mark(c,row.club,x+4,ry+2);
    text(c,`${i+1}   ${row.club.name}`,x+22,ry+8,10,row.id===0 ? gold : white);
    [row.played,row.gd>0 ? '+'+row.gd : row.gd,row.lb,row.points].forEach((v,j)=>
      mono(c,v,x+widths[j],ry+8,10,j===3 ? white : pale,'right'));
  });
}

function chalkPitch(c,formation) {
  const x=70,y=164,w=284,h=119;
  rect(c,x,y,w,h,'#283841'); border(c,x,y,w,h,'#aebca9');
  border(c,x+1,y+32,44,55,'#aebca9'); border(c,x+w-44,y+32,43,55,'#aebca9');
  rect(c,x+w/2,y,1,h,'#aebca9');
  c.strokeStyle='#aebca9'; c.beginPath(); c.arc(x+w/2,y+h/2,22,0,Math.PI*2); c.stroke();
  const dots=FORMATIONS[formation].map(([u,v])=>[x+30+u*252,y+12+v*95]);
  c.beginPath();
  for (const [a,b] of [[0,1],[0,2],[0,3],[1,4],[2,4],[3,4]]) {
    c.moveTo(...dots[a]); c.lineTo(...dots[b]);
  }
  c.strokeStyle='#e5cf827d'; c.setLineDash([4,4]); c.stroke(); c.setLineDash([]);
  for (const [px,py] of [[x+16,y+h/2],...dots]) {
    c.beginPath(); c.arc(px,py,6,0,Math.PI*2); c.fillStyle='#f2df9b'; c.fill();
    c.strokeStyle=ink; c.stroke();
  }
}

export function renderChalkboard(c,m) {
  // Leave the four pitch corners visible in the margin around the slate.
  c.save();
  c.beginPath();
  [[0,0],[768,0],[768,83],[700,83],[700,102],[768,102],[768,420],[700,420],
    [700,437],[768,437],[768,480],[0,480],[0,437],[68,437],[68,420],[0,420],
    [0,102],[68,102],[68,83],[0,83]].forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.clip();
  panel(c,49,53,670,406);
  c.restore();
  mono(c,`MATCH ${m.cup.round+1}  /  ${m.clubs[0].code} ${m.score[0]}–${m.score[1]} ${m.clubs[1].code}`,69,73,10,gold);
  text(c,'Half-Time Chalkboard',68,103,32,white,700,'left','Georgia');
  mono(c,'0:00  /  BREAK',699,74,10,pale,'right');
  rect(c,68,126,632,1,'#697181');
  const label={'2-2-1':'TWO BANKS','1-3-1':'DIAMOND','3-1-1':'LOW BLOCK'}[m.formations[0]];
  mono(c,`SHAPE  /  ${m.formations[0]} ${label}`,70,148,10,gold);
  chalkPitch(c,m.formations[0]);
  formations.forEach((formation,i)=>button(c,70+i*96,290,92,26,`[${i+1}] ${formation}`,null,m.formations[0]===formation));
  mono(c,'FIRST HALF  /  NORTHLIGHT',375,148,10,gold);
  const figures=[['LINE BREAKS',m.stats[0].breaks],['TRAPS',m.stats[0].traps],['AVG LEGS',Math.round(averageLegs(m,0))+'%']];
  figures.forEach(([label,value],i)=>{
    const x=375+i*109;
    rect(c,x,162,104,45,'#292f43');
    text(c,value,x+9,177,19,white,800); mono(c,label,x+9,195,9,pale);
  });
  const note=['','Harbor sits deep. Lift the ball over its first bank.','Redline doubles up. Release before the second wedge.','Velvet rotates wide. Play through the open centre.'][m.opponent];
  text(c,note,375,220,11,pale,500);
  mono(c,'TEAM TALK  /  LOCKS ON KICKOFF',375,241,10,gold);
  button(c,...talkCards[0],'[A] PRESS HIGH','+25% WEDGE DRAIN • +20 TEMPO / +20% STAMINA DRAIN',m.talk==='press');
  button(c,...talkCards[1],'[D] SAVE LEGS','+55 RECOVERY • −25% STAMINA DRAIN / −15% WEDGE REACH',m.talk==='save',cyan);
  table(c,m.cup,72,345,387);
  button(c,477,390,222,36,'[SPACE] KICK OFF 2ND HALF',null,true,gold);
  mono(c,'TIEBREAK  /  GOAL DIFFERENCE → LINE BREAKS',72,437,9,pale);
}

export function renderResultsBoard(c,m) {
  panel(c,49,52,670,409);
  const last=m.cup.round===2, leader=standings(m.cup)[0];
  mono(c,`FLOODLIGHT CUP  /  MATCH ${m.cup.round+1} OF 3`,70,73,10,gold);
  text(c,last ? `${leader.club.name} wins the Cup` : 'Full Time',69,101,29,white,700,'left','Georgia');
  text(c,`${m.clubs[0].code}   ${m.score[0]}–${m.score[1]}   ${m.clubs[1].code}`,697,99,21,white,800,'right');
  const total=Math.max(1,m.stats[0].poss+m.stats[1].poss);
  const metrics=[
    ['POSSESSION',...m.stats.map(s=>Math.round(s.poss/total*100)),'%'],
    ['SHOTS',...m.stats.map(s=>s.shots),''],
    ['LINE BREAKS',...m.stats.map(s=>s.breaks),''],
    ['TRAPS',...m.stats.map(s=>s.traps),''],
    ['AVG LEGS',...m.stats.map((s,i)=>Math.round(averageLegs(m,i))),'%'],
  ];
  mono(c,'MATCH STATS',72,141,10,gold); mono(c,'SHOT MAP',464,141,10,gold);
  metrics.forEach(([label,a,b,suffix],i)=>{
    const y=162+i*21;
    mono(c,a+suffix,73,y,10,white); mono(c,b+suffix,428,y,10,white,'right');
    rect(c,110,y-2,72,4,'#393e54'); rect(c,319,y-2,72,4,'#393e54');
    const max=Math.max(1,a,b);
    rect(c,182-72*a/max,y-2,72*a/max,4,cyan); rect(c,319,y-2,72*b/max,4,rose);
    mono(c,label,251,y,9,pale,'center');
  });
  rect(c,464,155,230,107,'#2c464b'); border(c,465,156,228,105,'#9aaeaa');
  rect(c,579,156,1,105,'#9aaeaa');
  for (const s of m.shots) {
    const x=465+(s.x-64)/640*228,y=156+(s.y-84)/352*105;
    c.beginPath(); c.arc(x,y,s.onTarget ? 3 : 2,0,Math.PI*2);
    c.fillStyle=s.side ? rose : cyan; c.fill();
  }
  mono(c,'GOALS',73,274,10,gold);
  rect(c,126,273,302,2,'#808499');
  for (const g of m.goals) {
    const x=126+302*g.time/180;
    rect(c,x-2,g.side ? 275 : 266,4,7,g.side ? rose : cyan);
    mono(c,time(g.time),x,g.side ? 291 : 259,8,white,'center');
  }
  if (!m.goals.length) mono(c,'NO GOALS',276,288,8,pale,'center');
  table(c,m.cup,73,317,357);
  const next=last ? 'START A NEW CUP' : CLUBS[m.cup.round+2].name.toUpperCase();
  mono(c,last ? 'FINAL STANDINGS' : 'UP NEXT',464,329,10,pale);
  text(c,next,464,349,15,white,800);
  button(c,464,378,230,43,last ? '[SPACE] NEW CUP' : '[SPACE] NEXT MATCH',null,true);
}

export function renderOverlay(c,m) {
  panel(c,119,108,530,272);
  const paused=m.paused;
  mono(c,paused ? 'FLOODLIGHT CUP' : 'NORTHLIGHT FC  /  FLOODLIGHT CUP',384,137,11,gold,'center');
  text(c,paused ? 'Match paused' : 'LINEBREAKER',384,175,46,white,900,'center','Georgia');
  mono(c,paused ? 'P / ESC TO RESUME' : '6v6   /   3 MATCHES   /   90-SECOND HALVES',384,215,11,cyan,'center');
  text(c,'Thread a pass through two defenders to build Tempo.',384,252,15,white,600,'center');
  text(c,'Hold both mouse buttons off the ball to spring a press trap.',384,275,14,pale,500,'center');
  button(c,274,310,220,37,paused ? '[SPACE] RESUME MATCH' : '[SPACE] KICK OFF',null,true);
}

export function hitTestUI(m,x,y) {
  const inside=(a,b,w,h)=>x>=a && x<a+w && y>=b && y<b+h;
  if (m.paused || m.mode==='intro') return inside(274,310,220,37) ? 'space' : null;
  if (m.mode==='results') return inside(464,378,230,43) ? 'space' : null;
  if (m.mode==='halftime') {
    if (inside(477,390,222,36)) return 'space';
    if (inside(...talkCards[0])) return 'press';
    if (inside(...talkCards[1])) return 'save';
    return formations.find((f,i)=>inside(70+i*96,290,92,26)) ?? null;
  }
  if (m.tempo[0]===100) {
    if (inside(...tempoCards[0])) return 'wave';
    if (inside(...tempoCards[1])) return 'wind';
  }
  return null;
}
