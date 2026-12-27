import * as THREE from 'three';

const $ = s => document.querySelector(s);
const canvas = $('#world');
const renderer = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
renderer.shadowMap.enabled = false;
renderer.setClearColor(0x9bb4a0);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4a0);
scene.fog = new THREE.Fog(0x9bb4a0, 190, 390);
const camera = new THREE.PerspectiveCamera(48, 1, .1, 600);
scene.add(new THREE.HemisphereLight(0xe7f1df, 0x40513b, 2));
const sun = new THREE.DirectionalLight(0xffedce, 2);
sun.position.set(-40, 80, 35);
scene.add(sun);

const mat = color => new THREE.MeshStandardMaterial({color, roughness:.92});
const shared = {
  grass:mat(0x52794c), darkGrass:mat(0x3e6740), stone:mat(0xaaa58f),
  wood:mat(0x725239), roof:mat(0x655044), skin:mat(0xd5ad86),
  leather:mat(0x59432e), gold:mat(0xc4a64b), forest:mat(0x356b3d)
};
const WORLD = 320;
const terrainHeight = (x,z) =>
  Math.sin(x*.026)*8 + Math.cos(z*.023)*6 +
  Math.sin((x+z)*.018)*8 +
  Math.cos(Math.hypot(x-48,z+28)*.025)*13 +
  Math.sin(Math.hypot(x+82,z-62)*.032)*8;

function makeTerrain() {
  const divisions=150,geo=new THREE.PlaneGeometry(WORLD,WORLD,divisions,divisions);
  geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,colors=[];
  const low=new THREE.Color(0x456d3c),high=new THREE.Color(0x82905a),ridge=new THREE.Color(0xaaa58a);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h-.35);
    const c=h>11?high.clone().lerp(ridge,Math.min(.7,(h-11)/12)):low.clone().lerp(high,Math.max(0,h+2)/15);
    colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));

  // Large raised hill domes sit above the height-mapped ground so they remain visible at every zoom.
  const hillMat=new THREE.MeshStandardMaterial({color:0x668b4b,roughness:1});
  const hillTops=new THREE.MeshStandardMaterial({color:0x82985b,roughness:1});
  const hillSpots=[[-105,-95,24,15],[-65,5,27,17],[5,-112,30,18],[88,-82,25,15],[112,20,28,17],[-100,105,30,18],[-15,95,25,15],[72,112,31,19],[5,12,22,13]];
  for(const [x,z,radius,height] of hillSpots){
    const hill=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),hillMat);
    hill.scale.set(radius,height,radius);hill.position.set(x,terrainHeight(x,z)-height*.55,z);
    scene.add(hill);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),hillTops);
    crown.scale.set(radius*.73,height*.34,radius*.73);crown.position.set(x,terrainHeight(x,z)+height*.55,z);scene.add(crown);
  }

  // A thick raised blue river tube guarantees a clearly visible river above the terrain.
  const riverPoints=[];
  for(let i=0;i<=80;i++){
    const z=-WORLD/2+i*WORLD/80,x=24+Math.sin(z*.025)*17;
    riverPoints.push(new THREE.Vector3(x,terrainHeight(x,z)+1.8,z));
  }
  const riverCurve=new THREE.CatmullRomCurve3(riverPoints);
  const riverMat=new THREE.MeshStandardMaterial({color:0x168fd0,roughness:.22,metalness:.12});
  const river=new THREE.Mesh(new THREE.TubeGeometry(riverCurve,240,5.2,10,false),riverMat);
  scene.add(river);
  const bankMat=mat(0xc1a36a);
  for(const side of [-1,1]){
    const bankPoints=[];
    for(let i=0;i<=80;i++){
      const z=-WORLD/2+i*WORLD/80,x=24+Math.sin(z*.025)*17+side*6.2;
      bankPoints.push(new THREE.Vector3(x,terrainHeight(x,z)+.8,z));
    }
    const bank=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bankPoints),200,.85,5,false),bankMat);
    scene.add(bank);
  }
  for(const z of [-75,75]){
    const x=24+Math.sin(z*.025)*17,y=terrainHeight(x,z)+2.8,bridge=new THREE.Group();bridge.position.set(x,y,z);
    for(let i=0;i<7;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(2.2,.32,5.2),shared.wood);plank.position.x=(i-3)*2.05;bridge.add(plank);}
    const railMat=mat(0x59432e);
    for(const side of [-1,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(14,.25,.22),railMat);rail.position.set(0,1.05,side*2.35);bridge.add(rail);}
    scene.add(bridge);
  }
  for(let i=0;i<95;i++){
    const x=Math.random()*280-140,z=Math.random()*280-140;if(Math.abs(x-(24+Math.sin(z*.025)*17))<11)continue;
    const tree=new THREE.Group();tree.position.set(x,terrainHeight(x,z),z);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,1.5,5),shared.wood);trunk.position.y=.7;tree.add(trunk);
    const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25,3.3,6),shared.forest);crown.position.y=2.7;tree.add(crown);scene.add(tree);
  }
}
makeTerrain();

