import * as T from 'three'

// One moulded surround with a sloped inner wall. Leave the glass and screen hit area open.
export function surround(k,p,x,y,w,h,lip,depth,color){
 const points=[],indices=[],colors=[],N=24
 const profile=[[lip,0,.77],[lip,depth-.95,.92],[lip-.9,depth,1],[lip*.63,depth,1],[lip*.48,depth-.4,.98],[.37,1.8,.6],[0,1.6,.29],[0,0,.22]]
 for(const [j,[offset,z,shade]] of profile.entries()){
  const r=1.55+offset*.56
  for(let i=0;i<N;i++){
   const corner=Math.floor(i/6),a=(corner+(i%6)/5)*Math.PI/2
   points.push((w/2+offset-r)*(corner===0||corner===3?1:-1)+r*Math.cos(a),
    (h/2+offset-r)*(corner<2?1:-1)+r*Math.sin(a),z)
   colors.push(shade,shade,shade)
   if(j){
    const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N
    indices.push(a,b,b+N,a,b+N,a+N)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 const frame=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.43,vertexColors:true}))
 frame.position.set(x,y,0);frame.castShadow=frame.receiveShadow=true;p.add(frame)
 return frame
}
export function crtFrame(k,p,x,y,w,h,trace,pixels=840){
 surround(k,p,x,y,w-.2,h-.2,7,9.2,'#d9d1b6')
 k.box(p,x,y,.59,w+.2,h+.2,1.18,'#222723')
 const screen=k.screen(p,x,y,1.42,w,h,trace,pixels)
 // Preserve thin graticule lines when a bench view reduces the tube to 120–200 px.
 const map=screen.material.map
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
 return screen
}

// Static blue filter glass and ten by eight graticule, also used in the detached lens.
const grids=new Map()
export function crtGrid(c,W,H,on){
 const id=[W,H,!!on].join()
 if(!grids.has(id)){
  const tile=document.createElement('canvas');tile.width=W;tile.height=H
  const a=tile.getContext('2d')
  a.scale(W/10,H/8)
  const shade=a.createRadialGradient(5.1,4,1,5.1,4,6.65)
  ;(on?['#096994','#075780','#06304a']:['#76a3b5','#6696a9','#345569']).forEach((s,i)=>shade.addColorStop(i*.5,s))
  a.fillStyle=shade;a.fillRect(0,0,10,8)
  a.strokeStyle=on?'#05283e':'#2a4856';a.lineWidth=.016;a.beginPath()
  for(let i=0;i<=10;i++){a.moveTo(i,0);a.lineTo(i,8)}
  for(let i=0;i<=8;i++){a.moveTo(0,i);a.lineTo(10,i)}
  for(let i=1;i<50;i++){
   a.moveTo(i/5,3.927);a.lineTo(i/5,4.073)
   if(i<40){a.moveTo(4.927,i/5);a.lineTo(5.073,i/5)}
  }
  a.stroke()
  a.globalAlpha=.7;a.setLineDash([.044,.094]);a.lineWidth=.012;a.beginPath()
  for(let y of [1.6,6.4]){a.moveTo(0,y);a.lineTo(10,y)}
  a.stroke()
  a.font='.16px Arial';a.fillStyle=a.strokeStyle
  for(let [y,s] of [[1,'100'],[1.6,'90'],[6.4,'10'],[7,'0']])a.fillText(s,.045,y-.055)
  grids.set(id,tile)
 }
 c.drawImage(grids.get(id),0,0)
}

// Bake fixed legends and graduations into one thin decal per panel.
export function printPanel(k,p,w,h,draw,pixels=2048){
 return k.texture(p,0,0,.23,w,h,(c,W,H)=>{
  c.translate(W/2,H/2);c.scale(W/w,H/h)
  const ink='#202838'
  function text(x,y,str,size=4,col=ink,max=100,weight=600){
   c.font=weight+' '+size+'px Arial,"Microsoft YaHei",sans-serif'
   c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,-y,max)
  }
  function bar(x,y,b,d,col=ink,r=0){
   c.fillStyle=col;c.beginPath();c.roundRect(x-b/2,-y-d/2,b,d,r);c.fill()
  }
  function strip(x,y,b,s,size=4.6){
   const gap=Math.min(b-5,s.length*size*.66+3),width=(b-gap)/2
   for(let i of [-1,1])bar(x+i*(b-width)/2,y,width,2.15,ink,1)
   text(x,y,s,size,ink,gap-1)
  }
  function ticks(x,y,r,opts,n=12){
   c.lineWidth=.37;c.strokeStyle=ink;c.beginPath()
   c.arc(x,-y,r+1.1,-Math.PI/2-2.42,-Math.PI/2+2.42)
   n=opts?opts.length-1:n
   for(let i=0;i<=n;i++){
    const t=-2.42+i*4.84/n,u=Math.sin(t),v=Math.cos(t),rr=r+(opts||i%3===0?2.7:1.9)
    c.moveTo(x+u*(r+1),-y-v*(r+1));c.lineTo(x+u*rr,-y-v*rr)
    if(opts)text(x+u*(r+5),y+v*(r+5),opts[i],3.3,opts[i]==='X-Y'?'#144a89':ink,Math.min(8,4.55*(r+5)/n))
   }
   c.stroke()
  }
  draw({c,text,strip,bar,ticks,ink})
 },pixels)
}

