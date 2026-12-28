import * as T from './three.js';

// The forged head and grip are lofts with variable rounded cross-sections.
// Dimensions are in viewer units. Y is the handle axis, X the striking axis.
export function hammer(m) {
  const tool = new T.Group();
  tool.name = 'MAC 16 oz claw hammer';
  const add = (geo, mat) => {
    if (!geo.attributes.uv) {
      const position = geo.attributes.position;
      const uv = new Float32Array(position.count * 2);
      for (let i=0;i<position.count;i++) {
        uv[i*2]   = .73 * position.getX(i) + .31 * position.getZ(i);
        uv[i*2+1] = .73 * position.getY(i) + .36 * position.getZ(i);
      }
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    tool.add(mesh);
    return mesh;
  };
  const loft = (profiles, material, vertical=false, subdivisions=6) => {
    const pos=[], index=[];
    const n=4*(subdivisions+1);
    profiles.forEach(([axis,center,u,v,r,offset=0,rake=0],j) => {
      const radius=Math.min(r,u-.00001,v-.00001);
      for (let c=0;c<4;c++) {
        const xc=(c===0 || c===3 ? 1:-1)*(u-radius);
        const zc=(c<2 ? 1:-1)*(v-radius);
        for (let k=0;k<=subdivisions;k++) {
          const angle=(c+k/subdivisions)*Math.PI*.5;
          const a=xc+radius*Math.cos(angle);
          const b=zc+radius*Math.sin(angle);
          if (vertical) pos.push(center+a,axis+rake*a,offset-b);
          else pos.push(axis+rake*a,center+a,offset+b);
        }
      }
      if(j) for(let i=0;i<n;i++) {
        const a=n*(j-1)+i, b=n*(j-1)+(i+1)%n;
        index.push(a,b,a+n,b,b+n,a+n);
      }
    });
    // Split cap normals from the bevels.
    for(const cap of [0,1]){
      const start=(cap ? profiles.length-1 : 0)*n*3;
      const a=pos.length/3;
      pos.push(...pos.slice(start,start+n*3));
      for(let i=1;i<n-1;i++) cap ? index.push(a,a+i,a+i+1) : index.push(a,a+i+1,a+i);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);
    g.computeVertexNormals();
    return add(g,material);
  };

  const shaft=(p,mat,steps=6)=>loft(p,mat,true,steps);
  const center=2.216;
  const face=(p,mat)=>loft(p.map(([x,r])=>[x,center,r,r,r]),mat,false,16);
  const satin=m.steel.clone();
  // Fine linear grain catches moving highlights without a downloaded texture.
  if (!satin.roughnessMap) {
    const pixel=new Uint8Array(64*512*4);
    let seed=94523;
    const sample=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<pixel.length;i+=4) {
      const shade=164+91*sample();
      pixel[i]=pixel[i+1]=pixel[i+2]=shade;
      pixel[i+3]=255;
    }
    const grain=new T.DataTexture(pixel,64,512);
    grain.magFilter=T.LinearFilter;
    grain.minFilter=T.LinearMipmapLinearFilter;
    grain.generateMipmaps=true;
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.needsUpdate=true;
    satin.roughnessMap=grain;
  }
  satin.roughness=.37;
  const polished=m.chrome.clone();
  polished.roughness=.21;
  face([[-1.052,.206],[-1.051,.212],[-1.032,.235],[-1.025,.238],[-1.011,.239],[-.927,.239],
    [-.913,.236],[-.865,.217],[-.802,.18],[-.762,.162],[-.732,.154],[-.704,.151],[-.636,.151]],polished);
  face([[-1.053,.205],[-1.052,.208]],satin);

  loft([
    [-.68,center,.151,.151,.15],[-.615,center,.153,.153,.152],
    [-.566,center,.159,.158,.151],[-.514,center,.17,.166,.146],
    [-.463,center,.185,.181,.122],[-.41,center,.211,.199,.094],
    [-.357,center,.24,.218,.071],[-.32,center,.26,.226,.058],
    [-.29,center,.273,.228,.05],[-.263,center,.278,.228,.048],
    [-.231,center,.28,.228,.046],[.216,center,.28,.228,.046],
    [.26,2.221,.273,.226,.047],[.305,2.233,.256,.222,.046],
    [.356,2.249,.233,.215,.043],[.407,2.262,.207,.207,.04],
    [.446,2.269,.187,.202,.038],[.473,2.272,.172,.199,.036]
  ],satin,false,9);
  // Both forged claws share the same arc, but part along a tapered nail slot.
  const arc=[
    [.465,2.272,.174,.20,0,.036,0],[.491,2.273,.161,.197,0,.035,.01],
    [.535,2.271,.143,.195,0,.033,.05],[.581,2.263,.128,.194,0,.032,.09],
    [.638,2.247,.112,.194,0,.029,.14],[.699,2.223,.097,.196,0,.026,.2],
    [.762,2.191,.083,.198,.004,.024,.25],[.823,2.153,.071,.201,.009,.021,.31],
    [.884,2.108,.061,.205,.015,.018,.37],[.944,2.057,.051,.21,.022,.015,.43],
    [1.004,1.999,.042,.214,.032,.012,.49],[1.062,1.936,.034,.219,.046,.01,.55],
    [1.113,1.875,.026,.224,.063,.008,.6],[1.158,1.819,.019,.226,.081,.006,.65],
    [1.169,1.805,.014,.221,.088,.005,.68]
  ];
  // A continuous arch stops the groove from extending up onto the crown.
  loft(arc.slice(0,6).map(([x,y,u,z,gap,r,k])=>[x,y,u,z,r,0,k]),satin);
  for (const side of [-1,1]){
    loft(arc.slice(5).map(([x,y,u,z,gap,r,k])=>[x,y,u,(z-gap)*.5,r,side*(z+gap)*.5,k]),satin);
  }

  // Swaged top and inset wedge
  const ring=(y,x,z,mat,h,r,offset=0,k=0)=>shaft([
    [y-h/2,offset,x-.009,z-.009,r,0,k],
    [y-h/2+.009,offset,x,z,r,0,k],
    [y+h/2-.009,offset,x,z,r,0,k],
    [y+h/2,offset,x-.009,z-.009,r,0,k]
  ],mat);
  ring(2.49,.223,.146,m.darkSteel,.02,.118);
  ring(2.493,.197,.121,m.rubber,.02,.096);
  ring(2.495,.138,.023,satin,.02,.019);
  shaft([[1.392,0,.157,.117,.052],[1.423,0,.171,.126,.058],[1.797,0,.212,.157,.079],
    [1.889,0,.238,.173,.082],[1.915,0,.251,.181,.087],[1.96,0,.258,.189,.085]],m.black);
  ring(1.908,.251,.188,m.darkSteel,.055,.085);
  for(let i=0;i<5;i++){
    ring(1.468+i*.074,.187+i*.0076,.14+i*.0064,m.rubber,.038,.059);
  }
  ring(1.415,.186,.143,m.black,.056,.061);
  ring(1.36,.169,.133,m.orange,.04,.06);
  shaft([[-.2,0,.186,.132,.062],[.02,0,.171,.119,.051],[.19,0,.161,.113,.049],
    [.41,0,.153,.11,.048],[1.02,0,.153,.11,.048],[1.34,0,.163,.12,.048],
    [1.435,0,.166,.124,.05]],m.orange);

  // Soft overmold, shaped palm swell and angled butt stop.
  const outline=[
    [-2.5,-.032,.222,.159,.105],[-2.493,-.032,.245,.176,.118],
    [-2.468,-.032,.264,.188,.131],[-2.42,-.03,.27,.191,.13],
    [-2.343,-.024,.267,.191,.128],[-2.28,-.012,.249,.177,.128],
    [-2.195,0,.224,.165,.12],[-2.102,.01,.206,.162,.116],
    [-1.958,.015,.198,.16,.112],[-1.756,.013,.207,.169,.111],
    [-1.411,.002,.218,.182,.123],[-1.183,-.004,.216,.178,.125],
    [-.898,-.009,.203,.166,.119],[-.625,-.008,.193,.157,.108],
    [-.417,0,.195,.154,.105],[-.256,.008,.208,.157,.103],
    [-.15,.012,.227,.164,.104],[-.07,.011,.234,.169,.103],
    [.008,.008,.229,.163,.094],[.092,.005,.209,.15,.085],
    [.134,.002,.198,.141,.077],[.155,0,.179,.124,.066]
  ];
  shaft(outline,m.rubber,10);
  const at=y=>{
    const b=outline.findIndex(v=>v[0]>=y),a=b-1;
    if(b<=0) return outline[0];
    const s=(y-outline[a][0])/(outline[b][0]-outline[a][0]);
    return outline[a].map((value,i)=>value*(1-s)+outline[b][i]*s);
  };
  const tread=(y,width,depth,k,mat) => {
    const rows=[];
    const profile=[[-1,-.009],[-.76,depth*.76],[-.48,depth],[.48,depth],[.76,depth*.76],[1,-.009]];
    for (const [f,d] of profile){
      const [axis,c,u,v,r]=at(y+width*f*.5);
      rows.push([axis,c,u+d,v+d,r+d,0,k]);
    }
    shaft(rows,mat,5);
  };
  tread(-2.36,.105,.009,0,m.orange);
  tread(-2.267,.039,.009,-.08,m.black);
  tread(-2.21,.028,.007,-.11,m.black);
  tread(.066,.104,.008,.03,m.orange);
  tread(-.006,.027,.006,.03,m.black);
  for(let i=0;i<14;i++){
    const y=-2.072+i*.144;
    tread(y,.075,.011,.235,m.black);
  }

  // The side rails closely follow the loft, with an inset black return along each edge.
  function rail(side,zFace,mat,band,scale=1) {
    const p=[],indices=[];
    const path=[[-2.294,.091,0],[-2.25,.104,.038],[-2.075,.105,.04],
      [-1.75,.11,.039],[-1.4,.115,.036],[-1.1,.116,.032],[-.795,.106,.031],
      [-.52,.102,.034],[-.30,.097,.049],[-.18,.077,.055],[-.094,.038,.051],[-.032,.0,0]];
    path.forEach(([y,x,w],i)=>{
      for(let j=0;j<=6;j++){
        const [_,c,u,v,r]=at(y);
        const delta=j/3-1;
        const px=side*(x+w*delta*scale);
        const bend=Math.max(0,Math.abs(px)-(u-r));
        const inset=r-Math.sqrt(Math.max(0,r*r-bend*bend));
        p.push(c+px,y,zFace*(v-inset+band-.002*delta*delta));
        if (i>0&&j<6) {
          const a=(i-1)*7+j;
          indices.push(a,a+1,a+7,a+1,a+8,a+7);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    add(geo,mat);
  }
  const stripe=m.orange.clone();stripe.side=T.DoubleSide;
  const welt=m.rubber.clone();welt.side=T.DoubleSide;
  for(const z of [-1,1]) for (const side of [-1,1]) {
    rail(side,z,welt,.017,1.2);rail(side,z,stripe,.021,.85);
  }

  // Silk-screen and cheek markings are generated in memory for both sides.
  const ink=(text,sub,width,height,x,y,z,rotation,tint)=>{
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=Math.round(512*height/width);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=tint;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='italic 1000 155px Arial, sans-serif';
    ctx.save();ctx.translate(256,canvas.height*(sub ? .36 : .5));
    ctx.scale(452/ctx.measureText(text).width, canvas.height*(sub ? .0047 : .0079));
    ctx.fillText(text,0,6);ctx.restore();
    if(sub){
      ctx.font='bold 72px Arial, sans-serif';
      ctx.save();ctx.translate(256,canvas.height*.82);
      ctx.scale(410/ctx.measureText(sub).width,canvas.height*.0034);
      ctx.fillText(sub,0,4); ctx.restore();
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.56,metalness:.13});
    const geo=new T.PlaneGeometry(width,height);
    for(const s of [-1,1]){
      const mesh=add(geo,mat);
      mesh.position.set(x,y,s*z);
      mesh.rotation.set(0,s<0?Math.PI:0,rotation);
      mesh.castShadow=false;
    }
  };
  ink('MAC','',.495,.184,0,.75,.1115,Math.PI/2,'#171a1c');
  ink('16 OZ','DROP FORGED',.381,.172,-.012,2.218,.229,0,'#313639');
  return tool;
}
