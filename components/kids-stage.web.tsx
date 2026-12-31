import { useEffect, useRef } from 'react';
export function KidsStage({html,onMessage,title}:{html:string;onMessage:(raw:unknown)=>void;title:string}) {
 const frame=useRef<HTMLIFrameElement>(null);
 useEffect(()=>{const receive=(e:MessageEvent)=>{if(e.source===frame.current?.contentWindow&&e.origin===window.location.origin)onMessage(e.data);};window.addEventListener('message',receive);return()=>{window.removeEventListener('message',receive);window.speechSynthesis?.cancel();};},[onMessage]);
 return <iframe ref={frame} title={title} srcDoc={html} style={{width:'100%',height:840,border:0,display:'block',borderRadius:18,background:'#fff'}} />;
}
