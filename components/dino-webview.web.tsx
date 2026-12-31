// Web build uses the <iframe srcDoc> path in dino-game-embed.tsx instead.
// This stub keeps Metro from pulling react-native-webview into the web bundle.
export interface DinoWebViewProps {
  html: string;
  onProgress: (score: number) => void;
  onWin: (score: number) => void;
}

export function DinoWebView(_props: DinoWebViewProps) {
  return null;
}
