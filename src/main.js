import * as THREE from 'three';

const $ = s => document.querySelector(s);
const canvas = $('#world');
const renderer = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
renderer.shadowMap.enabled = false;
renderer.setClearColor(0x9bb4a0);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4a0);
scene.fog = new THREE.Fog(0x9bb4a0, 2400, 6200);
const camera = new THREE.PerspectiveCamera(48, 1, .1, 7000);
scene.add(new THREE.HemisphereLight(0xe7f1df, 0x40513b, 2));
const sun = new THREE.DirectionalLight(0xffedce, 2);
sun.position.set(-40, 80, 35);
scene.add(sun);

const mat = color => new THREE.MeshStandardMaterial({color, roughness:.92});
resourceMaterials={food:mat(0x7fae4e),gold:mat(0xc4a64b),iron:mat(0x68747b),bronze:mat(0xb87542),stone:mat(0x999a98),animals:mat(0xd8d0b8)};
const shared = {
  grass:mat(0x52794c), darkGrass:mat(0x3e6740), stone:mat(0xaaa58f),
  wood:mat(0x725239), roof:mat(0x655044), skin:mat(0xd5ad86),
  leather:mat(0x59432e), gold:mat(0xc4a64b), forest:mat(0x356b3d)
};
var resourceMaterials;
const WORLD = 3200;
let terrainSeedX=0,terrainSeedZ=0,terrainGroup=null;
const terrainHeight = (x,z) => {
  x+=terrainSeedX;z+=terrainSeedZ;
  const broad=Math.sin(x*.0017+Math.sin(z*.0011)*1.8)*34+Math.cos(z*.0019+Math.sin(x*.0013)*1.4)*28;
  const hills=Math.sin(x*.0061+z*.0037)*13+Math.cos(z*.0073-x*.0042)*11+Math.sin((x+z)*.012)*5;
  const ridge=Math.pow(Math.max(0,Math.sin(x*.0024+z*.0017)*Math.cos(z*.0021-x*.0012)),2)*42;
  return broad+hills+ridge;
};

function makeTerrain() {
  bridgeControls=[];
  if(terrainGroup)scene.remove(terrainGroup);
  terrainGroup=new THREE.Group();terrainSeedX=Math.random()*1800;terrainSeedZ=Math.random()*1800;
  const divisions=300,geo=new THREE.PlaneGeometry(WORLD,WORLD,divisions,divisions);
  geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,colors=[];
  const low=new THREE.Color(0x456d3c),high=new THREE.Color(0x82905a),ridge=new THREE.Color(0xaaa58a);
  const waterY=-20, channelBedY=waterY-4;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),riverX=240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45,riverDistance=Math.abs(x-riverX);
    const t=Math.max(0,Math.min(1,1-riverDistance/62)),blend=t*t*(3-2*t);
    const h=terrainHeight(x,z)*(1-blend)+channelBedY*blend;p.setY(i,h-.35);
    const c=h>11?high.clone().lerp(ridge,Math.min(.7,(h-11)/12)):low.clone().lerp(high,Math.max(0,h+2)/15);
    colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  terrainGroup.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));

  // Terrain uses the height-mapped mesh only; no oversized decorative hill domes.
  // Flat water ribbon in a shallow carved visual channel.
  const riverPositions=[],riverIndices=[],riverSteps=320,riverHalfWidth=27,riverWaterY=-20;
  for(let i=0;i<=riverSteps;i++){
    const z=-WORLD/2+i*WORLD/riverSteps,x=240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45;
    riverPositions.push(x-riverHalfWidth,riverWaterY,z,x+riverHalfWidth,riverWaterY,z);
    if(i<riverSteps){const a=i*2;riverIndices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const riverGeo=new THREE.BufferGeometry();riverGeo.setAttribute('position',new THREE.Float32BufferAttribute(riverPositions,3));riverGeo.setIndex(riverIndices);riverGeo.computeVertexNormals();
  const riverMat=new THREE.MeshStandardMaterial({color:0x168fd0,roughness:.22,metalness:.08,side:THREE.DoubleSide});
  terrainGroup.add(new THREE.Mesh(riverGeo,riverMat));
  // No raised decorative bank strips: the terrain itself forms the riverbanks.
  for(const z of [-750,750]){
    const x=240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45,y=riverWaterY+3,bridge=new THREE.Group();bridge.position.set(x,y,z);
    for(let i=0;i<24;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(2.2,.32,58),shared.wood);plank.position.x=(i-11.5)*2.05;bridge.add(plank);}
    const railMat=mat(0x59432e);
    for(const side of [-1,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(50,.25,.22),railMat);rail.position.set(0,1.05,side*2.35);bridge.add(rail);}
    terrainGroup.add(bridge);
    const gate=new THREE.Group();gate.position.set(x,riverWaterY+4,z);
    const bar=new THREE.Mesh(new THREE.BoxGeometry(3.2,.35,.55),mat(0x8b6a3d));
    bar.position.set(-31,1.4,0);gate.add(bar);terrainGroup.add(gate);
    bridgeControls.push({z,bar,owner:-1});
  }
  for(let i=0;i<450;i++){
    const x=(Math.random()-.5)*WORLD*.94,z=(Math.random()-.5)*WORLD*.94;if(Math.abs(x-(240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45))<48)continue;
    const tree=new THREE.Group();tree.position.set(x,terrainHeight(x,z),z);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,1.5,5),shared.wood);trunk.position.y=.7;tree.add(trunk);
    const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25,3.3,6),shared.forest);crown.position.y=2.7;tree.add(crown);terrainGroup.add(tree);
  }
  scene.add(terrainGroup);
}

const colors=['#e45e57','#61a8e2','#e0b34f','#78c779','#b28ce0','#df83aa','#5ec5ba','#d28a55','#8fa8e3','#b6c65c','#dc8068','#72b8b1','#c29a60','#91c987','#ce86c9','#a3b6d3'];
const names=['Ashen','Bluehaven','Goldcrest','Greenwatch','Moonfall','Roseguard','Tideholm','Ironvale','Stormkeep','Mosswood','Emberfall','Mistmoor','Highridge','Oakheart','Duskfort','Frostwall'];
const kingdoms=[],workers=[],armies=[],nodes=[];
const PERSONALITIES=[
  {name:'Builder',style:'expansionist',wall:1.12,army:.78,economy:1.35,defense:1.05,claim:1.3},
  {name:'Guardian',style:'defensive',wall:1.45,army:.72,economy:1.05,defense:1.5,claim:.9},
  {name:'Conqueror',style:'aggressive',wall:.82,army:1.45,economy:.95,defense:.9,claim:1.15},
  {name:'Trader',style:'economic',wall:.9,army:.8,economy:1.5,defense:1.0,claim:1.0},
  {name:'Opportunist',style:'adaptive',wall:1.0,army:1.12,economy:1.08,defense:1.12,claim:1.15}
];
let paused=false,tick=0,speed=1,last=0,acc=0,camYaw=.7,camPitch=.8,camDist=520,target=new THREE.Vector3(),drag=null;

