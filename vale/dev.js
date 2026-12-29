// test helpers, not shipped
const v=vale;const el=id=>document.getElementById(id);
export async function go(ch=1){v.begin({ch});v.fast(200);el('title').style.display='none';el('hint').style.display='none';}
export function shot(ang,d,h,fov=36,look=1.5,n=6){const oc=v.me.camera;v.me.camera=c=>{const y=v.me.yaw+ang;c.position.set(v.me.pos.x+Math.sin(y)*d,v.me.pos.y+h,v.me.pos.z+Math.cos(y)*d);c.fov=fov;c.updateProjectionMatrix();c.lookAt(v.me.pos.x,v.me.pos.y+look,v.me.pos.z);};v.still(n);v.me.camera=oc;}
export function at(p,t,fov=40,n=4){const oc=v.me.camera;v.me.camera=c=>{c.position.set(...p);c.fov=fov;c.updateProjectionMatrix();c.lookAt(...t);};v.still(n);v.me.camera=oc;}
export async function ready(){for(let i=0;i<120&&!window.vale;i++)await new Promise(r=>setTimeout(r,500));return !!window.vale;}
// automated player
const B={falls:0,log:[],stuck:0,lx:0,lz:0};export {B as bot};
function step(){const me=v.me,S=v.story.S,Q=v.quests.Q;const K=v.keys;K.clear();
  if(S.busy){v.story.next();v.fast(3);return;}
  if(me.dead){B.falls++;el('again').click();v.fast(5);return;}
  me.hp=me.max;
  const foes=v.G.foes().filter(e=>(e.awake||e===v.ilva||e.K?.boss)&&e.pos.distanceTo(me.pos)<70).sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos));
  let gx,gz,run=true;
  if(foes[0]&&Q.active?.id!=='flour'){const e=foes[0],d=e.pos.distanceTo(me.pos)-e.r;gx=e.pos.x;gz=e.pos.z;if(d<2.2){me.press(Math.random()<.25?'heavy':'light');run=false;}else if(d>8&&me.light>40)me.press('spell');if(d>30){me.place(gx-9,gz,1.57);}}
  else{const p=v.story.prompt();const ok=p&&(Q.active?(Q.use&&p.label===Q.use.label)||(Q.turnIn&&p.label==='Talk to '+Q.turnIn.name):B.quest?p.label==='Talk to '+B.quest.who.name:true);if(ok){p.go();v.fast(3);return;}
    const g=Q.active?(Q.active.id==='stones'&&B.stone?B.stone():Q.goal):(B.quest?B.quest.who:(S.goal&&!S.goal.free?S.goal:null));if(!g){v.fast(8);return;}gx=g.x;gz=g.z;const d=Math.hypot(gx-me.pos.x,gz-me.pos.z);
    if(Q.active?.id==='wind'&&g.y){me.pos.set(gx,g.y-1,gz);me.grounded=false;me.vy=0;v.fast(1);return;}
    if(Q.active?.id==='moths'&&d<1.5&&me.grounded)me.press('jump');
    if(d>45&&Q.active?.id!=='flour'){const a=Math.atan2(me.pos.x-gx,me.pos.z-gz);me.place(gx+Math.sin(a)*24,gz+Math.cos(a)*24,a+Math.PI);v.fast(2);}
    if(d<1.2){v.fast(4);return;}}
  const mv=Math.hypot(me.pos.x-B.lx,me.pos.z-B.lz);if(me.freeze){v.fast(4);return;}B.lx=me.pos.x;B.lz=me.pos.z;B.stuck=mv<.15?B.stuck+1:0;
  me.cam.yaw=Math.atan2(gx-me.pos.x,gz-me.pos.z)+(B.stuck>6?(B.stuck>30?2.4:1.3)*(Math.floor(B.stuck/14)%2?1:-1):0);if(B.stuck>10&&B.stuck%9===0)me.press('jump');if(B.stuck>90){me.place(gx+3,gz+3,0);B.stuck=0;B.log.push('unstuck '+Math.round(gx)+','+Math.round(gz));}
  K.add('KeyW');if(run)K.add('ShiftLeft');v.fast(5);}
export async function play(sec,until){const t=performance.now();let n=0;while(performance.now()-t<sec*1000){step();n++;if(until&&until())break;if(n%60===0)await new Promise(r=>setTimeout(r,0));}v.keys.clear();return{n,sec:+((performance.now()-t)/1000).toFixed(1),ch:v.story.S.ch,lit:v.story.S.lit.length,goal:v.story.S.goal?.text,side:v.quests.Q.goal?.text,active:v.quests.Q.active?.id,done:Object.keys(v.quests.Q.done).filter(k=>v.quests.Q.done[k]),falls:B.falls,log:B.log.slice(-4),pos:v.me.pos.toArray().map(Math.round),nan:v.props.list.some(o=>!isFinite(o.c.x)),busy:v.story.S.busy};}
