import { clamp, direction, dist, PHYSICS, PITCH } from './config.js';
import { anchor } from './state.js';

function move(p,x,y,pace,dt) {
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
  if (d<.01 || p.stumble>0) return;
  p.angle=Math.atan2(dy,dx);
  const step=Math.min(d,pace*dt);
  p.x=clamp(p.x+dx/d*step,PITCH.left+5,PITCH.right-5);
  p.y=clamp(p.y+dy/d*step,PITCH.top+5,PITCH.bottom-5);
}

function pace(m,p) {
  const legs=p.stamina===0 ? .72 : p.stamina<30 ? .76 : p.stamina<=60 ? .92 : 1;
  const wave=m.boost[p.side]>0 && m.boostType[p.side]==='wave';
  return (p.sprinting ? PHYSICS.sprint : PHYSICS.jog)*legs*(m.ball.owner===p.id ? .9 : 1)*
    (p.stride>0 ? 1.12 : 1)*(wave && p.sprinting ? 1.18 : 1);
}

export function updateGoalkeeper(m,p,dt) {
  const dir=direction(p.side), b=m.ball;
  const incoming=b.owner===null && b.vx*dir < -80 && Math.abs(b.x-(384-dir*320))<112;
  const y=clamp(b.y+(incoming ? b.vy*.1 : 0),219,301);
  if (incoming) p.dive=Math.sign(y-p.y)*.22;
  move(p,384-dir*(incoming ? 309 : 301),y,incoming ? 152 : 86,dt);
  p.angle=p.side ? Math.PI : 0;
}

export function chooseOpponentAction(m,p) {
  const [press,loft,weave]=m.clubs[p.side].weights, dir=direction(p.side);
  const goal={x:p.side ? 63 : 705,y:260+Math.sin(m.elapsed*2.1)*31};
  if (Math.abs(p.x-goal.x)<140+press*48) return {kind:'shot',target:goal,power:.65};
  const mates=m.players.filter(q=>q.side===p.side && q.id!==p.id && q.role && dist(p,q)<268);
  const score=q=>{
    const lane=Math.min(...m.players.filter(r=>r.side!==p.side).map(r=>dist(q,r)));
    return (q.x-p.x)*dir*.64+lane*weave-dist(p,q)*.18;
  };
  mates.sort((a,b)=>score(b)-score(a));
  if (mates.length && (p.role===0 || score(mates[0])>20)) {
    return {kind:loft>.7 && dist(p,mates[0])>125 ? 'loft' : 'pass',target:mates[0],power:.6};
  }
  return null;
}

export function updateTeamAI(m,input,dt) {
  const b=m.ball, carrier=m.players[b.owner];
  for (const side of [0,1]) {
    const dir=direction(side), [aggression]=m.clubs[side].weights;
    const theirs=carrier && carrier.side!==side;
    const outfield=m.players.filter(p=>p.side===side && p.role);
    const candidates=outfield.filter(p=>!(side===0 && p.id===m.controlled) && p.stumble<=0);
    candidates.sort((a,bp)=>dist(a,carrier ?? b)-dist(bp,carrier ?? b));
    const call=theirs && (side===0 ? input.call : aggression>.8 && candidates.length>1 && dist(candidates[0],carrier)<64);
    const loose=!carrier && (candidates.find(p=>p.id===b.flight?.targetId) ?? candidates[0]);
    for (const p of outfield) {
      p.press=false;
      p.sprinting=false;
      p.called=false;
      if (side===0 && p.id===m.controlled) {
        p.press=Boolean(input.press && theirs && p.stumble<=0);
        p.sprinting=Boolean(input.sprint && (input.x || input.y));
        if (input.x || input.y) move(p,p.x+(input.x||0)*100,p.y+(input.y||0)*100,pace(m,p),dt);
      } else {
        let target=anchor(m,p);
        target.x+=(b.x-384)*.4+dir*(aggression-.5)*43;
        if (side===0 && m.shoutTime>0) target.x+=m.shout==='push' ? 72 : -60;
        if (carrier===p) target={x:384+dir*302,y:260+(p.role-3)*16};
        const pushing=side===0 && m.shout==='push' && m.shoutTime>0;
        const primary=side===1 || (pushing && !input.press) ? candidates[0] : null;
        const called=call && p===(primary ? candidates[1] : candidates[0]);
        if (theirs && ((p===primary && dist(p,carrier)<90+aggression*70) || called)) {
          const sign=carrier.y>260 ? -1 : 1;
          target={x:carrier.x+dir*(called ? 20 : 10),y:carrier.y+sign*(called ? 33 : 8)};
          p.press=dist(p,carrier)<72;
          p.called=Boolean(called);
        } else if (p===loose) {
          target={x:b.x+b.vx*.12,y:b.y+b.vy*.12};
        }
        p.sprinting=Boolean((p===loose || p.press || p===carrier) && p.stamina>16);
        move(p,target.x,target.y,pace(m,p),dt);
      }
      if (p.press) p.angle=Math.atan2(carrier.y-p.y,carrier.x-p.x);
    }
    updateGoalkeeper(m,m.players[side*6],dt);
  }
}