function box(parent,w,h,d,material,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);parent.add(m);return m;
}
function person(color,isWorker=false){
  const g=new THREE.Group(),cloth=mat(color),body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.58,3,6),cloth);
  body.position.y=1;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.24,7,6),shared.skin);head.position.y=1.68;g.add(head);
  for(const x of [-.16,.16]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.1,.13,.5,5),shared.leather);leg.position.set(x,.34,0);g.add(leg);}
  if(!isWorker){const helm=new THREE.Mesh(new THREE.ConeGeometry(.27,.38,5),mat(0x999f9b));helm.position.y=1.95;g.add(helm);}
  return g;
}
function addResource(type,x,z){
  const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);
  if(type==='wood'){for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.ConeGeometry(4,11,6),shared.forest);t.position.set((i-1)*3,5.5,0);g.add(t);}}
  else if(type==='animals'){for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(5,3,2.5),mat(0xd8d0b8));b.position.set((i-1)*6,2,0);g.add(b);}}
  else{const m=new THREE.Mesh(new THREE.DodecahedronGeometry(5),resourceMaterials[type]||resourceMaterials.food);m.position.y=3;g.add(m);}
  scene.add(g);nodes.push({type,x,z,stock:100,mesh:g});
}
function makeClaimGeometry(k,radius,ring=false){
  const radial=ring?2:9,segments=72,positions=[],indices=[];
  for(let j=0;j<=radial;j++){
    const t=j/radial,rr=ring?.985+.015*t:t;
    for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2,nx=Math.cos(a),nz=Math.sin(a);
      const offsets=k.borderOffsets;
      const oi=Math.round(i/segments*72)%72;
      // Smooth neighboring frontier samples so growth forms rounded lobes,
      // never a single sharp spike at the claimer's last position.
      let deform=0,weight=0;
      if(offsets)for(let n=-5;n<=5;n++){
        const w=6-Math.abs(n),v=offsets[(oi+n+72)%72]||0;
        deform+=v*w;weight+=w;
      }
      deform=weight?deform/weight:0;
      const localR=rr*(1+deform/radius);
      positions.push(nx*localR,-nz*localR,terrainHeight(k.x+nx*localR*radius,k.z+nz*localR*radius)-terrainHeight(k.x,k.z)+.85);
    }
  }
  for(let j=0;j<radial;j++)for(let i=0;i<segments;i++){
    const a=j*(segments+1)+i,b=a+segments+1;
    indices.push(a,b,a+1,b,b+1,a+1);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function updateClaim(k,force=false){
  if(!k.claimMesh)return;
  if(!force&&!k.borderDirty&&Math.abs(k.landRadius-(k.claimGeometryRadius||0))<4)return;
  k.claimGeometryRadius=k.landRadius;k.borderDirty=false;
  k.claimMesh.geometry.dispose();k.claimMesh.geometry=makeClaimGeometry(k,k.landRadius,false);
  k.claimRing.geometry.dispose();k.claimRing.geometry=makeClaimGeometry(k,k.landRadius,true);
  const base=terrainHeight(k.x,k.z)+.25;
  k.claimMesh.position.set(k.x,base,k.z);k.claimRing.position.set(k.x,base,k.z);
  k.claimMesh.scale.set(k.landRadius,k.landRadius,1);k.claimRing.scale.set(k.landRadius,k.landRadius,1);
}
function makeSettlementAnchor(k){
  const g=new THREE.Group();g.position.set(k.x,terrainHeight(k.x,k.z),k.z);scene.add(g);k.group=g;
  const cm=new THREE.Mesh(makeClaimGeometry(k,65,false),new THREE.MeshBasicMaterial({color:k.color,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false}));
  cm.rotation.x=-Math.PI/2;scene.add(cm);
  const cr=new THREE.Mesh(makeClaimGeometry(k,65,true),new THREE.MeshBasicMaterial({color:k.color,transparent:true,opacity:.8,side:THREE.DoubleSide}));
  cr.rotation.x=-Math.PI/2;scene.add(cr);
  k.claimMesh=cm;k.claimRing=cr;k.landRadius=65;k.claimGeometryRadius=0;updateClaim(k,true);
  k.wallParts=[];k.buildings=[];k.wallLevel=0;k.towerLevel=0;
}
function removeWallToward(k,angle){
  if(!k.wallParts?.length)return false;
  let bestIndex=-1,bestDelta=Infinity;
  for(let i=0;i<k.wallParts.length;i++){
    const part=k.wallParts[i],a=part.slot/32*Math.PI*2;
    const delta=Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle)));
    if(delta<bestDelta){bestDelta=delta;bestIndex=i;}
  }
  if(bestIndex<0)return false;
  const [part]=k.wallParts.splice(bestIndex,1);
  if(part.mesh)k.group.remove(part.mesh);else k.group.remove(part);
  if(part.cap)k.group.remove(part.cap);
  k.wallSlots?.delete(part.slot);k.wallLevel=Math.max(0,k.wallLevel-1);
  event(k.name+' opens a wall section to let its settlers expand.');
  return true;
}
function buildWall(k){
  if(k.wallLevel>=32)return;
  const r=43,center=terrainHeight(k.x,k.z),enemy=chooseEnemy(k);
  const policy=k.policy||{terrain:.45,pressure:.35,spacing:.2};
  const slots=k.wallSlots??(k.wallSlots=new Set());
  let candidates=[];
  if(!slots.size)candidates=Array.from({length:32},(_,slot)=>slot);
  else{
    for(const slot of slots){
      for(const next of [(slot+31)%32,(slot+1)%32])if(!slots.has(next)&&!candidates.includes(next))candidates.push(next);
    }
  }
  let best=null,bestScore=-Infinity;
  for(const slot of candidates){
    const a=slot/32*Math.PI*2,lx=Math.cos(a)*r,lz=Math.sin(a)*r;
    const wx=k.x+lx,wz=k.z+lz;
    const elevation=terrainHeight(wx,wz)-center;
    const terrainScore=Math.max(0,Math.min(1,.5+elevation/90));
    const slopePenalty=Math.abs(terrainHeight(wx+2,wz)-terrainHeight(wx-2,wz))+Math.abs(terrainHeight(wx,wz+2)-terrainHeight(wx,wz-2));
    let pressureScore=0;
    if(enemy){
      const bearing=Math.atan2(enemy.x-k.x,enemy.z-k.z);
      const delta=Math.atan2(Math.sin(a-bearing),Math.cos(a-bearing));
      pressureScore=Math.max(0,1-Math.abs(delta)/Math.PI)*Math.max(0,1-Math.hypot(enemy.x-k.x,enemy.z-k.z)/2200);
    }
    const score=terrainScore*policy.terrain+pressureScore*policy.pressure-slopePenalty*.012;
    if(score>bestScore){bestScore=score;best={slot,a,lx,lz};}
  }
  if(!best)return;
  slots.add(best.slot);k.wallLevel++;
  // Build a continuous overlapping section along the perimeter tangent.
  // The extra length bridges the chord gap between neighboring wall slots.
  const tangentX=-Math.sin(best.a),tangentZ=Math.cos(best.a);
  const halfLength=4.0;
  const x1=k.x+best.lx-tangentX*halfLength,z1=k.z+best.lz-tangentZ*halfLength;
  const x2=k.x+best.lx+tangentX*halfLength,z2=k.z+best.lz+tangentZ*halfLength;
  const y1=terrainHeight(x1,z1),y2=terrainHeight(x2,z2);
  const ground=(y1+y2)*.5-center;
  const slope=Math.atan2(y2-y1,halfLength*2);
  const wallMat=shared.wallStone||(shared.wallStone=mat(0xc2c0b3));
  const wallAngle=-best.a-Math.PI/2;
  const seg=box(k.group,8.0,3.45,1.65,wallMat,best.lx,ground+1.725,best.lz);
  seg.rotation.set(0,wallAngle,slope);
  const cap=box(k.group,1.0,.55,1.82,shared.stone,best.lx,ground+3.72,best.lz);
  cap.rotation.y=wallAngle;
  k.wallParts.push({slot:best.slot,mesh:seg,cap});
}
function buildStructure(k,type,anchorX=k.x,anchorZ=k.z){
  const isOutpost=Math.hypot(anchorX-k.x,anchorZ-k.z)>1;
  const index=isOutpost?0:k.buildings.length,ring=Math.floor(index/8),angle=index*2.399963229728653,r=10+ring*7.2;
  const x=anchorX-k.x+(isOutpost?0:Math.cos(angle)*r),z=anchorZ-k.z+(isOutpost?0:Math.sin(angle)*r);
  const anchorHeight=terrainHeight(anchorX,anchorZ);
  const footprint=type==='hall'?3:type==='house'?2.2:2.7;
  const baseHeight=Math.max(
    terrainHeight(anchorX+x-footprint,anchorZ+z-footprint),
    terrainHeight(anchorX+x+footprint,anchorZ+z-footprint),
    terrainHeight(anchorX+x-footprint,anchorZ+z+footprint),
    terrainHeight(anchorX+x+footprint,anchorZ+z+footprint)
  );
  const g=new THREE.Group();g.position.set(x,baseHeight-anchorHeight+.18,z);k.group.add(g);
  // A solid plinth lifts buildings clear of uneven ground instead of letting walls sink into hills.
  if(type!=='farm')box(g,footprint*2+.8,.36,footprint*2+.8,shared.stone,0,.02,0);
  if(type==='hall'){
    box(g,5,3.2,5,shared.stone,0,1.6,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(4.2,2.5,4),shared.roof);roof.position.y=4.35;roof.rotation.y=Math.PI/4;g.add(roof);
    box(g,.9,1.8,.15,shared.wood,0,.9,2.58);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.2,5),shared.wood);pole.position.set(1.7,4.5,0);g.add(pole);
  }else if(type==='farm'){
    const soil=mat(0x80613c),crop=mat(0x9b9a4d);
    const patch=new THREE.PlaneGeometry(5,4,10,8);patch.rotateX(-Math.PI/2);
    const pp=patch.attributes.position;
    for(let v=0;v<pp.count;v++){
      const lx=pp.getX(v),lz=pp.getZ(v);
      pp.setY(v,terrainHeight(anchorX+x+lx,anchorZ+z+lz)-baseHeight+.22);
    }
    patch.computeVertexNormals();g.add(new THREE.Mesh(patch,soil));
    for(let i=0;i<4;i++){
      const rx=-1.8+i*1.2,rz=0;
      const rowY=terrainHeight(anchorX+x+rx,anchorZ+z+rz)-baseHeight+.42;
      const row=box(g,.22,.25,3.5,crop,rx,rowY,rz);
      row.rotation.z=-(terrainHeight(anchorX+x+rx+.5,anchorZ+z)-terrainHeight(anchorX+x+rx-.5,anchorZ+z))*.08;
    }
  }else if(type==='house'){
    box(g,3,2.2,3,mat(0xb69b70),0,1.1,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.7,4),shared.roof);roof.position.y=3;roof.rotation.y=Math.PI/4;g.add(roof);
  }else if(type==='barracks'){
    box(g,5.2,2.8,4.2,shared.wood,0,1.4,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(3.8,2.1,4),mat(0x873f35));roof.position.y=3.8;roof.rotation.y=Math.PI/4;g.add(roof);
    box(g,.16,2.1,.16,shared.wood,-1.7,3.7,0);box(g,1.1,.65,.08,mat(0xe0b34f),-1.7,4.45,0);
  }else if(type==='granary'){
    const silo=new THREE.Mesh(new THREE.CylinderGeometry(2,2.2,4.5,8),mat(0xc4a66b));silo.position.y=2.4;g.add(silo);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.5,8),shared.roof);cap.position.y=5.4;g.add(cap);
  }else if(type==='blacksmith'){
    box(g,4.4,2.8,4,shared.stone,0,1.4,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(3.5,1.8,4),shared.roof);roof.position.y=3.7;roof.rotation.y=Math.PI/4;g.add(roof);
    const chimney=box(g,.7,2,.7,shared.stone,1.4,4.1,-1.1);
  }else if(type==='market'){
    box(g,5,.35,4,shared.wood,0,1.4,0);
    for(const x of [-2,2])for(const z of [-1.5,1.5])box(g,.18,2.8,.18,shared.wood,x,2.8,z);
    const awning=box(g,5,.25,4,mat(0xb64e42),0,4.2,0);
  }else{
    box(g,3,3.5,3,shared.stone,0,1.75,0);
    const top=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.7,4),shared.roof);top.position.y=4.3;top.rotation.y=Math.PI/4;g.add(top);
  }
  k.buildings.push({type,mesh:g});
}
function nearest(k,type){
  let best=null,d0=Infinity;
  for(const n of nodes)if((n.type===type||(type==='food'&&n.type==='animals'))&&n.stock>5){
    const dx=n.x-k.x,dz=n.z-k.z,d=Math.hypot(dx,dz);
    // Ordinary workers never walk through the river; only bridge-capable
    // claimers/armies can change banks in the current simulation.
    if(riverSide(n.x,n.z)!==riverSide(k.x,k.z))continue;
    const angle=Math.atan2(dz,dx),sector=((Math.round(angle/(Math.PI*2)*72)%72)+72)%72;
    const localEdge=k.landRadius+(k.borderOffsets?.[sector]||0)-12;
    if(d*d<=Math.max(70,localEdge)**2&&d<d0){d0=d;best=n;}
  }
  return best;
}
function newWorker(k,i){
  const mesh=person(k.color,true);mesh.scale.setScalar(.72);
  mesh.position.set(k.x,terrainHeight(k.x,k.z),k.z);scene.add(mesh);
  workers.push({owner:k.id,mesh,node:null,state:i===4?'claim-idle':'idle',role:i===4?'claimer':'worker',kind:['wood','food','gold','stone'][i%4],timer:0,targetX:k.x,targetZ:k.z});
}
function chooseEnemy(k){
  return kingdoms.filter(o=>o.alive&&o.id!==k.id)
    .map(o=>({o,score:Math.hypot(o.x-k.x,o.z-k.z)+o.hp*.12+o.wallLevel*1.5}))
    .sort((a,b)=>a.score-b.score)[0]?.o;
}

