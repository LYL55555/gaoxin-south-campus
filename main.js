import * as T from './three.js'
import { createClassroom,picture } from './classroom.js'
const $=id=>document.getElementById(id),canvas=$('scene'),pi=Math.PI, sin=Math.sin,cos=Math.cos,V=T.Vector3,clamp=T.MathUtils.clamp
const icons={
cube:'M12 2 22 7.5v10L12 23 2 17.5v-10zM2 7.5 12 13l10-5.5M12 13v10',
walk:'M16 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 13l2-4 5-1 3 4 4 1M12 8l-2 7 5 3 1 4M10 15l-2 4-4 2',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
help:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17h.01',
full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',close:'M5 5l14 14M5 19 19 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
gate:'M2 5h20M4 5v15m16 0V5M2 20h4m12 0h4M8 20V9h8v11',
clock:'M2 21h20M7 21V4l5-2 5 2v17M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 8v1l1 .6M10 21v-6h4v6',
school:'M3 21h18M5 21V4h14v17M9 8h1m4 0h1m-6 4h1m4 0h1M10 21v-5h4v5',
gym:'M2 21V8Q12 1 22 8v13H2M6 20v-9h12v9m-8-9v9m4-9v9',
field:'M2 5h20v14H2zM12 5v14M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 9h3v6H2m20 0h-3V9h3'}
const places=[['校门','gate',91,93,1.57,.135,77,98,9],['钟塔','clock',23,109,1.24,.328,-16,97,32],['教学楼','school',-83,123,-.93,.32,-70,102,17],['食堂','gym',12,24,.68,.145,-28,-24,19],['操场','field',100,-25,1.06,.045,82,-65,1]]
const active=(id,v)=>$(id).setAttribute('aria-pressed',v)
places.forEach(([title,ic],i)=>{
 const btn=document.createElement('button');btn.dataset.i=ic;btn.id='p'+i;btn.textContent=title;btn.onclick=()=>go(i);$('dock').append(btn)
 const pin=document.createElement('button');pin.textContent=i===0?'东门':title;pin.className='pin';pin.id='n'+i;pin.onclick=()=>go(i);$('pins').append(pin)
})
document.querySelectorAll('[data-i]').forEach(b=>{if(b.title)b.setAttribute('aria-label',b.title);b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[b.dataset.i]+'"/></svg>')})
$('help').onclick=()=>$('info').showModal();$('close').onclick=()=>$('info').close()
$('info').onclick=e=>{if(e.target===$('info')&&e.offsetX<0)$('info').close()}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,2000)
const ctx=canvas.getContext('webgl2',{antialias:true,alpha:false})
if(!ctx){window.onerror=()=>true;$('loading').innerHTML='需要 WebGL 2 才能浏览三维校园<br>请在 Safari 或 Chrome 中开启硬件加速后重新打开。';throw Error('请在 Safari 或 Chrome 中开启 WebGL 2。')}
const r=new T.WebGLRenderer({canvas,context:ctx,antialias:true})
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
const sun=new T.DirectionalLight(0xfff1e8,2.58)
scene.add(sun,new T.HemisphereLight(0xe6f1ff,0xe0ced0,1.29))
sun.position.set(108,171,145);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-214,right:214,top:210,bottom:-210,near:1,far:540})
sun.shadow.mapSize.setScalar(innerWidth<850?2048:4096);sun.shadow.bias=-.00014;sun.shadow.normalBias=.075
scene.background=new T.Color('#e4edf4');scene.fog=new T.Fog('#e5eef5',430,800)
const sky=new T.Mesh(new T.SphereGeometry(1900,28,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec3 p;void main(){float h=clamp(normalize(p).y*1.8,0.,1.);gl_FragColor=vec4(mix(vec3(.905,.934,.965),vec3(.385,.68,.921),pow(h,.62)),1.);}' }))
scene.add(sky)
let seed=9513;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const W=0xfaf8f3,B=0xe9e5de,G=0x70849a,S=0xabb8bf,D=0x343f49,M=0xd3d9dc,R=0xc5cbd0,H=0x918a82,L=0xe0e6e9
const brick=new Map([[B,0xc88669],[W,0xf8f4e9],[G,0x354451],[M,0xe4cfba],[H,0x976552],[R,0xaba49d],[0xb5c9ac,0x748950],[0x9fb9a0,0x59805c],[0xc4d1ad,0x93ad64],[0x95ad93,0x54805d],[0xd8cebe,0xe3dacf]])
const geo={box:new T.BoxGeometry(),pole:new T.CylinderGeometry(.46,.5,1,10),ball:new T.IcosahedronGeometry(.5,1),leaf:new T.IcosahedronGeometry(.5,1),simple:new T.IcosahedronGeometry(.5,0),rim:new T.TorusGeometry(.23,.023,5,18),dome:new T.SphereGeometry(.5,22,12,0,pi*2,0,pi/2)}
const batches={},blocks=[],footprints=[],tmp=new T.Object3D()
function shape(kind,x,y,z,w,h,d,c,ry=0,rx=0,rz=0,cast=true){
 tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
 const k=kind+(cast?'':'_');(batches[k]??={kind,cast,items:[]}).items.push([tmp.matrix.clone(),c])
}
const box=(x,y,z,w,h,d,c=B,ry=0,rx=0,rz=0,cast=true)=>shape('box',x,y,z,w,h,d,c,ry,rx,rz,cast)
const post=(x,y,z,w,h,c)=>shape('pole',x,y,z,w,h,w,c)
function block(x,z,w,d,pad=.34){blocks.push([x-w/2-pad,z-d/2-pad,x+w/2+pad,z+d/2+pad])}
function mass(x,z,w,d,h,c=B){box(x,h/2,z,w,h,d,c);block(x,z,w,d);footprints.push([x,z,w,d])}
function beam(a,b,w,c,kind='box'){
 let A=new V(...a),Y=new V(...b).sub(A),len=Y.length();tmp.position.copy(A).addScaledVector(Y,.5);tmp.scale.set(w,len,w);tmp.quaternion.setFromUnitVectors(new V(0,1,0),Y.normalize());tmp.updateMatrix();(batches[kind]??={kind,cast:true,items:[]}).items.push([tmp.matrix.clone(),c])
}
// World-space grain, masonry joints and window gradient fade out at distance.
function surface(kind){
 const mat=new T.MeshLambertMaterial()
 if(kind!=='box'&&kind!=='leaf')return mat
 mat.customProgramCacheKey=()=>kind
 mat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 wp; varying vec3 tint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 wp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 tint=instanceColor;
 #include <project_vertex>
 `)
 shader.fragmentShader='varying vec3 wp; varying vec3 tint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float fine=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));
 float falloff=1.-smoothstep(15.,100.,distance(wp,cameraPosition));
 diffuseColor.rgb*=1.+(fine-.5)*.055*falloff;
 ${kind==='leaf'?`
 float leaves=sin(9.*wp.x+wp.z*7.)*sin(12.*wp.y-wp.x*8.)*cos(8.*wp.z+wp.y*19.);
 float flecks=fract(sin(dot(floor(wp*11.),vec3(7.43,6.27,3.517)))*913.41);
 float mask=leaves*.65+flecks;
 if(mask<.27*falloff)discard;
 diffuseColor.rgb*=(.65+.28*smoothstep(2.,9.,wp.y))+(.57*leaves+(flecks-.5)*.89+(fine-.5)*.26)*falloff;
 `:`
 if(tint.r>tint.b*1.6 && tint.r>.37){
 vec2 v=vec2((wp.x+wp.z)/.31,wp.y/.102);
 vec2 delta=fwidth(v);
 v.x+=.5*mod(floor(v.y),2.);
 vec2 joint=1.-smoothstep(vec2(0.),.04+delta,abs(fract(v)-.5));
 float f=fract(sin(dot(floor(v),vec2(3.213,1.613)))*901.);
 float mixv=(f-.5)*.16+.18*max(joint.x,joint.y);
 diffuseColor.rgb*=1.+mixv*(1.-smoothstep(.15,1.2,delta.y));
 }
 if(tint.b>tint.r*1.22 && tint.r<.3){
 diffuseColor.rgb*=.78+.30*smoothstep(0.,20.,wp.y)+.13*sin(wp.y*1.645);
 }
 diffuseColor.rgb*=.80+.2*smoothstep(0.,1.4,wp.y);
 `}
 `)
 }
 return mat
}
function build(){
 // Bin by courtyard and storey band. Frustum culling no longer submits the entire city from a desk.
 const original=Object.entries(batches)
 for(let [key,b] of original){
  delete batches[key]
  for(let entry of b.items){
   let e=entry[0].elements
   let u=key+'|'+Math.floor((e[12]+6)/33)+'|'+Math.floor((e[14]+4)/34)+'|'+(e[13]<5?0:1)
   ;(batches[u]??={kind:b.kind,cast:b.cast,items:[]}).items.push(entry)
  }
 }
 const mats={}
 for(const b of Object.values(batches)){
 let g=geo[b.kind];const obj=b.obj=new T.InstancedMesh(g,mats[b.kind]??=surface(b.kind),b.items.length)
 b.items.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,new T.Color(c))})
 obj.castShadow=b.cast;obj.receiveShadow=true;obj.computeBoundingSphere();scene.add(obj)
 b.bounds=obj.boundingSphere
 }
}
function sign(str,x,y,z,w,h,ang=0,col='#8a7041'){
 let a=document.createElement('canvas');a.width=1024;a.height=Math.min(1024,Math.max(68,Math.round(1024*h/w)))
 let c=a.getContext('2d');c.fillStyle=col;c.font='bold '+Math.floor(a.height*.94)+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
 let t=[...str];t.forEach((s,i)=>c.fillText(s,(i+.5)*1024/t.length,a.height*.5,978/t.length))
 let tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace
 let q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));q.position.set(x,y,z);q.rotation.y=ang;scene.add(q)
}
function garden(x,z,w,d){
 box(x,.14,z,w,.28,d,M);box(x,.32,z,w-.33,.14,d-.33,0xb5c9ac);block(x,z,w,d,.1)
}
const foliage=[0xb5c9ac,0x9fb9a0,0xc4d1ad,0x95ad93,0xab9aa5,0x788a72]
;[0x446337,0x315039,0x738541,0x284637,0x412333,0x243d30].forEach((v,i)=>brick.set(foliage[i],v))
const attr=geo.leaf.attributes.position
for(let i=0;i<attr.count;i++){
 let a=attr.getX(i),b=attr.getY(i),c=attr.getZ(i),k=1+.2*sin(a*41+b*72+c*97)
 attr.setXYZ(i,a*k,b*k,c*k)
}
geo.leaf.computeVertexNormals()
function tree(x,z,s=1,slim=false,type=-1){
 const size=s*(.88+rand()*.25),u=rand()*pi,c=type<0?Math.floor(rand()*4):type,spread=size*(slim?.54:1)
 post(x,1.64*size,z,size*.34,3.3*size,H);block(x,z,.28,.28,.22)
 for(let j=0;j<6;j++){
 let a=u+j*2.4,l=(j==0?.2:1.2+rand()*1.22)*spread,X=x+l*cos(a),Z=z+l*sin(a),y=size*(j==0?7:4.5+rand()*1.9)
 let knee=[x+l*.52*cos(a+.29),y*.68,Z*.54+z*.46]
 beam([x,(1.75+rand())*size,z],knee,.178*size,H,'pole');beam(knee,[X,y,Z],.09*size,H,'pole')
 for(let k=0;k<4;k++){
 let b=a+k*2.1,v=(k?.95:0)*spread,t=(k?1.45+rand()*.85:3.4)*size
 shape('leaf',X+v*cos(b),y+(k?rand()*1.96-1:0)*size,Z+v*sin(b),t,t*(slim?1.39:.85),t*.94,foliage[c===4?4:k==1&&c!==5?1:c],b,rand(),rand())
 }}
}
function bush(x,z,s=.8,c=0,base=.3){
 for(let k=0;k<4;k++)shape('leaf',x+cos(k*1.7)*.38*s,base+s*.48,z+sin(k*1.7)*.44*s,s,s*(.8+rand()*.6),s,foliage[c],k,.4)
}
function palm(x,z,h=6){
 post(x,h*.5,z,.42,h,H);block(x,z,.4,.4)
 for(let j=0;j<22;j++){
 let a=j*2.4,d=1.7+rand(),v=rand()*1.8-.45
 let point=(t)=>[x+cos(a)*d*t,h+v*t+1.14*sin(t*pi)-.82*t*t,z+sin(a)*d*t]
 for(let k=0;k<4;k++){
 const p=point(k*.25),q=point((k+1)*.25)
 beam(p,q,.068,foliage[1])
 let b=Math.atan2(q[1]-p[1],d/4)
 shape('simple',(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,d*.38/cos(b),.19,k===3?.34:.72,foliage[j%4],-a,0,b)
 }}
}

function row(x,z,X,Z,n,s=1,sl=false){for(let i=0;i<n;i++){let t=i/(n-1);tree(x+(X-x)*t,z+(Z-z)*t,s,sl)}}
function grid(x,z,width,h,bottom=0,dir=0,n=6,m=5){
 const add=(a,b,w,y,d,c,o)=>box(x+cos(dir)*a+sin(dir)*o,bottom+b,z-sin(dir)*a+cos(dir)*o,w,y,d,c,dir,0,0,false)
 add(0,h/2,width,h,.1,G,0)
 for(let i=0;i<=n;i++)add(width*(i/n-.5),h/2,.09,h,.14,M,.055)
 for(let i=0;i<=m;i++)add(0,h*i/m,width,.08,.14,M,.055)
}
function school(x,z,w,d,n,bal=0,green=false,wing=false){
 const F=3.83,h=F*n,nb=Math.round(w/(wing?3.6:5.9)),b=(w-1)/nb
 mass(x,z,w,d,h);box(x,.29,z,w+.2,.58,d+.2,R)
 box(x,h+.06,z,w+.38,.22,d+.38,W)
 box(x,h+.2,z,w-.47,.16,d-.5,green?0xb5c9ac:R)
 for(let side of [-1,1]){
 const front=z+side*d/2,arc=side===bal,l=arc?2.35:0
 box(x,h+.52,front-.14*side,w,.93,.26,B)
 box(x,h+.98,front-.14*side,w+.1,.13,.34,W)
 box(x+side*(w/2-.12),h+.53,z,.24,.92,d,B)
 if(!wing)grid(x+side*(w/2+.014),z,Math.min(3.25,d*.43),h-1,.52,side*pi/2,3,n*2)
 if(arc){
 for(let j=0;j<=nb;j++){let X=x-w/2+.5+j*b;box(X,h/2,front+side*2.12,.52,h,.52,B);block(X,front+side*2.12,.52,.52)}
 box(x,h+.27,front+side*1.15,w,1.27,2.5,B)
 box(x,h-.12,front+side*2.42,w,.19,.06,W)
 }
 for(let j=0;j<n;j++){
 const y=F*j
 if(arc){
 box(x,y+.1,front+side*1.19,w,.21,2.48,M)
 box(x,y+1.22,front+side*2.29,w,.075,.08,D)
 box(x,y+1,front+side*2.29,w,.04,.065,S)
 }else box(x,y+.12,front+.065*side,w,.13,.18,M)
 for(let i=0;i<nb;i++){
 let X=x-w/2+.5+(i+.5)*b,door=arc&&i%2===0||!arc&&j===0&&i===Math.floor(nb/2),ww=b*(wing?.59:.79),wh=door?2.85:1.91,cy=y+(door?1.45:1.96)
 let obj=(xx,yy,wd,ht,dp,c,off)=>box(X+xx,yy,front+side*off,wd,ht,dp,c,0,0,0,false)
 obj(0,cy,ww+.2,wh+.23,.11,W,.04);obj(0,cy,ww,wh,.09,i%3===1?0x8496a4:G,.112)
 obj(0,cy+.43,ww,.065,.08,M,.18)
 const bars=wing?2:4
 for(let k=1;k<bars;k++)obj(ww*(k/bars-.5),cy,.066,wh,.09,M,.18)
 if(arc){
 obj(0,y+.54,b*.67,.9,.22,B,2.28)
 for(let k=-1;k<=1;k++)obj(k*b*.35,y+.75,.05,.95,.075,D,2.3)
 }else if(!wing){
 obj(-b/2,cy,.37,F,.39,B,.16)
 if(i%2&&j){obj(.47*b,y+1.08,.68,.57,.37,W,.5);obj(.47*b,y+1.08,.55,.42,.04,S,.704)}
 }
 }
 }
 }
 if(!green)for(let k=-1;k<=1;k+=2){box(x+k*(w/2-3.2),h+1,z,4.3,2,d*.68,B);box(x+k*(w/2-3.2),h+2.05,z,4.6,.16,d*.72,W)}
}
// West reference image, north up. Shared crop origin y=430. East crop x+451, y-12.
const X=u=>(u-594)/5.15,Z=v=>(v+58.55)/5.15,F=3.83
const links=[
 [[242,98],[242,166],[184,166],[184,281]],
 [[184,281],[184,337],[115,337],[115,462]],
 [[115,462],[115,552],[46,552],[46,595]],
 [[531,98],[531,298]],
 [[496,298],[496,387],[449,387],[449,480]],
 [[449,480],[449,575]]
]
const galleries=[
 [[207,98],[531,98]],
 [[145,281],[297,281],[297,298],[531,298]],
 [[88,462],[203,462],[203,480],[462,480]],
 [[28,615],[451,615]],
 [[418,615],[418,594],[604,594]]
]
const runs=[],decks=[],wallSpans=[],posts=[]
function outlinePath(pts,w,isLink){
 for(let i=1;i<pts.length;i++){
 const [a,b]=pts[i-1],[c,d]=pts[i],r=w/2
 decks.push([Math.min(a,c)-r,Math.min(b,d)-r,Math.max(a,c)+r,Math.max(b,d)+r])
 runs.push([X(a),Z(b),X(c),Z(d),r/5.15,isLink])
 }}
links.forEach(p=>outlinePath(p,20,true))
galleries.slice(0,3).forEach(p=>outlinePath(p,16,false))
const outdoorCount=decks.length
galleries.slice(3).forEach(p=>outlinePath(p,16,false))
outlinePath([[46,595],[46,615]],18,false)
outlinePath([[449,575],[449,615]],18,false)
decks.length=outdoorCount
wallSpans.push([454,82,105],[605,36,56],[585,439,459])
runs.push([X(449),97,-19.45,97,3.48,false])
const upper=(x,z)=>!posts.some(([u,v])=>Math.abs(x-X(u))<.52&&Math.abs(z-Z(v))<.52)&&runs.some(([a,b,c,d,r])=>Math.hypot(x-clamp(x,Math.min(a,c),Math.max(a,c)),z-clamp(z,Math.min(b,d),Math.max(b,d)))<r-.57)
function pillar(u,v,w=.61){
 if(u===211&&v>=429&&v<=472)return
 if(u===125&&v>=416&&v<=454)u=123.35
 if(posts.some(([a,b])=>Math.hypot(u-a,v-b)<3.2))return
 posts.push([u,v]);const x=X(u),z=Z(v)
 mass(x,z,w,w,12.6,B);box(x,.24,z,w+.09,.48,w+.09,0x837871)
}
function plate(a,b,c,d,y,h,col){
 box(X((a+c)/2),y,Z((b+d)/2),(c-a)/5.15,h,(d-b)/5.15,col)
}
// Split deck into disjoint strips. Only the outside perimeter gets rails or fascia.
function spans(xs){return Array.from(new Set(xs)).sort((a,b)=>a-b)}
const U=spans(decks.flatMap(([a,b,c,d])=>[a,c])),Vv=spans(decks.flatMap(([a,b,c,d])=>[b,d]))
const insideDeck=(u,v)=>decks.some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d)
const faces={}
function edge(horizontal,v,a,b,side){(faces[[horizontal,v,side]]??=[]).push([a,b])}
for(let i=1;i<U.length;i++)for(let k=1;k<Vv.length;k++){
 let a=U[i-1],c=U[i],b=Vv[k-1],d=Vv[k],u=(a+c)/2,v=(b+d)/2
 if(!insideDeck(u,v))continue
 for(let j=1;j<=3;j++)plate(a,b,c,d,j*F-.145,.29,j===3?0xb5a599:0xd8cebe)
 if(!insideDeck(u,b-.5))edge(1,b,a,c,-1)
 if(!insideDeck(u,d+.5))edge(1,d,a,c,1)
 if(!insideDeck(a-.5,v))edge(0,a,b,d,-1)
 if(!insideDeck(c+.5,v))edge(0,c,b,d,1)
}
function rail(horizontal,pos,a,b,dir){
 const L=(b-a)/5.15
 if(L<.12||(!horizontal&&pos===211&&a>=454&&b<=472))return
 const add=(t,y,w,h,d,c,off=0,cast=true)=>horizontal?box(X(a)+t,y,Z(pos)+off*dir,w,h,d,c,0,0,0,cast):box(X(pos)+off*dir,y,Z(a)+t,d,h,w,c,0,0,0,cast)
 let classroom=horizontal&&dir>0&&[106,289,306,470,488].includes(pos)||(!horizontal&&pos===195&&a>=470&&b<=490)
 // The outer edge has recessed metal grilles between the brick panels.
 const longFace=horizontal&&pos===488&&dir>0&&a===195&&b===439
 if(longFace){
  for(let [left,right] of [[195,211],[211,254],[254,297],[297,340],[340,383],[383,426],[426,439]])rail(true,pos,left,right,dir)
  return
 }
 const schoolRail=classroom&&((horizontal&&[470,488].includes(pos))||!horizontal&&pos===195)
 if(schoolRail){
  const spans=L>10?2:1,span=L/spans
  for(let i=0;i<=spans;i++){
   const u=horizontal?a+i*(b-a)/spans:pos,v=horizontal?pos:a+i*(b-a)/spans
   pillar(u,v,.69)
   if(!horizontal||i===0||b===439)add(i*span,13.91,.69,3.27,.69,B)
  }
  for(let j=1;j<=3;j++){
   const base=j*F
   add(L/2,base-.171,L,.442,.32,B)
   for(let k=0;k<spans;k++){
    const off=k*span
    const sections=span>5?[[0,.205],[.318,.682],[.795,1]]:[[0,.245],[.755,1]]
    add(off+span/2,base+.087,span,.17,.213,B)
    for(let [l,r] of sections){
     let mid=off+(l+r)*span/2,width=(r-l)*span
     add(mid,base+.48,width,.855,.275,B,.048)
     add(mid,base+.919,width+.008,.041,.31,0xb5816b,.048)
    }
    // Exposed grille over a low brick sill. The outer edge of the slab
    // drops at each grille, as seen from the courtyard.
    if(span>5)for(let center of [.262,.738]){
     let u=off+span*center
     add(u,base-.244,span*.126,.61,.369,B,.018)
     add(u,base+.169,span*.113,.026,.271,0x8f7365,.037)
     add(u,base+.363,span*.114,.027,.039,0x80746d,-.028)
    }
    const spacing=span/Math.ceil(span/.242)
    for(let i=1;i*spacing<span-.025;i++){
     const q=i*spacing/span,inGap=!sections.some(([l,r])=>q>=l&&q<=r)
     add(off+i*spacing,base+(inGap?.721:1.13),.024,inGap?1.11:.375,.028,0x777779,-.028,false)
    }
   }
   add(L/2,base+.965,L,.032,.039,0x7b7d7e,-.028)
   add(L/2,base+1.31,L,.055,.062,0x939598,-.028)
  }
  return
 }
 let n=Math.max(1,Math.round(L/(classroom?8.45:7.7)))
 if(pos===488&&L>30)n=4
 if((pos===439||pos===459)&&a>=480)n=2
 let l=L/n
 for(let k=0;k<=n;k++){
 let t=a+(b-a)*k/n
 if(L>2.4)pillar(horizontal?t:pos,horizontal?pos:t,classroom?.73:.6)
 }
 for(let j=1;j<=3;j++){
 const y=F*j
 add(L/2,y-.17,L,.46,.32,B)
 if(j===3&&!classroom){
 add(L/2,y+.57,L,1.28,.29,B);add(L/2,y+1.23,L,.08,.35,M)
 add(L/2,y+1.57,L,.062,.061,D)
 for(let k=.1;k<L;k+=1.28)add(k,y+1.39,.04,.41,.04,D)
 }
 else {
 for(let k=0;k<n;k++){
 let t=l*k
 if(classroom){
 for(let [mid,w] of [[.104,.22],[.5,.4],[.896,.22]])add(t+mid*l,y+.41,l*w,.93,.28,B,.045)
 add(t+l/2,y+.13,l,.29,.18,B)
 }else if(l>2)add(t+l*.5,y+.41,Math.min(1.45,l*.4),.93,.25,B)
 }
 for(let h of (classroom?[.91,1.35]:[.32,.64,.95,1.32]))add(L/2,y+h,L,.053,.057,0x91908a,-.013)
 const count=Math.ceil(L/(classroom?.3:1.24))
 for(let k=0;k<=count;k++)add(k*L/count,y+.77,.035,1.14,.035,0x757471,-.025,false)
 }
 }
 if(classroom)for(let k=0;k<=n;k++)add(k*l,13.41,.73,F,.69,B)
}
// Carve the outside wall of each classroom around real window and door openings.
function door(x,z,y,side,label){
 const trim=0xb7b8b3, enamel=0xe3ded3
 const add=(a,b,w,h,d,c,off=0)=>box(x+a,y+b,z+side*off,w,h,d,c)
 add(0,1.19,1.21,2.36,.075,enamel,-.073)
 for(let s of [-1,1]){
 add(s*.633,1.38,.084,2.76,.185,trim)
 add(s*.272,1.72,.045,.56,.04,0x9da29f,-.019)
 }
 for(let h of [2.35,2.77])add(0,h,1.34,.08,.18,trim)
 add(0,2.55,1.17,.34,.065,G,-.051)
 add(0,1.72,.51,.52,.044,0x2e4147,-.014)
 for(let h of [1.44,2])add(0,h,.56,.039,.04,trim,-.016)
 add(.43,1.01,.085,.24,.069,D,-.003)
 add(.357,1.055,.213,.04,.048,0xd9d7cb,.047)
 add(0,.14,1.15,.185,.027,0xa6a8a4,-.021)
 for(let h of [.34,1.16,2.11])add(-.563,h,.047,.115,.04,D,-.022)
 add(0,.039,1.32,.075,.32,0x88837b)
 if(label){
  add(0,2.558,1.04,.344,.055,0x30536a,.113)
  sign(label,x,y+2.558,z+side*.154,label.length*.264,.244,0,'#f7f6ea')
  return
 }
 add(.98,1.79,.43,.214,.079,0x41576b,.115)
 for(let k=-2;k<=2;k++)add(.98+.049*k,1.78,.026,.052,.086,M,.119)
}
let room
const rooms=[[],[],[],[]]
function currentRoom(x,z,k){
 if(x<X(211))return rooms[k][x<X(168)?4:3]
 return rooms[k][clamp(Math.floor((x-X(211))/(53.75/5.15)),0,2)]
}
function course(a,c,back,front,nb,side=1,green=false){
 const lo=X(a),hi=X(c),z=Z(front),zz=Z(back),w=hi-lo,x=(lo+hi)/2,d=Math.abs(z-zz),b=w/nb,h=F*4
 const face=(u,y,W,H,c=B,dp=.2,off=0)=>box(u,y,z+side*off,W,H,dp,c)
 if(green){
  mass(lo+3.5*b,(z+zz)/2-.13,b,d-.26,h)
  footprints.push([lo+1.5*b,(z+zz)/2,3*b,d])
  for(let j=0;j<4;j++)for(let k=0;k<3;k++)rooms[j].push(createClassroom(scene,lo+k*b,zz,b,d,j,k,F))
  room=rooms[0][1]
 }else mass(x,(z+zz)/2-side*.13,w,d-.26,h)
 wallSpans.push([front,a,c])
 box(x,h+.09,(z+zz)/2,w,.19,d,green?0x64773d:0xaaa29e)
 for(let j=0;j<4;j++){
 let y=j*F
 for(let u=lo+.78;u<hi;u+=.78)face(u,y+.026,.009,.009,0x888078,2.9,1.55)
 for(let v of [.42,1.19,1.96,2.73])face(x,y+.025,w,.013,0x8d8681,.011,v)
 if(!green)face(x,y+.14,w,.24,0x756d6a,.11,.123)
 else for(let i of [3])face(lo+(i+.5)*b,y+.14,b,.24,0x756d6a,.11,.123)
 face(x,y+3.33,w,1.03,B,.32,-.07)
 if(!green)face(x,y+.1,w,.2,0x8a8179,.29,-.04)
 else for(let i of [3])face(lo+(i+.5)*b,y+.1,b,.2,0x8a8179,.29,-.04)
 for(let k=0;k<nb;k++){
 let cx=lo+b*(k+.5),a0=cx-b/2,doorX=a0+1.05, winL=a0+2.45,winR=a0+b-.46,mid=(winL+winR)*.5
 if(green&&k<3){
  face(cx,y+F-.24,b,.43,M,2.98,1.47)
  continue
 }
 if(green&&k===nb-1){
  const third=b/3
  for(let p=0;p<3;p++){
   let u=hi-third*(p+.5)
   for(let j of [-1,1])face(u+j*(third+1.34)/4,y+1.41,(third-1.34)/2,2.82)
   door(u,z,y,side,['女厕','男厕','办公室'][p])
   grid(u,zz-.06,1.95,1.18,y+1.63,pi,3,1)
  }
  face(cx,y+F-.24,b,.43,M,2.98,1.47)

  continue
 }
 face(a0+.19,y+1.42,.38,2.83)
 door(doorX,z,y,side)
 face(a0+2.085,y+1.42,.73,2.84)
 face(a0+b-.23,y+1.42,.46,2.84)
 face(mid,y+.47,winR-winL,.94)
 face(mid,y+1.87,winR-winL,1.91,j%2?0x43565d:0x354957,.085,-.08)
 for(let m=0;m<=4;m++)face(winL+(winR-winL)*m/4,y+1.86,.061,1.92,0xb2b6b4,.13,.014)
 for(let m of [.94,2.29,2.77])face(mid,y+m,winR-winL,.064,0xc5c6c1,.12,.036)
 face(mid,y+.893,winR-winL+.15,.092,M,.4,.07)
 grid(cx,zz-side*.06,b*.78,2.05,y+.93,side==1?pi:0,5,2)
 face(cx,y+F-.24,b,.43,M,2.98,1.47)
 face(cx,y+F-.49,1.26,.08,0xf7f2dd,.22,1.5)
 }
 }
 const extent=16/5.15
 for(let j of [0,1,2,3]){
 face(x,F*j-.023,w,.084,j===0?0xb2a69e:0xafa298,extent,extent/2)
 }
 face(x,15.35,w,.38,B,extent,extent/2)
 face(x,16.03,w,1.76,B,.32,extent)
 face(x,15.62,w,.23,M,.34,extent+.02)
 face(x,16.95,w,.065,0x91887d,.41,extent)
 face(x,17.14,w,.043,D,.05,extent-.15)
 for(let q=lo;q<hi;q+=2.44)face(q,17,.041,.32,D,.046,extent-.15)
 box(x,15.73,zz,w,.88,.23,B)
 if(green){
 box(x,15.51,z+1.26,w,.15,2.84,0x536637)
 for(let k=0;k<670;k++)shape('simple',lo+rand()*w,15.55,zz+.48+rand()*(d+1.52),.64+rand(),.19+rand()*.35,1.02,foliage[k%4],rand())
 for(let i=0;i<6;i++)box(lo+3.1+i*w/6,15.83,z-.3,1.02,.23,.8,M)
 for(let i of [-57,-42,-38,-35]){post(i,17.3,zz+.74,.1,3.7,D);box(i,18.08,zz+.85,.61,2.21,.35,W);box(i,15.93,zz+.82,1.3,1.1,1.31,M)}
 for(let i of [0,1,2])box(x,15.78,zz+.33+i*.26,w,.13,.12,D)
 sign('教书育人',-49.6,16.21,z+extent+.204,9.8,1.24,0,'#653920')
 sign('教书育人',-49.64,16.247,z+extent+.263,9.8,1.24,0,'#ffce67')
 }
}
function closedEnd(a,c,b,d){
 let w=X(c)-X(a),x=X((a+c)/2)
 mass(x,Z((b+d)/2),w,Z(d)-Z(b),F*4)
 wallSpans.push([d,a,c])
 for(let j=0;j<4;j++){
  for(let q=0,n=Math.max(1,Math.round(w/4));q<n;q++)for(let side of [-1,1])
   grid(X(a)+(q+.5)*w/n,Z(side>0?d:b)+side*.055,w/n*.71,1.8,j*F+1,side>0?0:pi,3,2)
  box(x,j*F+3.58,Z(d)+1.53,w,.4,3.08,M)
 }
 plate(a,b,c,d+16,15.43,.24,R)
 box(x,16.04,Z(d+16),w,1.24,.26,B)
}
closedEnd(201,232,47,90);course(252,521,33,90,6)
closedEnd(145,174,226,273);course(194,289,226,273,2);course(305,486,244,290,4)
course(211,426,429,472,4,1,true)
// The two bays on the short west wing stop at the through gallery.
// Bay 3 is next to the turn, bay 4 is next to the west link.
{
 const width=X(168)-X(125),depth=Z(454)-Z(416)
 wallSpans.push([454,125,211])
 footprints.push([X(168),Z(435),2*width,depth])
 for(let j=0;j<4;j++){
  for(let bay of [3,4]){
   const start=X(bay===3?168:125)
   rooms[j].push(createClassroom(scene,start,Z(416),width,depth,j,bay,F))
  }
  plate(125,453.5,211,454.55,j*F+3.313,1.034,B)
  plate(125,454,211,470,j*F+3.61,.402,M)
 }
 plate(125,416,211,470,15.43,.24,R)
 plate(125,469.2,195,470.8,16.02,1.75,B)
 plate(125,416,211,417,15.79,.65,B)
}
for(let [a,b,c,d] of [[211,416,228,429],[426,429,439,471]]){
 mass(X((a+c)/2),Z((b+d)/2),X(c)-X(a),Z(d)-Z(b),15.32)
}
wallSpans.push([472,426,439])
plate(60,632,371,707,15.78,.84,0x979ea5)
for(let u=62;u<371;u+=5)plate(u,633,u+.4,706,16.24,.085,S)
for(let [a,b,c,d] of [[233,36,251,88],[175,218,193,270],[106,400,124,452],[520,34,564,86],[428,431,438,469],[487,247,520,287]]){
 plate(a,b,c,d,15.89,1.08,0xb4a699)
}
for(const [key,segments] of Object.entries(faces)){
 const [hz,pos,side]=key.split(',').map(Number),runs=[]
 for(let [a,b] of segments.sort((m,n)=>m[0]-n[0])){
 let prev=runs.at(-1)
 if(prev&&prev[1]===a)prev[1]=b;else runs.push([a,b])
 }
 for(let [a,b] of runs){
 let rest=[[a,b]]
 // Stop at the masonry wall opposite the clock and leave both junctions open.
 if(!hz&&pos===439)rest=rest.flatMap(([s,e])=>[[s,Math.min(e,429)],[Math.max(s,472),e]].filter(([i,j])=>j>i))
 if(!hz&&pos===125)rest=rest.flatMap(([s,e])=>[[s,Math.min(e,416)],[Math.max(s,454),e]].filter(([i,j])=>j>i))
 if(!hz&&pos===459)rest=rest.flatMap(([s,e])=>[[s,Math.min(e,423)],[Math.max(s,459),e]].filter(([i,j])=>j>i))
 if(hz)for(let [v,l,r] of wallSpans)if(v===pos)rest=rest.flatMap(([s,e])=>[[s,Math.min(e,l)],[Math.max(s,r),e]].filter(([i,j])=>j>i))
 for(let [s,e] of rest)rail(hz,pos,s,e,side)
 }}
