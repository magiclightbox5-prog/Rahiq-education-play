import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { DINO_TOTAL, DINO_WIN_PATTERN, DINO_WRONG_PATTERN } from '@/shared/play-games';

// Native-only bridge for the attached dinosaur game.
// The file itself is a small "crop & download" shell whose real game lives in
// a <template> rendered into an inner <iframe id="preview">. This bridge
// injects a tiny observer into the shell page (the file on disk is untouched)
// which polls the inner iframe's #done/#msg elements and posts progress,
// wrong steps, and wins back to React Native. No game logic is changed.
const BRIDGE_SCRIPT = `
(function () {
  if (window.__dinoBridgeInstalled) return;
  window.__dinoBridgeInstalled = true;
  var sentDone = -1;
  var sentWin = false;
  var lastWrongMsg = '';
  var winPattern = new RegExp(${JSON.stringify(DINO_WIN_PATTERN.source)}, ${JSON.stringify(DINO_WIN_PATTERN.flags)});
  var wrongPattern = new RegExp(${JSON.stringify(DINO_WRONG_PATTERN.source)}, ${JSON.stringify(DINO_WRONG_PATTERN.flags)});
  function post(type, score) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, score: score }));
      }
    } catch (e) {}
  }
  function tick() {
    try {
      var frame = document.getElementById('preview');
      var doc = (frame && frame.contentDocument) || document;
      if (!doc) return;
      var doneEl = doc.getElementById('done');
      var msgEl = doc.getElementById('msg');
      var n = doneEl ? parseInt(doneEl.textContent || '', 10) : NaN;
      if (!isNaN(n) && n !== sentDone) {
        sentDone = n;
        post('progress', n);
      }
      var msg = msgEl ? (msgEl.textContent || '') : '';
      if (wrongPattern.test(msg)) {
        if (msg !== lastWrongMsg) {
          lastWrongMsg = msg;
          post('wrong', isNaN(n) ? 0 : n);
        }
      } else {
        lastWrongMsg = '';
      }
      var won = !isNaN(n) && n >= ${DINO_TOTAL} && winPattern.test(msg);
      if (won && !sentWin) {
        sentWin = true;
        post('win', ${DINO_TOTAL});
      }
    } catch (e) {}
  }
  setInterval(tick, 500);
  tick();
  true;
})();
`;

export interface DinoWebViewProps {
  html: string;
  onProgress: (score: number) => void;
  onWrong?: () => void;
  onWin: (score: number) => void;
}

export function DinoWebView({ html, onProgress, onWrong, onWin }: DinoWebViewProps) {
  return (
    <View style={styles.wrap}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled={false}
        injectedJavaScript={BRIDGE_SCRIPT}
        injectedJavaScriptBeforeContentLoaded={BRIDGE_SCRIPT}
        onMessage={(event) => {
          try {
            const data = JSON.parse(String(event.nativeEvent.data ?? ''));
            if (data?.type === 'wrong') {
              onWrong?.();
              return;
            }
            const score = Number(data?.score);
            if (!Number.isFinite(score)) return;
            if (data.type === 'win') onWin(score);
            else if (data.type === 'progress') onProgress(score);
          } catch {}
        }}
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 720, overflow: 'hidden', backgroundColor: '#FFF9E6' },
  web: { flex: 1, backgroundColor: '#FFF9E6' },
});
