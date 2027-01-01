import { useMemo } from 'react';
import { WebView } from 'react-native-webview';
export function KidsStage({html,onMessage,title}:{html:string;onMessage:(raw:unknown)=>void;title:string}){
 const source=useMemo(()=>({html}),[html]);
 return <WebView accessibilityLabel={title} source={source} originWhitelist={['*']} onShouldStartLoadWithRequest={r=>r.url==='about:blank'||r.url.startsWith('data:text/html')} onMessage={e=>onMessage(e.nativeEvent.data)} style={{height:840,backgroundColor:'transparent'}} />;
}