// The west return continues around the short setback, not through the classrooms.
for(let [u,v] of [[195,488],[211,488],[211,470],[426,488],[126,470],[195,470],[305,306],[289,289],[438,489],[459,490],[438,565],[459,565]]){
 if(v===470&&u===211||v===488&&u===211||v===488&&u===426||v===470&&u===126)continue
 let top=v>489?12.6:15.5
 if(!posts.some(([a,b])=>Math.hypot(u-a,v-b)<2.5))pillar(u,v,.64)
 if(top>14&&v!==488&&v!==470)box(X(u),13.91,Z(v),.64,3.37,.64,B)
}
plate(195,454,212,488,15.31,.37,B)
for(let k=0;k<4;k++){
 box(X(211)-.128,F*k+1.89,Z(463),.24,3.78,18/5.15,B)
}
plate(426,449,460,486,15.31,.36,B)
plate(428,420,459,450,15.55,.42,B)
for(let u of [425,460])for(let v of [421,469]){
 box(X(u),13.51,Z(v),.43,3.89,.41,B)
}
plate(125,469.15,195,470.85,15.61,.23,M)
plate(194.5,470,196,488,16.03,1.76,B);plate(194,470,196,488,15.61,.23,M)
plate(195,487,212,489,16.03,1.76,B);plate(195,487,212,489,15.61,.23,M)
for(let u of [115,184,242,531,496,449]){let v=u===115?416:u===184?230:u===242?51:u===531?46:u===496?252:419
 for(let j of [-1,1])pillar(u===115&&j===1?123.35:u+9*j,v)
 plate(u-10,v-5,u+10,v+27,15.31,.37,B)
}
for(let [a,b,c,d] of [[125,455,195,470],[211,472,426,488],[194,273,289,289],[305,290,486,306],[252,90,521,106]])for(let i=a;i<=c;i+=34){
 let x=X(i),z=Z(d-1)
 post(x,7.61,z,.114,15.22,0x8e837d)
 for(let y of [.45,4.22,8.07,11.91,14.72])post(x,y,z,.153,.06,D)
}
// Continue the same finish to both stair landings. Keep the top of the open bridges uncovered.
{
 function finish(u1,v1,u2,v2,base,across,covered=true){
  const len=(across?u2-u1:v2-v1)/5.15
  const wide=(across?v2-v1:u2-u1)/5.15
  const x=X((u1+u2)/2),z=Z((v1+v2)/2)
  const inset=(t,s,y,a,b,c,col)=>box(x+(across?t:s),base+y,z+(across?s:t),across?a:b,c,across?b:a,col)
  inset(0,0,.031,len,wide,.026,0xe3dfd7)
  for(let i=.72;i<len;i+=.72)inset(i-len/2,0,.045,.006,wide,.003,0xafa89d)
  for(let i=0;i<wide/2-.18;i+=.67)for(let sign of (i?[1,-1]:[1]))inset(0,sign*i,.045,len,.006,.003,0xb2ab9f)
  if(covered){
   inset(0,0,3.36,len,wide,.078,0xfdf8f2)
   const m=Math.max(1,Math.round(len/4.2))
   for(let i=0;i<m;i++){
    let dx=(i+.5)*len/m-len/2
    let xx=x+(across?dx:0),zz=z+(across?0:dx)
    post(xx,base+3.286,zz,.423,.064,0xacaaa2);post(xx,base+3.244,zz,.369,.033,0xfffbee)
   }
  }
 }
 for(let j=0;j<4;j++){
  let y=F*j
  finish(459,423.5,493.8,458.5,y,true)
  finish(439,416,459,472,y,false)
  finish(426,472,470,488,y,true)
  finish(439,488,459,565,y,false,j<3)
  finish(80,454,125,470,y,true)
  finish(105,403,125,454,y,false,j<3)
  finish(105,470,125,552,y,false,j<3)
  for(let [u,v,c,d] of [[426,473.15,440.5,473.75],[440.5,425,441.1,473.75],[426,486.25,440.5,486.85],[440.5,486.25,441.1,552],[457,425,459,425.6],[457,457,459,457.6],[125,455.1,123.2,455.7],[123.2,418,123.8,455.7],[123.2,468.3,125,468.9],[123.2,468.3,123.8,542],[106.2,470,106.8,542],[106.2,418,106.8,454]]){
   plate(Math.min(u,c),v,Math.max(u,c),d,y+.047,.005,0x583b34)
  }
  for(let [a,b,c,d] of [[426,473.9,441,473.9],[441,473.9,441,424],[125,455.9,122.9,455.9],[122.9,455.9,122.9,419]])
   beam([X(a),y+3.167,Z(b)],[X(c),y+3.167,Z(d)],.098,0xbabbba,'pole')
  // Metal skirting along the stair thresholds.
  plate(83,454,104,454.3,y+.043,.01,0x958f85)
  plate(493.4,423.5,493.7,458.5,y+.043,.01,0x958f85)
 }
 // Brick curb and steel rails turn with the open ground-floor gallery.
 for(let [a,b,c,d] of [[195,470,195,488],[195,488,211,488],[426,488,439,488]]){
  let x=X((a+c)/2),z=Z((b+d)/2),length=Math.hypot(a-c,b-d)/5.15,angle=a===c?pi/2:0
  box(x,.38,z,length,.74,.25,B,angle);box(x,.77,z,length,.045,.29,0xb4aca2,angle)
  for(let y of [.9,1.026])box(x,y,z,length,.042,.048,0xb7b6b2,angle)
  for(let i=.35;i<length;i+=.5)post(X(a)+i*cos(angle),.89,Z(b)+i*sin(angle),.032,.254,0xb2aca8)
  block(x,z,a===c?.25:length,b===d?.25:length,.18)
 }
}
sign('A',X(459)+.18,12.1,Z(526),1.16,1.38,pi/2,'#ffd586')
// South second building, brick piers, pipe and wayfinding art over the open gallery.
{
 const lo=X(211),hi=X(426),w=hi-lo,x=(lo+hi)/2,z=Z(480)
 // Draw the four reliefs from the corridor photo. Tiny lettering is illegible.
 const banners=['#ad2316','#253d80','#108ea9','#798a33'].map((color,k)=>{
  const cv=document.createElement('canvas');cv.width=1024;cv.height=280
  const g=cv.getContext('2d'),paper='#fffcf4'
  g.fillStyle=paper;g.fillRect(0,0,1024,280);g.fillStyle=color
  function poly(points,c=color){
   g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.fillStyle=color
  }
  function facade(x,y,w,h,n,rows=2){
   g.fillStyle=color;g.fillRect(x,y,w,h)
   const cell=w/n
   g.fillStyle=paper
   for(let i=0;i<n;i++)for(let j=0;j<rows;j++)g.fillRect(x+(i+.32)*cell,y+10+j*(h-10)/rows,cell*.34,(h-10)/rows*.49)
   g.fillStyle=color
  }
  function crest(x,y,ink){
   g.save();g.translate(x,y)
   poly([[-45,-52],[0,-59],[45,-52],[44,4],[35,29],[19,45],[0,56],[-19,45],[-35,29],[-44,4]],ink)
   poly([[-38,-45],[0,-50],[38,-45],[37,4],[29,24],[0,47],[-29,24],[-37,4]],'#ffe6b8')
   poly([[-33,-41],[0,-45],[33,-41],[32,2],[25,21],[0,39],[-25,21],[-32,2]],ink)
   for(let s of [-1,1])poly([[s*2,-8],[s*13,-14],[s*27,-12],[s*25,10],[s*13,10],[s*2,16]],paper)
   g.fillStyle='#ffe5aa';for(let i=-1;i<2;i++)g.fillRect(i*14-3,-32,6,6)
   g.restore()
  }
  function ribbon(x,y,w,c){
   g.fillStyle=c
   for(let i=0;i<w-9;i+=7)g.fillRect(x+i,y+((i%5)*2),5,12-(i%3))
   g.fillRect(x,y+19,w,2);g.fillStyle=color
  }
  g.fillRect(17,252,878,6)
  if(k===0){
   facade(18,185,420,68,13,1)
   poly([[18,193],[91,161],[131,161],[188,77],[246,164],[319,164],[353,184],[383,147],[403,182],[434,193]])
   facade(132,161,116,94,4)
   g.fillRect(187,65,3,27)
   for(let i=0;i<3;i++)g.fillRect(420,202+i*22,306,13)
   for(let x of [682,725,793,846]){
    const high=x===725?73:93
    g.fillRect(x,high,42,252-high);poly([[x,high],[x+21,high-20],[x+42,high]])
   }
   poly([[670,250],[735,165],[806,165],[893,250]])
   ribbon(332,116,338,'#497158');g.fillStyle=color
   for(let i=0;i<3;i++)g.fillRect(340+i*58,145+i*11,340-i*56,4)
   crest(271,97,'#722046')
  }else if(k===1){
   for(let i=0;i<39;i++){
    const high=i<6?182-i*12:i<15?111+(i-6)*7:i<25?135+32*cos(i*1.04):i<30?180-(i-25)*13:162+(i-30)*6
    g.fillRect(21+i*22,high,i%3?19:15,254-high)
    if(i===18||i===27)g.fillRect(26+i*22,high-25,7,29)
   }
   ribbon(60,61,653,'#b42542');crest(802,92,'#9a481d')
  }else if(k===2){
   facade(23,156,322,95,13,2);facade(346,117,127,136,5,3)
   g.fillRect(479,218,408,34);g.fillRect(554,112,29,121)
   poly([[547,117],[568,54],[590,117]]);poly([[686,236],[788,166],[881,233]])
   ribbon(34,106,272,'#725471');crest(680,92,'#2c4c63')
  }else{
   facade(19,188,864,69,25,1);facade(118,148,638,106,20,2)
   poly([[292,149],[431,76],[572,149]])
   facade(310,145,247,110,7,1);g.fillStyle=paper;g.fillRect(404,184,59,74)
   g.beginPath();g.arc(433,184,29,pi,2*pi);g.fill()
   ribbon(580,94,185,'#715379');crest(213,89,'#645239')
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshBasicMaterial({map})
 })
 const crossSection=new T.PlaneGeometry(2.96,.795)
 function paintedBeam(u,v,y,vertical,art){
  const x=X(u),z=Z(v),a=vertical?0:pi/2
  // A continuous services chase on the classroom side keeps the pipe out of the mural.
  box(x,y+2.92,z,2.999,.81,.211,0xfbf7eb,a)
  for(let side of [-1,1]){
   const face=new T.Mesh(crossSection,banners[art])
   face.rotation.y=a+(side<0?pi:0)
   face.position.set(x+.107*side*sin(a),y+2.92,z+.107*side*cos(a))
   scene.add(face)
   if(!vertical){
    const q=z-1.185
    beam([x+side*.109,y+3.167,q],[x+side*.149,y+3.167,q],.169,0x514f50,'pole')
    beam([x+side*.146,y+3.167,q],[x+side*.175,y+3.167,q],.137,0xcdcbc5,'pole')
   }
  }
 }
 for(let j=0;j<4;j++){
  let y=j*F
  box(x,y+.031,z,w,.026,3.09,0xe3dfd7)
  for(let i=0;i<=w/.72;i++)box(lo+i*.72,y+.045,z,.006,.003,3,0xafa89d)
  for(let v of [-1.35,-.67,0,.67,1.35])box(x,y+.045,z+v,w,.003,.006,0xb2ab9f)
  for(let v of [-1.27,1.27])box(x,y+.047,z+v,w,.005,.12,0x583b34)
  box(x,y+3.354,z,w,.069,2.95,0xfef9f5)
  beam([lo,y+3.167,z-1.185],[hi,y+3.167,z-1.185],.098,0xbabbba,'pole')
  for(let u of [409,374,340,306,272,238,216].map(X)){
   post(u,y+3.28,z,.431,.055,0xb4ada8);post(u,y+3.244,z,.379,.034,0xffffef)
   box(u,y+3.21,z-1.185,.041,.213,.138,0x908680)
  }
  for(const [i,u] of [391,357,323,289,255,221].entries())paintedBeam(u,480,y,false,i%4)
  box(hi,y+1.81,Z(488),.78,3.63,1.16,B)
  if(!j)picture(scene,'a1',hi+.396,1.86,Z(488),.84,1.12,pi/2)
  else{
   box(hi+.401,y+1.86,Z(488),.042,1.12,.84,0xf8f7f1)
   sign('A'+(j+1),hi+.431,y+2.015,Z(488),.69,.47,pi/2,'#bf8107')
  }
 }
 // Wrap the ceiling round both bends. The inside edge follows the classroom wall.
 for(let j=0;j<4;j++){
  const y=F*j
  for(let [a,b,c,d] of [[125,454,211,470],[195,470,211,488]]){
   plate(a,b,c,d,y+.031,.026,0xe3dfd7)
   plate(a,b,c,d,y+3.354,.069,0xfef9f5)
   for(let u=a;u<c;u+=3.71)plate(u,b,u+.031,d,y+.045,.003,0xafa89d)
   for(let v=b;v<d;v+=3.71)plate(a,v,c,v+.031,y+.045,.003,0xb2ab9f)
  }
  for(let [a,b,c,d] of [[125,455.1,209.9,455.7],[209.3,455.1,209.9,473.75],[125,468.3,196.7,468.9],[196.1,468.9,196.7,486.9],[196.7,486.3,211,486.9],[209.9,473.15,211,473.75]])
   plate(a,b,c,d,y+.047,.005,0x583b34)
  for(let [a,b,c,d] of [[125,455.9,209.1,455.9],[209.1,455.9,209.1,473.9],[209.1,473.9,211,473.9]])
   beam([X(a),y+3.167,Z(b)],[X(c),y+3.167,Z(d)],.098,0xbabbba,'pole')
  for(let [u,v] of [[144,462],[175,462],[202,462],[203,481]]){
   post(X(u),y+3.28,Z(v),.431,.055,0xb4ada8)
   post(X(u),y+3.244,Z(v),.379,.034,0xffffef)
   if(v===462)box(X(u),y+3.21,Z(455.9),.041,.213,.138,0x908680)
  }
  paintedBeam(203,470,y,true,0)
  paintedBeam(190,462,y,false,1)
  paintedBeam(160,462,y,false,2)
  paintedBeam(128,462,y,false,3)
 }
 for(let [a,b] of [[125,155],[167,195]]){
  plate(a,469.38,b,470.62,.382,.741,B)
  plate(a,469.25,b,470.75,.778,.054,0xc5bcb6)
  block(X((a+b)/2),Z(470),(b-a)/5.15,.25,.18)
  for(let y of [.9,1.02])box(X((a+b)/2),y,Z(470),(b-a)/5.15,.042,.045,0xc0c4c4)
  for(let t=a;t<b;t+=3)post(X(t),.896,Z(470),.034,.26,0xb9b7b2)
 }
 // On the photo the A1 pier has a framed side board, tinsel and two balloons.
 const panelZ=Z(488)-.591
 box(hi,1.79,panelZ,.71,1.29,.045,0x502e28)
 box(hi,1.79,panelZ-.025,.638,1.225,.022,0x224237)
 for(let n=0;n<5;n++)box(hi-.175+.094*(n%2),1.394+n*.198,panelZ-.043,.203,.134,.012,[0xf3d479,0xbacdd5,0xe6bd99][n%3],0,0,.12*cos(n))
 for(let [y,col] of [[2.20,0x259edd],[1.56,0xffc630]]){
  shape('ball',hi+.211,y,panelZ-.147,.256,.281,.259,col)
  shape('ball',hi+.266,y+.078,panelZ-.238,.045,.064,.026,0xfff8e6)
  beam([hi+.215,y-.127,panelZ-.156],[hi+.16,y-.25,panelZ-.062],.005,0xdad8cd,'pole')
 }
 for(let k=0;k<31;k++)shape('simple',hi+.31+.019*cos(k),1.19+k*.039,panelZ-.06,.068,.065,.085,[0xc7ab42,0x9c2724,0x116355][k%3],k)
 block(hi,Z(488),.78,1.16,.19)
 for(let [a,b] of [[211,256],[275,317],[317,366],[378,426]]){
  let u=X((a+b)/2),len=(b-a)/5.15
  box(u,.376,Z(488),len,.74,.25,B)
  box(u,.769,Z(488),len,.055,.284,0xb1aeab)
  block(u,Z(488),len,.25,.18)
  for(let y of [.898,1.017])box(u,y,Z(488),len,.04,.046,0xc0c4c4)
  for(let k=0;k<len;k+=.59)post(X(a)+k,.891,Z(488),.033,.259,0xb9b7b2)
 }
}
// North-facing window wall. Only a plain internal passage joins the two wings.
{
 const h=4*F
 const solid=(a,b,c,d)=>mass(X((a+c)/2),Z((b+d)/2),X(c)-X(a),Z(d)-Z(b),h)
 solid(20,624,462,733)
 solid(397,585,408,605)
 for(let [a,b,c,d] of [[20,605,462,624],[408,585,613,605]]){
  for(let j=0;j<=4;j++){
   plate(a,b,c,d,j*F-.113,.265,j===4?R:0xbfb7aa)
   if(j===4)continue
   for(let u=a+14;u<c-5;u+=29)plate(u-3,b+9,u+3,b+10,j*F+3.52,.085,0xfffef0)
   for(let u=a+4;u<c;u+=4)plate(u,b,u+.045,d,j*F+.022,.009,0x98928b)
  }
 }
 for(let [a,b,d] of [[20,605,624],[408,585,605],[613,585,605],[462,605,624]]){
  solid(a-.6,b,a+.6,d)
 }
 for(let [a,c,v] of [[20,36,605],[56,408,605],[408,439,585],[459,613,585],[462,613,605]]){
  let w=X(c)-X(a),x=X((a+c)/2),z=Z(v),n=Math.max(1,Math.round(w/4.1)),step=w/n
  block(x,z,w,.28)
  for(let j=0;j<4;j++){
   let y=F*j
   box(x,y+.44,z,w,.88,.31,B)
   box(x,y+3.32,z,w,1.02,.31,B)
   box(x,y+.86,z,w,.094,.4,M)
   for(let k=0;k<n;k++){
    let m=X(a)+(k+.5)*step
    for(let side of [-1,1])box(m+side*(step/2-.234),y+1.845,z,.468,1.93,.31,B)
    grid(m,z,step-.93,1.93,y+.88,pi,4,2)
    for(let t=0;t<=4;t++)box(m+(step-.93)*(t/4-.5),y+1.845,z+.074,.063,1.93,.055,S)
    box(m,y+1.85,z+.075,step-.93,.063,.06,S)
   }
  }
  box(x,h+.37,z,w,.74,.29,B);box(x,h+.8,z,w+.02,.12,.37,M)
 }
 for(let j=0;j<4;j++){
  for(let u=34;u<456;u+=24)grid(X(u),Z(733)+.06,3.61,1.99,j*F+.89,0,4,2)
  box(X(241),j*F+.14,Z(624)-.04,442/5.15,.28,.12,R)
 }
 // Vertical return at the junction, with no opening onto a second gallery.
 plate(20,624,462,733,h+.08,.17,R)
 plate(397,585,408,605,h+.09,.18,R)
 plate(398,625,437,731,h+.38,.53,M)
}
function feathery(x,z,h){
 post(x,h/2,z,.35,h,H);block(x,z,.38,.38)
 for(let j=0;j<27;j++){
 let a=j*2.4,l=1.55+rand()*.87,k=rand()*2-1.15
 let pt=t=>[x+cos(a)*t*l,h+sin(t*pi)*1.02+t*k,z+sin(a)*t*l]
 for(let i=0;i<5;i++){
 let p=pt(i/5),q=pt((i+1)/5)
 beam(p,q,.047,foliage[1])
 for(let s of [-1,1]){let f=(.2+sin(i*.8)*.43)
 beam(p,[q[0]+s*f*sin(a),q[1]-.27,q[2]-s*f*cos(a)],.089,foliage[(i+j)%3])
 shape('simple',p[0]+s*f*sin(a)*.4,p[1]-.09,p[2]-s*f*cos(a)*.4,.57,.115,.54,foliage[(i+j)%4],a,.27)}
 }
 }}
for(let [u,v] of [[290,166],[389,178],[278,367],[378,367],[207,555],[273,543],[330,543],[365,543]]){
 let x=X(u),z=Z(v)
 garden(x,z,u===207?7:8.2,7.2)
 if(v===543){feathery(x-1.3,z-.66,6.46+rand());feathery(x+1.6,z+.58,5.24+rand()*1.44)}
 else tree(x,z,1.1,false,1)
}
for(let v of [116,318,501]){
 let l=v===116?273:v===318?215:219,r=v===116?499:v===318?456:416
 for(let u=l;u<r;u+=24){
 let x=X(u)+rand()*.5,z=Z(v)+1.91+rand()*.49
 tree(x,z,1.0+rand()*.13,true,rand()<.7?1:0);bush(x,z,.8,1)
 }}
for(let v of [196,399,588])for(let u=v==196?279:v==399?190:176;u<(v==196?493:v==399?407:383);u+=36)tree(X(u),Z(v),.78,true,1)
tree(X(417),Z(566),.9,false,1)

school(-28,-139,57,13,6,0,false,true);school(-27,-104,56,12.5,6,0,false,true)
row(-58,-121,2,-121,10,.93)
// East wing
school((X(463)+47.65)/2,136.61,47.65-X(463),16.42,5,0)
for(let [a,b,c,d] of [[490,570,639,610],[501,631,641,673],[651,648,703,689]]){
 plate(a,b,c,d,19.54,.28,0x827a72)
 for(let k=a;k<c;k+=11)plate(k,b,k+2.1,d,20.82,.51,M)
 for(let j of [b,d])plate(a,j,c,j+2.3,20.78,.65,B)
}
plate(703,581,842,698,19.68,.26,0xb4a894)
// Open ground storey under the observatory. Upper floors have no ground collision.
function raisedBlock(x,z,w,d){
 const y0=F,ht=F*4-y0
 box(x,y0+ht/2,z,w,ht,d,B);box(x,F-.12,z,w+.17,.32,d+.17,M)
 box(x,15.48,z,w+.3,.32,d+.32,M);box(x,15.66,z,w-.33,.11,d-.33,0xb2aba3)
 const count=Math.round(w/7.65)
 for(let s of [-1,1]){
 let zz=z+s*d/2
 box(x,16.01,zz,w,.77,.31,B)
 for(let j=1;j<=3;j++){
 box(x,F*j,zz,w,.18,.28,M)
 for(let i=0;i<count;i++){
 let cx=x+w*((i+.5)/count-.5)
 grid(cx,zz+s*.09,w/count-1.03,2.21,F*j+.92,s>0?0:pi,5,2)
 if(i%2==1){box(cx+2.46,F*j+.91,zz+s*.45,.94,.6,.51,W);box(cx+2.46,F*j+.91,zz+s*.73,.74,.49,.06,S)}
 }
 }
 for(let k=0;k<=count;k++){
 const xx=x+(w-1.3)*(k/count-.5),pz=zz-s*.77
 mass(xx,pz,.79,.79,F,0xb68870);box(xx,.33,pz,.91,.66,.91,R)
 box(xx,F-.34,pz,1.31,.39,1.31,M)
 box(xx,F-.39,z,.49,.44,d,M)
 }
 box(x,F-.32,zz-s*.77,w,.53,.59,M)
 }
 for(let k=0;k<count;k++)for(let zz of [z-4,z+4])box(x+w*((k+.5)/count-.5),F-.37,zz,1.38,.1,.28,W)
 box(x,.026,z,w,.052,d,0xb9b3ae)
 for(let i=-d/2+1;i<d/2;i+=2)box(x,.056,z+i,w,.012,.026,0x827b78)
}
raisedBlock(10.15,58.13,40.5,24.1)
plate(516,180,542,282,15.15,.45,M)
for(let k=0;k<=10;k++)plate(517,180+10*k,542,182+10*k,15.6,.57,M)
for(let u of [517,540])for(let v of [184,240,278])mass(X(u),Z(v),.51,.51,15.19,B)
plate(486,246,541,306,16.02,.38,B)
for(let i=0;i<4;i++)for(let j=0;j<4;j++)plate(489+i*13,249+j*14,499+i*13,259+j*14,16.35,.4,M)
shape('dome',2.5,17.1,66,7.6,7.7,7.6,M);post(2.5,16.28,66,7.9,1.85,M)
for(let i=0;i<8;i++)for(let j=0;j<7;j++){
 let t=i*pi/4
 function p(a){return [2.5+3.82*cos(a)*cos(t),17.1+3.86*sin(a),66+3.82*cos(a)*sin(t)]}
 beam(p(j*pi/14),p((j+1)*pi/14),.062,S)
}
grid(27.34,70.28,5.4,13.12,3.86,0,5,13)
school(57.3,48.8,51.3,38.7,3,0)
plate(766,98,912,219,15.58,8.12,0xe1d9cb)
plate(766,98,912,219,19.81,.53,W)
for(let u=766;u<910;u+=4.6)plate(u,98,u+.42,219,20.12,.08,M)
for(let v=107;v<292;v+=17.4)plate(970,v,992,v+3,13.96,.68,M)
for(let u=944;u<1015;u+=10)plate(u,103,u+2,298,13.93,.62,M)
mass(56.7,69.2,28,6.4,11.9,0xcaa796)
box(56.7,12.05,69.2,28.3,.32,6.7,M)
for(let i=0;i<5;i++)grid(45+5.05*i,72.5,1,2.25,7.2,0,1,3)
sign('餐厅',65,10.85,72.53,5,1.6,0,'#bc9045')
grid(71,69.2,6.1,7.9,.8,pi/2,5,5)
for(let z of [76,118])for(let x of [-5,1,8.5,19,24,29,34]){tree(x,z,.93+rand()*.26,false,1);bush(x,z,.88,1)}
for(let x of [-4,20])for(let z of [75.5,118])garden(x,z,12,3.3)

// Both stairwells use the same coordinates for visible treads and walkable surfaces.
// t is positive along first ascent, l increases to the right.
const stairs=[
 {split:true,width:6.8,run:4.04,end:6.75,world:(t,l)=>[-19.45+t,97+l],local:(x,z)=>[x+19.45,z-97]},
 {split:false,width:4.24,run:4.25,end:8.95,world:(t,l)=>[X(93.5)+l,Z(454)-t],local:(x,z)=>[Z(454)-z,x-X(93.5)]}
]
for(const stair of stairs){
 const {split,width:w,run:L,end,world}=stair,half=w*.5,stone=0xbab6ab,edge=0x787971
 const at=(t,l,h)=>{let [x,z]=world(t,l);return [x,h,z]}
 function part(t,l,y,d,b,h,c){
  let [x,z]=world(t,l)
  box(x,y,z,split?d:b,h,split?b:d,c)
 }
 const bar=(a,b,r,c=D)=>beam(at(...a),at(...b),r,c,'pole')
 const walls=(t,l,d,b)=>{const [x,z]=world(t,l);block(x,z,split?d:b,split?b:d,.18)}
 walls(end,0,.28,w)
 for(let side of [-1,1])walls(end/2,side*(half+.08),end,.21)
 let [xx,zz]=world(end/2,0);footprints.push([xx,zz,split?end:w,split?w:end])
 const lanes=split?[[0,w/2,1],[-w*3/8,w/4,-1],[w*3/8,w/4,-1]]:[[-w/4,w/2,1],[w/4,w/2,-1]]
 for(let f=0;f<4;f++){
  const base=f*F
  if(split){
   // The west threshold opens directly into the east gallery.
   let d=-19.45-X(459)
   part(-d/2,0,base-.136,d,w+.14,.285,stone)
   for(let s of [-1,1]){
    if(f===0)block(-19.45-d/2,97+s*half,d,.17,.18)
    part(-d/2,s*half,base+.48,d,.17,.99,B)
    part(-d/2,s*half,base+1.04,d,.21,.11,M)
    part(-d/2,s*half,base+1.19,d,.057,.056,D)
    for(let k=0;k<5;k++)part(-d*k/4,s*half,base+1.13,.04,.04,.18,D)
    part(-d/2,s*half,base+3.57,d,.28,.5,B)
   }
   part(-d/2,0,base+3.5,.24,1.45,.07,0xfff7de)
  }else{
   for(let sign of [-1,1])part(end/2,(half+.06)*sign,base+F/2,end,.19,F,0xe3dace)
   part(end,0,base+.35,.28,w,.7,B)
   part(end,0,base+F-.35,.28,w,.7,B)
   grid(xx,Z(454)-end,w, F-1.4,base+.7,pi,4,2)
   for(let l of [-1.98,-1,0,1,1.98])part(end-.09,l,base+F/2,.06,.07,F-1.4,M)
  }
  if(f===3){
   let center=split?0:-w/4,sw=w/2
   // Keep the final half-landing open overhead. The last guard is on the main floor.
   for(let j=0;j<=12;j++)part(-.03,center+sw*(j/12-.5),base+.535,.041,.041,1.07,D)
   for(let h of [.14,.66,1.065])part(-.03,center,base+h,.057,sw,.057,D)
   break
  }
  part((L+end)/2,0,base+F/2-.132,end-L,w,.264,stone)
  for(let k=1;k<6;k++)part(L+(end-L)*k/6,0,base+F/2,.016,w,.005,0x94918b)
  for(let [l,b,dir] of lanes){
   const rise=F/22,step=L/11
   for(let j=0;j<11;j++){
    const t=(j+.5)*step,y=base+rise*(dir===1?j+1:22-j)
    part(t,l,y-.19,step,b-.04,.38,stone)
    part(t-dir*(step/2-.03),l,y+.004,.059,b-.044,.012,edge)
    part(t-dir*(step/2-.096),l,y+.003,.011,b-.046,.009,edge)
   }
   let y0=base+(dir>0?0:F),y1=base+F/2
   let [x,z]=world(L/2,l),ang=Math.atan2(F/2,L)*dir,len=Math.hypot(L,F/2)
   box(x,(y0+y1)/2-.26,z,split?len:b-.03,.18,split?b-.03:len,stone,0,split?0:ang,split?ang:0)
   for(let s of [-1,1]){
    let side=l+s*(b/2-.087)
    for(let r of [.31,.68,1.04])bar([0,side,y0+r],[L,side,y1+r],r===1.04?.074:.033,r===1.04?0x704935:S)
    for(let i=0;i<=11;i++){
     let t=L*i/11,h=y0+(y1-y0)*i/11
     part(t,side,h+.518,.038,.038,1.053,i%3===0?D:S)
    }
   }
  }
  if(f<2)part((L+end)*.5,0,base+F*1.5-.32,.21,1.47,.06,0xfff7df)
 }
 if(!split){
  part(end/2,0,F*4+.02,end+.38,w+.43,.33,M)
  part(-1.56,0,F*4+.04,3.12,w+.44,.3,M)
 }else{
  part(-2.83,0,F*4,5.66,w+.34,.4,M)
 }
}
// Clock tower. A single east skin, inset panel, glazing and open western threshold.
box(-12.48,13.97,97,.41,27.94,7.46,B)
box(-12.225,10.85,97,.103,21.3,6.28,0x895e51)
for(let s of [-1,1]){
 const z=97+s*3.54
 for(let x of [-19.51,-12.65])box(x,14,z,.59,28,.45,B)
 grid(-16.08,z,6.34,23.92,.1,s>0?0:pi,6,23)
 for(let x=-19.04;x<-12.83;x+=1.01)box(x,12,z-s*.098,.07,24,.11,S)
 for(let j=1;j<=23;j++)box(-16.08,j*1.04,z-s*.095,6.29,.05,.06,S)
 for(let j of [24.16,27.89,30.88]){
  box(-16.08,j,z,6.36,.29,.46,M)
  if(j<30)box(-16.08,j+1,z,6.25,.065,.08,D)
 }
 for(let j=0;j<10;j++)box(-16.08,1.23+j*2.12,z-s*.23,.07,.093,.092,D)
 for(let y of [24.3,28])box(-16.08,y+1.72,z-s*.71,5.91,3.42,.16,G)
}
box(-19.48,21.67,97,.43,12.62,7.43,B)
box(-16.08,28.04,97,7.22,.23,7.58,M)
for(let [x,top] of [[-19.48,34.45],[-12.48,31.95]]){
 for(let s of [-1,1])box(x,29.4,97+2.57*s,.42,2.56,2.32,B)
 box(x,(30.68+top)/2,97,.42,top-30.68,7.46,B)
 box(x,top+.065,97,.5,.13,7.63,M)
}
grid(-12.76,97,2.86,2.55,28.12,pi/2,2,2)
box(-12.17,28.13,97,.45,.15,3.02,M)
function clock(){
 const a=document.createElement('canvas');a.width=a.height=512;const c=a.getContext('2d')
 c.translate(256,256);c.fillStyle='#394353';c.beginPath();c.arc(0,0,255,0,pi*2);c.fill();c.fillStyle='#948077';c.beginPath();c.arc(0,0,239,0,pi*2);c.fill();c.fillStyle='#243443'
 for(let j=0;j<60;j++){c.rotate(pi/30);c.fillRect(j%5?-2:-7,-232,j%5?5:18,j%5?13:41)}
 c.font='bold 41px Georgia';c.textAlign='center';c.textBaseline='middle'
 for(let j=1;j<=12;j++)c.fillText(j,163*sin(j*pi/6),-163*cos(j*pi/6))
 for(let [a,l] of [[-pi/3,120],[pi/3,182]]){c.save();c.rotate(a);c.fillRect(-7,-l,14,l+20);c.restore()}
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.CircleGeometry(1.7,64),new T.MeshBasicMaterial({map}));face.rotation.y=pi/2;face.position.set(-12.166,25.25,97);scene.add(face)
}
clock()
// Entrance roof perforated by circular skylights.
const slab=new T.Shape()
slab.moveTo(-5,-21);slab.lineTo(5,-21);slab.lineTo(5,21);slab.lineTo(-5,21);slab.closePath()
for(let j=-2;j<=2;j++){
 let o=new T.Path();o.absarc(0,j*7,2.52,0,2*pi,false);slab.holes.push(o)
}
const canopy=new T.Mesh(new T.ExtrudeGeometry(slab,{depth:.95,bevelEnabled:false,curveSegments:24}),new T.MeshLambertMaterial({color:W}))
canopy.rotation.x=-pi/2;canopy.position.set(45.55,14.72,97);canopy.castShadow=canopy.receiveShadow=true;scene.add(canopy)
for(let z of [77,83,89,105,112,117])for(let x of [41.1,48.9]){mass(x,z,.84,.84,14.78,W);box(x,2,z,1.12,4,1.12,M)}
// Roadside entrance is about 32 m east of the circular skylights.
mass(76,99,2.1,4,8.9,0x816758)
box(76,8.96,99,2.25,.19,4.11,M)
for(let j=0;j<16;j++)box(77.06,j*.55+.22,99,.026,.025,4,0x87715f)
sign('西安高新第一中学',77.091,7.69,99,3.72,.48,pi/2,'#fff1d2')
sign("XI'AN GAOXIN NO.1 HIGH SCHOOL",77.092,7.23,99,3.44,.19,pi/2,'#fff6dc')
box(77.09,6.15,99,.12,.77,1.34,0xd3ae68)
sign('南校区',77.16,6.21,99,1.1,.42,pi/2,'#462f28')
mass(77.3,103.08,4.6,6.9,3.9,0x826c5c);grid(79.67,103.08,5.56,2.65,.68,pi/2,5,3)
grid(77.25,99.56,3.42,2.36,.8,pi,3,3);box(77.25,3.96,103,5.14,.21,7.33,M)
for(let i=0;i<3;i++){let z=106.5+i*1.85;post(69,8.8,z,.145,17.6,S);shape('ball',69,17.68,z,.26,.26,.26,M)}
for(let z of [83.4,86.6])post(77,2.45,z,.21,4.9,D)
box(77,5.74,84.9,.54,2.32,4.6,0x6b574f);box(77.31,5.74,84.9,.12,1.97,4.2,0x271f21)
sign('今日分享',77.4,6.24,84.9,2.4,.49,pi/2,'#ed5339')
sign('西安高新第一中学',77.41,5.72,84.9,3.52,.39,pi/2,'#df5b40');sign('南校区',77.41,5.25,84.9,1.5,.37,pi/2,'#df5b40')
for(let [a,b] of [[82.6,90.8],[94.6,97]]){
 let len=b-a;block(78,(a+b)/2,.34,len)
 for(let j of [.19,1.16])box(78,j,(a+b)/2,.09,.07,len,S)
 for(let i=a;i<=b;i+=.38){
 post(78,.71,i,.055,1.42,S)
 if(i<91)for(let s of [-1,1])box(78,.72,i,.045,1.38,.046,S,0,.61*s)
 }
 mass(78,b,.57,.39,1.44,D)
}
for(let i=0;i<6;i++)shape('ball',52,.225,91+i*2.07,.45,.45,.45,D)
for(let z of [90.4,95.1])for(let j=0;j<5;j++){
 let x=81+j*1.95;post(x,.41,z,.14,.82,S);box(x,.59,z,.15,.12,.15,0xdbba76)
}
mass(77,81,6.5,5.23,3.7,B);grid(80.34,81,4.9,2.48,.71,pi/2,5,2);box(77,3.92,81,6.84,.36,5.6,M)
for(let z of [86.8,90.25])post(80.4,1.53,z,.11,3.06,D)
for(let k=-5;k<=5;k++)box(79.3,3.38-.022*k*k,88.48+.34*k,3,.12,.37,0x528a84,0,.116*k)
for(let i=0;i<5;i++){
 let x=48.5+i*5.3,z=80.6
 tree(x,z,.74,i>2,1);bush(x,z,.97,1)
}
garden(62.3,110.8,20,6)
for(let i=0;i<7;i++)tree(54+3.45*i,110+rand()*2,1.3+rand()*.4,false,i%2?1:4)
tree(76,105.7,1.08,false,4);tree(70,108,1.71,false,0)
tree(79.9,105.1,1.06,false,4);tree(75,106.5,1.73,false,1)
for(let z=102.5;z<108;z+=.91)bush(80.7,z,1.8,4,1.72)
mass(82.1,105.6,6.6,.58,1.21,0x96736c)
for(let z of [82,83.5,85,86])tree(61,z,.69,false,1)

