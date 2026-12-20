import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cameraRig, motion} from './studio/motion';
import {measurements} from './studio/fit';
import {wardrobe} from './studio/garments';

function dispose(root){
  const resources=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    resources.add(o.geometry); resources.add(o.material); resources.add(o.skeleton);
    for(const v of Object.values(o.material)) if(v?.isTexture)resources.add(v);
  });
  resources.forEach(v=>{v?.source?.data?.close?.();v?.dispose()});
}

export function mount(panel){
  const $=s=>panel.querySelector(s), stage=$('#avatar-stage'), note=$('#studio-note');
  const events=new AbortController(), on=(o,k,f)=>o.addEventListener(k,f,{signal:events.signal});
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Interactive fitting model. Drag to rotate; pinch to zoom.');
  stage.prepend(canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,15);
  scene.add(new T.HemisphereLight(0xfff7ef,0xbab4be,1.25));
  for(const [x,y,z,c,p] of [[3,5,4,0xfff2dd,2.1],[-4,2,3,0xddeaff,1],[-2,3,-3,0xffdaaa,2.6]]){
    const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(1.4,.85),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.03,.02,.015,.6*(1.-smoothstep(.0,.5,length(v))));}'
  }));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  let current,visible=false,lost=false,dead=false,frame=0,last=0;
  function wake(){
    if(!frame && visible && !document.hidden && !lost && !dead && current)frame=requestAnimationFrame(draw);
  }
  const rig=cameraRig(camera,canvas,$,on,wake);
  const fit=measurements($,on,()=>{current?.apply();wake()});
  function draw(t){
    frame=0;if(!visible||document.hidden||lost||dead)return;
    const dt=Math.min((t-last)/1000,.05);last=t;
    current.player.update(dt);
    const moving=rig.update(dt,current.height());
    renderer.render(scene,camera);
    if (globalThis.__AURYZE_TEST__) globalThis.__AURYZE_TEST__({current,camera,renderer});
    if(moving||current.player.playing())wake();
  }
  const resize=new ResizeObserver(()=>{
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<500?1.5:2));
    renderer.setSize(w,h,false);wake();
  });resize.observe(stage);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()});
  observer.observe(stage);on(document,'visibilitychange',wake);
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;note.textContent='Graphics interrupted. Waiting to reconnect…'});
  on(canvas,'webglcontextrestored',()=>{lost=false;note.textContent='Graphics restored';wake()});
  const buttons=[...panel.querySelectorAll('[data-model]')];
  let requested;
  async function load(name){
    requested=name;buttons.forEach(b=>b.disabled=true);$('#retry').hidden=true;
    note.textContent='Loading '+name+' model…';
    let gltf;
    try{
      gltf=await new GLTFLoader().loadAsync(panel.dataset.assets+'AURYZE_'+name.toUpperCase()+'_WEB.glb',e=>{
        if(!lost && e.total)note.textContent='Loading '+name+' · '+Math.round(e.loaded/e.total*100)+'%';
      });
      const root=gltf.scene;
      if(dead){dispose(root);return}
      const kit=wardrobe(root,name);
      const player=motion(root,gltf.animations,$);
      const apply=()=>{fit.apply(root);kit.show($('#base').checked,$('#layer').checked,$('#pants').checked)};
      apply();
      if(current){current.player.stop();scene.remove(current.root);dispose(current.root)}
      current={root,player,apply,height:()=>fit.height(name)};
      scene.add(root);buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.model===name));
      note.textContent='Drag to rotate · Pinch or use + / − to zoom';wake();
    }catch(error){
      if(gltf && gltf.scene!==current?.root)dispose(gltf.scene);
      console.warn(error);note.textContent='Could not load '+name+' model.';$('#retry').hidden=false;
    }finally{buttons.forEach(b=>b.disabled=false)}
  }
  buttons.forEach(b=>on(b,'click',()=>load(b.dataset.model)));
  on($('#retry'),'click',()=>load(requested));
  for(const id of ['#base','#layer','#pants'])on($(id),'change',()=>{current?.apply();wake()});
  on($('#clip'),'change',()=>{current?.player.select();wake()});
  on($('#pause'),'click',()=>{const b=$('#pause');b.textContent=b.textContent==='Pause'?'Resume':'Pause';wake()});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('#pause').textContent='Resume';
  on(window,'pagehide',e=>{
    if(e.persisted)return;
    dead=true;events.abort();observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);
    current?.player.stop();dispose(scene);renderer.dispose();canvas.remove();
  });
  load('female');
}
