// This uses the same world transforms and collision checks as the walk controls.
export function checkRoutes(rooms,valid,X,Z,setLevel){
 const failed=[]
 let count=0
 const check=(ok,label)=>{if(!ok)failed.push(label)}
 const trace=(a,b,test,n=80)=>{
  for(let i=0;i<=n;i++){
   let t=i/n
   if(!test(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false
  }
  return true
 }
 for(const [level,floor] of rooms.entries()){
  setLevel(level)
  check(floor.length===5,'room count on floor '+(level+1))
  for(const room of floor)for(const door of room.doors){
   const id=[level+1,room.bay,door===room.front?'front':'back'].join('/')
   count++
   const pass=(u,v)=>valid(...room.world(u,v))
   check(!pass(door.cx,room.d),id+' closed')
   const from=[door.cx,room.d+2.22]
   check(room.near(...room.world(...from))===door,id+' proximity')
   check(room.toggle(door,...room.world(...from)),id+' toggle')
   room.update(1)
   let prev=from
   for(let next of [[door.cx,room.d-2],[door===room.front?room.teacherX:1.105,room.aisleZ],[door.cx,room.d-1.59],[door.cx,room.d+1.91]]){
    check(trace(prev,next,pass),id+' blocked at '+next)
    prev=next
   }
   room.toggle(door,...room.world(...prev))
   room.update(1)
   check(!pass(door.cx,room.d),id+' reclosed')
  }
  for(let [a,b] of [[[390,480],[203,480]],[[203,480],[203,462]],[[203,462],[94,462]]]){
   check(trace(a,b,(u,v)=>valid(X(u),Z(v)),320),'corridor '+(level+1)+' at '+a)
  }
 }
 check(count===40&&rooms.length===4,'layout')
 if(failed.length)throw Error(failed.join('\n'))
 console.info('Walk checks passed: '+count+' doors, '+rooms.length+' floors.')
}