const PATH_CELL=40, PATH_HALF=80;
function pathKey(ix,iz){return iz*PATH_HALF+ix;}
function worldCell(x,z){return {ix:Math.max(0,Math.min(PATH_HALF-1,Math.floor((x+WORLD/2)/PATH_CELL))),iz:Math.max(0,Math.min(PATH_HALF-1,Math.floor((z+WORLD/2)/PATH_CELL)))};}
function cellWorld(ix,iz){return {x:-WORLD/2+(ix+.5)*PATH_CELL,z:-WORLD/2+(iz+.5)*PATH_CELL};}
const riverXAt=z=>240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45;
const riverSide=(x,z)=>Math.sign(x-riverXAt(z))||1;
const BRIDGE_ZONES=[-750,750];
let bridgeControls=[];
function bridgeController(z){
  let best=null,d=Infinity;
  for(const k of kingdoms)if(k.alive){const q=Math.hypot(k.x-riverXAt(z),k.z-z);if(q<d){d=q;best=k;}}
  return best;
}
function bridgeAllows(owner,z,unitType='army'){
  const controller=bridgeController(z);
  if(!controller||controller.id===owner.id)return true;
  const underThreat=armies.some(a=>a.owner!==controller.id&&a.target===controller&&a.phase!=='retreat');
  // Bridge keepers close the crossing to rival armies when their realm is threatened.
  if(unitType==='army')return !underThreat&&controller.hp>45;
  // Civilian claimers may use an open bridge, but not a defended military checkpoint.
  return !underThreat&&controller.personality?.name!=='Guardian';
}
function updateBridgeControls(){
  for(const gate of bridgeControls){
    const controller=bridgeController(gate.z);
    gate.owner=controller?.id??-1;
    const closed=!!controller&&armies.some(a=>a.owner!==controller.id&&a.target===controller&&a.phase!=='retreat');
    gate.bar.rotation.z=closed?0:Math.PI/2;
    gate.bar.material.color.set(closed?0x9c3d32:0x8b6a3d);
  }
}
function makeClaimerBoat(w){
  if(w.boatMesh)return;
  const boat=new THREE.Group();
  const hull=new THREE.Mesh(new THREE.BoxGeometry(5,.65,9),shared.wood);boat.add(hull);
  const rim=new THREE.Mesh(new THREE.BoxGeometry(5.8,.45,10),shared.leather);rim.position.y=.35;boat.add(rim);
  boat.position.set(w.mesh.position.x,-17,w.mesh.position.z);
  scene.add(boat);w.boatMesh=boat;
}
function addClaimTrail(k,x,z,amount=1.2){
  k.borderOffsets??=new Float32Array(72);
  const angle=Math.atan2(z-k.z,x-k.x),center=((Math.round(angle/(Math.PI*2)*72)%72)+72)%72;
  const distance=Math.hypot(x-k.x,z-k.z);
  const edge=k.landRadius+(k.borderOffsets[center]||0);
  if(distance<edge-2)return;
  const strength=Math.min(amount,Math.max(.12,(distance-edge+8)*.035));
  for(let n=-7;n<=7;n++){
    const idx=(center+n+72)%72;
    const weight=Math.exp(-(n*n)/(2*3.4*3.4));
    k.borderOffsets[idx]=Math.min(110,(k.borderOffsets[idx]||0)+strength*weight);
  }
  k.borderDirty=true;
}
function blockedCell(ix,iz){
  const {x,z}=cellWorld(ix,iz),riverX=240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45;
  const bridge=Math.abs(z+750)<45||Math.abs(z-750)<45;
  return Math.abs(x-riverX)<27&&!bridge;
}
class MinHeap{
  constructor(){this.a=[];}
  push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}
  pop(){const a=this.a;if(!a.length)return null;const root=a[0],last=a.pop();if(a.length){let i=0;while(true){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=last.f)break;a[i]=a[c];i=c;}a[i]=last;}return root;}
}
function findPath(sx,sz,tx,tz){
  const start=worldCell(sx,sz),goal=worldCell(tx,tz);
  const sid=pathKey(start.ix,start.iz),gid=pathKey(goal.ix,goal.iz);
  const open=new MinHeap(),cost=new Map([[sid,0]]),came=new Map(),closed=new Set();
  const heuristic=(x,z)=>Math.hypot(goal.ix-x,goal.iz-z);
  open.push({ix:start.ix,iz:start.iz,id:sid,f:heuristic(start.ix,start.iz)});
  const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  let found=false,iterations=0;
  while(open.a.length&&iterations++<18000){
    const cur=open.pop();if(closed.has(cur.id))continue;
    if(cur.id===gid){found=true;break;}closed.add(cur.id);
    for(const [dx,dz] of dirs){
      const ix=cur.ix+dx,iz=cur.iz+dz;
      if(ix<0||iz<0||ix>=PATH_HALF||iz>=PATH_HALF||blockedCell(ix,iz))continue;
      if(dx&&dz&&(blockedCell(cur.ix+dx,cur.iz)||blockedCell(cur.ix,cur.iz+dz)))continue;
      const id=pathKey(ix,iz);if(closed.has(id))continue;
      const a=cellWorld(cur.ix,cur.iz),b=cellWorld(ix,iz);
      const slope=Math.abs(terrainHeight(a.x,a.z)-terrainHeight(b.x,b.z));
      const next=cost.get(cur.id)+(dx&&dz?1.414:1)+slope*.09;
      if(next<(cost.get(id)??Infinity)){
        cost.set(id,next);came.set(id,cur.id);
        open.push({ix,iz,id,f:next+heuristic(ix,iz)});
      }
    }
  }
  if(!found)return [];
  const route=[];let id=gid;
  while(id!==sid){const iz=Math.floor(id/PATH_HALF),ix=id-iz*PATH_HALF;route.push(cellWorld(ix,iz));id=came.get(id);if(id===undefined)return [];}
  route.reverse();route.push({x:tx,z:tz});return route;
}