const colors=['#e45e57','#61a8e2','#e0b34f','#78c779','#b28ce0','#df83aa','#5ec5ba','#d28a55','#8fa8e3','#b6c65c','#dc8068','#72b8b1','#c29a60','#91c987','#ce86c9','#a3b6d3'];
const names=['Ashen','Bluehaven','Goldcrest','Greenwatch','Moonfall','Roseguard','Tideholm','Ironvale','Stormkeep','Mosswood','Emberfall','Mistmoor','Highridge','Oakheart','Duskfort','Frostwall'];
const kingdoms=[],workers=[],armies=[],nodes=[];
let paused=false,tick=0,speed=1,last=0,acc=0,camYaw=.7,camPitch=.8,camDist=190,target=new THREE.Vector3(),drag=null;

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
  if(type==='wood'){
    for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.7,6),shared.forest);t.position.set((i-1)*.8,1.3,0);g.add(t);}
  }else{
    const m=new THREE.Mesh(new THREE.DodecahedronGeometry(1.4),type==='gold'?shared.gold:mat(0x7fae4e));m.position.y=.8;g.add(m);
  }
  scene.add(g);nodes.push({type,x,z,stock:100,mesh:g});
}
function makeSettlementAnchor(k){
  // Invisible home anchor; the kingdom starts with no visible buildings.
  const g=new THREE.Group();g.position.set(k.x,terrainHeight(k.x,k.z),k.z);scene.add(g);k.group=g;
  k.wallParts=[];k.buildings=[];k.wallLevel=0;k.towerLevel=0;
}
function buildWall(k){
  if(k.wallLevel>=24)return;
  const i=k.wallLevel++,a=i/24*Math.PI*2;
  const seg=box(k.group,2.25,1.7,.9,shared.stone,Math.cos(a)*9,.85,Math.sin(a)*9);
  seg.rotation.y=-a;k.wallParts.push(seg);
}
function buildStructure(k,type){
  const index=k.buildings.length,angle=index*2.4,r=12+(index%3)*2;
  const x=Math.cos(angle)*r,z=Math.sin(angle)*r,y=terrainHeight(k.x+x,k.z+z)-terrainHeight(k.x,k.z);
  const g=new THREE.Group();g.position.set(x,y,z);k.group.add(g);
  if(type==='hall'){
    box(g,5,3.2,5,shared.stone,0,1.6,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(4.2,2.5,4),shared.roof);roof.position.y=4.35;roof.rotation.y=Math.PI/4;g.add(roof);
    box(g,.9,1.8,.15,shared.wood,0,.9,2.58);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.2,5),shared.wood);pole.position.set(1.7,4.5,0);g.add(pole);
  }else if(type==='farm'){
    box(g,5,.18,4,mat(0x80613c),0,.2,0);
    for(let i=0;i<4;i++){const row=box(g, .22,.25,3.5,mat(0x9b9a4d),-1.8+i*1.2,.38,0);}
  }else if(type==='house'){
    box(g,3,2.2,3,mat(0xb69b70),0,1.1,0);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.7,4),shared.roof);roof.position.y=3;roof.rotation.y=Math.PI/4;g.add(roof);
  }else{
    box(g,3,3.5,3,shared.stone,0,1.75,0);
    const top=new THREE.Mesh(new THREE.ConeGeometry(2.5,1.7,4),shared.roof);top.position.y=4.3;top.rotation.y=Math.PI/4;g.add(top);
  }
  k.buildings.push({type,mesh:g});
}
function nearest(k,type){
  let best=null,d0=Infinity;
  for(const n of nodes)if(n.type===type&&n.stock>5){
    const d=(n.x-k.x)**2+(n.z-k.z)**2;
    if(d<d0){d0=d;best=n;}
  }
  return best;
}
function newWorker(k,i){
  const mesh=person(k.color,true);mesh.scale.setScalar(.72);
  mesh.position.set(k.x,terrainHeight(k.x,k.z),k.z);scene.add(mesh);
  workers.push({owner:k.id,mesh,node:null,state:'idle',kind:['wood','food','gold'][i%3],timer:0});
}
function chooseEnemy(k){
  return kingdoms.filter(o=>o.alive&&o.id!==k.id)
    .map(o=>({o,score:Math.hypot(o.x-k.x,o.z-k.z)+o.hp*.12+o.wallLevel*1.5}))
    .sort((a,b)=>a.score-b.score)[0]?.o;
}

