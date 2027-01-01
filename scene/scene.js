/* Kinematic viewer. All distances in assembly mm, Z up. Never polls hardware. */
(function () {
'use strict';
const rad=Math.PI/180;
function fallback(root){
 const c=document.createElement('canvas'), ctx=c.getContext('2d');root.appendChild(c);
 c.style.cssText='width:100%;height:100%;display:block';
 const update=s=>{
  c.width=2*root.clientWidth;c.height=2*root.clientHeight;const w=c.width,h=c.height;
  const m=s.motion,sign=s.zone==='A'?1:-1;if(!m)return;
  const rect=(x,y,b,d,col)=>{ctx.fillStyle=col;ctx.fillRect((x-b/2)*w/2700+w/6,h/2-(y+d/2)*h/3400,b*w/2700,d*h/3400)};
  for(let i of [-1,1]){rect(900,i*1160,1800,920,'#dae4eb');for(let j=0;j<6;j++)rect(350+j*220,1380*i,202,295,'#6e889a');for(let x of [570,1230])rect(x,i*500,290,430,'#297e89');rect(900,i*190,2700,70,'#29475c')}
  rect(sign>0?m.x:1800-m.x,sign*(965+m.y),72,310,'#ffa225');
  for(const t of [m.pallet,m.carrier])if(t)rect(t.x,t.y+((t===m.carrier)?(Math.cos(t.angle*rad)*140):0),t===m.carrier?152:220,t===m.carrier?280:430,t===m.carrier?'#ff6b22':'#848f9b');
  ctx.font='bold '+Math.max(18,w/35)+'px sans-serif';ctx.fillStyle='#234456';ctx.fillText('俯視圖  ·  WebGL 未啟用   Z '+Math.round(m.z)+' mm',18,h-15)
 };
 return {update,resize(){},view(){},reset(){},shell(){}};
}
function create(root){
 const T=window.THREE;let renderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return fallback(root)}
 const [lib,groups]=window.MachineParts,scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,24000);
 const el=renderer.domElement;el.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';root.appendChild(el);
 camera.up.set(0,0,1);renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio||1));
 scene.add(new T.HemisphereLight(0xf8fbff,0xd6e2e9,1.88));
 for(const [x,y,z,p] of [[900,-2400,3550,1.87],[-1550,1500,2000,.96]]){
   const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l);
 }
 const floor=new T.GridHelper(9800,98,0x97b2c1,0xb3c7d4);floor.material.transparent=true;floor.material.opacity=.44;floor.rotation.x=Math.PI/2;floor.position.z=-2;scene.add(floor);
 const poses={}, surfaces={},mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.66,flatShading:true,side:T.DoubleSide});
 const box=new T.BoxGeometry(1,1,1);
 function makeGeo(id){
  if(poses[id])return poses[id];
  const positions=[],colors=[],indices=[],color=new T.Color();
  for(const [n,x,y,z,...m] of groups[id]){
   const [hex,type,b,coords,tri]=lib[n], p=new T.Matrix4().set(...m.slice(0,3),x,...m.slice(3,6),y,...m.slice(6),z,0,0,0,1);
   if(!surfaces[n]){
    if(type==='tri')surfaces[n]=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords.map(v=>v/20),3)).setIndex(tri);
    else{
     const g=type==='wheel'?new T.CylinderGeometry(.5,.5,1,14):box.clone();
     g.scale(...b.slice(3).map((v,i)=>v-b[i])).translate(...b.slice(3).map((v,i)=>(v+b[i])/2));surfaces[n]=g;
    }
   }
   const geom=surfaces[n],v=new T.Vector3();
   color.set('#'+hex);
   if(id==='tray'&&n.endsWith('PETCF'))color.set(0xff9225);
   if(id==='pallet'&&n.endsWith('P01'))color.set(0x8ea3bd);
   if(id==='tip')color.set(0x00aeae);
   if(id==='posts')color.set(0x426075);
   if(id==='blade'&&n.includes('H0'))color.set(0x397998);
   const offset=positions.length/3;
   for(let i=0;i<geom.attributes.position.count;i++){
    v.fromBufferAttribute(geom.attributes.position,i).applyMatrix4(p);
    positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);
   }
   for(const i of geom.index.array)indices.push(offset+i)
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)).setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return poses[id]=g
 }
 function at(par,obj,x=0,y=0,z=0,r=0){par.add(obj);obj.position.set(x,y,z);obj.rotation.z=r*rad;return obj}
 const node=(par,...args)=>at(par,new T.Group(),...args);
 function mesh(par,key,...args){return at(par,new T.Mesh(makeGeo(key),mat),...args)}
 function cub(par,x,y,z,w,d,h,col){
  const a=at(par,new T.Mesh(box,new T.MeshStandardMaterial({color:col,roughness:.7})),x,y,z);a.scale.set(w,d,h);return a
 }
 const returnBox=mesh(scene,'pallet',2300,0,242,180),line=mesh(scene,'line'),chain=mesh(scene,'chain'),pallet=mesh(scene,'pallet'),carrier=mesh(scene,'tray'),banks={},stations=[],skins=[];
 for(let k of [570,1230]){
  const mid=node(scene,k);mesh(mid,'stator');
  const up=mesh(mid,'up'),turn=mesh(mid,'rotor'),pin=mesh(turn,'pin');
  const stop=node(mid,0,-125,0);cub(stop,137,0,687,56,34,62,0x2d4759);cub(stop,121,0,720,19,27,23,0xe37825);
  const wheel=at(stop,new T.Mesh(new T.CylinderGeometry(10,10,29,24),new T.MeshStandardMaterial({color:0xffb43c})),120,0,728);
  const sides={};for(let i of [-1,1]){
   const dock=node(scene,k,i*500,0,i<0?180:0);mesh(dock,'dock');sides[i]=[dock,mesh(dock,'lift')]
  }
  stations.push({k,up,turn,pin,stop,wheel,sides,mid})
 }
 const tint=new T.MeshBasicMaterial({color:0x00baa2,transparent:true,opacity:.1,depthWrite:false});
 for(let side of ['A','B']){
  const f=side==='A',cab=node(scene,f?0:1800,f?660:-660,0,f?0:180);
  const covers=node(cab);skins.push(covers);
  const posts=mesh(cab,'posts');mesh(covers,'skin');mesh(covers,'duct');mesh(covers,'cover');
  cub(covers,900,1841,1050,1710,20,1730,0xcdd7de);
  cub(covers,1878,1372,1062,20,836,1760,0xd6dfe3);cub(covers,1893,1353,1370,11,184,144,0x112f47);
  cub(covers,1900,1353,1370,5,161,102,0x008e98);cub(covers,1892,1740,1060,10,40,149,0x142e3e);
  const grid=new T.InstancedMesh(makeGeo('cell'),mat,48),stored=new T.InstancedMesh(makeGeo('tray'),mat,48);
  const locs=[];cab.add(grid,stored);
  for(let j=0;j<48;j++){const q=new T.Matrix4().makeTranslation(350+220*Math.floor(j/8),640,430+175*(j%8));grid.setMatrixAt(j,q);locs.push(q)}
  stored.frustumCulled=false;const marker=at(cab,new T.Mesh(new T.BoxGeometry(211,342,152),tint));
  marker.add(new T.LineSegments(new T.EdgesGeometry(marker.geometry),new T.LineBasicMaterial({color:0x00c8a5})));
  const ports=[],blades=[];for(let k of [570,1230]){
   const port=node(cab,k,0,0);ports.push(mesh(port,'port'));blades.push(mesh(port,'blade'))
  }
  mesh(cab,'xrail');const axis=node(cab,790);const upright=mesh(axis,'upright',-144);
  const lift=node(axis,0,0,955);mesh(lift,'base');const ext=mesh(lift,'extension'),tip=mesh(lift,'tip');
  banks[side]={cab,upright,posts,ports,covers,axis,lift,tip,ext,blades,locs,stored,marker};
 }
 let mode='auto',pan=0,tilt=0,mag=1,solid=false,w=0,h=0,lastKey='',still=0,prior='',lastT=0;
 const center=new T.Vector3(),focus=new T.Vector3();let span=1000,az=.88,elev=.5;
 function resize(){w=root.clientWidth;h=root.clientHeight;if(w&&h)renderer.setSize(w,h,false);lastKey=''}
 function reset(){pan=tilt=0;mag=1;lastKey=''}
 new ResizeObserver(resize).observe(root);resize();
 let drag=null;
 el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId);el.style.cursor='grabbing'};
 el.onpointermove=e=>{if(drag){pan-=(e.clientX-drag[0])*.008;tilt+=(e.clientY-drag[1])*.007;tilt=Math.max(-.7,Math.min(tilt,1.1));drag=[e.clientX,e.clientY];lastKey=''}};
 el.onpointerup=el.onpointercancel=()=>{drag=null;el.style.cursor='grab'};
 el.ondblclick=reset;el.onwheel=e=>{e.preventDefault();mag=Math.max(.25,Math.min(5,mag*Math.exp(-e.deltaY*.001)));lastKey=''};
 function update(s){
  if(!w||!h||!s||!s.motion)return;
  const m=s.motion,S=s.zone==='B'?-1:1,slot=s.slot-1,k=s.station==='T2'?1230:570,step=+s.step||0;
  const now=performance.now(),sig=JSON.stringify([m,step,S,s.port,slot,s.slots,mode,solid]);
  if(sig===lastKey&&++still>28)return;
  if(sig!==lastKey)still=0;lastKey=sig;
  const what=mode!=='auto'?mode:(step>=200&&step<=350?'rack':step>=110&&step<=440&&step!==250?'fork':step?'transfer':m.pallet?'transfer':'overview');
  const sf=S===1?'A':'B',x=v=>S>0?v:1800-v;
  for(const [name,b] of Object.entries(banks)){
   const active=sf===name;
   b.cab.visible=solid||what==='overview'||(what!=='transfer'&&active);
   b.covers.visible=solid;
   b.upright.visible=solid||what!=='rack'||(step===200||step===320);
   b.posts.visible=solid||what==='overview';
   b.ports.forEach((o,j)=>{o.visible=solid||what==='overview'||(what==='fork'&&s.port===j+1&&step!==140&&step!==150&&step!==160&&step!==170&&!(step>=390&&step<=420))});
   b.axis.position.x=active?m.x:790;b.lift.position.z=active?m.z:955;b.ext.position.y=active?m.y/2:0;b.tip.position.y=active?m.y:0;
   b.blades.forEach((o,i)=>{o.position.z=active&&s.port===i+1?m.door:0;o.visible=solid||what==='overview'||(what==='fork'&&s.port===i+1)});
   const states=s.slots?.[name]||[];const id=states.join('');
   if(b.id!==id){
    b.id=id;let num=0;states.forEach((v,i)=>{if(v!=='empty'){b.stored.setMatrixAt(num,b.locs[i]);b.stored.setColorAt(num++,new T.Color(v==='fail'?0xff3544:v==='ready'?0x8bffdd:0xffd5ae))}});
    b.stored.count=num;b.stored.instanceMatrix.needsUpdate=true;if(b.stored.instanceColor)b.stored.instanceColor.needsUpdate=true
   }
   b.marker.visible=active&&slot>=0;b.marker.position.set(350+220*Math.floor(slot/8),795,480+175*(slot%8))
  }
  for(const t of stations){
   const selected=k===t.k;
   t.up.position.z=t.turn.position.z=selected?m.lift:0;t.turn.rotation.z=(selected?m.turn:0)*rad;t.pin.position.z=selected?m.pin:0;
   t.stop.position.z=selected?m.stop:0;t.wheel.position.x=110+(selected?m.press:0);
   for(const i of [-1,1]){
    const [dock,lift]=t.sides[i];lift.position.z=selected&&S===i?m.dock:0;
    dock.visible=solid||what==='overview'||(i===S&&(selected||what==='rack'));
   }
  }
  returnBox.visible=Number.isFinite(m.returnX)&&m.returnX>=-475&&m.returnX<=2275;returnBox.position.x=m.returnX??2300;chain.position.x=m.chain&&m.pallet?(m.pallet.x+475)%38.1:0;
  for(const [o,q] of [[carrier,m.carrier],[pallet,m.pallet]]){o.visible=!!q;if(q){o.position.set(q.x,q.y,q.z);o.rotation.z=q.angle*rad}}
  let a=.76+(S<0?Math.PI:0),e=.49,d=1440;
  if(what==='overview'){focus.set(900,0,950);a=1.01+(S<0?Math.PI:0);d=Math.max(4050,5600*h/w);e=.61}
  if(what==='transfer'){focus.set(m.pallet?.x??k,(m.pallet?.y||0)*.8,660);d=step===25||step===40?590:step===60?885:1160;a=.67+(S<0?Math.PI:0);e=.66}
  if(what==='fork'){focus.set(x(m.x)*.55+.45*k,S*(670+.27*m.y),Math.max(660,(m.z+920)/2));d=step>=140&&step<=170||step>=390&&step<=420?760:1440;a=1.01+(S<0?Math.PI:0);e=.32}
  if(what==='rack'){focus.set(x(m.x),S*(1080+.34*Math.max(0,m.y)),m.z+48);d=step===200||step===320?1670:944;a=-.96+(S<0?Math.PI:0);e=.38}
  if(prior!==what){prior=what;still=0}
  let kf=lastT?1-Math.exp(-Math.max(18,now-lastT)/90):1;lastT=now;
  center.lerp(focus,kf);span+=(d-span)*kf;az+=Math.atan2(Math.sin(a-az),Math.cos(a-az))*kf;elev+=(e-elev)*kf;
  const t=az+pan,f=Math.min(1.50,Math.max(.03,elev+tilt)),r=span/mag/2*Math.max(1,h/w);
  camera.left=-r*w/h;camera.right=r*w/h;camera.top=r;camera.bottom=-r;camera.updateProjectionMatrix();
  camera.position.set(Math.sin(t)*Math.cos(f),-Math.cos(t)*Math.cos(f),Math.sin(f)).multiplyScalar(9000).add(center);
  camera.lookAt(center);renderer.render(scene,camera)
 }
 return {update,resize,view(v){mode=v;reset()},reset,shell(v){solid=!!v;lastKey=''}};
}
window.CabinetScene={create};
})();