function spawnArmy(k,targetKing){
  const g=new THREE.Group();
  const count=Math.min(12,k.soldiers);
  for(let i=0;i<count;i++){const u=person(k.color);u.scale.setScalar(.8);u.position.set((i%4)*1.1-.55,0,Math.floor(i/4)*1.1);g.add(u);}
  scene.add(g);g.position.set(k.x,terrainHeight(k.x,k.z),k.z);
  const path=findPath(k.x,k.z,targetKing.x,targetKing.z);
  armies.push({owner:k.id,target:targetKing,x:k.x,z:k.z,mesh:g,phase:'march',timer:0,pathRetry:2,count,path,pathIndex:0});
  k.soldiers=Math.max(1,k.soldiers-count);
}
function createWorld(n){
  bridgeControls=[];
  for(const o of kingdoms){if(o.group)scene.remove(o.group);if(o.claimMesh)scene.remove(o.claimMesh);if(o.claimRing)scene.remove(o.claimRing);}
  for(const o of [...workers,...armies])scene.remove(o.mesh);
  for(const o of nodes)scene.remove(o.mesh);
  kingdoms.length=0;workers.length=0;armies.length=0;nodes.length=0;tick=0;
  makeTerrain();
  for(let i=0;i<1200;i++){
    let x=(Math.random()-.5)*WORLD*.94,z=(Math.random()-.5)*WORLD*.94;
    const rx=240+Math.sin(z*.0025)*170+Math.sin(z*.006)*45;
    if(Math.abs(x-rx)<45)x+=Math.sign(x-rx||1)*65;
    addResource(['wood','food','gold','iron','bronze','animals','stone'][i%7],x,z);
  }
  const spots=[];
  const nearRiver=p=>{
    const riverX=240+Math.sin(p.z*.0025)*170+Math.sin(p.z*.006)*45;
    const bridgeZone=Math.abs(Math.abs(p.z)-750)<45;
    return Math.abs(p.x-riverX)<55&&!bridgeZone;
  };
  for(let i=0;i<n;i++){
    let p,tries=0;
    do{p={x:(Math.random()-.5)*WORLD*.82,z:(Math.random()-.5)*WORLD*.82};tries++;}
    while(tries<250&&(spots.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<260)||nearRiver(p)));
    spots.push(p);
    const k={id:i,name:names[i%names.length],color:colors[i%colors.length],x:p.x,z:p.z,
      alive:true,personality:PERSONALITIES[i%PERSONALITIES.length],strategyMemory:{wins:0,losses:0,defended:0,raids:0},learned:{aggression:.5,defense:.5,expansion:.5},wood:65,food:70,gold:45,iron:0,bronze:0,stone:0,soldiers:9,hp:100,wallLevel:0,wallSlots:new Set(),borderOffsets:new Float32Array(72),borderDirty:true,policy:{terrain:.45,pressure:.35,spacing:.2},brain:0,cool:0,
      farms:0,houses:0,towers:0,barracks:0,granaries:0,blacksmiths:0,markets:0};
    kingdoms.push(k);makeSettlementAnchor(k);
    for(let j=0;j<5;j++)newWorker(k,j);
  }
  updateBridgeControls();
  if(kingdoms.length){
    target.set(kingdoms.reduce((v,k)=>v+k.x,0)/kingdoms.length,0,kingdoms.reduce((v,k)=>v+k.z,0)/kingdoms.length);
    target.y=terrainHeight(target.x,target.z);
    cameraUpdate();
  }
  updateUI();event('A new map has been settled. Scouts are assessing nearby resources and terrain.');
}
function event(message){
  const d=document.createElement('div');d.textContent='› '+message;$('#eventLog').prepend(d);
  while($('#eventLog').children.length>15)$('#eventLog').lastChild.remove();
}

