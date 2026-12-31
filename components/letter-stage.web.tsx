import { useRef, useEffect } from "react";
import { receiveLetters } from "@/lib/letter-progress";

export function LetterStage({ html, language }: { html: string; language: "ar" | "en" }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.source === frame.current?.contentWindow &&
        event.origin === window.location.origin
      )
        receiveLetters(event.data, language);
    }
    window.addEventListener("message", receive);
    return () => {
      window.removeEventListener("message", receive);
      window.speechSynthesis?.cancel();
    };
  }, [language]);
  return (
    <iframe
      title={language === "en" ? "Rahiq Letters game" : "لعبة رحيق الحروف"}
      ref={frame}
      srcDoc={html}
      allow="microphone 'self'"
      style={{
        border: 0,
        width: "100%",
        height: "100%",
        flex: 1,
        display: "block",
        background: "#091A34",
      }}
    />
  );
}