for(let z=106;z<132;z+=1.35)bush(76-(z-106)*.49,z,1.09,4)
row(65,114,49,147,9,1.42)
row(72,113,54,149,8,1.25)

for(let j=0;j<5;j++){const x=21+j*3.6
 for(let z of [93.3,100.7])mass(x,z,.71,.75,4.8,W)
 box(x,4.96,97,.72,.83,8.15,W)}
mass(28,97,20,5.72,.31,D);box(28,.345,97,19.83,.03,5.55,0x586970)
for(let j=0;j<500;j++)box(19+rand()*18,.373,94.33+rand()*5.33,rand()*.62,.015,.045,j%2?S:0x416474,rand()*.43)
for(let j=0;j<22;j++){
 const x=22+rand()*11,z=95+rand()*4
 for(let k=0;k<8;k++)shape('simple',x+rand()*.38,.42+rand()*.14,z+rand()*.31,.14,.19,.09,M)
}
for(let j=0;j<5;j++){
 const x=21+j*3.6
 for(let z of [93.3,100.7])for(let y=1.12;y<4.8;y+=1.12)box(x,y,z,.74,.023,.78,D)
 for(let z=94.6;z<101;z+=1.67)box(x,4.96,z,.735,.84,.022,D)
}
box(20,.61,97,2,.63,4.7,D)
for(let j=0;j<8;j++){
 const x=20.3+rand()*.68,z=94.95+j*.58,h=2.14+rand()*.61
 shape('ball',x,1+h,z,.41,.51,.43,0x273033);shape('ball',x,1+h*.67,z,.51,h*.61,.5,D)
 for(let s of [-1,1]){
 beam([x,1+h*.52,z+s*.1],[x+s*.12,.96,z+s*.14],.17,D,'pole')
 beam([x,1+h*.81,z+s*.2],[x+.22,1+h*(j===0&&s===-1?1.13:.55),z+s*.4],.12,D,'pole')
 }}
