// Only the paper companion uses this fixed order. Ordinary practice stays shuffled.
export function printOrder(bi,j,x){
 if(x.type==='T')return [0,1]
 if(x.type!=='M')return []
 const orders=[[2,0,3,1],[1,2,0,3],[3,2,1,0],[0,3,1,2],[3,1,0,2],[1,3,2,0],[0,2,3,1],[2,0,1,3]]
 return [...orders[(bi*7+j*3+1)%orders.length]]
}
