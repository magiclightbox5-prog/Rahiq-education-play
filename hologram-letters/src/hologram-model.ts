// A glyph silhouette is extruded along z; every contour edge (including holes
// and detached Arabic dots) forms a real 3-D side wall.
export type Edge = { x1:number; y1:number; x2:number; y2:number; nx:number; ny:number };
export const FULL_TURN = Math.PI*2;
export const TURN_SECONDS = 8;
export const GLYPH_SIZE = 256;
export const GLYPH_DEPTH = 52;
export function wrapAngle(angle:number){return ((angle%FULL_TURN)+FULL_TURN)%FULL_TURN;}
export function advanceAngle(angle:number,seconds:number){return wrapAngle(angle+seconds*FULL_TURN/TURN_SECONDS);}
export function contourEdges(mask:ArrayLike<number>,width:number,height:number):Edge[]{
  const edges:Edge[]=[];
  const ink=(x:number,y:number)=>x>=0&&y>=0&&x<width&&y<height&&mask[y*width+x]>=128;
  // Combine neighboring collinear segments to keep the renderer lightweight.
  for(let y=0;y<=height;y++)for(const ny of [-1,1]){
    let start=-1;
    for(let x=0;x<=width;x++){
      const on=x<width&&(ny===-1?ink(x,y)&&!ink(x,y-1):ink(x,y-1)&&!ink(x,y));
      if(on&&start<0)start=x;
      if(!on&&start>=0){edges.push({x1:start,y1:y,x2:x,y2:y,nx:0,ny});start=-1;}
    }
  }
  for(let x=0;x<=width;x++)for(const nx of [-1,1]){
    let start=-1;
    for(let y=0;y<=height;y++){
      const on=y<height&&(nx===-1?ink(x,y)&&!ink(x-1,y):ink(x-1,y)&&!ink(x,y));
      if(on&&start<0)start=y;
      if(!on&&start>=0){edges.push({x1:x,y1:start,x2:x,y2:y,nx,ny:0});start=-1;}
    }
  }
  return edges;
}
export function project(x:number,y:number,z:number,angle:number,tilt:number){
  const c=Math.cos(angle),s=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const zz=-x*s+z*c;
  return {x:x*c+z*s,y:y*ct-zz*st,z:y*st+zz*ct};
}
