import { InputController } from './input.js';
import { SoundEngine } from './audio.js';
import { createCupState, createMatchState, startSecondHalf } from './state.js';
import { activateTempoChoice, DT, stepMatch } from './sim.js';
import { buildStagedState } from './stage.js';
import { renderFrame } from './render.js';
import { hitTestUI } from './ui.js';

export function init(canvas,query=location.search) {
  const c=canvas.getContext('2d',{alpha:false});
  const input=new InputController(canvas), audio=new SoundEngine();
  const stage=Number(new URLSearchParams(query).get('stage'));
  const frozen=[1,2,3,4].includes(stage);
  let match=frozen ? buildStagedState(stage) : createMatchState();
  if (!frozen) match.mode='intro';

  const handleUIClick=(action)=>{
    if (!action) return;
    if (action==='space') {
      if (match.paused) match.paused=false;
      else if (match.mode==='intro') match.mode='play';
      else if (match.mode==='halftime') startSecondHalf(match);
      else if (match.mode==='results') {
        const cup=match.cup.round===2 ? createCupState() : match.cup;
        if (match.cup.round<2) cup.round++;
        match=createMatchState(cup);
      }
    } else if (match.mode==='halftime') {
      if (action==='press' || action==='save') match.talk=action;
      else match.formations[0]=action;
    } else if (match.mode==='play' && !match.paused) activateTempoChoice(match,action);
  };

  renderFrame(c,match);
  canvas.dataset.ready='true';
  if (frozen) return;
  canvas.addEventListener('pointerdown',()=>audio.unlock());
  window.addEventListener('keydown',()=>audio.unlock());
  let prev=performance.now(), elapsed=0;
  function tick(now) {
    elapsed+=Math.min(.09,(now-prev)/1000);
    prev=now;
    if (elapsed>=DT) {
      const controls=input.read();
      const keys=controls.pressed;
      if (keys.has('KeyM')) {
        audio.muted=!audio.muted;
        match.muted=audio.muted;
      }
      if ((keys.has('KeyP') || keys.has('Escape')) && match.mode==='play') match.paused=!match.paused;
      const mode=match.mode;
      if (keys.has('Space')) handleUIClick('space');
      if (mode==='halftime' && match.mode==='halftime') {
        if (keys.has('KeyA')) handleUIClick('press');
        if (keys.has('KeyD')) handleUIClick('save');
        ['2-2-1','1-3-1','3-1-1'].forEach((f,i)=>{if (keys.has('Digit'+(i+1))) handleUIClick(f);});
      } else if (mode==='play') {
        if (keys.has('Digit1')) handleUIClick('wave');
        if (keys.has('Digit2')) handleUIClick('wind');
      }
      controls.releases=controls.releases.filter(e=>{
        const action=e.button===0 && hitTestUI(match,e.x,e.y);
        if (action) { handleUIClick(action); return false; }
        return match.mode==='play' && !match.paused && e.y<437;
      });
      input.pressed.clear();
      while (elapsed>=DT) {
        stepMatch(match,controls);
        controls.releases=[];
        keys.clear();
        elapsed-=DT;
      }
      for (const event of match.sound.splice(0)) audio.playSfx(event);
      renderFrame(c,match,controls);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const canvas=typeof document==='undefined' ? null : document.getElementById('game');
if (canvas) init(canvas);
