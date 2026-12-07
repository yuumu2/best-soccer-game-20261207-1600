export const WIDTH = 768, HEIGHT = 480;
export const PITCH = { left: 64, right: 704, top: 84, bottom: 436, cx: 384, cy: 260 };
export const GOAL = { depth: 22, top: 216, bottom: 304, bar: 24 };
export const PHYSICS = { jog: 122, sprint: 176, friction: .982, air: .994, gravity: 520, bounce: .58 };
export const HALF = 90;
export const DECISION_WINDOW = 12;
export const FORMATIONS = {
  '2-2-1': [[.23,.24],[.23,.76],[.49,.24],[.49,.76],[.66,.5]],
  '1-3-1': [[.19,.5],[.42,.17],[.43,.5],[.42,.83],[.68,.5]],
  '3-1-1': [[.17,.2],[.17,.5],[.17,.8],[.41,.5],[.63,.5]],
  '2-1-2': [[.24,.25],[.24,.75],[.42,.5],[.64,.23],[.64,.77]],
};
export const CLUBS = [
  {name:'Northlight FC', code:'NFC', shirt:'#f9edce', trim:'#d96b40', pattern:'sash', formation:'2-2-1', weights:[.5,.5,.5]},
  {name:'Harbor Dockers', code:'HBR', shirt:'#24436d', trim:'#99bdde', pattern:'hoops', formation:'3-1-1', weights:[.25,.82,.29]},
  {name:'Redline Athletic', code:'RLA', shirt:'#f04c68', trim:'#59253e', pattern:'stripes', formation:'2-1-2', weights:[.92,.35,.63]},
  {name:'Velvet Albion', code:'VLA', shirt:'#f5be52', trim:'#74428d', pattern:'halves', formation:'1-3-1', weights:[.58,.47,.86]},
];
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const direction = (side) => side === 0 ? 1 : -1;
