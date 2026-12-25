
export const deg=Math.PI/180, tau=Math.PI*2, ink='#212427', alu='#a4abae'
export const dial=(group,label,min,max,step,value,unit='',drag)=>({group,label,min,max,step,value,unit,drag})
export const pick=(group,label,options=['关','开'],value=0)=>({group,label,options,value})
export const good=rows=>rows.filter(r=>r.valid&&r.accurate&&r.v.every(Number.isFinite))
export function lens(c,w,h,fill){
 c.fillStyle='#090909'; c.fillRect(0,0,w,h); c.save(); c.translate(w/2,h/2); c.scale(h/600,h/600)
 c.beginPath(); c.arc(0,0,294,0,tau); c.clip(); c.fillStyle=fill;c.fillRect(-300,-300,600,600)
}
export function finish(c){
 c.filter='none';let g=c.createRadialGradient(0,0,135,0,0,295)
 g.addColorStop(0,'#0000');g.addColorStop(.88,'#1113');g.addColorStop(1,'#000c');c.fillStyle=g;c.fillRect(-300,-300,600,600);c.restore()
}
export function shaft(k,p,z,l,r,color=alu){return k.cyl(p,0,0,z,r,l,color,'z',64)}
export function rack(k,p,x,y,z,r,h,key){
 let g=k.group(p,x,y,z)
 k.cyl(g,0,0,0,r,h,ink)
 for(let i=0;i<24;i++)k.cyl(g,r*Math.cos(i*tau/24),0,r*Math.sin(i*tau/24),.55,h-.4,'#393939','y',5)
 k.bind(g,key);return g
}

