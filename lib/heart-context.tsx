import React, { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {type HeartProtection} from '@/shared/achievement-rewards';
import { changeHearts, refill, secondsToHeart, type HeartBank } from '@/shared/heart-bank';
const KEY = 'noorbox.hearts.v11';
const Context = createContext<{hearts:number; seconds:number; setHearts:React.Dispatch<React.SetStateAction<number>>; practice:()=>void; registerPractice:(handler:()=>void)=>()=>void; ready:boolean; protection?:HeartProtection; setProtection:(p?:HeartProtection)=>void; now:number} | null>(null);
export function HeartProvider({children}: {children:ReactNode}) {
  const handlerRef=useRef<(()=>void)|null>(null);
  const registerPractice=useCallback((handler:()=>void)=>{handlerRef.current=handler;return()=>{if(handlerRef.current===handler)handlerRef.current=null;};},[]);
  const practice=useCallback(()=>handlerRef.current?.(),[]);
  const [bank,setBank] = useState<HeartBank>(()=>({hearts:5,since:Date.now()}));
  const [protection,setProtectionState]=useState<HeartProtection>();const protectionRef=useRef<HeartProtection|undefined>(undefined);
  const setProtection=useCallback((p?:HeartProtection)=>{protectionRef.current=p;setProtectionState(p);},[]);
  const ref=useRef(bank); const [ready,setReady]=useState(false); const [now,setNow]=useState(Date.now());
  const write=useCallback((next:HeartBank)=>{ref.current=next;setBank(next);void AsyncStorage.setItem(KEY,JSON.stringify(next)).catch(()=>{});},[]);
  useEffect(()=>{let live=true; void AsyncStorage.getItem(KEY).then(raw=>{if(!live)return;try{const b=raw?JSON.parse(raw):null;if(b&&Number.isFinite(b.hearts)&&Number.isFinite(b.since))write(refill(b));}catch{}setReady(true);}).catch(()=>{if(live)setReady(true);});return()=>{live=false;};},[write]);
  useEffect(()=>{if(!ready)return;const tick=()=>{const t=Date.now();setNow(t);const b=refill(ref.current,t);if(b.hearts!==ref.current.hearts||b.hearts<5&&b.since!==ref.current.since)write(b);};tick();const id=setInterval(tick,1000);return()=>clearInterval(id);},[ready,write]);
  const setHearts=useCallback((value:React.SetStateAction<number>)=>{const t=Date.now();setNow(t);const current=refill(ref.current,t);const next=changeHearts(current,value,t);if(protectionRef.current && protectionRef.current.until>t && next.hearts<current.hearts)return;write(next);},[write]);
  return <Context.Provider value={{hearts:protection&&protection.until>now?5:bank.hearts,protection:protection&&protection.until>now?protection:undefined,setProtection,now,seconds:secondsToHeart(bank,now),setHearts,practice,registerPractice,ready}}>{children}</Context.Provider>;
}
export function useHeartBank(){const c=useContext(Context);if(!c)throw new Error('HeartProvider missing');return c;}
export function useGameHearts(){const {hearts,setHearts}=useHeartBank();return [hearts,setHearts] as const;}
