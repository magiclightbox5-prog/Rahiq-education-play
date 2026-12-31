import React,{useEffect,useRef} from "react";
import {advanceAngle,contourEdges,GLYPH_DEPTH,GLYPH_SIZE,project,wrapAngle,type Edge} from "./hologram-model";

const SIZE=GLYPH_SIZE, HALF=SIZE/2, DEPTH=GLYPH_DEPTH/2;
const TILT=-0.20;
const FONT='bold 290px "Noto Sans Arabic", "Cairo", "Amiri", "Segoe UI", Tahoma, Arial, sans-serif';
function makeGlyph(letter:string,english:boolean){
  const face=document.createElement("canvas");face.width=SIZE;face.height=SIZE;
  const ctx=face.getContext("2d",{willReadFrequently:true});
  if(!ctx)return null;
  ctx.font=FONT;ctx.textAlign="left";ctx.textBaseline="alphabetic";ctx.direction=english?"ltr":"rtl";
  const m=ctx.measureText(letter);
  const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
  const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  const fit=190/Math.max(1,width||m.width,height||230);
  ctx.save();ctx.translate(HALF,HALF);ctx.scale(fit,fit);
  ctx.fillStyle="#fff";
  ctx.fillText(letter,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  ctx.restore();
  const data=ctx.getImageData(0,0,SIZE,SIZE).data;
  const alpha=new Uint8Array(SIZE*SIZE);
  for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];
  const edges=contourEdges(alpha,SIZE,SIZE);
  ctx.globalCompositeOperation="source-in";
  const gradient=ctx.createLinearGradient(0,24,0,SIZE-24);
  gradient.addColorStop(0,"#eaffff");gradient.addColorStop(.42,"#89fbff");gradient.addColorStop(1,"#27c7f7");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,SIZE,SIZE);
  ctx.globalCompositeOperation="source-atop";ctx.fillStyle="rgba(0,84,140,.14)";
  for(let y=0;y<SIZE;y+=6)ctx.fillRect(0,y,SIZE,1);
  return {face,edges};
}
function render(ctx:CanvasRenderingContext2D,face:HTMLCanvasElement,edges:Edge[],w:number,h:number,theta:number,time:number,audio:number){
  ctx.clearRect(0,0,w,h);
  const float=Math.sin(time*1.4)*3, scale=Math.min(w*.86,h*.95)/SIZE*(1+audio*.13);
  const cx=w/2,cy=h*.46+float;
  const basis=(x:number,y:number,z:number)=>project(x-HALF,y-HALF,z,theta,TILT);
  // Extrusion: visible boundary walls, sorted far to near.
  const s=Math.sin(theta),c=Math.cos(theta);
  const walls=edges.filter(e=>-e.nx*s*Math.cos(TILT)+e.ny*Math.sin(TILT)>.0001)
    .map(e=>{const v=[basis(e.x1,e.y1,-DEPTH),basis(e.x2,e.y2,-DEPTH),basis(e.x2,e.y2,DEPTH),basis(e.x1,e.y1,DEPTH)];
      return {v,depth:v.reduce((sum,p)=>sum+p.z,0)/4,light:Math.abs(e.nx*s)*.8+Math.abs(e.ny)*.2};})
    .sort((a,b)=>a.depth-b.depth);
  for(const {v,light} of walls){
    ctx.beginPath();v.forEach((p,i)=>i===0?ctx.moveTo(cx+p.x*scale,cy+p.y*scale):ctx.lineTo(cx+p.x*scale,cy+p.y*scale));ctx.closePath();
    ctx.fillStyle=`rgb(${Math.round(12+light*20)},${Math.round(94+light*102)},${Math.round(154+light*99)})`;
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.4;ctx.fill();ctx.stroke();
  }
  // The near face is the orthographic projection of the original glyph,
  // including its holes and dots; the back face naturally mirrors on rotation.
  if(Math.abs(c)>.004){
    const z=c>=0?DEPTH:-DEPTH;
    const origin=basis(0,0,z),right=basis(SIZE,0,z),down=basis(0,SIZE,z);
    ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
    ctx.transform((right.x-origin.x)/SIZE,(right.y-origin.y)/SIZE,(down.x-origin.x)/SIZE,(down.y-origin.y)/SIZE,origin.x,origin.y);
    ctx.shadowColor="#31ddff";ctx.shadowBlur=17+audio*13;ctx.drawImage(face,0,0);ctx.restore();
  }
}
export function HologramLetter({letter,english,audioLevel,rotating}:{letter:string;english:boolean;audioLevel:number;rotating:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const meter=useRef<HTMLSpanElement>(null),dial=useRef<HTMLSpanElement>(null);
  const angle=useRef(0), drag=useRef<{x:number;id:number}|null>(null), playing=useRef(rotating), volume=useRef(audioLevel);
  playing.current=rotating;volume.current=audioLevel;
  useEffect(()=>{
    const element=canvas.current;if(!element)return;
    const ctx=element.getContext("2d");if(!ctx)return;
    let glyph=makeGlyph(letter,english);
    let active=true,raf=0,last=0,w=0,h=0,dpr=1;
    angle.current=0;
    function resize(){
      if(!element||!ctx)return;
      const box=element.getBoundingClientRect();
      dpr=Math.min(2,window.devicePixelRatio||1);w=box.width;h=box.height;
      element.width=Math.max(1,Math.round(w*dpr));element.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
    observer?.observe(element);window.addEventListener("resize",resize);resize();
    // Regenerate if a platform font is still loading.
    void document.fonts?.ready.then(()=>{if(active)glyph=makeGlyph(letter,english);});
    function draw(now:number){
      if(!active||!ctx)return;
      const dt=last?Math.min((now-last)/1000,.1):0;last=now;
      if(playing.current&&!drag.current&&!document.hidden)angle.current=advanceAngle(angle.current,dt);
      if(glyph&&w&&h)render(ctx,glyph.face,glyph.edges,w,h,angle.current,playing.current?now/1000:0,volume.current);
      const degrees=Math.floor(angle.current*180/Math.PI);
      if(meter.current)meter.current.textContent=degrees+"°";
      if(dial.current)dial.current.style.setProperty("--angle",degrees+"deg");
      raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw);
    return()=>{active=false;cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener("resize",resize);};
  },[letter,english]);
  return <div className="hologram-scene" aria-hidden="true"><div className="beam"/><div className="orbit"/><canvas
    className="hologram-canvas" ref={canvas}
    onPointerDown={e=>{drag.current={x:e.clientX,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(!drag.current||drag.current.id!==e.pointerId)return;angle.current=wrapAngle(angle.current+(e.clientX-drag.current.x)*.018);drag.current.x=e.clientX;}}
    onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
  >{letter}</canvas><div className="angle-display"><span ref={dial} className="angle-dial"/><span ref={meter}>0°</span><span> / 360°</span></div></div>;
}