// Dining hall and the south end of the field
mass(-23,-20,73,51,7.6);mass(-29,-29,52,32,19.3,W)
box(-28.9,19.48,-29,53,.4,33,W)
for(let x=-54;x<-3;x+=2.4)box(x,19.72,-29,.11,.13,33.12,M)
box(-2.94,13.36,-33,.29,11.78,21,B);grid(-2.76,-24,9,11.9,7.4,pi/2,6,6)
grid(-27,5.6,20,7.5,0,0,12,5);grid(-1,5.6,18,10.7,0,0,10,6)
box(-1,11.2,6.5,27,.75,5.5,W)
for(let x of [-13,-7,4,11])post(x,5.5,8.7,.73,11,W)
box(-32,8.3,6.4,43,.89,5,W)
for(let x=-53;x<-4;x+=8)post(x,4,8,.55,8,W)
for(let z=-42;z<6;z+=6){box(13.72,3.8,z,.58,7.6,.67,W);grid(13.55,z+2.85,2.5,4.1,1.7,pi/2,2,4)}
sign('食 堂',-25,11.2,-12.94,12,2);sign('食堂',-1,10.22,5.88,5,1.1)
for(let x=-52;x<8;x+=4)box(x,8.3,-5,.44,.52,16,M)
for(let z=-45;z<3;z+=3.4)box(7,8.15,z,11,.49,.42,M)
garden(19,11,5.6,6);mass(19,11,1.47,1.47,1.5,D)
shape('ball',19,2.31,11,1,1.55,.88,D,0,0,-.42);shape('ball',19.43,3.06,11,.55,.63,.52,D)
for(let s of [1,-1]){beam([19,1.82,11+s*.26],[19.74,1.95,11+s*.32],.34,D);beam([19.74,1.95,11+s*.32],[19.6,1.44,11+s*.3],.24,D);beam([19.7,1.95,11+s*.32],[19.62,2.9,11+s*.21],.2,D)}
for(let x of [23,30])mass(x,10,1.32,1.9,10.3,W)
box(26.5,10.5,10,8.4,.74,1.9,W)
// grandstand, raised central dais and arched cantilever
for(let [z,d] of [[-85,34],[-61,10],[-37,34]]){
 block(29,z,12,d)
 for(let i=0;i<14;i++){let h=.32+i*.405
 box(34.7-i*.86,h/2,z,.88,h,d,0xd8cebe);box(34.75-i*.86,h+.035,z,.87,.07,d,0xbb836c)
 for(let s of [-1,1])box(34.7-i*.86,h/2+.32,z+s*d/2,.9,h+.64,.35,M)
 if(d>11)box(34.78-i*.86,h+.12,z,.84,.17,1.6,M)
 }}
