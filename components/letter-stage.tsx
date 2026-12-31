import { useMemo } from "react";
import { WebView } from "react-native-webview";
import { receiveLetters } from "@/lib/letter-progress";
export function LetterStage({ html, language }: { html: string; language: "ar" | "en" }) {
  const source = useMemo(() => ({ html }), [html]);
  return (
    <WebView
      source={source}
      originWhitelist={["*"]}
      onShouldStartLoadWithRequest={(r) =>
        r.url === "about:blank" || r.url.startsWith("data:text/html")
      }
      onMessage={(event) => receiveLetters(event.nativeEvent.data, language)}
      style={{ flex: 1, backgroundColor: "#091A34" }}
    />
  );
}
