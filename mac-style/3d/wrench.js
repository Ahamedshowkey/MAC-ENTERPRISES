// Forged adjustable wrench. Axes in model space: Y along handle, Z through head.
import * as T from './three.js';
import {RoundedBoxGeometry} from './rounded.js';

const tau = 2*Math.PI;
const path = (nodes, border=new T.Shape())=>{
  nodes.forEach((pt,i)=>border[i===0?'moveTo':pt.length===2?'lineTo':pt.length===4?'quadraticCurveTo':'bezierCurveTo'](...pt));
  border.closePath();
  return border;
};
function place(group,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);
  group.add(mesh);mesh.position.set(x,y,z);return mesh;
}
function forge(group,contour,material,depth,bevel,z=0) {
  const shape=Array.isArray(contour)?path(contour):contour;
  const geo=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:true,bevelSegments:5,
    bevelSize:bevel,bevelThickness:bevel,curveSegments:16,steps:1});
  geo.translate(0,0,-depth/2+bevel);
  // Gradually crowned jaw faces catch a soft reflection across the forging.
  if(depth>.30 && material.metalness>.8){
    const {position,normal}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const nz=normal.getZ(i);
      if(Math.abs(nz)<.99)continue;
      const x=position.getX(i), y=position.getY(i);
      normal.setXYZ(i,.092*x-.055*y,.22*y+.024*x,nz);
    }
    geo.normalizeNormals();
  }
  return place(group,geo,material,0,0,z);
}
function bore(shape,x,y,r){
  const hole = new T.Path();
  hole.absarc(x,y,r,0,tau,true);
  shape.holes.push(hole);
  return shape;
}
function box(g,mat,w,h,d,r,x,y,z){
  return place(g,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
}
function label(g,w,h,x,y,z,turn,paint){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  paint(ctx);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,transparent:true,roughness:.53,metalness:.15,depthWrite:false});
  const plane=place(g,new T.PlaneGeometry(w,h),mat,x,y,z);
  if(z<0)plane.rotation.y=Math.PI;
  plane.rotateZ(turn);
}
function logo(ctx){
  ctx.fillStyle='#f6f6f6';ctx.font='italic 1000 300px Arial';
  ctx.fillText('MAC',490,177);
  ctx.fillStyle='#ff6410';
  for(let i=0;i<3;i++){
    const x=30+i*53;
    ctx.beginPath();ctx.moveTo(x,273);ctx.lineTo(x+54,67);ctx.lineTo(x+90,67);ctx.lineTo(x+36,273);ctx.fill();
  }
}
function ticks(ctx){
  ctx.fillStyle='#14181c';
  for(let i=0;i<=30;i++){
    const x=32+i*32;
    ctx.fillRect(x-2,0,i%5?4:7,i%5?82:139);
    if(i%5===0){ctx.font='bold 98px Arial';ctx.fillText(i,x,228);}
  }
}
function thread(g,mat,r,y0,height,turns,width){
  const vertices=[],indices=[];
  const steps=turns*40;
  const section=[[-1,-1],[-.5,0],[.5,0],[1,-1]];
  for(let i=0;i<=steps;i++){
    const a=tau*turns*i/steps;
    for(const [dy,dr] of section){
      const rr=r+dr*width*.85;
      vertices.push(rr*Math.cos(a),y0+height*i/steps+dy*width*.5,rr*Math.sin(a));
    }
    const k=i*4;
    if(i)for(let n=k;n<k+3;n++)indices.push(n-4,n-3,n,n-3,n+1,n);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return place(g,geo,mat);
}

export function wrench(m){
  const tool=new T.Group(),head=new T.Group();
  head.position.set(.065,1.19,0);head.rotation.z=.286;tool.add(head);
  // Drop-forged shank. The shallow side recess and hanging hole go through both faces.
  const stem=path([[-.38,.96],[-.23,.6,-.216,.12],[-.20,-1.67],[-.205,-1.9,-.25,-2.06],
    [-.35,-2.60,.35,-2.60,.25,-2.06],[.20,-1.9,.20,-1.7],[.216,.15],[.23,.73,.55,.96]]);
  forge(tool,bore(stem,0,-2.205,.169),m.steel,.262,.033);
  // Handle core and orange protective end cap
  const grip=path([[-.242,.08],[-.29,-.04,-.278,-.24],[-.246,-1.17,-.272,-1.76],
    [-.28,-1.97,-.315,-2.15],[-.351,-2.63,.351,-2.63,.315,-2.15],[.267,-1.9,.263,-1.65],
    [.248,-.76,.294,-.145],[.286,.015,.235,.09]]);
  forge(tool,bore(grip,0,-2.205,.206),m.orange,.372,.05);
  const overmold=path([[-.292,-.17],[-.24,-.03,.17,-.064],[.276,-.101],[.281,-.25],
    [.245,-1.28,.271,-1.72],[.29,-1.955],[.19,-1.95],[-.17,-1.78,-.284,-1.895],
    [-.254,-.99,-.292,-.17]]);
  forge(tool,overmold,m.rubber,.42,.046);
  for(const side of [-1,1]){
    place(tool,new T.TorusGeometry(.159,.026,9,48),m.darkSteel,0,-2.205,side*.184);
    // Ribbed edge armour
    for(let i=0;i<7;i++){
      const y=-.28-i*.217;
      const tab=box(tool,m.black,.084,.132,.396,.029,side*(.311-.021*Math.sin(i*.49)),y,0);
      tab.rotation.z=.1*side;
    }
    const inlay=[[-.133,-.10],[.209,-.169],[.18,-1.819],[-.145,-1.724],[-.218,-1.62],[-.231,-.295]];
    forge(tool,inlay,m.black,.032,.013,.21*side);
    label(tool,1.15,.364,0,-.88,side*.228,-Math.PI/2,logo);
    for(let i=0;i<3;i++){
      box(tool,m.rubber,.323,.034,.026,.01,-.004,-1.44-i*.085,side*.229).rotation.z=-.27;
    }
    box(tool,m.darkSteel,.24,.55,.025,.01,0,.401,side*.132);
    label(tool,.465,.115,0,.397,side*.147,-Math.PI/2,ctx=>{
      ctx.font='bold 178px Arial';ctx.fillStyle='#f0f1f3';ctx.fillText('200 mm',512,165);
    });
  }
  // Fixed jaw and the milled opening for the adjustment mechanism
  const body=path([[-.856,.035],[-.886,.39,-.783,.81],[-.691,1.11,-.545,1.307],
    [-.499,1.331],[-.43,1.308],[-.43,.646],[-.511,.555,-.433,.464],
    [-.373,.411], [.838,.411],[.875,.311],[.854,.14,.735,-.216],
    [.64,-.46,.38,-.585],[.144,-.7,.069,-.91],[-.087,-1.02,-.395,-.865],[-.399,-.583,-.603,-.419],
    [-.825,-.258,-.856,.035]]);
  body.holes.push(path([[-.432,.205],[.404,.205],[.443,.17],[.443,-.213],[.403,-.25],[-.42,-.25],[-.45,-.21],[-.45,.162]],new T.Path()));
  forge(head,body,m.steel,.398,.034);
  // Thin polished bevels along the two working faces
  box(head,m.chrome,.022,.625,.318,.01,-.391,.98,0);
  const moving=[[.37,.505],[.37,1.276],[.423,1.294],[.8,.938],[.941,.813,.944,.63],[.944,.527],[.897,.493],[.507,.493],[.455,.565]];
  forge(head,moving,m.steel,.32,.024);
  box(head,m.chrome,.023,.668,.264,.008,.341,.933,0);
  box(head,m.darkSteel,1.37,.053,.24,.016,.175,.463,0);
  for(let i=0;i<11;i++)box(head,m.chrome,.059,.063,.25,.009,-.359+i*.108,.467,0);
  for (const side of [-1,1]) {
    label(head,1.17,.191,.147,.343,side*.201,0,ticks);
    label(head,.47,.143,-.064,-.401,side*.201,0,ctx=>{
      ctx.font='bold 240px Arial';ctx.fillStyle='#191719';ctx.fillText('Cr-V',512,160);
    });
    label(head,.17,.111,.393,.56,side*.164,0,ctx=>{
      ctx.fillStyle='#12161a';ctx.beginPath();ctx.moveTo(240,55);ctx.lineTo(790,55);ctx.lineTo(512,292);ctx.fill();
    });
  }
  const wheel=new T.Group();head.add(wheel);wheel.position.set(0,-.02,0);wheel.rotation.z=-Math.PI/2;
  place(wheel,new T.CylinderGeometry(.085,.085,1.2,32),m.darkSteel);
  place(wheel,new T.CylinderGeometry(.191,.191,.63,48),m.darkSteel);
  thread(wheel,m.chrome,.252,-.28,.56,5,.084);
  for(const side of [-1,1])place(wheel,new T.CylinderGeometry(.19,.19,.036,44),m.steel,0,side*.321,0);
  return tool;
}

export function nut(m){
  const node=new T.Group();
  const outline=[];
  for(let i=0;i<6;i++)outline.push([.41*Math.cos(i*tau/6),.41*Math.sin(i*tau/6)]);
  const shell=bore(path(outline),0,0,.26);
  forge(node,shell,m.steel,.34,.039);
  const inner=new T.Group();node.add(inner);inner.rotation.x=Math.PI/2;
  thread(inner,m.darkSteel,.232,-.14,.28,4,.048);
  for(const s of [-1,1])place(node,new T.TorusGeometry(.28,.012,6,42),m.chrome,0,0,.168*s);
  return node;
}
export function bolt(m){
  const g=new T.Group();
  const crown=[];
  for(let i=0;i<6;i++)crown.push([.275*Math.cos(i*tau/6),.275*Math.sin(i*tau/6)]);
  const top=forge(g,crown,m.steel,.23,.024);
  top.rotation.x=Math.PI/2;top.position.y=.48;
  place(g,new T.CylinderGeometry(.159,.159,.98,32),m.darkSteel,0,-.104);
  place(g,new T.CylinderGeometry(.28,.28,.055,40),m.chrome,0,.367);
  place(g,new T.CylinderGeometry(.18,.18,.224,40),m.steel,0,.239);
  thread(g,m.steel,.19,-.563,.682,12,.046);
  return g;
}