for(let i=0;i<14;i++){
 let x=21+i*1.18,h=12.62-.018*(x-34)**2
 box(x,h,-61,1.25,.23,84,W,0,0,-.036*(x-34))
}
for(let z=-102;z<=-19;z+=10.25){
 post(23.7,5.3,z,.42,10.6,D)
 beam([23.7,8,z],[36.2,12.45,z],.17,D);beam([23.7,10,z],[21,9.3,z],.13,D)
 for(let x=24;x<36;x+=1.5)beam([x,8.1+(x-24)*.35,z],[x+1.37,12.43-.018*(x+1.37-34)**2,z],.088,D)
}
box(30,3.4,-130,9,.28,30,W);for(let z=-144;z<-110;z+=5)post(26,1.7,z,.17,3.4,D)
for(const s of [-1,1]){
 let z=-61+s*52.5
 for(let x of [78.34,85.66]){post(x,1.22,z,.14,2.44,W);beam([x,2.44,z],[x,.04,z+2*s],.076,W);block(x,z,.15,.15)}
 box(82,2.44,z,7.43,.15,.15,W)
 for(let i=0;i<=32;i++)beam([78.34+i*.229,2.44,z],[78.34+i*.229,0,z+2*s],.023,W)
 for(let i=0;i<=11;i++)box(82,2.44-i*.216,z+i*.176*s,7.31,.022,.023,W)
}
for(let x of [-49,-31,-13,5])for(let s of [-1,1]){
 const z=-73+s*14.5;post(x,1.66,z,.17,3.33,D);beam([x,3.3,z],[x,3.3,z-s*1.86],.15,D)
 box(x,3.48,z-s*1.86,1.8,1.06,.11,W);box(x,3.42,z-s*1.94,.78,.54,.05,B)
 shape('rim',x,3.05,z-s*2.17,1,1,1,0xb95536,0,pi/2)
}
for(const z of [-133,-60,11]){post(129,8,z,.19,16,S);box(129,16,z,.3,.58,3.9,D);for(let j=-2;j<=2;j++)box(128.8,16,z+.75*j,.18,.5,.66,W)}
// Planters flank the pool on the entrance axis.
for(let z of [92.2,95.5,98.5,101.8]){
 post(39,.32,z,.74,.64,H);post(39,.63,z,.84,.105,0x735e52);post(39,.78,z,.16,.37,D)
 for(let j=0;j<12;j++){let a=j*pi/6;shape('ball',39+cos(a)*.46,1.04,z+sin(a)*.46,1.1,.093,.19,0x95ad93,-a,0,.31)}
}
const outline=[[-55,-159],[134,-159],[134,-10],[116,29],[84,82],[95,88],[86,107],[76,108],[52,156],[-125,156],[-100,54],[-74,-50]]
function fence(x,z,X,Z){
 let a=Math.atan2(X-x,Z-z),len=Math.hypot(X-x,Z-z),n=Math.ceil(len/3.45)
 for(let y of [.3,1.96])box((x+X)/2,y,(z+Z)/2,.2,y<1?.6:.08,len,M,a)
 for(let j=0;j<n;j++){let t=j/n;box(x+(X-x)*t,1.15,z+(Z-z)*t,.34,2.3,.34,W)
 for(let i=1;i<10;i++){let u=(j+i/10)/n;box(x+(X-x)*u,1.29,z+(Z-z)*u,.052,1.39,.052,D,a,0,0,false)}}
}
outline.forEach(([x,z],i)=>{let [X,Z]=outline[(i+1)%outline.length];if(i===4){fence(x,z,78,82)}else if(i===6)fence(79,107,X,Z);else if(i!==5)fence(x,z,X,Z)})
row(-51,-153,130,-153,29,1.32);row(131,-146,131,-10,23,1.05);row(126,-2,85,81,15,1.03)
row(-51,-145,-121,149,49,1.02,true);row(-105,155,45,155,24,1.12)
row(17,-150,17,-54,15,1.48);row(16.7,-43,16.7,1,8,.84)
row(-56,12,-15,12,7,.83);row(25,30,25,42,3,.82)
row(-52,-94,8,-94,10,1.1);row(62,76,84,76,5,.9)
row(44,23,91,23,8,.89)
for(let j=0;j<20;j++){
 let z=-166+j*17
 for(let x of [151-Math.max(z+4,0)*.48,-78-(z+160)*.2])if(z<76||z>117||x<0)tree(x,z,1.13)
}
// Dining hall east face and field backdrop
box(-2.77,13.9,-36,.48,11.4,17.4,0xc1856e)
box(-2.77,13.9,-16,.52,11.4,6,0xd6b8a8)
grid(-2.46,-23.8,9,11.5,7.6,pi/2,6,5)
for(let z=-45;z<-11;z+=2.35)box(7,8.85,z,17,.37,.61,0x534345)
for(let z of [-104,-139]){
 box(1.4,11.5,z,1,23,12.5,B)
 for(let i=0;i<6;i++)for(let s of [-1,1]){
 grid(2,z+s*4.05,1.78,2.12,1.21+3.83*i,pi/2,2,2)
 box(2.03,1.9+3.83*i,z+s*2.8,.11,3.8,.18,W)
 }
 for(let i=0;i<3;i++){let X=-12-i*17
 box(X,11.5,z+6.5,8.7,23,.66,0xddd5c8)
 grid(X,z+6.88,7.8,22,.91,0,7,12)}
}
for(let z of [-102,-96,-88,-79,-70,-61,-52,-43,-34,-25,-20])box(22.9,7,z,.28,2.96,1.3,D)
box(34.75,1,-61,.38,2.02,7.7,W)
for(let z of [-56,-66])box(29,3.19,z,12,.56,.55,0x724f42,0,0,-.43)
for(let z of [-27,-41,-81,-94])for(let i=0;i<14;i++)box(34.7-i*.86,.437+i*.405,z,.88,.11,.86,0x9c705f)
for(let x of [-58,13.6]){
 for(let z=-87;z<=-57;z+=3)post(x,1.96,z,.11,3.9,0x23674e)
 for(let y=.13;y<4;y+=.29)box(x,y,-72,.025,.029,30,0x317761)
}
for(let z=-86;z<-55;z+=1.24)bush(15.3,z,1.04,1)
for(let z=-105;z<=-43;z+=6.25)tree(10.7,z,1.45,false,1)
row(-57,-92,-57,-47,9,1.56)
row(-72,-92,-68,-47,8,1.51)