// Pre-trained 8 -> 100 -> 6 neural policy. Each kingdom receives its own copy
// of a shared policy trained on synthetic strategy situations, then learns online.
let pretrainedBrain=null;
function trainStarterBrain(){
  if(pretrainedBrain)return pretrainedBrain;
  const rand=()=>((Math.random()-.5)*.18);
  const w1=Array.from({length:100},()=>Array.from({length:8},rand)),b1=Array(100).fill(0);
  const w2=Array.from({length:6},()=>Array.from({length:100},rand)),b2=Array(6).fill(0);
  const samples=[];
  for(let i=0;i<420;i++){
    const food=Math.random(),wood=Math.random(),gold=Math.random(),army=Math.random();
    const threat=Math.random(),enemy=Math.random(),wins=Math.random(),land=Math.random();
    const x=[food,wood,gold,army,threat,enemy,wins,land];
    const y=[
      Math.max(.05,Math.min(.95,.12+(1-food)*.72+(wood-.5)*.12)),
      Math.max(.05,Math.min(.95,.12+(wood*.22+gold*.3)+(1-land)*.22)),
      Math.max(.05,Math.min(.95,.08+(1-army)*.42+gold*.18+(1-threat)*.12)),
      Math.max(.05,Math.min(.95,.08+threat*.72+enemy*.2)),
      Math.max(.05,Math.min(.95,.12+(1-land)*.58+wood*.12)),
      Math.max(.05,Math.min(.95,.08+enemy*.48+army*.2+wins*.18))
    ];
    samples.push({x,y});
  }
  for(let epoch=0;epoch<8;epoch++){
    for(let n=samples.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[samples[n],samples[j]]=[samples[j],samples[n]];}
    for(const sample of samples){
      const h=new Array(100);
      for(let j=0;j<100;j++){let v=b1[j];for(let x=0;x<8;x++)v+=w1[j][x]*sample.x[x];h[j]=Math.tanh(v);}
      for(let o=0;o<6;o++){
        let v=b2[o];for(let j=0;j<100;j++)v+=w2[o][j]*h[j];
        const out=1/(1+Math.exp(-Math.max(-8,Math.min(8,v))));
        const err=out-sample.y[o],rate=.045;
        for(let j=0;j<100;j++){
          const old=w2[o][j],back=err*old*(1-h[j]*h[j]);
          w2[o][j]-=rate*err*h[j];
          for(let x=0;x<8;x++)w1[j][x]-=rate*.12*back*sample.x[x];
          b1[j]-=rate*.12*back;
        }
        b2[o]-=rate*err;
      }
    }
  }
  pretrainedBrain={w1,b1,w2,b2};
  return pretrainedBrain;
}
function initBrain(k){
  if(k.nn)return k.nn;
  const base=trainStarterBrain(),personality=k.personality||PERSONALITIES[4];
  const nn={w1:base.w1.map(row=>row.slice()),b1:base.b1.slice(),
    w2:base.w2.map(row=>row.slice()),b2:base.b2.slice(),
    hidden:Array(100).fill(0),outputs:Array(6).fill(.5),lastAction:-1,updates:0,pretrained:true};
  nn.b2[0]+=(personality.economy-1)*.28;
  nn.b2[1]+=(personality.economy-1)*.22;
  nn.b2[2]+=(personality.army-1)*.3;
  nn.b2[3]+=(personality.wall-1)*.3;
  nn.b2[4]+=(personality.claim-1)*.3;
  nn.b2[5]+=(personality.army-1)*.22;
  k.nn=nn;return nn;
}
function think(k,enemy,threatened,winRate){
  const nn=initBrain(k),inputs=[
    Math.min(1,k.food/120),Math.min(1,k.wood/100),Math.min(1,k.gold/100),
    Math.min(1,k.soldiers/40),threatened?1:0,
    enemy?Math.max(0,1-Math.hypot(enemy.x-k.x,enemy.z-k.z)/2600):0,
    winRate,Math.min(1,(k.landRadius||0)/500)
  ];
  for(let h=0;h<100;h++){let v=nn.b1[h];for(let x=0;x<8;x++)v+=nn.w1[h][x]*inputs[x];nn.hidden[h]=Math.tanh(v);}
  for(let o=0;o<6;o++){let v=nn.b2[o];for(let h=0;h<100;h++)v+=nn.w2[o][h]*nn.hidden[h];nn.outputs[o]=1/(1+Math.exp(-Math.max(-8,Math.min(8,v))));}
  nn.inputs=inputs;return nn.outputs;
}
function rewardBrain(k,action,reward){
  const nn=k?.nn;if(!nn||action<0||action>=6)return;
  const rate=.006,err=Math.max(-1,Math.min(1,reward))*(1-nn.outputs[action]);
  for(let h=0;h<100;h++){
    const grad=err*nn.hidden[h],old=nn.w2[action][h];
    nn.w2[action][h]+=rate*grad;
    const back=err*old*(1-nn.hidden[h]*nn.hidden[h]);
    for(let x=0;x<8;x++)nn.w1[h][x]+=rate*.2*back*nn.inputs[x];
    nn.b1[h]+=rate*.2*back;
  }
  nn.b2[action]+=rate*err;nn.updates++;
}
function markBrainAction(k,action){if(k.nn)k.nn.lastAction=action;}

