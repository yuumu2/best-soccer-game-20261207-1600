import { DECISION_WINDOW } from './config.js';
import { createCupState, createMatchState, giveBall, recordFixture } from './state.js';

export const STAGE_DESCRIPTIONS=[
  {name:'1-hero-attack.png',query:'?stage=1',description:'Harbor Dockers • a three-pass chain splits the back line and a rising shot beats the keeper.'},
  {name:'2-press-trap.png',query:'?stage=2',description:'Redline Athletic • two overlapping press wedges crack the carrier’s Composure.'},
  {name:'3-tempo-choice.png',query:'?stage=3',description:'Velvet Albion • a midfield turnover arms Overdrive Wave or Second Wind.'},
  {name:'4-halftime-chalkboard.png',query:'?stage=4',description:'Velvet Albion • half-time formation, Team Talk and the live Floodlight Cup table.'},
];

export function buildStagedState(stage) {
  const cup=createCupState();
  cup.round=Math.min(stage-1,2);
  if (cup.round>=1) {
    recordFixture(cup,0,1,[2,1],[5,2]);
    recordFixture(cup,2,3,[1,0],[2,1]);
  }
  if (cup.round>=2) {
    recordFixture(cup,0,2,[1,1],[4,3]);
    recordFixture(cup,1,3,[2,2],[3,3]);
  }
  const m=createMatchState(cup);
  m.stage=stage;
  m.restart=0;
  const layout=(positions)=>positions.forEach(([x,y,angle=0,stamina=92],i)=>
    Object.assign(m.players[i],{x,y,angle,stamina}));
  if (stage===1) {
    m.clock=52; m.elapsed=38; m.score=[1,0]; m.tempo=[68,23]; m.chain=[3,0]; m.chainTime=[3,0];
    layout([[82,265],[180,321],[239,174],[350,300],[472,155],[597,246,-.15,78],
      [688,267,3.1],[527,229,2.8],[543,304,3.3],[629,306,3.1],[401,215,3],[323,374,3.8]]);
    m.controlled=5; m.players[5].stride=.8; m.players[6].dive=-.95;
    m.ball={...m.ball,owner:null,x:713,y:246,z:23,vx:440,vy:-12,vz:28,pickup:0,
      trail:[{x:612,y:242},{x:632,y:233},{x:651,y:227},{x:672,y:224},{x:695,y:222},{x:713,y:223}]};
    m.ribbons=[{start:{x:350,y:300},end:{x:597,y:246},gate:{x:535,y:259.55},life:1.8}];
    m.goals=[{side:0,time:m.elapsed}];
    m.eruption=2.2;
    m.banner='GOAL • NORTHLIGHT FC';
  } else if (stage===2) {
    m.half=2; m.clock=41; m.elapsed=139; m.score=[1,1]; m.tempo=[84,48];
    layout([[81,267],[157,147,-1.8,68],[215,125,2.9,48],[276,241],[375,175],[505,343],
      [686,270,3.1],[501,155,3],[460,267,3],[347,338,3],[258,184,3],[165,110,3]]);
    m.controlled=1;
    giveBall(m,m.players[11]);
    Object.assign(m.ball,{x:157,y:110,composure:14});
    m.wedges=[1,2].map(id=>{
      const p=m.players[id], carrier=m.players[11];
      p.angle=Math.atan2(carrier.y-p.y,carrier.x-p.x);
      return {x:p.x,y:p.y,angle:p.angle,reach:56,half:21*Math.PI/180,on:true,side:0};
    });
    m.players[1].press=m.players[2].press=true;
    m.banner='PRESS TRAP!';
  } else if (stage===3) {
    // Freeze on a bright stamina blink and a lit hoarding phase.
    m.half=2; m.clock=24; m.elapsed=156.3; m.score=[2,2]; m.tempo=[100,56]; m.armed=[DECISION_WINDOW,0];
    layout([[81,267],[200,142,0,38],[207,329,0,22],[375,259,-.55,22],[441,143],[547,316],
      [686,266,3],[554,164,3],[564,260,3],[467,348,3],[403,231,3],[318,191,3]]);
    giveBall(m,m.players[3]); Object.assign(m.ball,{x:386,y:248});
    m.players[10].stumble=.46;
    m.banner='TEMPO MAX — MAKE THE CALL';
  } else {
    m.mode='halftime'; m.clock=0; m.elapsed=90; m.formations[0]='1-3-1'; m.talk='save';
    m.score=[1,1]; m.tempo=[57,44]; m.stats[0].breaks=4; m.stats[0].traps=2;
    [62,45,68,35,55].forEach((stamina,i)=>m.players[i+1].stamina=stamina);
  }
  return m;
}