// Context blocks use a shared rhythm of recessed window bands.
function skyline(x,z,w,d,h,shade){
 box(x,h/2,z,w,h,d,shade,0,0,0,false)
 box(x,h+.6,z,w*.76,1.22,d*.73,shade,0,0,0,false)
 for(let y=2.2;y<h;y+=3.34){
 box(x+w/2+.1,y,z,.29,1.78,d-.9,0x86909a,0,0,0,false)
 box(x-w/2-.1,y,z,.29,1.78,d-.9,0x86909a,0,0,0,false)
 box(x,y,z+Math.sign(-z)*(.12+d/2),w-.4,1.7,.27,0x8e9399,0,0,0,false)
 }
 for(let s of [-1,1])for(let i=-d/2;i<=d/2;i+=3.25)box(x+s*(w/2+.23),h*.5,z+i,.5,h,1.12,shade,0,0,0,false)
}
for(let j=0;j<19;j++){
 const z=-185+j*20
 skyline(-105-(z+150)*.205,z,52,16,j<10?21+rand()*6:17+rand()*4,0xc4b5a9)
 skyline(197-Math.max(z,0)*.42,z,26,16,43+rand()*61,j%2?0xd4c8bf:0xb7a497)
 if(j%2)skyline(-239,z,29,25,40+rand()*31,j%4==1?0x99908c:0xc6b6b0)
}
for(let j=0;j<14;j++)skyline(-217+j*29,-225,24,26,37+rand()*35,j%2?0xc8b7ad:0x959aa3)
for(let i=0;i<42;i++){let z=-155+i*7.3;tree(-75-.2*(z+156),z,1.68)}

