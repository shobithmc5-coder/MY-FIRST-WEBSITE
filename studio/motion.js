import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export function motion(root,clips,$){
  const mixer=new T.AnimationMixer(root), menu=$('#clip'), previous=menu.value;
  menu.replaceChildren(...clips.map(c=>new Option(c.name.replace(/([a-z])([A-Z])/g,'$1 $2'),c.name)));
  menu.value=clips.some(c=>c.name===previous)?previous:'IdleBreathing';
  let active;
  function select(){
    const next=mixer.clipAction(T.AnimationClip.findByName(clips,menu.value));
    if(active===next)return;
    if(active && playing())active.fadeOut(.35);
    else mixer.stopAllAction();
    next.reset().play();if(active && playing())next.fadeIn(.35);
    active=next;
  }
  function playing(){return $('#pause').textContent==='Pause'}
  select();
  // Restore the animated translations before mixing to avoid cumulative bone drift.
  const bones=[];
  root.traverse(b=>{
    if(b.isBone && /^(upperleg02|lowerleg0[12]|foot|spine0[1-4])/.test(b.name))
      bones.push([b,b.position.clone(),b.name.startsWith('spine')]);
  });
  return {select,playing,get time(){return mixer.time},update(dt){
    for(const [b,p] of bones)b.position.copy(p);
    mixer.update(playing()?dt:0);
    for(const [b,p,torso] of bones){
      p.copy(b.position);
      b.position.multiplyScalar(1+root.userData.delta*(torso ? .35/.36 : .65/.855));
    }
    root.position.y=root.userData.delta*.65;
  },stop(){mixer.stopAllAction();mixer.uncacheRoot(root)}};
}

export function cameraRig(camera,canvas,$,on,wake){
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minPolarAngle=1.18;controls.maxPolarAngle=1.77;
  controls.target.set(0,.86,0);camera.position.set(0,1.04,3.6);controls.update();
  let angle=0,zoom=1,spin=false,base=3.6;
  function rotate(value){spin=value;$('#spin').setAttribute('aria-pressed',spin)}
  on(controls,'start',()=>{angle=null;rotate(false)});
  on(controls,'change',()=>{if(controls.state!==-1){zoom=controls.getDistance()/base;wake()}});
  for(const b of $('#angles').querySelectorAll('button'))on(b,'click',()=>{
    if(b.id==='spin'){rotate(!spin);angle=null}
    else if(b.dataset.zoom)zoom=T.MathUtils.clamp(zoom*Number(b.dataset.zoom),.52,1.38);
    else{rotate(false);angle=Number(b.dataset.angle)*Math.PI/180;if(b.id==='reset')zoom=1}
    wake();
  });
  return {update(dt,height){
    const half=camera.fov*Math.PI/360;
    base=height*.58/Math.tan(half)*Math.max(1,.76/camera.aspect);
    controls.minDistance=base*.52;controls.maxDistance=base*1.38;
    if(controls.state!==-1){controls.update();return false}
    const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const diff=angle===null?0:Math.atan2(Math.sin(angle-s.theta),Math.cos(angle-s.theta));
    const step=1-Math.exp(-9*dt);
    s.theta+=spin?dt*.65:diff*step;
    if(angle!==null)s.phi+=(1.51-s.phi)*step;
    s.radius+=(base*zoom-s.radius)*step;
    controls.target.y=height*(.50+Math.max(0,1-zoom)*.38);
    camera.position.setFromSpherical(s).add(controls.target);controls.update();
    return spin||Math.abs(diff)>.001||Math.abs(base*zoom-s.radius)>.001;
  }};
}