function ai(k){
  if(!k.alive||k.cool-->0)return;
  k.cool=2;
  k.policy??={terrain:.45,pressure:.35,spacing:.2};
  k.learned??={aggression:.5,defense:.5,expansion:.5,economy:.5};
  k.strategyMemory??={wins:0,losses:0,defended:0,raids:0};
  k.brain=(k.brain||0)+.04;
  const personality=k.personality||PERSONALITIES[4];
  const enemy=chooseEnemy(k),distance=enemy?Math.hypot(enemy.x-k.x,enemy.z-k.z):Infinity;
  const incoming=armies.some(a=>a.owner!==k.id&&a.target===k&&a.phase!=='retreat');
  const nearbyThreat=enemy&&distance<Math.max(360,k.landRadius*.8);
  const threatened=!!(incoming||nearbyThreat||k.hp<88);
  const armyBusy=armies.some(a=>a.owner===k.id);
  const farmCount=k.buildings.filter(b=>b.type==='farm').length;
  const houseCount=k.buildings.filter(b=>b.type==='house').length;
  const wallLimit=threatened?32:(k.landRadius>115?24:16);
  const hasHall=k.buildings.some(b=>b.type==='hall');

  // Strategy learning: successful raids reward measured aggression; failed raids
  // teach the kingdom to invest in troops and defence before trying again.
  const winRate=(k.strategyMemory.wins+1)/(k.strategyMemory.wins+k.strategyMemory.losses+2);
  const policy=think(k,enemy,threatened,winRate);
  if(k.strategyMemory.losses>k.strategyMemory.wins){
    k.learned.aggression=Math.max(.18,k.learned.aggression-.001);
    k.learned.defense=Math.min(1,k.learned.defense+.0015);
    k.learned.economy=Math.min(1,k.learned.economy+.0008);
  }else if(k.strategyMemory.wins>0){
    k.learned.aggression=Math.min(1,k.learned.aggression+.0005);
  }
  if(k.hp<k.lastHp-.1){
    k.policy.pressure=Math.min(.7,k.policy.pressure+.025);
    k.learned.defense=Math.min(1,k.learned.defense+.006);
  }else if(k.hp>=k.lastHp&&k.wallLevel>0){
    k.policy.terrain=Math.min(.7,k.policy.terrain+.002);
  }
  k.lastHp=k.hp;
  k.learningSamples=(k.learningSamples||0)+1;

  // Economy and land growth come before expensive fortifications.
  k.food=Math.max(0,k.food-.11-k.soldiers*.012);
  if(k.granaries)k.food=Math.min(180,k.food+k.granaries*.025);
  if(k.markets)k.gold=Math.min(160,k.gold+k.markets*.035);
  if(k.food<24){
    if(k.wood>=8&&farmCount<4&&policy[0]>.22){markBrainAction(k,0);k.wood-=8;buildStructure(k,'farm');k.farms++;event(k.name+' prioritizes food and builds a farm.');return;}
    k.brain+=.04;return;
  }
  if(!hasHall){
    if(k.wood>=14&&k.gold>=8){k.wood-=14;k.gold-=8;buildStructure(k,'hall');event(k.name+' begins construction of its first hall.');}
    return;
  }
  if(k.wood<12||k.gold<5){return;}

  // Each personality follows a different economic/military balance.
  if(farmCount<(personality.economy>1.3?3:2)&&k.wood>=9&&k.food<95&&policy[0]>.28){
    markBrainAction(k,0);k.wood-=9;buildStructure(k,'farm');k.farms++;event(k.name+' expands its farms.');return;
  }
  if(houseCount<(personality.economy>1.3?4:2)&&k.wood>=10&&k.gold>=4&&policy[1]>.25){
    markBrainAction(k,1);k.wood-=10;k.gold-=4;buildStructure(k,'house');k.houses++;return;
  }
  if(k.barracks<1&&k.wood>=18&&k.stone>=5&&k.food>=35&&policy[2]>.22){
    markBrainAction(k,2);k.wood-=18;k.stone-=5;buildStructure(k,'barracks');k.barracks++;event(k.name+' trains for war with a new barracks.');return;
  }
  if(k.granaries<1&&k.wood>=12&&k.stone>=4&&k.food<115){
    k.wood-=12;k.stone-=4;buildStructure(k,'granary');k.granaries++;return;
  }
  if(k.blacksmiths<1&&k.wood>=14&&k.iron>=8&&k.barracks){
    k.wood-=14;k.iron-=8;buildStructure(k,'blacksmith');k.blacksmiths++;return;
  }
  if(k.markets<1&&k.wood>=16&&k.gold>=12&&personality.economy>=1){
    k.wood-=16;k.gold-=6;buildStructure(k,'market');k.markets++;return;
  }

  // Fortifications are deliberately limited unless an enemy is nearby.
  const shouldFortify=threatened||k.hp<75||k.landRadius>78||personality.name==='Guardian';
  if(shouldFortify&&k.wallLevel<wallLimit&&k.wood>=8&&policy[3]>.12){
    markBrainAction(k,3);k.wood-=8;buildWall(k);return;
  }
  const towerLimit=threatened?4:(personality.name==='Guardian'?3:1);
  if(k.towers<towerLimit&&k.wood>=14&&k.gold>=8&&(threatened||k.barracks>0)){
    k.wood-=14;k.gold-=8;buildStructure(k,'tower');k.towers++;return;
  }

  // Build a military before launching an expedition; do not send tiny raiding parties.
  const desiredTroops=k.barracks?Math.round(20+personality.army*10):12;
  if(k.soldiers<desiredTroops&&k.gold>=9&&k.food>=12&&policy[2]>.18){
    markBrainAction(k,2);k.gold-=9;k.food-=8;k.soldiers+=2;return;
  }
  const aggression=personality.army*(.25+k.learned.aggression*.65)*(winRate>.6?1.12:.82);
  if(enemy&&!armyBusy&&k.barracks>0&&k.soldiers>=16&&k.food>=25&&distance<2500&&Math.random()<Math.min(.82,aggression*.22)*(0.45+policy[5])){
    markBrainAction(k,5);
    k.food-=12;
    spawnArmy(k,enemy);
    k.strategyMemory.raids++;
    k.lastRaidTick=tick;
    event(k.name+' ('+personality.name+') launches a prepared expedition against '+enemy.name+'.');
    return;
  }

  // When safe and economically stable, invest in expansion instead of endlessly
  // completing a wall ring. Opportunists change priorities based on what worked.
}
function moveWorkers(moveDt){
  for(const w of workers){
    const k=kingdoms[w.owner];if(!k?.alive)continue;
    if(w.role==='claimer'){
      if(w.state==='claim-idle'){
        const candidates=[];
        k.borderOffsets??=new Float32Array(72);
        for(let a=0;a<24;a++){
          const angle=(a/24)*Math.PI*2;
          const sector=Math.round(angle/(Math.PI*2)*72)%72;
          const localEdge=k.landRadius+(k.borderOffsets[sector]||0);
          let x=k.x+Math.cos(angle)*(localEdge+22),z=k.z+Math.sin(angle)*(localEdge+22);
          const conflict=kingdoms.some(o=>o.alive&&o.id!==k.id&&Math.hypot(o.x-x,o.z-z)<o.landRadius+18);
          if(!conflict){
            const nearbyGold=nodes.filter(n=>n.type==='gold').reduce((best,n)=>{
              const d=Math.hypot(n.x-x,n.z-z);
              return d<230?Math.max(best,(230-d)/230*9):best;
            },0);
            const nearbyIron=nodes.filter(n=>n.type==='iron').reduce((best,n)=>{
              const d=Math.hypot(n.x-x,n.z-z);
              return d<180?Math.max(best,(180-d)/180*4):best;
            },0);
            const score=nearbyGold+nearbyIron+Math.random()*2;
            candidates.push({x,z,angle,sector,score});
          }
        }
        candidates.sort((a,b)=>b.score-a.score);
        const p=candidates[0];
        if(p){
          w.targetX=p.x;w.targetZ=p.z;w.route=[{x:p.x,z:p.z}];w.routeIndex=0;w.usingBoat=false;
          const travelAngle=Math.atan2(p.z-k.z,p.x-k.x);
          removeWallToward(k,travelAngle);
          const fromSide=riverSide(w.mesh.position.x,w.mesh.position.z),toSide=riverSide(p.x,p.z);
          if(fromSide!==toSide){
            if(k.boats>0){
              w.usingBoat=true;k.boats--;makeClaimerBoat(w);
              event(k.name+' sends its land claimer across the river by boat.');
            }else if(k.wood>=18&&k.gold>=4){
              k.wood-=18;k.gold-=4;k.boats=(k.boats||0)+1;
              w.usingBoat=true;k.boats--;makeClaimerBoat(w);
              event(k.name+' builds a small boat so its land claimer can cross the river.');
            }else{
              const bridges=[-750,750].map(z=>({z,x:riverXAt(z)}))
                .sort((a,b)=>Math.hypot(a.x-w.mesh.position.x,a.z-w.mesh.position.z)+Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-w.mesh.position.x,b.z-w.mesh.position.z)-Math.hypot(b.x-p.x,b.z-p.z));
              const usable=bridges.filter(b=>bridgeAllows(k,b.z,'claimer'));
              const bridge=usable[0],side=fromSide;
              if(bridge){
                w.route=[{x:bridge.x+side*38,z:bridge.z},{x:bridge.x-side*38,z:bridge.z},{x:p.x,z:p.z}];
                w.bridgeZ=bridge.z;
                event(k.name+' land claimer is routing to a guarded bridge to cross the river.');
              }else{
                w.targetX=k.x;w.targetZ=k.z;w.route=[{x:k.x,z:k.z}];w.state='claim-idle';
                event(k.name+' cannot pass the guarded bridges and needs a boat.');
              }
            }
          }
          w.state='claim-move';
        }
      }
      if(w.state==='claim-move'||w.state==='claiming'){
        if(w.state==='claim-move'){
          const point=w.route?.[w.routeIndex]||{x:w.targetX,z:w.targetZ};
          const dx=point.x-w.mesh.position.x,dz=point.z-w.mesh.position.z,d=Math.hypot(dx,dz);
          if(d>3){
            const step=Math.min((w.usingBoat?9:10)*moveDt,d),nx=w.mesh.position.x+dx/d*step,nz=w.mesh.position.z+dz/d*step;
            w.mesh.position.set(nx,(w.usingBoat&&Math.abs(nx-riverXAt(nz))<34?-17:terrainHeight(nx,nz)+.1),nz);
            w.mesh.rotation.y=Math.atan2(dx,dz);
            if(w.boatMesh)w.boatMesh.position.set(nx,-18,nz);
            addClaimTrail(k,nx,nz,w.usingBoat?1.05:1.35);
          }else if(w.route&&w.routeIndex<w.route.length-1){
            if(w.bridgeZ!==undefined&&w.routeIndex===0&&!bridgeAllows(k,w.bridgeZ,'claimer')){
              w.state='claim-idle';w.route=[];w.bridgeZ=undefined;
              event(k.name+' is denied passage at a guarded bridge.');
              continue;
            }
            w.routeIndex++;
          }else{
            w.state='claiming';w.timer=0;
            event(k.name+' land claimer has reached new ground.');
          }
        }else if((w.timer+=moveDt)>=1.8){
          addClaimTrail(k,w.mesh.position.x,w.mesh.position.z,5);
          k.learned.expansion=Math.min(1,(k.learned.expansion||.5)+.003);
          k.borderDirty=true;updateClaim(k,true);
          event(k.name+' expands its frontier along the land claimer route.');
          // Establish a real foothold on newly claimed ground instead of leaving it empty.
          k.outposts??=0;
          if(k.outposts<6&&k.wood>=12&&k.gold>=3){
            k.wood-=10;k.gold-=3;
            buildStructure(k,'house',w.mesh.position.x,w.mesh.position.z);
            k.outposts++;
            event(k.name+' establishes an outpost in its newly claimed territory.');
          }
          if(k.outposts%2===0&&k.outposts>0&&k.wood>=9){
            k.wood-=9;buildStructure(k,'farm',w.mesh.position.x+9,w.mesh.position.z+7);
          }
          if(w.boatMesh){scene.remove(w.boatMesh);w.boatMesh=null;}
          w.usingBoat=false;w.state='claim-idle';
        }
      }
      continue;
    }
    if(w.state==='idle'){w.kind=k.food<18?'food':k.wood<22?'wood':k.gold<16?'gold':k.iron<10?'iron':k.bronze<10?'bronze':k.stone<12?'stone':w.kind;const n=nearest(k,w.kind);if(n){w.node=n;w.state='out';}}
    if(!w.node)continue;
    const home=w.state==='home',tx=home?k.x:w.node.x,tz=home?k.z:w.node.z;
    const dx=tx-w.mesh.position.x,dz=tz-w.mesh.position.z,d=Math.hypot(dx,dz);
    if(d>2){const step=Math.min(8*moveDt,d),nx=w.mesh.position.x+dx/d*step,nz=w.mesh.position.z+dz/d*step;w.mesh.position.x=nx;w.mesh.position.z=nz;w.mesh.position.y=terrainHeight(nx,nz);w.mesh.rotation.y=Math.atan2(dx,dz);}
    else if(w.state==='out'){w.state='gather';w.timer=0;}
    else if(w.state==='gather'){
      if((w.timer+=moveDt)>.8){const amount=Math.min(7,w.node.stock);w.node.stock-=amount;const key=w.kind==='animals'?'food':w.kind;k[key]=(k[key]||0)+amount;w.state='home';}
    }else{w.state='idle';w.node=null;}
  }
}
function moveArmies(moveDt){
  for(const a of [...armies]){
    const t=a.target,owner=kingdoms[a.owner];
    if(!t.alive||!owner?.alive){scene.remove(a.mesh);armies.splice(armies.indexOf(a),1);continue;}
    const dx=t.x-a.x,dz=t.z-a.z,d=Math.hypot(dx,dz);
    if(a.phase==='march'&&d>10){
      // Armies contest the frontier as they enter a rival's claimed land.
      const territoryDistance=Math.hypot(a.x-t.x,a.z-t.z);
      if(territoryDistance<t.landRadius*.82){
        const angle=Math.atan2(a.z-t.z,a.x-t.x),sector=((Math.round(angle/(Math.PI*2)*72)%72)+72)%72;
        const defenderPower=t.soldiers+t.wallLevel*1.4+t.towers*3;
        const attackerPower=a.count+(owner.blacksmiths?3:0);
        if(attackerPower>defenderPower*.42){
          t.borderOffsets[sector]=Math.max(-48,(t.borderOffsets[sector]||0)-Math.min(2.8,(attackerPower-defenderPower*.25)*.035));
          t.borderDirty=true;updateClaim(t);
          owner.strategyMemory.raids++;owner.learned.aggression=Math.min(1,owner.learned.aggression+.0005);
        }
      }
      if(!a.path.length&&a.pathRetry<=0){a.path=findPath(a.x,a.z,t.x,t.z);a.pathIndex=0;a.pathRetry=2;}else if(!a.path.length){a.pathRetry-=moveDt;}
      const waypoint=a.path[Math.min(a.pathIndex,a.path.length-1)]||{x:t.x,z:t.z};
      const currentSide=riverSide(a.x,a.z),nextSide=riverSide(waypoint.x,waypoint.z);
      if(currentSide!==nextSide){
        const crossing=BRIDGE_ZONES.slice().sort((u,v)=>Math.abs(u-a.z)-Math.abs(v-a.z))[0];
        if(!bridgeAllows(owner,crossing,'army')){
          a.path=[];a.pathRetry=4;
          a.x+=0;a.z+=0;
          continue;
        }
      }
      const wx=waypoint.x-a.x,wz=waypoint.z-a.z,wd=Math.hypot(wx,wz);
      if(wd<1.8&&a.pathIndex<a.path.length-1)a.pathIndex++;
      else if(wd>0){const move=Math.min(11*moveDt,wd);a.x+=wx/wd*move;a.z+=wz/wd*move;a.mesh.rotation.y=Math.atan2(wx,wz);}
      a.mesh.position.set(a.x,terrainHeight(a.x,a.z),a.z);
    }else{
      a.phase='siege';
      a.timer+=moveDt;if(a.timer>=5){a.timer=0;
        const garrison=Math.max(1,t.soldiers);
        const defenseBonus=(t.wallLevel*.32+t.towers*1.2+(t.personality?.defense||1)*2);
        const attackPower=a.count*(owner.blacksmiths?.72:.55);
        const defensePower=garrison*.025+defenseBonus;
        if(attackPower<=defensePower){
          a.count-=Math.max(1,Math.ceil((defensePower-attackPower)*.22));
          t.strategyMemory.defended++;t.learned.defense=Math.min(1,t.learned.defense+.004);rewardBrain(t,3,.8);rewardBrain(owner,5,-.65);
          owner.strategyMemory.losses++;owner.learned.aggression=Math.max(.12,owner.learned.aggression-.006);
          if(a.count<=0){scene.remove(a.mesh);armies.splice(armies.indexOf(a),1);event(t.name+' repels an invading force.');continue;}
        }else{
          t.hp-=Math.max(.5,attackPower-defensePower);
          t.strategyMemory.losses++;owner.strategyMemory.wins++;owner.learned.aggression=Math.min(1,owner.learned.aggression+.002);rewardBrain(owner,5,.8);rewardBrain(t,3,-.35);
        }
        if(t.hp<=0){
          t.alive=false;owner.gold+=30;owner.soldiers+=Math.ceil(a.count/2);owner.strategyMemory.wins++;owner.learned.expansion=Math.min(1,owner.learned.expansion+.08);
          owner.landRadius=Math.min(700,owner.landRadius+t.landRadius*.55);updateClaim(owner,true);t.claimMesh.material.color.set(owner.color);t.claimRing.material.color.set(owner.color);t.claimMesh.material.opacity=.16;
          event(t.name+' has been conquered by '+owner.name+'.');
          scene.remove(t.group);scene.remove(a.mesh);armies.splice(armies.indexOf(a),1);
        }
      }
    }
  }
}
function updateTerritoryWar(){
  const count=72;
  for(const k of kingdoms)if(k.alive&&k.borderOffsets){
    for(let i=0;i<count;i++)k.borderOffsets[i]*=.9997;
  }
  for(let i=0;i<kingdoms.length;i++)for(let j=i+1;j<kingdoms.length;j++){
    const a=kingdoms[i],b=kingdoms[j];if(!a.alive||!b.alive)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    const reach=a.landRadius+b.landRadius;
    if(d>=reach||d<1)continue;
    const angleA=Math.atan2(dz,dx),angleB=Math.atan2(-dz,-dx);
    const ia=((Math.round(angleA/(Math.PI*2)*count)%count)+count)%count;
    const ib=((Math.round(angleB/(Math.PI*2)*count)%count)+count)%count;
    a.frontierCooldowns??={};b.frontierCooldowns??={};
    const pairKey=String(b.id),reverseKey=String(a.id);
    const last=Math.max(a.frontierCooldowns[pairKey]||0,b.frontierCooldowns[reverseKey]||0);
    if(tick-last<35)continue;
    a.frontierCooldowns[pairKey]=b.frontierCooldowns[reverseKey]=tick;

    // Both kingdoms now fight over every overlapping frontier. Troops, forts,
    // towers and learned defensive skill decide the battle rather than color alone.
    const powerA=a.soldiers+a.wallLevel*.7+a.towers*2+(a.learned?.defense||.5)*3;
    const powerB=b.soldiers+b.wallLevel*.7+b.towers*2+(b.learned?.defense||.5)*3;
    const scoreA=powerA*(.88+Math.random()*.24);
    const scoreB=powerB*(.88+Math.random()*.24);
    const winner=scoreA>=scoreB?a:b,loser=winner===a?b:a;
    const winnerSector=winner===a?ia:ib,loserSector=winner===a?ib:ia;
    const margin=Math.abs(scoreA-scoreB)/Math.max(1,Math.max(scoreA,scoreB));
    const casualties=Math.max(1,Math.min(3,Math.round(1+margin*2)));
    loser.soldiers=Math.max(0,loser.soldiers-casualties);
    winner.soldiers=Math.max(0,winner.soldiers-(margin>.55?0:1));
    winner.borderOffsets[winnerSector]=Math.min(65,(winner.borderOffsets[winnerSector]||0)+4+margin*3);
    loser.borderOffsets[loserSector]=Math.max(-65,(loser.borderOffsets[loserSector]||0)-4-margin*3);
    for(let n=-3;n<=3;n++){
      const wi=(winnerSector+n+count)%count,li=(loserSector+n+count)%count;
      winner.borderOffsets[wi]=Math.min(65,winner.borderOffsets[wi]+1.1);
      loser.borderOffsets[li]=Math.max(-65,loser.borderOffsets[li]-1.1);
    }
    winner.borderDirty=loser.borderDirty=true;
    winner.strategyMemory??={wins:0,losses:0,defended:0,raids:0};
    loser.strategyMemory??={wins:0,losses:0,defended:0,raids:0};
    winner.strategyMemory.wins++;loser.strategyMemory.losses++;rewardBrain(winner,4,.9);rewardBrain(loser,4,-.55);
    winner.learned.expansion=Math.min(1,(winner.learned.expansion||.5)+.012);
    loser.learned.defense=Math.min(1,(loser.learned.defense||.5)+.012);
    loser.learned.aggression=Math.max(.15,(loser.learned.aggression||.5)-.006);
    updateClaim(winner,true);updateClaim(loser,true);
    event(winner.name+' wins a frontier battle against '+loser.name+' and takes part of its land.');
  }
  for(const k of kingdoms)if(k.alive&&k.borderDirty)updateClaim(k);
}
function step(){
  tick++;
  if(tick%2===0)updateTerritoryWar();
  if(tick%4===0)updateBridgeControls();
  for(const k of kingdoms)ai(k);
  // Unit movement is updated every rendered frame for smooth motion.
  for(const n of nodes)n.stock=Math.min(100,n.stock+.012);
  if(tick%8===0)updateUI();
}
function updateUI(){
  $('#dayLabel').textContent='Day '+(1+Math.floor(tick/100));
  $('#aliveCount').textContent=kingdoms.filter(k=>k.alive).length;
  $('#workerCount').textContent=workers.length;
  $('#armyCount').textContent=armies.length;
  $('#troopCount').textContent=kingdoms.reduce((s,k)=>s+(k.alive?k.soldiers:0),0)+armies.reduce((s,a)=>s+a.count,0);
  $('#kingdomList').innerHTML=kingdoms.map(k=>'<div class="kingdom-row"><span class="swatch" style="background:'+k.color+'"></span><span style="flex:1">'+k.name+'</span><b>'+(k.alive?Math.round(k.hp)+'%':'Fallen')+'</b><small>W '+Math.floor(k.wood)+' F '+Math.floor(k.food)+' G '+Math.floor(k.gold)+'</small></div>').join('');
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
function cameraUpdate(){
  const cp=Math.cos(camPitch),sp=Math.sin(camPitch);
  camera.position.set(target.x+Math.sin(camYaw)*cp*camDist,target.y+sp*camDist,target.z+Math.cos(camYaw)*cp*camDist);
  camera.lookAt(target);
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const activePointers=new Map();
let touchGesture=null;
function pointerDistance(){
  const p=[...activePointers.values()];
  return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
}
function pointerMidpoint(){
  const p=[...activePointers.values()];
  return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};
}
canvas.addEventListener('pointerdown',e=>{
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  canvas.setPointerCapture(e.pointerId);
  if(activePointers.size===1){
    drag={x:e.clientX,y:e.clientY,yaw:camYaw,pitch:camPitch,tx:target.x,tz:target.z,button:e.button};
  }else if(activePointers.size===2){
    const mid=pointerMidpoint();
    touchGesture={distance:pointerDistance(),midX:mid.x,midY:mid.y,camDist,targetX:target.x,targetZ:target.z,yaw:camYaw};
    drag=null;
  }
});
canvas.addEventListener('pointermove',e=>{
  if(!activePointers.has(e.pointerId))return;
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(activePointers.size>=2&&touchGesture){
    const mid=pointerMidpoint(),dist=pointerDistance();
    camDist=Math.max(80,Math.min(6500,touchGesture.camDist-(dist-touchGesture.distance)*.45));
    const scale=camDist*.003;
    target.x=touchGesture.targetX-(mid.x-touchGesture.midX)*Math.cos(camYaw)*scale+(mid.y-touchGesture.midY)*Math.sin(camYaw)*scale;
    target.z=touchGesture.targetZ+(mid.x-touchGesture.midX)*Math.sin(camYaw)*scale+(mid.y-touchGesture.midY)*Math.cos(camYaw)*scale;
    cameraUpdate();
  }else if(drag){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.button===2||drag.button===1){
      const s=camDist*.003;
      target.x=drag.tx-dx*Math.cos(camYaw)*s+dy*Math.sin(camYaw)*s;
      target.z=drag.tz+dx*Math.sin(camYaw)*s+dy*Math.cos(camYaw)*s;
    }else{
      camYaw=drag.yaw-dx*.006;
      camPitch=Math.max(.18,Math.min(1.48,drag.pitch+dy*.005));
    }
    cameraUpdate();
  }
});
function releasePointer(e){
  activePointers.delete(e.pointerId);
  if(activePointers.size===0){drag=null;touchGesture=null;}
  else if(activePointers.size===1){
    const p=[...activePointers.values()][0];
    drag={x:p.x,y:p.y,yaw:camYaw,pitch:camPitch,tx:target.x,tz:target.z,button:0};
    touchGesture=null;
  }
}
canvas.addEventListener('pointerup',releasePointer);
canvas.addEventListener('pointercancel',releasePointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();camDist=Math.max(80,Math.min(6500,camDist+e.deltaY*.8));cameraUpdate();},{passive:false});
window.addEventListener('keydown',e=>{
  const f=e.key.toLowerCase(),s=camDist*.035;
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(f)){
    const forward=f==='w'||f==='arrowup'?1:f==='s'||f==='arrowdown'?-1:0;
    const side=f==='d'||f==='arrowright'?1:f==='a'||f==='arrowleft'?-1:0;
    target.x+=(-Math.sin(camYaw)*forward+Math.cos(camYaw)*side)*s;
    target.z+=(-Math.cos(camYaw)*forward-Math.sin(camYaw)*side)*s;cameraUpdate();
  }
});
$('#pauseBtn').onclick=()=>{
  paused=!paused;$('#pauseBtn').textContent=paused?'Resume':'Pause';
  $('#statusLabel').textContent=paused?'Paused':'Simulation running';
};
$('#newWorldBtn').onclick=()=>createWorld(+$ ('#kingdomCount').value);
$('#kingdomCount').onchange=e=>createWorld(+e.target.value);
$('#speed').onchange=e=>{speed=+e.target.value;$('#statusLabel').textContent='Simulation running · '+speed+'×';};
window.addEventListener('resize',resize);
resize();createWorld(16);cameraUpdate();
window.__KINGDOMS_STARTED=true;
$('#statusLabel').textContent='3D ready · Simulation running';
window.dispatchEvent(new Event('kingdoms-ready'));
let frame=0;
function animate(t){
  requestAnimationFrame(animate);
  const dt=Math.min(.033,(t-(last||t))/1000);last=t;
  if(!paused){acc+=dt*speed;while(acc>=.5){step();acc-=.5;}moveWorkers(dt*speed);moveArmies(dt*speed);}
  if(t-frame>33){renderer.render(scene,camera);frame=t;}
}
requestAnimationFrame(animate);