skyline(-131,131,18,23,44,0x7c808c)
skyline(-133,88,19,22,42,0x707789)
for(let j=0;j<7;j++)skyline(147+j%2*23,22+j*17,20,16,76+rand()*27,0xc6b1a1)
build()
// Ground atlas. No map tiles are embedded.
const paper=document.createElement('canvas');paper.width=paper.height=4096
const c=paper.getContext('2d');c.translate(2048,2048);c.scale(8,8)
function rect(x,z,w,d,col){c.fillStyle=col;c.fillRect(x-w/2,z-d/2,w,d)}
function line(ps,col,width=.16){c.beginPath();ps.forEach(([x,z])=>c.lineTo(x,z));c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function ring(x,z,r,start=0,end=2*pi){c.beginPath();c.arc(x,z,r,start,end);c.stroke()}
const white='#fffdf5'
rect(0,0,512,512,'#e3e8e8')
for(let path of [[[-61,-255],[-62,-164],[-85,-52],[-136,155],[-155,256]],[[144,-256],[144,-7],[133,34],[68,160],[18,256]],[[-256,-182],[256,-182]],[[233,-256],[180,5],[48,256]]]){
 line(path,'#f9fafa',18);line(path,'#bbc6cf',14);line(path,'#f9f8ea',.29)
 c.setLineDash([3,4]);line(path.map(([x,z])=>[x+(path.length===2?0:3.4),z+(path.length===2?3.4:0)]),white,.17);c.setLineDash([])
}
c.beginPath();outline.forEach(([x,z])=>c.lineTo(x,z));c.closePath();c.fillStyle='#dfded7';c.fill()
c.save();c.clip()
for(let i=-160;i<160;i+=1.25){let color=i%5===0?'#c9c9c5':'#d6d6d0';line([[i,-160],[i,160]],color,.093);line([[-160,i],[160,i]],color,.093)}
// Paved lanes alongside the dining hall and along the west edges of the courtyards.
const lanes=[[[-80,13],[-7,13],[10,15],[14.2,15],[15,20],[34,20]],[[-80,13],[-91,51],[-102,81],[-110,119],[-106,125]],[[-109,115],[-92,115],[-78,108.2],[-38,108.2],[-23,108.2]],[[-100,73.6],[-55,73.6],[-27,73.6]],[[-86,34.9],[-25,34.9]]]
c.lineJoin='round'
for(let [w,col] of [[5.6,'#bbb9b0'],[5.1,'#797f83'],[4.84,'#696e72']])for(let path of lanes)line(path,col,w)
c.restore()
for(let j=0;j<9;j++){let x=103-j*.85,z=89+j*1.68;c.save();c.translate(x,z);c.rotate(.47);rect(0,0,13,.82,white);c.restore()}
for(let [x,z,X,Z] of [[-52,-155,131,-155],[131,-155,131,-7],[-52,-145,-121,153],[-108,152,46,152],[127,0,88,79],[17,-150,17,-51],[17,-43,17,-2]])line([[x,z],[X,Z]],'#b7cba9',4.6)
function track(radius,fill){
 c.beginPath();c.arc(82,-103,radius,pi,2*pi);c.arc(82,-19,radius,0,pi);c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}else c.stroke()
}
const historic=location.search.includes('2019')
track(47,historic?'#c58170':'#3576a7');track(36.6,'#94b394')
c.strokeStyle=white;c.lineWidth=.109;for(let i=0;i<=8;i++)track(36.6+1.26*i)
for(let j=0;j<18;j++)rect(82,-113.5+(j+.5)*105/18,68,105/18+.02,j%2?'#92b69a':'#86ac90')
c.lineWidth=.19;c.strokeRect(48,-113.5,68,105);ring(82,-61,9.15);rect(82,-61,68,.18,white)
for(let s of [-1,1]){
 let z=-61+s*52.5;c.strokeRect(61.84,z,40.32,-s*16.5);c.strokeRect(72.84,z,18.32,-s*5.5)
 ring(82,z-s*11,9.15,-s*pi/2-.92,-s*pi/2+.92);ring(82,z-s*11,.19)
 for(let x of [48,116])ring(x,z,1,x===48?(s===1?-pi/2:0):s===1?pi:pi/2,x===48?(s===1?0:pi/2):s===1?1.5*pi:pi)
}
for(let i=0;i<8;i++){let x=44.77-i*1.26;rect(x,-20,1.26,.17,white);c.font='bold 0.98px Arial';c.fillStyle=white;c.fillText(i+1,x-.29,-18.6)}
rect(-22,-73,72,33,'#799f98')
for(let x of [-49,-31,-13,5]){
 c.strokeRect(x-7.5,-87,15,28);ring(x,-73,1.8);rect(x,-73,15,.15,white)
 for(let s of [-1,1]){let z=-73+s*14;rect(x,z-s*2.9,4.9,5.8,'#c68977');c.strokeRect(x-2.45,z,4.9,-s*5.8);ring(x,z-s*5.8,1.8);ring(x,z-1.5*s,6.75,-s*pi/2-pi/2,-s*pi/2+pi/2)}
}
for(const [x,z,w,d] of footprints){for(let j=1;j<=12;j++)rect(x,z,w+j*.44,d+j*.44,'rgba(56,66,73,'+(.048/(1+j*.28))+')')}
for(let [X,Z] of blocks.filter(b=>b[2]-b[0]<.8&&b[3]-b[1]<.8)){
 const g=c.createRadialGradient(X+.36,Z+.36,0,X+.36,Z+.36,3.3)
 g.addColorStop(0,'rgba(29,42,49,.28)');g.addColorStop(1,'rgba(29,42,49,0)');rect(X+.36,Z+.36,7,7,g)
}
const atlas=new T.CanvasTexture(paper);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),8)
const ground=new T.Mesh(new T.PlaneGeometry(512,512),new T.MeshLambertMaterial({map:atlas}));ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground)
const base=new T.Mesh(new T.PlaneGeometry(2600,2600),new T.MeshLambertMaterial({color:0xe3e8e8}));base.rotation.x=-pi/2;base.position.y=-1;scene.add(base)
let climb=0,storey=0;let walk=false,labels=true,colored=false,dirty=true,selected=-1,airYaw=1.08,tilt=.76,dist=550,tx=5,tz=1,px=91,pz=93,yaw=1.57,pitch=.1,keys={},jx=0,jz=0,held=new Map(),timer
const touch=matchMedia('(pointer:coarse)').matches,mini=$('map').getContext('2d')
function toast(text,ms=4500){clearTimeout(timer);$('hint').textContent=text;$('hint').style.opacity=1;timer=setTimeout(()=>$('hint').style.opacity=0,ms)}
function resize(){
 const w=innerWidth,h=innerHeight;cam.aspect=w/h
 r.setPixelRatio(Math.min(1.8,devicePixelRatio,Math.sqrt(3000000/(w*h))));r.setSize(w,h,false);dirty=true
}
function home(){
 const narrow=innerWidth/innerHeight<1
 airYaw=narrow?.055:1.04;tilt=narrow?1.02:.76;dist=narrow?Math.max(690,510/cam.aspect):Math.max(477,760/cam.aspect);tx=narrow?-2:10;tz=narrow?1:0
 mode(false)
}
function mode(v,i=-1){
 stopSurvey()
 route=null
 walk=v;selected=i;climb=0;
 if(!v){
  const near=stairs.find(s=>{let [t,l]=s.local(px,pz);return t>0&&t<s.end&&Math.abs(l)<s.width/2})
  if(near)[px,pz]=near.world(-1.45,near.split?0:-1)
  storey=0
 }
 for(let k=0;k<4;k++)active('floor'+k,v&&storey===k);
 $('levels').style.display=(v)?'flex':'none';dirty=true;keys={};jx=jz=0;held.clear()
 document.body.classList.toggle('walk',v);active('air',!v);active('walk',v);active('reset',!v)
 places.forEach((_,k)=>active('p'+k,k===i))
 if(v)toast((touch||innerWidth<850)?'左手摇杆移动 · 右手拖动看向四周':'WASD 移动　·　拖动转向　·　Shift 快走',3300)
 else toast(touch?'拖动旋转 · 双指缩放 · 点地标进入':'拖动旋转　·　滚轮缩放　·　双击地面漫游')
}
function go(i){
 storey=0;const p=places[i];px=p[2];pz=p[3];yaw=p[4];pitch=p[5];mode(true,i)
}
$('air').onclick=()=>mode(false);$('walk').onclick=()=>{if(!walk)mode(true,selected)}
$('reset').onclick=home;$('compass').onclick=()=>{airYaw=0;tilt=1.55;dist=Math.max(dist,715);dirty=true}
$('labels').onclick=()=>{labels=!labels;active('labels',labels);dirty=true}
$('style').onclick=()=>{
 colored=!colored;active('style',colored)
 for(let b of Object.values(batches)){b.items.forEach(([,c],i)=>b.obj.setColorAt(i,new T.Color(colored?(brick.get(c)??c):c)));b.obj.instanceColor.needsUpdate=true}
 toast(colored?'砖色参考 · 立面色彩为估算':'建筑白模',1700);dirty=true
}
const zoom=f=>{dist=clamp(dist*f,48,Math.max(1080,555/cam.aspect));dirty=true}
$('plus').onclick=()=>zoom(.8);$('minus').onclick=()=>zoom(1.25)
function stairHeight(x,z,prev){
 for(let s of stairs){
  let [t,l]=s.local(x,z),w=s.width
  if(!s.split&&t>=-1.58&&t<=0&&Math.abs(l)<w/2-.18){let y=Math.round(prev/F)*F;return Math.abs(y-prev)<.27?y:NaN}
  if(t<=0||t>s.end+.23||Math.abs(l)>w/2+.2)continue
  if(t>s.end-.29||Math.abs(l)>w/2-.2)return NaN
  let up=s.split?Math.abs(l)<w/4:l<0
  const separator=s.split?Math.abs(Math.abs(l)-w/4):Math.abs(l)
  let options=[]

  if(t>s.run+.11||separator>.15){
   let frac=t>=s.run?.5:up?t/(2*s.run):1-t/(2*s.run)
   for(let k=0;k<3;k++)options.push(F*(k+frac))
  }
  return options.find(y=>Math.abs(y-prev)<.27)??NaN
 }
 return null
}
function advance(x,z){
 const h=stairHeight(x,z,storey*F+climb)
 if(h===null){
  if(Math.abs(climb)>.26||!valid(x,z))return
  climb=0
 }else{
  if(!Number.isFinite(h))return
  let level=Math.round(h/F)
  if(level!==storey){
   storey=level
   for(let k=0;k<4;k++)active('floor'+k,storey===k)
  }
  climb=h-storey*F
 }
 px=x;pz=z
}

function valid(x,z){
 const target=currentRoom(x,z,storey)
 if(target.blocked(x,z))return false
 // The side wall of the long wing also bounds the inner turn of the gallery.
 if(x<X(211)&&x>X(211)-.38&&rooms[storey][0].blocked(x,z))return false
 const [u,v]=target.local(x,z)
 if(u>0&&u<target.w&&v>0&&v<target.d+.89)return true
 if(stairs.some(s=>{const [t,l]=s.local(x,z);return t>0&&t<s.end+.25&&Math.abs(l)<s.width/2+.2}))return false
 if(storey)return upper(x,z)
 let inside=false
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
 let [a,b]=outline[i],[u,v]=outline[j];if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
 }
 return inside&&!blocks.some(([a,b,u,v])=>x>a&&x<u&&z>b&&z<v)
}
function landing(u,v,a,p=.02,level=0){
 storey=level;px=X(u);pz=Z(v);yaw=a;pitch=p;mode(true,2)
}
function goLevel(k){
 if(room.inside(px,pz)||room.near(px,pz)){
  let target=rooms[k][room.bay];storey=k
  if(!valid(px,pz))[px,pz]=target.world(target.teacherX,target.aisleZ)
  room=target;mode(true,2);toast(k?'楼上教室 · 浅色编号柜与双白板':'一楼教室 · 翻新后',2100)
  return
 }
 const near=stairs.find(s=>{let [t,l]=s.local(px,pz);return t>=-2.7&&t<s.end&&Math.abs(l)<s.width/2})
 if(near){let [x,z]=near.world(-1.5,near.split?0:-1);px=x;pz=z;storey=k;mode(true,2)}
 else if(k===0){
  storey=0
  if(valid(px,pz))mode(true,2)
  else landing(247,481,-1.26)
 }else if(upper(px,pz)){storey=k;mode(true,2)}
 else landing(247,481,-1.26,.02,k)
 toast(k?'沿小地图蓝线可走到相邻楼栋':'一层 · 可从庭院穿过柱廊',2400)
}
for(let k=0;k<4;k++)$('floor'+k).onclick=()=>goLevel(k)
$('under').onclick=()=>{storey=0;px=12;pz=78.5;yaw=0;pitch=.047;mode(true)}
let route=null,pressStart=null
function roomSpot(x,z,a,p){
 ;[px,pz]=room.world(x,z);yaw=a;pitch=p;storey=room.level;mode(true,2)
 $('hint').style.opacity=0
}
function selectRoom(level,bay=1){room=rooms[level][bay]}
// Survey path in the same coordinates as the walkable deck centerlines.
const tourPath=[
 [487,441,1.57,.025],[454,441,2.6,.012],[449,445,3.14,.05],[449,463,3.14,.075],
 [449,478,1.92,.087],[440,480,1.77,.05],[433,480,1.37,.11],[415,480,1.55,.13],
 [388,480,1.52,.15],[334,480,1.42,.12],[278,480,1.65,.105],[235,480,1.54,.13],
 [215,480,1.23,.123],[205,480,.26,.12],[203,477,.02,.13],[203,466,.73,.127],
 [201,462,1.49,.122],[185,462,1.43,.132],[149,462,1.45,.12],[120,462,1.55,.06],
 [112,462,1.44,.062],[99,462,.895,.018],[93,462,.025,.01]]
