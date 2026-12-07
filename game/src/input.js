import { WIDTH, HEIGHT } from './config.js';

export function screenToPitch(canvas,event) {
  const rect=canvas.getBoundingClientRect();
  return {x:(event.clientX-rect.left)*WIDTH/rect.width,y:(event.clientY-rect.top)*HEIGHT/rect.height};
}

export class InputController {
  keys=new Set();
  pressed=new Set();
  buttons=new Map();
  releases=[];
  aim={x:680,y:260};

  constructor(canvas) {
    const prevent=e=>e.preventDefault();
    canvas.addEventListener('contextmenu',prevent);
    canvas.addEventListener('pointermove',e=>this.aim=screenToPitch(canvas,e));
    canvas.addEventListener('pointerdown',e=>{
      this.aim=screenToPitch(canvas,e);
      this.buttons.set(e.button,performance.now());
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup',e=>{
      const start=this.buttons.get(e.button);
      this.aim=screenToPitch(canvas,e);
      if (start!==undefined) this.releases.push({...this.aim,button:e.button,held:(performance.now()-start)/1000});
      this.buttons.delete(e.button);
    });
    canvas.addEventListener('pointercancel',()=>this.buttons.clear());
    window.addEventListener('keydown',e=>{
      if (/^(Arrow|Space)/.test(e.code)) prevent(e);
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>{
      this.keys.clear();
      this.buttons.clear();
      this.pressed.clear();
      this.releases.length=0;
    });
  }

  read() {
    const has=(...keys)=>keys.some(key=>this.keys.has(key));
    return {
      x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),
      y:Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp')),
      sprint:has('ShiftLeft','ShiftRight'),aim:this.aim,
      press:this.buttons.has(0) && performance.now()-this.buttons.get(0)>=180,
      call:this.buttons.has(2),charge:this.buttons.has(2) ? (performance.now()-this.buttons.get(2))/650 : 0,
      releases:this.releases.splice(0), pressed:new Set(this.pressed),
    };
  }
}
