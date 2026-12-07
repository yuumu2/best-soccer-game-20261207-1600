export class SoundEngine {
  muted=false;
  context=null;

  unlock() {
    if (!this.context && globalThis.AudioContext) this.context=new AudioContext();
    if (this.context?.state==='suspended') this.context.resume().catch(()=>{});
  }

  playSfx(name) {
    if (!this.context || this.muted) return;
    const voices={pass:[190,95,.08,'triangle'],shot:[116,47,.17,'triangle'],
      break:[500,810,.23,'sine'],trap:[130,260,.25,'sawtooth'],post:[520,280,.16,'triangle'],
      goal:[240,550,.8,'triangle'],whistle:[1450,1600,.36,'sine'],choice:[410,740,.3,'triangle']};
    const voice=voices[name];
    if (!voice) return;
    const [start,end,duration,type]=voice, ctx=this.context, now=ctx.currentTime;
    const oscillator=ctx.createOscillator(), gain=ctx.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(start,now);
    oscillator.frequency.exponentialRampToValueAtTime(end,now+duration);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(name==='goal' ? .13 : .055,now+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now+duration);
  }
}