let survey=null
function stopSurvey(){
 survey=null
 $('survey').hidden=true
 dirty=true
}
function startSurvey(level=0){
 const [u,v,a,p]=tourPath[0]
 landing(u,v,a,p,level)
 survey={next:1,paused:false}
 $('survey').hidden=false;$('surveyPlay').textContent='暂停'
 $('hint').style.opacity=0
}
function followSurvey(dt){
 if(!survey||survey.paused||$('info').open)return
 let n=survey.next,[u,v,a,p]=tourPath[n],[u0,v0,a0,p0]=tourPath[n-1]
 let len=Math.hypot(u-u0,v-v0)/5.15
 let distance=Math.hypot(X(u)-px,Z(v)-pz)
 let duration=Math.max(.02,len/2.36,Math.abs(a-a0)/1.42)
 let step=Math.min(1,dt*len/(duration*Math.max(.00001,distance)))
 let nx=px+(X(u)-px)*step,nz=pz+(Z(v)-pz)*step
 advance(nx,pz);advance(px,nz)
 if(Math.hypot(nx-px,nz-pz)>.001){stopSurvey();toast('前方有障碍，请手动移动');return}
 let k=clamp(1-distance*(1-step)/len,0,1)
 k=k*k*(3-2*k)
 yaw=a0+(a-a0)*k;pitch=p0+(p-p0)*k;dirty=true
 const title=n<3?'钟塔平台':n<6?'东连廊':n<12?'教学楼主廊':n<17?'西侧转角':n<20?'西侧两间教室':'西连廊与楼梯'
 $('surveyStop').textContent=title
 if(step===1&&++survey.next===tourPath.length){stopSurvey();toast('已到西侧楼梯',2200)}
}
$('surveyPlay').onclick=()=>{
 if(!survey)return
 survey.paused=!survey.paused
 $('surveyPlay').textContent=survey.paused?'继续':'暂停'
}
$('surveyExit').onclick=stopSurvey
const focus={
 tour:()=>startSurvey(0),
 thisfloor:()=>startSurvey(storey),
 tour2:()=>startSurvey(1),
 tour3:()=>startSurvey(2),
 tour4:()=>startSurvey(3),
 westwing:()=>landing(205,465,1.22,.164,walk?storey:1),
 westreturn:()=>landing(119,464,-1.335,.175,walk?storey:1),
 groundwest:()=>{selectRoom(0,3);focus.rear()},
 westfirst:()=>{selectRoom(walk?storey:1,3);focus.classroom()},
 westrear:()=>{selectRoom(1,4);focus.teacher()},
 westsecond:()=>{selectRoom(walk?storey:1,4);focus.classroom()},
 westbend:()=>landing(203,482,.08,.178,walk?storey:1),
 upstairs:()=>{selectRoom(1);focus.classroom()},
 gallery:()=>landing(437.6,482.5,1.854,.121,0),
 board:()=>{selectRoom(1);room.decorate(0);roomSpot(6.43,4.16,-pi/2,.111)},
 lockers:()=>{selectRoom(1);room.decorate(0);roomSpot(4.65,4.18,pi/2,.006)},
 lantern:()=>{selectRoom(1,0);room.decorate(1);roomSpot(6.43,4.16,-pi/2,.111)},
 winter:()=>{selectRoom(1,0);room.decorate(1);roomSpot(4.65,4.18,pi/2,.006)},
 ground:()=>{selectRoom(0);focus.classroom()},
 decor:()=>{if(storey&&room.inside(px,pz)){room.decorate();dirty=true}else focus.lantern()},
 classroom:()=>roomSpot(room.front.cx,room.d+2.22,0,-.149),
 backdoor:()=>roomSpot(room.doors[0].cx,room.d+2.22,0,-.149),
 teacher:()=>roomSpot(room.teacherX,room.aisleZ,pi/2,-.178),
 rear:()=>roomSpot(1.105,room.aisleZ,-pi/2,-.052),
 turn:()=>{px=-13.64;pz=97;storey=0;yaw=pi/2;pitch=.012;mode(true,2);climb=F/2;toast('钟塔半层平台 · 中间下楼，两侧上楼',3800)},
 stairs:()=>{px=-22.75;pz=97;storey=0;yaw=-pi/2;pitch=.015;mode(true,2);toast('中间上行，到平台后从任一侧折返',4200)},
 weststairs:()=>{landing(87.8,466,0,.014);toast('从左侧上行，到平台后从右侧折返',4200)},
 south:()=>landing(178,529,-2.41,.26),
 passage:()=>landing(413,615,pi/2,0),
 services:()=>landing(422,482,1.035,.186,storey),
 facade:()=>{px=12;pz=97;yaw=pi/2;pitch=.43;storey=0;mode(true,1)}
}
$('jump').onchange=e=>{const k=e.target.value;e.target.value='';e.target.blur();if(k)stopSurvey();if(focus[k])focus[k]();else if(k)$(k).click()}
$('west').onclick=()=>landing(115,483,pi,.035,storey||1)
function land(x,z){
 for(let j=0;j<34;j+=.8)for(let i=0;i<32;i++){let a=i*pi/16,X=x+j*cos(a),Z=z+j*sin(a)
 if(valid(X,Z)){px=X;pz=Z;pitch=.035;if(!walk)yaw=airYaw;mode(true);return}}
 toast('请选择校园内的空地')
}
$('map').onclick=e=>{let b=$('map').getBoundingClientRect();land((e.clientX-b.left-7)/(b.width-14)*258-121,(e.clientY-b.top-7)/(b.height-14)*341-171)}
canvas.ondblclick=e=>{if(!walk){
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam)
 let p=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),0),new V());if(p)land(p.x,p.z)
}}
function pan(dx,dz){
 const k=dist*.47/innerHeight
 tx=clamp(tx-k*(dx*cos(airYaw)+dz*sin(airYaw)),-125,140)
 tz=clamp(tz-k*(-dx*sin(airYaw)+dz*cos(airYaw)),-165,160);dirty=true
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!walk)zoom(Math.exp(clamp(e.deltaY*.0012,-.35,.35)))},{passive:false})
canvas.onpointerdown=e=>{stopSurvey();route=null;pressStart=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);$('hint').style.opacity=0}
canvas.onpointermove=e=>{
 const last=held.get(e.pointerId);if(!last)return
 let dx=e.clientX-last[0],dy=e.clientY-last[1]
 if(walk){yaw-=dx*.005;pitch=clamp(pitch+dy*.004,-1.26,1.37)}
 else if(held.size===2){
 let [x,y]=Array.from(held.values()).find(p=>p!==last)
 zoom(Math.hypot(last[0]-x,last[1]-y)/Math.max(1,Math.hypot(e.clientX-x,e.clientY-y)));pan(dx/2,dy/2)
 }else if(e.buttons===2||e.shiftKey)pan(dx,dy)
 else {airYaw-=dx*.006;tilt=clamp(tilt+dy*.004,.18,1.56)}
 held.set(e.pointerId,[e.clientX,e.clientY]);dirty=true
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>held.delete(e.pointerId)
canvas.onpointerup=e=>{
 held.delete(e.pointerId)
 if(!pressStart||!walk||Math.hypot(e.clientX-pressStart[0],e.clientY-pressStart[1])>6)return
 const o=room.near(px,pz)
 if(o&&room.hit(cam,2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)===o)flipDoor()
}
const joy=$('joy')
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joy.onpointermove(e)}
joy.onpointermove=e=>{
 if(!joy.hasPointerCapture(e.pointerId))return
 const b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,l=Math.max(30,Math.hypot(x,z));jx=x/l;jz=-z/l
 joy.firstChild.style.transform='translate('+jx*30+'px,'+(-jz*30)+'px)';$('hint').style.opacity=0
}
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=()=>{jx=jz=0;joy.firstChild.style.transform=''}
onkeydown=e=>{
 if($('info').open||e.target===$('jump')&&e.code.startsWith('Arrow'))return
 if(e.code==='KeyF'&&!e.repeat&&walk){flipDoor();return}
 if(e.code==='Escape'&&walk){mode(false);return}
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code.startsWith('Arrow'))e.preventDefault()
 keys[e.code]=true
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};held.clear();joy.onpointerup()}
function map(){
 mini.clearRect(0,0,224,296);mini.save();mini.scale(224/258,296/341);mini.translate(121,171)
 mini.beginPath();outline.forEach(([x,z])=>mini.lineTo(x,z));mini.closePath();mini.fillStyle='#e3ebdf';mini.fill();mini.strokeStyle='#95a59c';mini.stroke()
 mini.fillStyle='#adbac5';footprints.forEach(([x,z,w,d])=>mini.fillRect(x-w/2,z-d/2,w,d))
 mini.beginPath();mini.roundRect(36,-149,92,176,46);mini.fillStyle=historic?'#d89e8d':'#3576a7';mini.fill();mini.fillStyle='#9bc19e';mini.fillRect(48,-113,68,105)
 for(let [a,b,u,v,r] of runs){mini.strokeStyle=storey?'#197ca2':'#798d8d';mini.lineWidth=storey?4:2;mini.beginPath();mini.moveTo(a,b);mini.lineTo(u,v);mini.stroke()}
 mini.translate(px,pz);mini.rotate(-yaw);mini.fillStyle='#1467e3';mini.strokeStyle='white';mini.lineWidth=2.9;mini.beginPath();mini.moveTo(0,-17);mini.lineTo(10,10);mini.lineTo(0,6);mini.lineTo(-10,10);mini.closePath();mini.stroke();mini.fill();mini.restore()
}
function flipDoor(){
 if(survey)stopSurvey()
 route=null
 const o=room.near(px,pz)
 if(o&&!room.toggle(o,px,pz))toast('先离门扇远一点，再开关门',1900)
 dirty=true
}
$('toggleDoor').onclick=flipDoor
$('passDoor').onclick=()=>{
 const o=room.near(px,pz)
 if(!o||!o.open)return
 const entering=!room.inside(px,pz)
 const [x,z]=room.local(px,pz)
 const turn=o.dir===1?-pi/2:pi/2
 let path=entering?[[o.cx,room.d+1.06,0,-.08],[o.cx,room.d-.44,0,-.08],[o.cx,room.d-2,.21*turn,-.11],[o===room.front?room.teacherX:1.105,room.aisleZ,turn,-.15]]:
 [[o.cx,room.d-1.59,pi,-.11],[o.cx,room.d+.28,pi,-.08],[o.cx,room.d+1.91,pi-.55,-.065]]
 if(entering&&z<room.d+1.05&&Math.abs(x-o.cx)<.3||!entering&&z>room.d-1.59&&Math.abs(x-o.cx)<.3)path.shift()
 route=path;dirty=true
}
function doorway(){
 let o=walk&&room.near(px,pz)
 const indoors=walk&&room.inside(px,pz)
 document.body.classList.toggle('indoors',indoors)
 $('interact').hidden=!o||!!route||!!survey
 if(!o)return
 if(!$('hint').textContent.includes('门扇'))$('hint').style.opacity=0
 $('toggleDoor').textContent=o.open?'关门':'开门'
 $('passDoor').hidden=!o.open
 $('passDoor').textContent=indoors?'走出去':'走进去'
}
function guided(dt){
 if(!route)return
 const [x,z,a,p]=route[0],[gx,gz]=room.world(x,z)
 const l=Math.hypot(px-gx,pz-gz),aDiff=Math.atan2(sin(a-yaw),cos(a-yaw))
 let step=Math.min(1,dt/Math.max(.012,l/1.85,Math.abs(aDiff)/2.1))
 yaw+=aDiff*step;pitch+=(p-pitch)*step
 const nx=px+(gx-px)*step,nz=pz+(gz-pz)*step
 if(valid(nx,nz)){px=nx;pz=nz}
 else {route=null;toast('请先走到门前',1400);dirty=true;return}
 if(step===1){route.shift();if(!route.length)route=null}
 dirty=true
}
$('quickRoom').onclick=()=>focus.upstairs()
function render(){
 room=currentRoom(px,pz,storey)
 doorway()
 cam.far=Math.max(2000,dist+800);cam.fov=walk?(cam.aspect<1?room.inside(px,pz)?96:86:66):32;cam.near=walk?.08:Math.max(1,dist*.035);cam.updateProjectionMatrix()
 if(walk){
 cam.position.set(px,1.66+F*storey+climb,pz);cam.rotation.set(pitch,yaw,0,'YXZ')
 scene.fog.near=120;scene.fog.far=490;map()
 }else{
 cam.position.set(tx+sin(airYaw)*cos(tilt)*dist,dist*sin(tilt),tz+cos(airYaw)*cos(tilt)*dist);cam.lookAt(tx,4,tz)
 scene.fog.near=dist+51;scene.fog.far=dist+288
 $('compass').firstChild.style.transform='rotate('+airYaw+'rad)'
 }
 const indoors=walk&&room.inside(px,pz)
 const nearRoom=walk&&(indoors||room.near(px,pz))
 for(let b of Object.values(batches)){
  let p=b.bounds.center
  b.obj.visible=!nearRoom||Math.hypot(p.x-px,p.z-pz)-b.bounds.radius<58
 }
 for(let floor of rooms)for(let bay of floor){
  bay.root.visible=!indoors||bay===room||bay.level===storey&&((bay.bay>=3)!==(room.bay>=3))
  bay.detail(walk&&bay===room||walk&&!indoors&&bay.level===storey&&Math.hypot(px-bay.root.position.x-bay.w/2,pz-bay.root.position.z-bay.d/2)<18)
 }
 sky.position.copy(cam.position);r.render(scene,cam)
 if(!walk){
 let prev=[]
 for(let i of [1,4,2,3,0]){
 let p=places[i],v=new V(p[6],p[8],p[7]).project(cam),x=(v.x+1)*innerWidth*.5,y=(1-v.y)*innerHeight*.5-19,el=$('n'+i)
 const ok=labels&&x>38&&y>(innerWidth<950?148:105)&&x<innerWidth-38&&y<innerHeight-86&&v.z<1&&!prev.some(([X,Y])=>Math.abs(x-X)<(innerWidth<620?69:85)&&Math.abs(y-Y)<46)
 el.style.display=ok?'flex':'none';if(ok){prev.push([x,y]);el.style.left=x+'px';el.style.top=y+'px'}
 }}
 dirty=false
}
let before=0
function loop(time){
 let elapsed=Math.max(0,(time-before)*.001),dt=Math.min(.16,elapsed);before=time
 let f=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)+jz
 let side=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)+jx
 for(let floor of rooms)for(let bay of floor)if(bay.update(Math.min(.34,elapsed)))dirty=true
 if(f||side||keys.KeyQ||keys.KeyE){route=null;if(survey)stopSurvey()}
 if(survey)for(let t=Math.min(.33,elapsed);t>0&&survey;t-=.021)followSurvey(Math.min(t,.021))
 if(route&&room.doors.every(o=>o.t===0||o.t===1)){
  for(let t=Math.min(.72,elapsed);t>0&&route;t-=.035)guided(Math.min(.035,t))
 }
 if(walk&&(keys.KeyQ||keys.KeyE)){yaw+=dt*(keys.KeyQ?1.6:-1.6);dirty=true}
 if(f||side){
 if(walk){
 if(selected!==-1&&Math.hypot(px-places[selected][2],pz-places[selected][3])>8){active('p'+selected,false);selected=-1}
 const onStair=stairs.some(s=>{let [t,l]=s.local(px,pz);return t>-.5&&t<s.end&&Math.abs(l)<s.width/2});const speed=((room.inside(px,pz)||room.near(px,pz))?2.15:onStair?2.35:keys.ShiftLeft||keys.ShiftRight?9:storey?3.2:touch?5.4:4.35)*dt/Math.max(1,Math.hypot(f,side)),dx=(side*cos(yaw)-f*sin(yaw))*speed,dz=(-f*cos(yaw)-side*sin(yaw))*speed
 const steps=Math.max(4,Math.ceil(speed/.092));for(let k=0;k<steps;k++){advance(px+dx/steps,pz);advance(px,pz+dz/steps)}
 dirty=true;$('hint').style.opacity=0
 }else pan(-side*dt*460,f*dt*460)
 }
 if(dirty)render()
 requestAnimationFrame(loop)
}
onresize=()=>{let portrait=cam.aspect<1;resize();if(portrait!==(cam.aspect<1)&&!walk)home()}
if(new URLSearchParams(location.search).has('check')){
 const {checkRoutes}=await import('./check-routes.js')
 checkRoutes(rooms,valid,X,Z,k=>{storey=k},tourPath)
 storey=0
}
resize();$('style').click();home();
if(historic){$('time').textContent='西沣辅道 78 号　/　旧版红跑道';$('era').textContent='切换为航拍蓝跑道';$('era').href='./'}
function deepLink(){
 if(['#door','#classroom','#teacher','#rear','#backdoor'].includes(location.hash))selectRoom(0)
if(survey)stopSurvey()
if(location.hash==='#gate')go(0)
if(location.hash==='#school')go(2)
if(location.hash==='#door')focus.classroom()
if(location.hash==='#bridge')landing(449,492,pi,.02,1)
if(location.hash==='#west')$('west').click()
if(location.hash==='#hall')focus.passage()
if(Object.hasOwn(focus,location.hash.slice(1)))focus[location.hash.slice(1)]()
if(location.hash==='#under')$('under').click()
if(location.hash==='#clock')go(1)
if(location.hash==='#stand')go(4)
if(location.hash==='#corner'){airYaw=0;tilt=1.565;dist=Math.max(313,252/cam.aspect);tx=-58;tz=84;labels=false;active('labels',false)}
if(location.hash==='#entry'){airYaw=0;tilt=1.54;dist=Math.max(165,184/cam.aspect);tx=61;tz=99;labels=false;active('labels',false)}
if(location.hash==='#pool'){px=43;pz=100;yaw=1.13;pitch=.04;mode(true)}
}
onhashchange=deepLink;deepLink()
render();$('loading').style.opacity=0;requestAnimationFrame(loop)