const PATH_CELL=4, PATH_HALF=40;
function pathKey(ix,iz){return iz*PATH_HALF+ix;}
function worldCell(x,z){return {ix:Math.max(0,Math.min(PATH_HALF-1,Math.floor((x+WORLD/2)/PATH_CELL))),iz:Math.max(0,Math.min(PATH_HALF-1,Math.floor((z+WORLD/2)/PATH_CELL)))};}
function cellWorld(ix,iz){return {x:-WORLD/2+(ix+.5)*PATH_CELL,z:-WORLD/2+(iz+.5)*PATH_CELL};}
function blockedCell(ix,iz){
  const {x,z}=cellWorld(ix,iz),riverX=24+Math.sin(z*.025)*17;
  const bridge=Math.abs(z+75)<4.5||Math.abs(z-75)<4.5;
  return Math.abs(x-riverX)<5.5&&!bridge;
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
  while(open.a.length&&iterations++<7000){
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
  armies.push({owner:k.id,target:targetKing,x:k.x,z:k.z,mesh:g,phase:'march',timer:0,count,path,pathIndex:0});
  k.soldiers=Math.max(1,k.soldiers-count);
}
function createWorld(n){
  for(const o of kingdoms)if(o.group)scene.remove(o.group);
  for(const o of [...workers,...armies])scene.remove(o.mesh);
  for(const o of nodes)scene.remove(o.mesh);
  kingdoms.length=0;workers.length=0;armies.length=0;nodes.length=0;tick=0;
  for(let i=0;i<95;i++){
    let x=Math.random()*280-140,z=Math.random()*280-140;
    if(Math.abs(x-(24+Math.sin(z*.025)*17))<7)x+=15;
    addResource(['wood','food','gold'][i%3],x,z);
  }
  const spots=[];
  const nearRiver=p=>{
    const riverX=24+Math.sin(p.z*.025)*17;
    const bridgeZone=Math.abs(Math.abs(p.z)-75)<5;
    return Math.abs(p.x-riverX)<10&&!bridgeZone;
  };
  for(let i=0;i<n;i++){
    let p,tries=0;
    do{p={x:Math.random()*220-110,z:Math.random()*220-110};tries++;}
    while(tries<250&&(spots.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<25)||nearRiver(p)));
    spots.push(p);
    const k={id:i,name:names[i%names.length],color:colors[i%colors.length],x:p.x,z:p.z,
      wood:35,food:45,gold:30,soldiers:6,hp:100,wallLevel:0,brain:0,cool:0,alive:true,
      farms:0,houses:0,towers:0};
    kingdoms.push(k);makeSettlementAnchor(k);
    for(let j=0;j<4;j++)newWorker(k,j);
  }
  updateUI();event('A new map has been settled. Scouts are assessing nearby resources and terrain.');
}
function event(message){
  const d=document.createElement('div');d.textContent='› '+message;$('#eventLog').prepend(d);
  while($('#eventLog').children.length>15)$('#eventLog').lastChild.remove();
}

