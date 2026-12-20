const T=require('three'),{MeshBVH}=require('three-mesh-bvh'),fs=require('fs');
for(const name of ['male','female']){
const b=fs.readFileSync('assets/models/'+name+'.glb'),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l));
function a(i){let x=j.accessors[i],v=j.bufferViews[x.bufferView];return new ({5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[x.componentType])(b.buffer,b.byteOffset+28+l+(v.byteOffset||0)+(x.byteOffset||0),x.count*(x.type==='VEC3'?3:1))}
const parts=j.meshes[0].primitives,pos=a(0),norm=a(5),indices=parts.flatMap(p=>Array.from(a(p.indices)));
const face=[...new Set(a(parts[0].indices))];
console.log(name,Array.from({length:28},(_,i)=>{let y=1490+5*i;return y+':'+Math.round(1000*Math.max(...face.filter(k=>Math.abs(pos[3*k])<.009&&Math.abs(pos[3*k+1]*1000-y)<3).map(k=>pos[3*k+2]))) }).join(' '));
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(indices);
const tree=new MeshBVH(g),ray=new T.Ray(),n=new T.Vector3(),ao=Buffer.alloc(pos.length/3,255);
const dirs=Array.from({length:72},(_,i)=>{let z=(i+.5)/36-1,r=Math.sqrt(1-z*z);return new T.Vector3(r*Math.cos(2.4*i),z,r*Math.sin(2.4*i))});
for(const i of new Set(indices)){
n.fromArray(norm,i*3).normalize();ray.origin.fromArray(pos,i*3).addScaledVector(n,.001);
let sum=0;
for(const d of dirs){let w=d.dot(n);if(w<=0)continue;ray.direction.copy(d);let h=tree.raycastFirst(ray,T.DoubleSide,.0006,.14);if(h)sum+=w*Math.exp(-h.distance*24)}
ao[i]=Math.round(255*Math.max(.32,1-.87*sum/18))}
fs.writeFileSync('assets/models/'+name+'.ao',ao)
}
