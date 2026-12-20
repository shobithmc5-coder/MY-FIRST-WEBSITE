import * as T from 'three';

// Close-fitting samples share the rig and morph deltas, not the skin material.
function shell(body,fabric,name,bounds,offset,color){
  const src=body.geometry, geo=new T.BufferGeometry();
  for(const [key,a] of Object.entries(src.attributes))geo.setAttribute(key,a);
  const p=src.attributes.position.clone(), n=src.attributes.normal;
  const [low,high,width]=bounds;
  const indices=[], normal=new T.Vector3();
  for(let i=0;i<(src.index?.count??p.count);i+=3){
    const tri=[i,i+1,i+2].map(j=>src.index?src.index.getX(j):j);
    if(tri.some(j=>Math.abs(p.getX(j))<width+.055 && p.getY(j)>low-.06 && p.getY(j)<high+.06))indices.push(...tri);
  }
  for(let i=0;i<p.count;i++){
    normal.fromBufferAttribute(n,i).multiplyScalar(offset);
    p.setXYZ(i,p.getX(i)+normal.x,p.getY(i)+normal.y,p.getZ(i)+normal.z);
  }
  geo.setAttribute('position',p);geo.setIndex(indices);
  geo.morphAttributes=src.morphAttributes;geo.morphTargetsRelative=true;
  const mat=fabric.clone();mat.color.set(color);mat.side=T.DoubleSide;mat.transparent=false;mat.opacity=1;
  // Trim in bind space so hems follow the animated joints without stair steps.
  mat.customProgramCacheKey=()=>name;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cut={value:new T.Vector3(...bounds)};
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;');
    shader.fragmentShader='varying vec3 rest; uniform vec3 cut;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float edge=abs(rest.x);
      float sleeve=edge>0.215 && rest.y>1.0 ? (1.30-rest.y)*0.55 : 0.;
      if(rest.y<cut.x || rest.y>cut.y || edge+sleeve>cut.z) discard;`);
  };
  const mesh=new T.SkinnedMesh(geo,mat);mesh.name=name;
  mesh.bind(body.skeleton,body.bindMatrix);mesh.morphTargetDictionary=body.morphTargetDictionary;
  body.parent.add(mesh);return mesh;
}
export function wardrobe(root,name){
  const body=root.getObjectByName(name.toUpperCase()+'_BODY'),base=[];
  let jersey;
  root.traverse(o=>{
    if(o.isMesh)o.frustumCulled=false;
    if(/BRIEFS|SPORTS_BRA/.test(o.name))base.push(o);
    if(o.material?.name.includes('Jersey'))jersey=o.material;
  });
  if(!jersey||!base.length)throw Error('Missing garment set');
  const h=name==='male'?1.73:1.67;
  const torso=[h*.547,h*.86,h*.169];
  const liner=shell(body,jersey,'Foundation',torso,.005,'#393d48');
  const shorts=shell(body,jersey,'Training shorts',[h*.37,h*.575,.24],.009,'#282830');
  const pants=shell(body,jersey,'Studio pants',[h*.068,h*.579,.245],.011,'#394357');
  const tee=shell(body,jersey,'Studio knit',[h*.542,h*.86,h*.198],.015,'#a57853');
  return {show(showBase,showLayer,showPants){
    pants.visible=showPants;
    base.forEach(o=>o.visible=showBase && !(showPants && /BRIEFS/.test(o.name+o.parent.name)) && !(showLayer && /SPORTS_BRA/.test(o.name+o.parent.name)));
    shorts.visible=!showBase && !showPants;
    liner.visible=!showLayer && (!showBase||name==='male');
    tee.visible=showLayer;
  }};
}
