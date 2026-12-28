import * as T from './three.js';
import { RoundedBoxGeometry } from './rounded.js';

// A pocket tape, built from two molded halves, rubber overmold, thumb brake,
// blade, sliding end tang and a spring-steel belt clip. Local broadside is +Z.
export function tape(m) {
  const model = new T.Group();
  model.name = 'MAC | 5 m pocket tape';
  const body = new T.Group();
  body.position.set(.92, -.02, 0);
  model.add(body);

  const { PI, sin, cos } = Math;
  const standard = (color, roughness, metalness=0) =>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const recess = standard(0x08090b, .76);
  const tread = standard(0x22252a, .67);
  const warm = standard(0xffb721, .35, .25);

  function add(parent, geo, mat, x=0, y=0, z=0, rz=0, rx=0, ry=0) {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x,y,z);
    mesh.rotation.set(rx, ry, rz, 'YXZ');
    parent.add(mesh);
    return mesh;
  }
  function pad(parent,mat,x,y,z,w,h,d,r,rz=0) {
    return add(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z,rz);
  }
  function disc(parent,mat,x,y,z,r,d,segments=48) {
    return add(parent,new T.CylinderGeometry(r,r,d,segments),mat,x,y,z,0,PI/2);
  }
  function ring(parent,mat,x,y,z,r,thick,segments=64) {
    return add(parent,new T.TorusGeometry(r,thick,8,segments),mat,x,y,z);
  }
  function profile(parent,path,mat,half,bevel,bevelSize=bevel) {
    const shape=new T.Shape();
    for(const p of path) {
      if (p.length===2 && p===path[0]) shape.moveTo(...p);
      else if (p.length===2) shape.lineTo(...p);
      else if (p.length===4) shape.quadraticCurveTo(...p);
      else shape.bezierCurveTo(...p);
    }
    shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:2*(half-bevel),bevelEnabled:true,bevelSize,bevelThickness:bevel,
      bevelSegments:4,curveSegments:10
    });
    return add(parent, geometry, mat, 0,0,bevel-half);
  }
  function screw(parent,x,y,z,r) {
    const k=Math.sign(z);
    disc(parent,recess,x,y,z,r*1.2,.016,28);
    ring(parent,m.black,x,y,z+.01*k,r*1.17,r*.12,28);
    disc(parent,m.darkSteel,x,y,z+.015*k,r,.024,28);
    ring(parent,m.steel,x,y,z+.022*k,r*.87,r*.055,28);
    for(const angle of [.34,1.91]) {
      add(parent,new T.BoxGeometry(1.25*r,.23*r,.006),recess,x,y,z+.028*k,angle);
    }
  }

  // The main ABS shell has a small raised parting line down the middle.
  const shell=[
    [.02,1.34],[.85,1.36,1.31,.87,1.34,.14],
    [1.41,-.73],[1.44,-1.1,1.11,-1.29],
    [-1.18,-1.29],[-1.38,-1.3,-1.38,-1.1],[-1.38,-.32],
    [-1.36,.04,-1.17,.26],[-.81,.9],[-.49,1.35,.02,1.34]
  ];
  profile(body,shell,m.orange,.72,.14);
  profile(body,shell,recess,.020,.005,.145);

  // Wraparound protective grip. Ribs continue around the shoulder and side.
  profile(body,[
    [-.87,1.23],[-.6,1.45,-.28,1.50,.13,1.49],
    [1.04,1.5,1.46,.9,1.50,.28],[1.54,-.54],
    [1.55,-.85,1.44,-1.04],[1.22,-1.12],
    [1.03,-.87],[.99,-.71,1.12,-.44],[1.29,-.04,1.09,.24],
    [1.03,.35,.89,.48],[.54,1.04,.15,1.14,-.33,1.01],
    [-.47,.99,-.64,1.09],[-.87,1.23]
  ],m.rubber,.79,.056);
  const rib=(x,y,a,w,h,d)=>pad(body,tread,x,y,0,w,h,d,.042,a);
  for(let i=0;i<7;i++) {
    const x=-.61+i*.195;
    rib(x,1.553-(x<0?.22:.155)*x*x,-.43*x,.089,.087,1.40);
  }
  for(let i=0;i<5;i++) {
    const a=1.18-i*.199;
    rib(.28+1.247*cos(a),.29+1.244*sin(a),a-PI/2,.092,.093,1.38);
  }
  for(let i=0;i<5;i++) {
    rib(1.56+i*.009,.24-i*.205,.055,.085,.093,1.40);
  }
  profile(body,[
    [-1.48,-1.09],[-1.27,-1.09],[-1.11,-1.23,-.84,-1.23],
    [-.33,-1.23],[-.1,-1.22,.17,-1.09],[.62,-.87,.91,-.76,1.12,-.78],
    [1.35,-.8,1.45,-1.00],[1.26,-1.33,1.06,-1.39],
    [-1.35,-1.39],[-1.46,-1.39,-1.48,-1.29]
  ],m.rubber,.785,.057);
  [1,-1].forEach(k=>{
    pad(body,m.black,-.14,-1.433,k*.5,2.06,.06,.24,.028);
    for(let i=0;i<3;i++)
      pad(body,tread,.63+.183*i,-1.12,k*.788,.071,.25,.05,.021,-.52);
    // Recess in the overmold, with a very narrow molded accent.
    pad(body,recess,1.326,-.13,k*.788,.082,.60,.018,.009,.055);
    pad(body,m.orange,1.326,-.13,k*.799,.026,.47,.012,.005,.055);
    for(let i=0;i<3;i++)
      pad(body,tread,-.12+.147*i,1.32,k*.79,.055,.19,.045,.019,-.5);
    screw(body,.875,.92,k*.79,.106);
    screw(body,-1.16,-.736,k*.72,.100);
    screw(body,1.25,-.64,k*.786,.086);
  });

  // Front brake in a rubber bezel.
  const brake=new T.Group();
  brake.position.set(-1.145,.59,0);
  brake.rotation.z=-.565;
  body.add(brake);
  pad(brake,m.rubber,0,0,0,.232,1.02,1.29,.107);
  pad(brake,recess,-.125,0,0,.066,.94,.88,.033);
  pad(brake,m.orange,-.196,.089,0,.148,.58,.742,.059);
  for(let i=0;i<4;i++) pad(brake,m.black,-.267,-.092+.123*i,0,.038,.052,.59,.018);
  pad(brake,tread,-.186,.366,0,.205,.075,.84,.034);

  // Reinforced blade guide and traction pads.
  pad(body,m.black,-1.495,-1.036,0,.148,.515,1.36,.071);
  pad(body,recess,-1.565,-1.022,0,.058,.303,1.065,.026);
  pad(body,m.darkSteel,-1.596,-1.11,0,.047,.062,.916,.022);
  pad(body,m.orange,-1.515,-.475,0,.06,.39,.942,.027);
  for(let i=0;i<3;i++)pad(body,m.rubber,-1.546,-.59+.121*i,0,.037,.048,.77,.018);

  function print(w,h,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    draw(ctx);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return new T.MeshStandardMaterial({map:tex,roughness:.43,metalness:.08});
  }

  const cx=.023,cy=.015;
  // Insert-molded faceplate with a dark chrome chamfer and raised orange pinstripe.
  disc(body,m.orange,cx,cy,.72,1.039,.048,96);
  ring(body,m.orange,cx,cy,.731,1.036,.038,96);
  disc(body,recess,cx,cy,.754,.993,.053,96);
  disc(body,tread,cx,cy,.783,.965,.043,96);
  ring(body,m.darkSteel,cx,cy,.788,.935,.042,96);
  ring(body,m.orange,cx,cy,.814,.898,.014,96);
  const face=print(640,640,c=>{
    const grad=c.createLinearGradient(220,0,410,640);
    grad.addColorStop(0,'#30343b'); grad.addColorStop(1,'#0a0b0e');
    c.fillStyle=grad;
    c.fillRect(0,0,640,640);
    c.translate(320,320);
    c.textAlign='center';
    const accent='#ff6b17';
    c.save();
    c.strokeStyle='#85898c';
    for(let i=0;i<120;i++) {
      c.rotate(PI/60);
      c.beginPath(); c.moveTo(0,-306);c.lineTo(0,i%5===0?-286:-298);
      c.lineWidth=i%5===0?4:2; c.stroke();
    }
    c.restore();
    c.fillStyle=accent;
    c.save();
    c.transform(1,0,-.39,1,-4,-208);
    for(let x=-44;x<=24;x+=32)c.fillRect(x,0,21,37);
    c.restore();
    c.fillStyle='#f8f8f3';
    c.save(); c.transform(1,0,-.18,1,4,-11);
    c.font='1000 195px Arial,sans-serif';c.lineWidth=6;c.strokeStyle=c.fillStyle;
    c.strokeText('MAC',0,0,452);c.fillText('MAC',0,0,452);c.restore();
    c.fillStyle=accent;
    c.fillRect(-206,15,412,7);
    c.font='bold 156px Arial,sans-serif'; c.fillText('5',-55,165);
    c.font='bold 102px Arial,sans-serif'; c.fillText('m',41,165);
    c.font='bold 31px Arial,sans-serif';c.fillStyle='#e3e3e0';
    c.fillText('19 mm',0,222);
  });
  add(body,new T.CircleGeometry(.879,96),face,cx,cy,.822);

  // Rolled belt clip (back).
  disc(body,m.black,cx,cy,-.72,.86,.08,72);
  ring(body,tread,cx,cy,-.756,.807,.035,72);
  pad(body,m.darkSteel,.06,.54,-.792,.693,.518,.101,.05);
  pad(body,m.steel,.06,.52,-.836,.601,.385,.104,.052);
  const clip=pad(body,m.chrome,.06,-.068,-.86,.58,1.374,.058,.029);
  clip.rotation.x=-.075;
  const lip=pad(body,m.chrome,.06,-.815,-.87,.58,.202,.058,.028);
  lip.rotation.x=.58;
  for(const x of [-.128,.248])
    pad(body,m.steel,x,-.137,-.895,.052,.738,.018,.009).rotation.x=-.075;
  screw(body,.06,.526,-.922,.122);

  // Tensioned spring-steel strip: concave across its width, gently sagging along its length.
  const length=1.847, width=.769, blade=new T.Group();
  blade.position.set(-1.54,-1.025,.004);
  blade.rotation.y=.13;
  body.add(blade);
  const markings=print(1024,384,c=>{
    c.fillStyle='#ffda39';c.fillRect(0,0,1024,384);
    const edge=c.createLinearGradient(0,0,0,384);
    edge.addColorStop(0,'#fff5');edge.addColorStop(.29,'#fff0');
    edge.addColorStop(.67,'#8f570026');edge.addColorStop(1,'#fff4');
    c.fillStyle=edge;c.fillRect(0,0,1024,384);
    c.fillStyle='#111214';c.textAlign='center';
    for(let i=0;i<=50;i++) {
      const x=202*i/10;
      const wide=i%10===0?6:3;
      const h=(i%10===0?113:i%5===0?86:49);
      c.fillRect(x-wide/2,0,wide,h);
      c.fillRect(x-wide/2,384-h,wide,h);
      if(i%10===0 && i>0) {
        c.font='bold 118px Arial,sans-serif';
        c.fillText(String(i/10),x,233);
      }
    }
  });
  const verts=[],uv=[],tri=[],nu=18,nv=10;
  function sample(t,zz){
    const angle=.355*(1-t);
    return new T.Vector3(length*(t-1),-.081*(1-t)*(1-t)+.24*zz*zz-zz*sin(angle),zz*cos(angle));
  }
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const t=i/nu, f=j/nv;
    verts.push(...sample(t,width*(f-.5)).toArray());
    uv.push(t,1-f);
    if(i<nu&&j<nv) {
      const a=i*(nv+1)+j;
      tri.push(a,a+1,a+nv+1,a+1,a+nv+2,a+nv+1);
    }
  }
  const steelStrip=new T.BufferGeometry();
  steelStrip.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  steelStrip.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  steelStrip.setIndex(tri);steelStrip.computeVertexNormals();
  add(blade,steelStrip,markings);
  const underside=standard(0xffc02a,.46,.18);underside.side=T.BackSide;
  add(blade,steelStrip,underside,0,-.01);
  for (const zz of [-width/2,width/2]) {
    const pts=Array.from({length:nu+1},(_,i)=>sample(i/nu,zz));
    add(blade,new T.TubeGeometry(new T.CatmullRomCurve3(pts),nu,.008,5,false),warm);
  }
  // End tang with nail slot, overhanging shoulder, and countersunk fixing studs.
  const tang=new T.Group();
  tang.position.copy(sample(0,0));tang.rotation.x=.355;
  blade.add(tang);
  pad(tang,m.chrome,.13,.025,0,.33,.05,.56,.019);
  const hookShape=new T.Shape();
  hookShape.moveTo(-.445,.057);hookShape.lineTo(.445,.057);
  hookShape.lineTo(.445,-.239);hookShape.lineTo(.332,-.345);
  hookShape.lineTo(-.332,-.345);hookShape.lineTo(-.445,-.239);hookShape.closePath();
  const slot=new T.Path();
  slot.moveTo(-.108,-.085);slot.lineTo(.108,-.085);
  slot.bezierCurveTo(.223,-.085,.223,-.249,.108,-.249);
  slot.lineTo(-.108,-.249);slot.bezierCurveTo(-.223,-.249,-.223,-.085,-.108,-.085);
  hookShape.holes.push(slot);
  const hook=new T.ExtrudeGeometry(hookShape,{depth:.036,bevelSize:.012,bevelThickness:.012,bevelSegments:3});
  add(tang,hook,m.chrome,-.014,0,0,0,0,-PI/2);
  for(const [x,z] of [[.076,.183],[.076,-.183],[.212,0]]) {
    add(tang,new T.CylinderGeometry(.04,.056,.026,24),m.steel,x,.061,z);
    add(tang,new T.CylinderGeometry(.019,.019,.004,16),m.darkSteel,x,.075,z);
  }

  // Batch the fixed molded details by material for a low draw-call count.
  const packed = new T.Group();
  packed.name=model.name;
  model.updateMatrixWorld(true);
  const groups=new Map(), temporary=new Set();
  model.traverse(obj=>{
    if(!obj.isMesh)return;
    if(!groups.has(obj.material))groups.set(obj.material,[]);
    groups.get(obj.material).push(obj);
    temporary.add(obj.geometry);
  });
  for(const [mat,objects] of groups){
    const flat=objects.map(obj=>{
      const g=obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      g.applyMatrix4(obj.matrixWorld);
      return g;
    });
    const g=new T.BufferGeometry();
    for(const name of ['position','normal','uv']){
      const array=new Float32Array(flat.reduce((n,f)=>n+f.attributes[name].array.length,0));
      let offset=0;
      for(const f of flat) {
        array.set(f.attributes[name].array,offset);
        offset+=f.attributes[name].array.length;
      }
      g.setAttribute(name,new T.BufferAttribute(array,name==='uv'?2:3));
    }
    flat.forEach(f=>f.dispose());
    add(packed,g,mat);
  }
  temporary.forEach(g=>g.dispose());
  return packed;
}