// Utility-scored decisions replace random choices: urgent shortages take priority,
// then the AI invests in defence, population and a force sized for its target.
function ai(k){
  if(!k.alive||k.cool-->0)return;k.cool=2;
  k.food=Math.max(0,k.food-.11-k.soldiers*.012);
  if(k.food<10){const farm=k.buildings.filter(b=>b.type==='farm').length;if(k.wood>=8&&farm<3){k.wood-=8;buildStructure(k,'farm');k.farms++;event(k.name+' expands its farmland.');}return;}
  if(k.wood<14||k.gold<8)return;
  if(k.buildings.length===0){k.wood-=14;k.gold-=8;buildStructure(k,'hall');event(k.name+' begins construction of its first hall.');return;}
  const enemy=chooseEnemy(k),distance=enemy?Math.hypot(enemy.x-k.x,enemy.z-k.z):999;
  const armyBusy=armies.some(a=>a.owner===k.id);
  if(k.wallLevel<16&&k.wood>=12&&(k.hp<100||k.brain>1.2)){k.wood-=12;buildWall(k);return;}
  if(k.buildings.filter(b=>b.type==='farm').length<2&&k.wood>=8){k.wood-=8;buildStructure(k,'farm');k.farms++;return;}
  if(k.buildings.filter(b=>b.type==='house').length<2&&k.wood>=10&&k.gold>=4){k.wood-=10;k.gold-=4;buildStructure(k,'house');k.houses++;return;}
  if(k.towers<2&&k.wood>=14&&k.gold>=8){k.wood-=14;k.gold-=8;buildStructure(k,'tower');k.towers++;return;}
  if(k.gold>=9&&k.food>=8&&k.soldiers<18){k.gold-=9;k.food-=8;k.soldiers+=2;return;}
  if(enemy&&!armyBusy&&k.soldiers>=7&&k.food>=14&&distance<210&&k.brain>2){
    k.food-=12;spawnArmy(k,enemy);event(k.name+' dispatches troops toward '+enemy.name+'.');
  }
  // Learning bias: surviving long enough to defend and grow increases the
  // chance of investing in walls before launching future expeditions.
  k.brain+=.04;
}
function moveWorkers(){
  for(const w of workers){
    const k=kingdoms[w.owner];if(!k?.alive)continue;
    if(w.state==='idle'){w.kind=k.food<18?'food':k.wood<22?'wood':k.gold<16?'gold':w.kind;const n=nearest(k,w.kind);if(n){w.node=n;w.state='out';}}
    if(!w.node)continue;
    const home=w.state==='home',tx=home?k.x:w.node.x,tz=home?k.z:w.node.z;
    const dx=tx-w.mesh.position.x,dz=tz-w.mesh.position.z,d=Math.hypot(dx,dz);
    if(d>1){
      const step=Math.min(.28,d),nx=w.mesh.position.x+dx/d*step,nz=w.mesh.position.z+dz/d*step;
      // Gentle terrain-aware steering avoids sending units straight across the river.
      const riverX=24+Math.sin(nz*.025)*17;
      if(Math.abs(nx-riverX)<4){w.mesh.position.x+=dx/d*step*.35;w.mesh.position.z+=dz/d*step*.35;}
      else{w.mesh.position.x=nx;w.mesh.position.z=nz;}
      w.mesh.position.y=terrainHeight(w.mesh.position.x,w.mesh.position.z);
    }else if(w.state==='out'){w.state='gather';w.timer=0;}
    else if(w.state==='gather'){
      if(++w.timer>12){const amount=Math.min(7,w.node.stock);w.node.stock-=amount;k[w.kind]+=amount;w.state='home';}
    }else{w.state='idle';w.node=null;}
  }
}
function moveArmies(){
  for(const a of [...armies]){
    const t=a.target,owner=kingdoms[a.owner];
    if(!t.alive||!owner?.alive){scene.remove(a.mesh);armies.splice(armies.indexOf(a),1);continue;}
    const dx=t.x-a.x,dz=t.z-a.z,d=Math.hypot(dx,dz);
    if(a.phase==='march'&&d>10){
      if(!a.path.length){a.path=findPath(a.x,a.z,t.x,t.z);a.pathIndex=0;}
      const waypoint=a.path[Math.min(a.pathIndex,a.path.length-1)]||{x:t.x,z:t.z};
      const wx=waypoint.x-a.x,wz=waypoint.z-a.z,wd=Math.hypot(wx,wz);
      if(wd<1.8&&a.pathIndex<a.path.length-1)a.pathIndex++;
      else if(wd>0){const move=Math.min(.48,wd);a.x+=wx/wd*move;a.z+=wz/wd*move;}
      a.mesh.position.set(a.x,terrainHeight(a.x,a.z),a.z);
    }else{
      a.phase='siege';
      if(++a.timer%10===0){
        const garrison=Math.max(1,t.soldiers);
        t.hp-=Math.max(1,a.count*.55-t.wallLevel*.22-garrison*.025);
        if(t.hp<=0){
          t.alive=false;owner.gold+=30;owner.soldiers+=Math.ceil(a.count/2);
          event(t.name+' has been conquered by '+owner.name+'.');
          scene.remove(t.group);scene.remove(a.mesh);armies.splice(armies.indexOf(a),1);
        }
      }
    }
  }
}
function step(){
  tick++;
  for(const k of kingdoms)ai(k);
  moveWorkers();moveArmies();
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
    camDist=Math.max(20,Math.min(360,touchGesture.camDist-(dist-touchGesture.distance)*.45));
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
canvas.addEventListener('wheel',e=>{e.preventDefault();camDist=Math.max(20,Math.min(360,camDist+e.deltaY*.08));cameraUpdate();},{passive:false});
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
$('#speed').onchange=e=>speed=+e.target.value;
window.addEventListener('resize',resize);
resize();createWorld(16);cameraUpdate();
let frame=0;
function animate(t){
  requestAnimationFrame(animate);
  const dt=Math.min(.05,(t-(last||t))/1000);last=t;
  if(!paused){acc+=dt*speed;while(acc>=.5){step();acc-=.5;}}
  if(t-frame>33){renderer.render(scene,camera);frame=t;}
}
requestAnimationFrame(animate);
