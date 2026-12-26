import * as T from './three.js'
const pi=Math.PI,cos=Math.cos,sin=Math.sin,clamp=T.MathUtils.clamp
const cache=new Map(),photos={}
await Promise.all(['clock','year','winter','world','a1'].map(async name=>{
 const img=new Image();img.src='./'+name+'.webp';await img.decode()
 const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
 const g=cv.getContext('2d');g.drawImage(img,0,0)
 if(name==='world'){
  let im=g.getImageData(0,0,img.width,img.height),a=im.data
  for(let i=0;i<a.length;i+=4){
   let x=(i/4)%img.width,y=Math.floor(i/4/img.width)
   if(Math.hypot(x-289,y-114)<47)continue
   a[i+3]=clamp((147-a[i+1])*3.5,0,255)
  }
  g.putImageData(im,0,0)
 }
 let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;photos[name]=map
}))
export function picture(parent,name,x,y,z,w,h,ang){
 let plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:photos[name],transparent:name==='world',depthWrite:name!=='world'}))
 plane.position.set(x,y,z);plane.rotation.y=ang;parent.add(plane);return plane
}
export function createClassroom(scene,originX,originZ,w,d,level,bay,F){
 const upper=level>0,sets=[new T.Group(),new T.Group()]
 const west=bay>=3, depthRatio=west?38/43:1
 let style=bay===1||bay===3?0:1
 // Fit the cabinetry to each rear wall. Keep the structure and both door leaves in metres.
 let fitting=1
 const teacherX=w-1.587, aisleZ=d/2
 const wallPicture=(parent,name,x,y,z,width,height,angle)=>picture(parent,name,x,y,z*fitting,width*fitting,height,angle)
 function decorate(n=1-style){style=n;sets.forEach((g,i)=>g.visible=(i===style))}
 decorate(style)
 const root=new T.Group();root.add(...sets);root.position.set(originX,level*F,originZ);scene.add(root)
 const batches={},tmp=new T.Object3D(),doors=[],furniture=[]
 const geos={cube:new T.BoxGeometry(),pole:new T.CylinderGeometry(.5,.5,1,14),leaf:new T.SphereGeometry(.5,8,6)}
 let seed=2124
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const steel=upper?0xd4d6d2:0x939d9b,ink=0x465355,paper=0xfffdf6,cream=0xf0eee6,wood=0xd69961,alum=0xc6c8c1,chalk=0xf9f9f0
 function part(x,y,z,a,b,c,color,yaw=0,rx=0,rz=0,type='cube'){
  tmp.position.set(x,y,z*fitting);tmp.scale.set(a,b,c*fitting);tmp.rotation.set(rx,yaw,rz,'YXZ');tmp.updateMatrix()
  ;(batches[type]??=[]).push([tmp.matrix.clone(),color])
 }
 const cyl=(x,y,z,r,h,col)=>part(x,y,z,r,h,r,col,0,0,0,'pole')
 const stop=(x,z,a,b,p=.19)=>furniture.push([x-a/2-p,(z-b/2)*fitting-p,x+a/2+p,(z+b/2)*fitting+p])
 function textured(x,y,z,a,b,angle,W,H,draw,flat=false){
  if(angle!==0){z*=fitting;a*=fitting}
  const key=flat?'floor'+w:draw.toString()+(W===320?level:'')
  let map=cache.get(key)
  if(!map||flat){
  let cv=document.createElement('canvas');cv.width=W;cv.height=H
  let g=cv.getContext('2d');draw(g,W,H)
  if(!map){map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;cache.set(key,map)}
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map,transparent:!flat}))
  mesh.position.set(x,y,z);mesh.rotation.y=angle;if(flat)mesh.rotation.x=-pi/2
  root.add(mesh);return mesh
 }
 function text(g,str,x,y,size,color,align='center',family='sans-serif'){
  g.fillStyle=color;g.font='bold '+size+'px '+family;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y)
 }
 const glassMat=new T.MeshBasicMaterial({color:0xaecee1,opacity:.12,transparent:true,depthWrite:false,side:T.DoubleSide})
 function glass(x,y,z,a,b){
  let pane=new T.Mesh(new T.PlaneGeometry(a,b),glassMat);pane.position.set(x,y,z);root.add(pane)
 }
 // An atlas in metres holds tile joints, daylight falloff and contact shadows.
 let floor,fg
 floor=textured(w/2,.032,d/2,w,d,0,1152,922,(g,W,H)=>{
  fg=g;g.scale(W/w,H/d)
  g.fillStyle='#b3ac9c';g.fillRect(0,0,w,d)
  for(let x=-.16;x<w;x+=.7)for(let z=-.1;z<d;z+=.7){
   let l=random()*7;g.fillStyle='rgb('+(218+l)+','+(212+l)+','+(199+l)+')';g.fillRect(x,z,.695,.695)
  }
  let sky=g.createLinearGradient(0,0,0,d)
  for(let [p,c] of [[0,'#72645155'],[.055,'#fffdf574'],[.29,'#fffdf530'],[.65,'#4d3c3209'],[.95,'#fffdf524'],[1,'#50433c58']])sky.addColorStop(p,c)
  g.fillStyle=sky;g.fillRect(0,0,w,d)
  for(let s of [0,w]){let c=g.createLinearGradient(s,0,s+(s?-1:1)*.9,0);c.addColorStop(0,'#372d2388');c.addColorStop(1,'#372d2300');g.fillStyle=c;g.fillRect(0,0,w,d)}
 },true)
 function shadow(x,z,a,b,o){
  fg.save();fg.translate(x,z*fitting);fg.scale(a,b*fitting)
  let g=fg.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(40,29,23,'+o+')');g.addColorStop(.48,'rgba(40,29,23,'+(o*.6)+')');g.addColorStop(1,'rgba(40,29,23,0)')
  fg.fillStyle=g;fg.fillRect(-1,-1,2,2);fg.restore()
 }
 // Camera-dependent highlights from the rows of fluorescent lights.
 floor.material.customProgramCacheKey=()=>String(originX)
 floor.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 worldFloor;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n worldFloor=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 worldFloor;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 v=worldFloor-cameraPosition;
  vec2 p=worldFloor.xz+3.27*v.xz/max(.15,-v.y)-vec2(${originX},${originZ});
  p/=vec2(${w/10.437},${depthRatio});
  vec2 q=abs(mod(p-vec2(2.0,1.72)+vec2(1.6,1.22),vec2(3.2,2.44))-vec2(1.6,1.22));
  float mask=step(1.0,p.x)*step(p.x,9.5)*step(0.4,p.y)*step(p.y,7.8);
  diffuseColor.rgb+=vec3(1.,.99,.94)*mask*.29*(1.-smoothstep(.06,.16,q.x))*(1.-smoothstep(.59,.7,q.y));
  `)
 }
 part(w/2,-.053,d/2,w,.12,d,0xd7d1c9)
 part(w/2,3.68,d/2,w,.22,d,0xeeeae0)
 // Tall rear and front partitions, plaster above a low, maple dado.
 for(let side of [-1,1]){
  let x=side<0?.071:w-.071
  part(x,1.81,d/2,.14,3.62,d,0xf4f3ef)
  if(!upper)part(x-side*.078,.58,d/2,.025,1.08,d,upper?0xf4f3ef:0xd9ba98)
  part(x-side*.095,.105,d/2,.055,.15,d,0x9a9181)
  if(!upper)part(x-side*.09,1.13,d/2,.035,.042,d,0xae8659)
  part(x-side*.078,3.52,d/2,.05,.053,d,0xe3dfd7)
 }
 stop(.06,d/2,.18,d);stop(w-.06,d/2,.18,d)
 // A bright outer window wall and a shorter band of sashes between the doors.
 function sash(a,b,z,n,north){
  const len=b-a,x=(a+b)/2,side=north?1:-1
  for(let [y,h] of [[.46,.92],[3.266,.73]]){
   part(x,y,z,len,h,.22,0xbd8369)
   part(x,y,z+.12*side,len,h,.028,cream)
  }
  part(x,.886,z+.138*side,len,.069,.195,0xb4a28a)
  part(x,.143,z+.148*side,len,.18,.045,0xb2a48d)
  glass(x,1.92,z,len,2.01)
  for(let i=0;i<=n;i++){
   let u=a+i*len/n
   part(u,1.91,z,i%2?.055:.09,2.06,.147,alum)
   part(u+.022,1.91,z+side*.078,.021,2.06,.02,0xf5f6f2)
   if(i%2)part(u,1.45,z+.092*side,.04,.17,.046,ink)
  }
  for(let y of [.937,2.32,2.88])part(x,y,z,len,.079,.151,alum)
 }
 sash(.52,w-.52,0,10,true)
 for(let x of [.26,w-.26])part(x,1.8,0,.52,3.6,.27,0xeadecf)
 stop(w/2,.018,w,.32,.22)
 function southWall(a,b){
  part((a+b)/2,1.45,d,b-a,2.9,.226,0xb87e65)
  part((a+b)/2,1.46,d-.119,b-a,2.9,.022,cream)
  stop((a+b)/2,d,b-a,.22,.195)
 }
 const jamb=1.08
 southWall(0,jamb-.616);southWall(jamb+.616,2.32);southWall(w-2.32,w-jamb-.616);southWall(w-jamb+.616,w)
 sash(2.32,w-2.32,d,6,false);stop(w/2,d,w-4.64,.25)
 part(w/2,3.218,d-.244,w,.77,.035,cream)
 // Soft pleats assembled around the window openings.
 function curtain(start,end,z,sgn,c){
  let n=Math.ceil((end-start)/.024)
  const ripple=x=>sgn*(.033*sin(x*35)+.006*cos(17*x))
  for(let k=0;k<n;k++){
   let a=start+(end-start)*k/n,b=start+(end-start)*(k+1)/n,x=(a+b)*.5
   let ang=-Math.atan2(ripple(b)-ripple(a),b-a),len=Math.hypot(b-a,ripple(b)-ripple(a))
   let off=(ripple(a)+ripple(b))*.5
   let deep=cos(35*x)*.5+.5,shade=new T.Color(c).multiplyScalar(.54+deep*.78)
   part(x,1.916,z+off,len+.008,2.915,.011,shade,ang)
   part(x,.488,z+off+.006*sgn,len+.008,.032,.016,0x612638,ang)
  }
 }
 part(w/2,3.365,.279,w-.24,.18,.22,0xf5f4ee)
 for(let [a,b] of (west?[[.23,1.44],[2.74,3.32],[5.1,5.74],[w-1.62,w-.24]]:[[.23,1.65],[3.44,4.2],[6.64,7.48],[w-2.08,w-.24]]))curtain(a,b,.303,1,0x762f49)
 for(let [a,b] of [[2.29,2.67],[w-2.67,w-2.29]])curtain(a,b,d-.326,-1,0x752d45)
 part(w/2,3.363,d-.336,w-4.26,.119,.187,0xecece5)
 // The free edge turns into the room. The sight pane is cut out of the door.
 const doorMaterial=new Map()
 function entrance(cx,dir){
  const pieces=[]
  const hinge=cx-dir*.578,group=new T.Group()
  group.position.set(hinge,.034,d);root.add(group)
  let obj={cx,hinge,dir,group,t:0,open:false};doors.push(obj)
  function piece(u,y,v,a,b,c,col){
   if(!doorMaterial.has(col))doorMaterial.set(col,new T.MeshLambertMaterial({color:col,emissive:new T.Color(col).multiplyScalar(.28)}))
   let mesh=new T.Mesh(geos.cube,doorMaterial.get(col))
   mesh.position.set(dir*u,y,v);mesh.scale.set(a,b,c);mesh.updateMatrix();pieces.push([mesh.matrix, col])
  }
  for(let s of [-1,1])part(cx+s*.611,1.44,d,.085,2.88,.277,0xd7cbb6)
  for(let y of [2.368,2.827])part(cx,y,d,1.303,.09,.238,0xd7cbb6)
  glass(cx,2.59,d,1.13,.39)
  for(let [y,h] of [[.686,1.369],[2.134,.306]])piece(.574,y,0,1.144,h,.064,0xe4ddcd)
  for(let s of [-1,1])piece(.574+s*.428,1.677,0,.288,.626,.064,0xe4ddcd)
  for(let y of [1.383,1.976])piece(.574,y,0,.602,.041,.087,steel)
  for(let u of [.281,.867])piece(u,1.68,0,.032,.628,.086,steel)
  let pane=new T.Mesh(new T.PlaneGeometry(.563,.565),glassMat)
  pane.position.set(dir*.574,1.68,0);group.add(pane);pane.userData.door=obj
  for(let s of [-1,1]){
   piece(1.03,1.01,s*.043,.087,.26,.037,ink)
   piece(1.03,1.07,s*.082,.051,.045,.087,steel)
   piece(.94,1.07,s*.124,.221,.044,.042,0xc8cbcd)
   piece(.573,.125,.034*s,1.14,.207,.014,0xb6b3a8)
  }
  for(let y of [.28,1.16,2.04])piece(.01,y,0,.04,.12,.119,0x817e71)
  let leaf=new T.InstancedMesh(geos.cube,new T.MeshLambertMaterial({emissive:0x272522}),pieces.length)
  pieces.forEach(([matrix,col],i)=>{leaf.setMatrixAt(i,matrix);leaf.setColorAt(i,new T.Color(col))})
  leaf.userData.door=obj;group.add(leaf)
  part(cx,.029,d,1.23,.048,.26,0xb7ac94)
 }
 entrance(jamb,1);entrance(w-jamb,-1)
 const front=doors[1]
 part(w-1.992,1.746,d+.144,.463,.614,.046,paper)
 textured(w-1.992,1.746,d+.171,.45,.602,0,320,428,(g,W,H)=>{
  g.fillStyle='#f9f7ee';g.fillRect(0,0,W,H);g.fillStyle='#ecaf23';g.fillRect(12,21,296,100)
  text(g,'A  ·  '+(level+1)+'F',160,75,55,'white')
  text(g,'国际课程班',160,201,40,'#203b41')
  text(g,'CLASSROOM',160,260,25,'#435c69')
  g.fillStyle='#c18f2c';g.fillRect(28,311,264,2)
  text(g,'高新一中',160,363,27,'#405061')
 })
 if(west){
  // A small display in the narrow pier beside the back door.
  part(2.003,1.685,d+.144,.482,.714,.041,0x8a6343)
  textured(2.003,1.685,d+.167,.445,.675,0,310,470,(g,W,H)=>{
   g.fillStyle='#235646';g.fillRect(0,0,W,H)
   text(g,'班级园地',155,48,40,'#fff2be')
   for(let i=0;i<6;i++){
    let u=84+(i%2)*139,v=143+121*Math.floor(i/2)
    g.save();g.translate(u,v);g.rotate(.1*Math.sin(i*4))
    g.fillStyle=['#fbe4bc','#fffdf5','#c4e4ec','#fcdfd2'][i%4];g.fillRect(-61,-50,122,102)
    g.fillStyle='#9f5b43';g.fillRect(-35,-33,70,9)
    g.fillStyle='#797878';for(let k=0;k<5;k++)g.fillRect(-47,-10+k*10,85-(k%3)*7,3)
    g.fillStyle='#d04635';g.beginPath();g.arc(0,-47,5,0,pi*2);g.fill();g.restore()
   }
  })
 }
 const shellCounts=Object.fromEntries(Object.entries(batches).map(([k,v])=>[k,v.length]))
 const shellChildren=new Set(root.children.filter(v=>!sets.includes(v)))
 fitting=depthRatio
 // Rear wall seen in the supplied photograph.
 const swatches=[0x148761,0x245599,0xb4193a,0xe3d4b4,0xd83468,0x1b4984,0xc21838,0xf26028,0xd19348,0x19887e,0x136097,0x157c53,0x4a97c6,0x14517d,0x168d7a,0xc81c3a,0x806559,0x0c7c74]
 if(!upper){
 part(.368,.639,4.205,.488,1.19,5.91,0xeae6da)
 part(.38,1.255,4.205,.53,.052,5.98,0xfcf9ea)
 part(.394,.116,4.205,.496,.162,5.95,0xbababe)
 for(let i=0;i<18;i++){
  let z=6.96-i*.325
  part(.625,.69,z,.044,1.061,.314,swatches[i])
  part(.656,.687,z+.111,.024,.088,.032,alum)
  part(.674,.695,z+.111,.016,.026,.018,ink)
  shadow(.61,z,.435,.4,.28)
 }
 stop(.36,4.2,.61,5.98)
 }else{
  part(.365,.684,4.18,.492,1.26,6.02,0xafab96)
  part(.38,1.317,4.18,.53,.044,6.045,0xfffdeb)
  part(.38,.078,4.18,.49,.083,6.01,0x918e80)
  for(let i=0;i<12;i++){
   let z=6.93-i*.5
   for(let j=0;j<3;j++){
    let y=1.1-.395*j
    part(.626,y,z,.045,.386,.493,0xfffce4)
    part(.654,y+.114,z+.195,.014,.046,.032,0xe6e4ce)
    cyl(.662,y+.115,z+.194,.015,.015,0x727069)
    for(let k=0;k<3;k++)part(.65,y-.144+.011*k,z-.15,.004,.004,.105,0xc7c4b5)
   }
   shadow(.61,z,.47,.54,.28)
  }
  textured(.665,.705,4.18,6,1.185,pi/2,1920,384,(g,W,H)=>{
    for(let i=0;i<36;i++)text(g,String(i+1).padStart(2,'0'),80+160*(i%12),27+128*Math.floor(i/12),19,'#388dab')
  })
  stop(.36,4.18,.61,6.02)
  part(.185,2.115,4.18,.072,1.559,4.87,0x6b4b31)
  for(let i=0;i<2;i++)wallPicture(sets[i],i?'winter':'year',.224,2.115,4.18,4.78,1.48,pi/2)
  sets[0].add(textured(.187,3.215,4.18,5.35,.614,pi/2,1650,200,(g,W,H)=>{
   for(let i=0;i<38;i++){
    let x=20+i*43,y=24+random()*140
    g.save();g.translate(x,y);g.rotate(random()*2-1)
    g.fillStyle=['#ac4492','#73aba1','#d69c39','#4a5795','#30303d'][i%5]
    for(let j of [-1,1]){g.beginPath();g.ellipse(j*5,0,4,8,j*.54,0,2*pi);g.fill()}
    g.restore()
   }
   for(let x of [90,1410,1520]){g.fillStyle='#34343c';g.fillRect(x,0,2,100);g.beginPath();g.moveTo(x,93);g.lineTo(x+16,118);g.lineTo(x-16,118);g.fill()}
  }))
  sets[0].add(textured(.184,2.32,7.17,1.07,1.876,pi/2,390,674,(g,W,H)=>{
   for(let [s,x,y] of [['2',176,111],['0',71,530],['2',188,515],['1',310,506]]){
    let f=g.createLinearGradient(-43,-78,45,75)
    ;['#145fca','#71e7f0','#F8FFFF','#e74085','#eb471e','#f8e258'].forEach((c,i)=>f.addColorStop(i*.2,c))
    g.save();g.translate(x,y);g.rotate(x===71?.34:-.04);g.shadowColor='#4447';g.shadowBlur=8;g.shadowOffsetY=6;text(g,s,0,0,228,f);g.restore()
   }
  }))
  sets[1].add(textured(.185,3.18,4.18,4.83,.526,pi/2,1400,150,(g,W,H)=>{
   text(g,'I  love  my  teachers',700,81,83,'#71bcbc')
   for(let i=0;i<12;i++)text(g,'♥',33+i*119,22+random()*16,24,'#eb7197')
  }))
  for(let z of [1.32,1.59,6.72])plant(.385,1.34,z,.86)
 }
 function plant(x,y,z,s){
  cyl(x,y+.066*s,z,.176*s,.127*s,0x985b40)
  cyl(x,y+.129*s,z,.2*s,.034*s,0xa36449);cyl(x,y+.15*s,z,.173*s,.014*s,0x473b30)
  for(let i=0;i<24;i++){
   let a=i*2.4,r=(.035+random()*.097)*s,h=(.279+random()*.115-r/s*.74)*s
   part(x+r*cos(a),y+h,z+r*sin(a),.129*s,.248*s,.054*s,[0x305c31,0x477639,0x39753c,0x6e913d][i%4],-a,.16,-.36-i%5*.34,'leaf')
  }
 }
 if(!upper){
 for(let i of [0,1,2,4,5,6,8,9,10,11,12,14,15])plant(.397,1.285,6.74-i*.327,.75+random()*.38)
 // Hand-drawn notice graphics, no photograph or likeness used as a texture.
 part(.186,2.423,4.22,.065,1.64,4.76,0x876643)
 textured(.225,2.423,4.22,4.68,1.552,pi/2,1730,574,(g,W,H)=>{
  g.fillStyle='#1f4732';g.fillRect(0,0,W,H)
  let titles=['向着梦想出发','志愿之星','班级风采','12·5  国际志愿者日']
  for(let [i,x,a,b,col] of [[0,28,533,486,'#d9a691'],[1,595,342,518,'#b8d7ca'],[2,974,302,480,'#bc4947'],[3,1315,389,525,'#eedaca']]){
   g.save();g.translate(x,34);g.rotate([-.013,.016,-.01,.011][i])
   g.fillStyle=col;g.fillRect(0,0,a,b)
   for(let j=0;j<13;j++){
    g.fillStyle=j%2?'#ffebcf':'#f4ceb4'
    g.beginPath();g.arc(18+j*(a-35)/12,11,6,0,pi*2);g.fill()
   }
   text(g,titles[i],a/2,54,i===3?34:49,i===2?'#fff2da':'#873937')
   for(let row=0;row<3;row++)for(let j=0;j<(i===0?4:2);j++){
    let bw=(a-32)/(i===0?4:2),u=15+j*bw,y=row*121+110
    g.save();g.translate(u+bw*.46,y+46);g.rotate(random()*.126-.063);g.fillStyle='#fff7e7';g.fillRect(-bw*.43,-46,bw*.87,94)
    g.fillStyle=['#ad383f','#3e7e75','#b96939'][(j+row)%3];g.fillRect(-bw*.32,-34,bw*.56,9)
    if(i===1||i===2){g.fillStyle=i===1?'#588986':'#c04d3a';g.beginPath();g.arc(0,2,20,0,pi*2);g.fill();g.fillStyle='#fff4cc';g.beginPath();g.arc(0,0,13,0,pi*2);g.fill();g.restore();continue}
    for(let k=0;k<5;k++){g.fillStyle=k%2?'#b89275':'#aa977c';g.fillRect(-bw*.32,-15+k*11,bw*(.38+random()*.3),3)}
    g.restore()
   }
   g.restore()
  }
  for(let i=0;i<30000;i++){g.fillStyle='rgba(30,23,12,.08)';g.fillRect(random()*W,random()*H,2,2)}
 })
 }
 // Rear floor-standing AC, glazed front and grille.
 part(.488,1.05,.737,.57,2.043,.722,upper?0xf3df96:0xf2ebde)
 part(.786,1.609,.737,.045,.53,.616,0xb6ae98)
 for(let i=0;i<10;i++)part(.818,1.376+i*.05,.737,.028,.024,.61,0xe3ddcc)
 part(.791,1.167,.664,.058,.072,.217,0x46595d)
 part(.807,1.168,.63,.043,.04,.059,0x9dbfc3)
 for(let i=0;i<15;i++)part(.781,.17+i*.026,.74,.02,.009,.58,0xaea998)
 stop(.48,.74,.66,.755);shadow(.51,.72,.83,.74,.56)
 if(!upper){
 // Front teaching wall. Board and screen proportions follow the school meeting photos.
 for(let k=0;k<44;k++){
  part(w-.181,.105+k*.08,4.177,.043,.077,d/fitting-.29,[0xe7c398,0xe3bf97,0xe5c39c][k%3])
 }
 part(w-.244,1.72,4.218,.083,1.68,5.087,0x514b42)
 part(w-.31,1.72,4.21,.06,1.55,4.96,0xebece5)
 part(w-.364,1.72,3.148,.101,1.478,2.603,0x252a29)
 part(w-.421,1.72,3.148,.027,1.359,2.473,0x172631)
 for(let z of [4.52,6.644])part(w-.362,1.72,z,.04,1.509,.042,0xb5ae9b)
 part(w-.374,.903,4.18,.208,.056,5.07,steel)
 for(let i=0;i<4;i++)part(w-.423,.944,5.41+i*.225,.022,.024,.17,[ink,0x297ab4,0xb23e3a,ink][i])
 textured(w-.351,1.77,5.571,1.96,1.31,-pi/2,810,530,(g,W,H)=>{
  g.strokeStyle='#496b7d';g.lineWidth=3;g.beginPath();g.moveTo(82,394);g.lineTo(731,394);g.moveTo(351,460);g.lineTo(351,70);g.stroke()
  g.strokeStyle='#335986';g.lineWidth=5;g.beginPath()
  for(let k=-230;k<=230;k++)g.lineTo(351+k,351-k*k/216);g.stroke()
  text(g,'y = x²',532,113,46,'#315782','left','serif')
  text(g,'O',324,427,26,'#485a74');text(g,'x',719,434,31,'#485a74');text(g,'y',314,89,30,'#485a74')
 })
 textured(w-.263,3.024,4.164,.54,.54,-pi/2,400,400,g=>{
  g.fillStyle='#343a37';g.fillRect(0,0,400,400);g.fillStyle='#f7f6eb';g.fillRect(16,16,368,368)
  g.translate(200,200);for(let i=1;i<=12;i++)text(g,i,144*sin(i*pi/6),-144*cos(i*pi/6),38,'#302e2b')
  for(let [a,b,l,col] of [[-75,-65,14,'#242728'],[115,-73,10,'#242728'],[-22,143,4,'#a33333']]){
   g.strokeStyle=col;g.lineCap='round';g.lineWidth=l;g.beginPath();g.moveTo(0,0);g.lineTo(a,b);g.stroke()
  }
 })
 }else{
  // White enamel boards on two parallel tracks with a marker ledge.
  const mid=4.177,span=5.37
  part(w-.184,1.642,mid,.078,1.676,span+.125,0x473e35)
  for(let i=0;i<2;i++){
   let x=w-.24-i*.042,z=mid+(i-.5)*span/2
   part(x,1.642,z,.05,1.554,span/2,0x827660)
   part(x-.028,1.641,z,.012,1.496,span/2-.048,0xffffff)
   part(x-.04,1.642,z+1.318,.018,1.537,.017,0x524639)
  }
  for(let y of [.838,2.441]){
   part(w-.26,y,mid,.197,.079,span+.14,0x51483b)
   part(w-.36,y+.018,mid,.018,.016,span+.14,0x9e917a)
  }
  part(w-.363,.824,mid,.15,.041,span+.16,0x847963)
  for(let i=0;i<4;i++)part(w-.391,.863,5.41+i*.177,.024,.024,.144,[ink,0x297ab4,0xb23e3a,ink][i])
  part(w-.389,.875,2.64,.084,.055,.134,0x465465)
  wallPicture(sets[0],'world',w-.182,2.999,mid,3.48,1.047,-pi/2)
  wallPicture(sets[1],'clock',w-.229,2.96,2.566,.536,.536,-pi/2)
  sets[1].add(textured(w-.182,2.967,4.276,2.62,.81,-pi/2,1200,364,(g,W,H)=>{
   text(g,'struggle for a better future',54,58,48,'#34363a','left')
   text(g,'将来的你一定会感谢',48,142,95,'#292b2f','left')
   text(g,'现在',42,256,131,'#212328','left')
   text(g,'奋斗',304,256,131,'#c81825','left')
   text(g,'的自己',566,256,131,'#212328','left')
  }))
  for(let z of [1.71,6.38])plant(w-.266,2.483,z,.94)
  for(let s of [-1,1])cyl(w-.923,3.428,mid+s*.85,.012,.34,alum)
  part(w-.923,3.25,mid,.19,.093,2.04,0xe8e5df)
  part(w-.923,3.186,mid,.155,.057,2.004,0xfffffc)
  const lantern=new T.Group();sets[1].add(lantern);lantern.position.set(w-.923,2.815,4.56*fitting)
  function silk(y,r,h,c,x=0,z=0){
   let obj=new T.Mesh(new T.CylinderGeometry(r,r,h,8),new T.MeshBasicMaterial({color:c}))
   obj.position.set(x,y,z);obj.rotation.y=pi/8;lantern.add(obj)
  }
  silk(.228,.006,.23,0xc51e14);silk(0,.15,.426,0xe0070b)
  for(let s of [-1,1]){silk(s*.212,.142,.014,0xf3b32c);silk(s*.224,.076,.016,0x9c0d10)}
  for(let i=0;i<11;i++)silk(-.322,.006,.223-random()*.052,0xcd1018,.04*cos(i*1.7),.04*sin(i*1.7))
  sets[1].add(textured(w-1.067,2.815,4.56,.115,.15,-pi/2,160,208,(g,W,H)=>text(g,'福',80,100,146,'#ffdf64')))
 }
 if(!upper){
 // Shelving and reading corner beside the window.
 let shelf=w-.526
 part(w-.266,1.071,.977,.089,2.08,1.15,0xede9d9)
 for(let y of [.12,.779,1.185,1.6,2.064])part(shelf,y,.976,.545,.049,1.16,paper)
 for(let z of [.407,1.535,.972])part(shelf,1.091,z,.54,2.01,.047,paper)
 for(let z of [.695,1.254]){
  part(shelf-.268,.45,z,.039,.631,.528,0xf3f2ea);part(shelf-.309,.482,z+(z<1?.18:-.18),.057,.127,.031,ink)
  for(let y of [.809,1.215])for(let i=0;i<7;i++){
   let h=.215+random()*.125,q=z-.211+i*.055
   part(shelf-.061,y+h/2,q,.307,h,.051,swatches[(i*5+Math.floor(y*5))%18])
   part(shelf-.217,y+h*.7,q,.008,h*.11,.044,0xffebc2)
  }
 }
 plant(shelf,2.09,.75,1.27);stop(shelf,.97,.57,1.176);shadow(shelf,.97,.95,1.1,.38)
 }
 // Lectern, wooden edging and a lowered top for the teacher's controls.
 const tx=w-1.26,tz=2.84
 part(tx,.533,tz,.711,.985,1.259,0xc4c2b8);part(tx,.121,tz,.75,.145,1.31,0x777973)
 part(tx,1.059,tz,.795,.088,1.376,0xbd752c);part(tx,1.114,tz,.694,.029,1.231,0xe5ddcf)
 for(let z of [tz-.636,tz+.636])part(tx,1.14,z,.788,.116,.057,0xd28d3c)
 part(tx-.361,.71,tz,.034,.443,1.192,0xdedbd3)
 for(let k=0;k<12;k++)part(tx-.36,.285+k*.015,tz,.013,.005,.526,ink)
 part(tx+.09,1.138,tz,.21,.031,.455,0x3d494a)
 for(let i=0;i<5;i++)for(let j=0;j<14;j++)part(tx+.017+i*.036,1.157,tz-.198+.03*j,.025,.008,.023,0x667075)
 part(tx-.236,1.217,tz,.042,.25,.521,0x262c2b,0,0,-.35)
 stop(tx,tz,.821,1.396);shadow(tx,tz,.92,1.32,.59)
 fitting=1
 // School desks and chairs. Six seats per row separated into two banks.
 const bookColors=[0x316c8d,0x736a60,0x879f94,0xd69a63,0x76849a,0x496055]
 for(let row=0;row<5;row++)for(let seat=0;seat<6;seat++){
  let x=2.264+(west?.94:1.279)*row,z=west?(seat<3?1.015:4.5)+.784*(seat%3):(seat<3?1.45:5.063)+.784*(seat%3)
  let offset=(random()-.5)*.084,bx=x-.559+offset,bz=z+(random()-.5)*.082
  // Rolled steel sides, telescoping shafts, end caps and book tray.
  for(let s of [-1,1]){
   let q=z+.322*s
   part(x,.086,q,.52,.057,.056,steel)
   for(let a of [-1,1])part(x+a*.234,.077,q,.075,.073,.063,ink)
   part(x-.012,.281,q,.073,.392,.064,steel)
   part(x,.567,q,.054,.31,.048,0xb2b8b4)
   for(let k=0;k<4;k++)part(x-.031,.506+.029*k,q,.008,.013,.012,ink)
   part(x,.657,q,.459,.146,.03,0x99a29d)
   part(x,.723,q,.477,.044,.046,steel)
   for(let a of [-1,1]){
    let xx=bx+.174*a,zz=bz+.181*s
    cyl(xx,.247,zz,.032,.407,steel);cyl(xx,.057,zz,.045,.046,ink)
   }
   cyl(bx-.173,.616,bz+.181*s,.036,.411,steel)
   part(bx,.423,bz+.18*s,.381,.039,.031,steel)
  }
  part(x,.573,z,.441,.031,.627,steel);part(x+.22,.658,z,.028,.158,.638,0xa7aca7)
  part(x,.758,z,.545,.056,.763,0x788681)
  part(x,.789,z,.534,.026,.749,upper?0xeff0b4:0xd9dfc7)
  part(x+.208,.803,z,.027,.004,.377,0x9daa97)
  part(bx,.461,bz,.407,.044,.457,0x707a75);part(bx,.489,bz,.399,.023,.441,upper?0xe6e6de:0xd8dcc4)
  part(bx-.194,.762,bz,.043,.206,.456,steel,0,0,.12)
  part(bx-.198,.768,bz,.051,.178,.437,upper?0xf9f9f3:0xd9dfce,0,0,.12)
  for(let s of [-1,1])part(bx-.224,.766,bz+.159*s,.008,.018,.018,0x878884)
  shadow(x-.225,z,.925,.68,.32);shadow(bx,z,.504,.426,.236)
  for(let a of [-1,1])for(let s of [-1,1]){
   shadow(x+a*.22,z+s*.32,.128,.068,.5);shadow(bx+a*.174,bz+s*.18,.071,.072,.62)
  }
  // A small number of everyday objects, leaving the aisles unobstructed.
  let j=row*6+seat,c=bookColors[j%6]
  stop(x-.29,z,1.151,.75,.162)
  if(upper)continue
  if(j%4!==2){
   let ang=(random()-.5)*.38
   part(x,.811,z-.065,.256,.015,.344,c,ang)
   part(x,.83,z-.065,.25,.028,.336,paper,ang)
   if(j%3===1){
    part(x,.847,z-.065,.257,.009,.345,c,ang)
    part(x+.053,.853,z-.065,.038,.003,.18,paper,ang)
   }else{
    for(let k=0;k<10;k++)part(x-.096+k*.021,.845,z-.065-(k-5)*.021*sin(ang),.002,.002,.248,0x97a5af,ang)
   }
   part(x-.018,.815,z+.213,.154,.016,.017,ink,.041+j*.024)
  }
  if([1,9,14,17,21,26].includes(j)){
   cyl(x+.162,.937,z+.24,.079,.269,0xd3e1df);cyl(x+.162,.961,z+.24,.083,.089,c);cyl(x+.162,1.082,z+.24,.049,.031,0xae3140)
  }
  if([5,8,12,16,25,27].includes(j)){
   part(bx-.275,.597,bz,.201,.393,.365,0x34424b,0,0,.07)
   part(bx-.368,.557,bz,.091,.246,.313,0x465561)
   for(let s of [-1,1])part(bx-.208,.827,bz+s*.144,.12,.103,.033,0x3e4a51)
  }
 }
 // Downlights and two lanes of three-bladed ceiling fans.
 for(let x of (west?[1.61,4.17,6.73]:[2,5.2,8.4]))for(let z of [1.72,4.16,6.6].map(v=>v*depthRatio)){
  for(let s of [-1,1])cyl(x,3.475,z+s*.457,.014,.202,steel)
  part(x,3.361,z,.178,.064,1.257,0xcdcec7)
  part(x,3.318,z,.149,.039,1.219,0xfffffe)
 }
 for(let x of (west?[2.8,5.49]:[3.49,6.938]))for(let z of [2.512,5.815].map(v=>v*depthRatio)){
  cyl(x,3.322,z,.031,.54,alum);cyl(x,3.487,z,.186,.088,cream)
  cyl(x,3.063,z,.26,.149,cream);cyl(x,3.026,z,.27,.018,steel);cyl(x,2.965,z,.202,.063,paper)
  for(let j=0;j<3;j++){
   let a=j*2*pi/3+.37*x
   part(x+.373*cos(a),3.047,z-.373*sin(a),.557,.027,.125,0xfcfbef,a,.089)
  }
 }
 floor.material.map.needsUpdate=true
 // Instanced meshes have baked soft ambient falloff, local window light and fixture highlights.
 const mat=new T.MeshBasicMaterial()
 mat.customProgramCacheKey=()=>String(w)
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 pt; varying vec3 nn;\n'+s.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  pt=(instanceMatrix*vec4(position,1.)).xyz;
  nn=normalize(mat3(instanceMatrix)*normal);
  `)
  s.fragmentShader='varying vec3 pt; varying vec3 nn;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 n=normalize(nn);
  float tint=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));
  float daylight=1.-smoothstep(.05,5.5,pt.z);
  float fill=.77+.175*n.y-.087*n.z-.063*n.x;
  float rim=min(min(pt.x,${w}-pt.x),min(pt.z,${d}-pt.z));
  float ambient=1.-.19*exp(-max(0.,rim)*4.)-.34*exp(-max(0.,pt.y)*3.);
  float lamps=.04+.065*cos(pt.x*1.9635+2.3)*cos(pt.z*2.575+1.86);
  vec3 illumination=vec3(1.,.996,.98)*(fill+lamps)*ambient+vec3(.18,.22,.27)*daylight+vec3(.06)*(tint-.5);
  if(pt.y>3.28&&pt.y<3.346&&diffuseColor.r>.989)illumination=vec3(1.5,1.5,1.45);
  if(pt.z>${d+.097}&&n.z>.8&&diffuseColor.r>diffuseColor.b*2.1){
   vec2 uv=pt.xy/vec2(.244,.076);
   uv.x+=mod(floor(uv.y),2.)*.5;
   vec2 edge=min(fract(uv),1.-fract(uv));
   float grout=1.-smoothstep(.001,.005,min(edge.x*.244,edge.y*.076));
   diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.21,.91,.82),vec3(.28,.16,.12),grout);
  }
  diffuseColor.rgb*=illumination;
  `)
 }
 const detailObjects=root.children.filter(v=>!shellChildren.has(v)&&!sets.includes(v)),levels=[]
 let high=true
 function detail(on){
  if(high===on)return
  high=on
  for(let [m,n,full] of levels)m.count=on?full:n
  for(let obj of detailObjects)obj.visible=on
  sets.forEach((g,i)=>g.visible=on&&i===style)
 }
 for(let [type,records] of Object.entries(batches)){
  let m=new T.InstancedMesh(geos[type],mat,records.length)
  records.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(col))})
  m.computeBoundingSphere();root.add(m);levels.push([m,shellCounts[type]||0,records.length])
 }
 const local=(x,z)=>[x-originX,z-originZ]
 const world=(x,z)=>[originX+x,originZ+z]
 function inside(x,z){let [u,v]=local(x,z);return u>0&&u<w&&v>0&&v<d}
 function near(x,z){
  let [a,b]=local(x,z)
  return doors.find(o=>Math.hypot(a-o.cx,b-d)<2.86)
 }
 function blocked(x,z){
  let [a,b]=local(x,z)
  if(a<-.45||a>w+.45||b<-.5||b>d+.56)return false
  if(furniture.some(([l,t,r,bottom])=>a>l&&a<r&&b>t&&b<bottom))return true
  for(let o of doors){
   let angle=o.group.rotation.y,ex=o.dir*cos(angle),ez=-o.dir*sin(angle)
   let t=clamp((a-o.hinge)*ex+(b-d)*ez,0,1.156)
   if(Math.hypot(a-o.hinge-t*ex,b-d-t*ez)<.225)return true
  }
  return false
 }
 function toggle(o,x,z){
  if(!o)return false
  let [a,b]=local(x,z)
  if((a-o.hinge)*o.dir>-.21&&b<d+.22&&Math.hypot(a-o.hinge,b-d)<1.4)return false
  o.open=!o.open;return true
 }
 function update(dt){
  let moved=false
  for(let o of doors){
   let current=o.t
   o.t=clamp(o.t+(o.open?1:-1)*dt*1.65,0,1)
   if(current===o.t)continue
   o.group.rotation.y=o.dir*pi/2*o.t*o.t*(3-2*o.t);moved=true
  }
  return moved
 }
 function hit(camera,x,y){
  let ray=new T.Raycaster();ray.setFromCamera({x,y},camera)
  return ray.intersectObjects(doors.map(o=>o.group),true)[0]?.object.userData.door
 }
 return {level,bay,teacherX,aisleZ,detail,decorate,inside,blocked,world,local,near,hit,toggle,update,doors,front,w,d,root}
}
