(() => {
  'use strict';
  const PRESETS = {
    fire:{ colors:['#ff513d','#ff9b38','#ffe36a'], interval:0.035, gravity:-10 },
    lightning:{ colors:['#80f4ff','#42a5ff','#e5fbff'], interval:0.045, gravity:0 },
    plasma:{ colors:['#b66cff','#e17dff','#76dfff'], interval:0.042, gravity:-7 },
    rainbow:{ colors:[], interval:0.032, gravity:-5 },
    galaxy:{ colors:['#766cff','#a58bff','#64dcff','#ffffff'], interval:0.05, gravity:-12 },
    void:{ colors:['#25114d','#7045d8','#d8c7ff'], interval:0.05, gravity:-4 }
  };
  function create() {
    const particles = [];
    let accumulator = 0, activeTrail = 'none', hue = 0;
    function emit(x, y, trailId, dt = 0) {
      const preset = PRESETS[trailId];
      if (!preset) {
        if (trailId !== activeTrail) particles.length = 0;
        activeTrail = trailId || 'none'; accumulator = 0; return;
      }
      if (trailId !== activeTrail) { particles.length = 0; accumulator = 0; activeTrail = trailId; }
      accumulator += Math.max(0, Math.min(0.1, Number(dt) || 0));
      while (accumulator >= preset.interval) {
        accumulator -= preset.interval;
        const color = preset.colors.length ? preset.colors[Math.floor(Math.random() * preset.colors.length)] : 'hsl(' + Math.floor(hue % 360) + ' 100% 68%)';
        particles.push({x:x+(Math.random()-.5)*12,y:y+Math.random()*5,vx:(Math.random()-.5)*(trailId==='lightning'?45:24),vy:(trailId==='fire'?-26:-12)-Math.random()*22,age:0,life:.34+Math.random()*.30,size:2.2+Math.random()*3.8,color,trailId});
        if(particles.length>88)particles.shift();
        hue=(hue+29)%360;
      }
    }
    function update(dt) {
      const step=Math.max(0,Math.min(.06,Number(dt)||0));
      for(const particle of particles){particle.age+=step;particle.x+=particle.vx*step;particle.y+=particle.vy*step;particle.vy+=(PRESETS[particle.trailId]?.gravity||0)*step;}
      for(let i=particles.length-1;i>=0;i--)if(particles[i].age>=particles[i].life)particles.splice(i,1);
    }
    function draw(ctx) {
      if(!ctx||!particles.length)return;
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const particle of particles){
        const fade=Math.max(0,1-particle.age/particle.life);
        ctx.globalAlpha=fade*.82;ctx.fillStyle=particle.color;ctx.shadowColor=particle.color;ctx.shadowBlur=particle.trailId==='void'?12:7;
        if(particle.trailId==='lightning'){ctx.strokeStyle=particle.color;ctx.lineWidth=Math.max(1,particle.size*fade*.65);ctx.beginPath();ctx.moveTo(particle.x,particle.y);ctx.lineTo(particle.x-particle.vx*.12,particle.y-particle.vy*.10);ctx.stroke();}
        else{ctx.beginPath();ctx.arc(particle.x,particle.y,Math.max(.5,particle.size*fade),0,Math.PI*2);ctx.fill();}
      }
      ctx.restore();
    }
    function reset(){particles.length=0;accumulator=0;activeTrail='none';}
    return {emit,update,draw,reset,get particleCount(){return particles.length;}};
  }
  window.DontStopTrailEffects = { create, presets:Object.keys(PRESETS), maxParticles:88 };
})();