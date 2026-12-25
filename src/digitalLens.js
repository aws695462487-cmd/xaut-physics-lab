const scales=['10⁻⁸','10⁻⁹','10⁻¹⁰','10⁻¹¹','10⁻¹²','10⁻¹³']
const amp=['10⁻⁸','10⁻⁷','10⁻⁶','10⁻⁵']
const volts=['灯丝','VG1K','VG2A','VG2K']
function labels(id,v,s){
 switch(id){
  case 7:return [s.mode?'传播时间  /  μs':'信号频率  /  kHz']
  case 9:return ['实测温度  /  ℃','设定温度  /  ℃','加热电流  /  A']
  case 17:return ['发生器频率  /  Hz']
  case 28:return v?['灯丝电压  /  V','控制栅电压  /  V','拒斥电压  /  V','第二栅电压  /  V','板极电流  /  '+amp[s.range]+' A']:
   ['温度  /  ℃','板流  /  '+amp[s.range]+' A',volts[s.sel]+'  /  V      步进 '+['0.1','0.5','1','10'][s.cursor]+' V']
  case 32:return ['电压  /  V','光电流  /  '+scales[s.range]+' A']
  case 36:return ['灯丝电流  /  A','励磁电流  /  A','阳极电流  /  μA','阳极电压  /  V']
  case 38:return ['直流源  /  V','标准电流  /  mA','标准电压  /  V']
  default:return []
 }
}
// Copy the live LED surfaces, including clipping/overrange. No conversion or answer lookup.
export function digitalLens(k,id,variant){
 if(!k.digital?.length)return null
 const n=k.digital.length
 const order=id===32&&!variant?[1,0]:id===36?[0,2,1,3]:id===28&&variant?[0,3,1,4,2]:Array.from({length:n},(_,i)=>i)
 const w=n===1?608:n===3?360:480,h=n===1?204:218
 const cols=n>3?2:n,rows=Math.ceil(n/cols)
 const canvas=document.createElement('canvas')
 canvas.width=cols*w+16;canvas.height=rows*h+16
 const c=canvas.getContext('2d')
 let last=''
 function update(){
  const s=k.latest()||{}
  const parts=labels(id,variant,s)
  const signature=parts.join('|')+':'+k.digital.map(m=>m.version).join('_')
  if(signature===last)return
  last=signature
  c.fillStyle='#162727';c.fillRect(0,0,canvas.width,canvas.height)
  for(let i=0;i<n;i++){
   const j=order[i],source=k.digital[j].image
   const x=16+i%cols*w,y=16+Math.floor(i/cols)*h
   c.fillStyle='#2c3b3b';c.beginPath();c.roundRect(x,y,w-16,h-16,11);c.fill()
   const factor=Math.min((w-54)/source.width,(h-96)/source.height)
   const aw=source.width*factor,ah=source.height*factor
   c.fillStyle='#071010';c.beginPath();c.roundRect(x+12,y+11,w-40,h-80,7);c.fill()
   c.drawImage(source,x+(w-16-aw)/2,y+11+(h-80-ah)/2,aw,ah)
   c.font='600 '+(cols===3?26:28)+'px "Microsoft YaHei",sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e3eee9';c.fillText(parts[j]||'显示窗',x+(w-16)/2,y+h-42,w-35)
  }
 }
 return {canvas,update}
}

