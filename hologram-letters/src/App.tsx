import React, {
  useState,
  useRef,
  useEffect,
} from "react";
import { HologramLetter } from "./HologramLetter";
declare global {
  interface Window {
    __rahiqInitial?: string[];
    __rahiqLanguage?: "ar" | "en";
    ReactNativeWebView?: { postMessage: (msg: string) => void };
  }
}
const isEnglish = window.__rahiqLanguage === "en";
const t = (ar: string, en: string) => isEnglish ? en : ar;
document.documentElement.lang = isEnglish ? "en" : "ar";
document.documentElement.dir = isEnglish ? "ltr" : "rtl";
document.title = t("رحيق الحروف", "Rahiq Letters");
// ==================== قاعدة البيانات المدمجة (لا حاجة لفايربيس) ====================
interface ArabicLetter {
  letter: string;
  name: string;
}

const ARABIC_ALPHABET: ArabicLetter[] = [
  { letter: "ا", name: "ألف" },
  { letter: "ب", name: "باء" },
  { letter: "ت", name: "تاء" },
  { letter: "ث", name: "ثاء" },
  { letter: "ج", name: "جيم" },
  { letter: "ح", name: "حاء" },
  { letter: "خ", name: "خاء" },
  { letter: "د", name: "دال" },
  { letter: "ذ", name: "ذال" },
  { letter: "ر", name: "راء" },
  { letter: "ز", name: "زاي" },
  { letter: "س", name: "سين" },
  { letter: "ش", name: "شين" },
  { letter: "ص", name: "صاد" },
  { letter: "ض", name: "ضاد" },
  { letter: "ط", name: "طاء" },
  { letter: "ظ", name: "ظاء" },
  { letter: "ع", name: "عين" },
  { letter: "غ", name: "غين" },
  { letter: "ف", name: "فاء" },
  { letter: "ق", name: "قاف" },
  { letter: "ك", name: "كاف" },
  { letter: "ل", name: "لام" },
  { letter: "م", name: "ميم" },
  { letter: "ن", name: "نون" },
  { letter: "ه", name: "هاء" },
  { letter: "و", name: "واو" },
  { letter: "ي", name: "ياء" },
];

// ==================== حفظ التقدم ====================
const LETTERS = isEnglish ? Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", letter => ({ letter, name: letter })) : ARABIC_ALPHABET;
const PROGRESS_KEY = isEnglish ? "holoalif_progress_en_v1" : "holoalif_progress_v1";

function useProgress() {
  const [learned, setLearned] = useState<string[]>(() => {
    if (Array.isArray(window.__rahiqInitial)) return window.__rahiqInitial;
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "[]");
    } catch {
      return [];
    }
  });
  function save(next: string[]) {
    setLearned(next);
    const message = JSON.stringify({ type: "rahiq.letters", language: isEnglish ? "en" : "ar", learned: next });
    if (window.ReactNativeWebView)
      window.ReactNativeWebView.postMessage(message);
    else if (window.parent !== window) window.parent.postMessage(message, "/");
    else
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {}
  }
  function markLearned(letter: string) {
    if (!learned.includes(letter)) save([...learned, letter]);
  }
  function resetProgress() {
    save([]);
  }
  return { learned, markLearned, resetProgress, totalLearned: learned.length };
}

// ==================== تفاعل الصوت والماوس ====================
function useAudioLevel(enabled: boolean, onUnavailable: () => void) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setLevel(0);
      return;
    }
    let raf: number | undefined;
    let stream: MediaStream | undefined;
    let ctx: AudioContext | undefined;
    let cancelled = false;

    const init = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return onUnavailable();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        ctx.createMediaStreamSource(stream).connect(analyser);

        const loop = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(dataArray);
          const avg =
            dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255;
          setLevel(avg);
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch {
        if (!cancelled) onUnavailable();
      }
    };

    init();

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (ctx) ctx.close().catch(() => {});
    };
  }, [enabled, onUnavailable]);

  return level;
}

// ==================== التطبيق الرئيسي ====================
export default function App() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [mode, setMode] = useState<"learn" | "quiz">("learn");
  const [quizOptions, setQuizOptions] = useState<number[]>([]);
  const [feedback, setFeedback] = useState("");
  const [level,setLevel]=useState(1),[unlocked,setUnlocked]=useState(1),[round,setRound]=useState(0),[score,setScore]=useState(0),[seconds,setSeconds]=useState(14),[finished,setFinished]=useState(false);
  const order=useRef<number[]>([]),answered=useRef(false),scoreRef=useRef(0);
  const budget=[14,13,12,11,9][level-1];
  function shuffled<T>(items:T[]){for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
  function startQuiz(l=level){
    if(quizTimeoutRef.current)window.clearTimeout(quizTimeoutRef.current);
    setLevel(l);order.current=shuffled(LETTERS.map((_,i)=>i)).slice(0,10);setCurrentIdx(order.current[0]);setRound(0);scoreRef.current=0;setScore(0);setFinished(false);setFeedback("");answered.current=false;setMode("quiz");
    setSeconds([14,13,12,11,9][l-1]);setQuizOptions(shuffled([order.current[0],...shuffled(LETTERS.map((_,i)=>i).filter(i=>i!==order.current[0])).slice(0,l+1)]));
  }

  const quizTimeoutRef = useRef<number | null>(null);
  const [mic, toggleMic] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmReset, setConfirm] = useState(false);
  const unavailable = React.useCallback(() => {
    toggleMic(false);
    setMessage(t("الميكروفون غير متاح. يمكنك متابعة التعلّم بدونه.", "Microphone unavailable. You can keep learning without it."));
  }, []);
  const audioLevel = useAudioLevel(mic, unavailable);
  useEffect(() => {
    function pause() {
      if (document.hidden) {
        toggleMic(false);
        window.speechSynthesis?.cancel();
      }
    }
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    setMessage("");
    setConfirm(false);
    window.speechSynthesis?.cancel();
  }, [currentIdx, mode]);

  const [rotating,setRotating] = useState(() => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const { learned, markLearned, resetProgress, totalLearned } = useProgress();

  const currentLetter = LETTERS[currentIdx];

  useEffect(() => {
    return () => {
      if (quizTimeoutRef.current) window.clearTimeout(quizTimeoutRef.current);
    };
  }, []);

  // تشغيل الصوت (استخدام نطق المتصفح العربي بدلاً من روابط CodePen المعطلة 404)
  const playSound = () => {
    setMessage("");
    const voiceError = () =>
      setMessage(t("صوت العربية غير متاح. جرّب متصفحًا يدعم النطق بالعربية.", "Speech is unavailable. Try a browser that supports English speech."));
    if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentLetter.name);
      utterance.lang = isEnglish ? "en-US" : "ar-SA";
      utterance.rate = 0.85;
      utterance.onerror = (e) => {
        if (!["interrupted", "canceled"].includes(e.error)) voiceError();
      };
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        voiceError();
      }
    } else voiceError();
    if (mode === "learn" && !learned.includes(currentLetter.letter)) {
      markLearned(currentLetter.letter);
    }
  };

  function finishAnswer(ok:boolean,timeout=false){
    if(answered.current||finished)return;answered.current=true;
    if(ok){scoreRef.current++;setScore(scoreRef.current);markLearned(currentLetter.letter);}
    const phrases=isEnglish?["Great job!","You are a star!","Excellent!","Amazing!","Well done!"]:["أحسنت يا بطل!","أنت نجم!","ممتاز!","رائع!","إجابة ذكية!"];
    setFeedback(ok?"⭐ "+phrases[round%phrases.length]:timeout?t("انتهى الوقت، تابع!","Time is up — keep going!"):t("لا بأس، حاول في السؤال التالي!","That’s okay — try the next one!"));
    quizTimeoutRef.current=window.setTimeout(()=>{
      if(round===9){setFinished(true);if(scoreRef.current>=7)setUnlocked(u=>Math.max(u,Math.min(5,level+1)));return;}
      const next=order.current[round+1];setRound(round+1);setCurrentIdx(next);setFeedback("");setSeconds(budget);answered.current=false;
      setQuizOptions(shuffled([next,...shuffled(LETTERS.map((_,i)=>i).filter(i=>i!==next)).slice(0,level+1)]));
    },850);
  }
  useEffect(()=>{
    if(mode!=="quiz"||finished||feedback)return;
    const end=Date.now()+budget*1000;setSeconds(budget);
    const timer=window.setInterval(()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));setSeconds(left);if(left===0){window.clearInterval(timer);finishAnswer(false,true);}},200);
    return ()=>window.clearInterval(timer);
  },[mode,round,level,finished,feedback,currentIdx]);
  const nextLetter=()=>setCurrentIdx(i=>(i+1)%LETTERS.length);
  const prevLetter=()=>setCurrentIdx(i=>(i-1+LETTERS.length)%LETTERS.length);
  const checkAnswer=(idx:number)=>finishAnswer(idx===currentIdx);
  const quiz=mode==="quiz";
  const correct=feedback.startsWith("⭐");
  const flip=()=>{if(quizTimeoutRef.current)window.clearTimeout(quizTimeoutRef.current);if(quiz){setFeedback("");setMode("learn");}else startQuiz();};
  const press = useRef({ x: 0, y: 0 });
  return (
    <main dir={isEnglish ? "ltr" : "rtl"} className="game">
      <section className="progress">
        <div>
          <b>{t(`تعلّمت ${totalLearned} من ${LETTERS.length} حرفًا`, `Learned ${totalLearned} of ${LETTERS.length} letters`)}</b>
          <span>{quiz ? t("اختبار الحروف", "Letter quiz") : t("تعلّم الحروف", "Learn letters")}</span>
        </div>
        <div className="meter">
          {LETTERS.map((a) => (
            <i
              key={a.letter}
              className={learned.includes(a.letter) ? "done" : ""}
            />
          ))}
        </div>
      </section>
      {quiz&&<section className="quiz"><div className="options">{[1,2,3,4,5].map(l=><button key={l} disabled={l>unlocked} aria-pressed={l===level} onClick={()=>startQuiz(l)}>{l>unlocked?'🔒 ':''}{l}</button>)}</div><p>{t("المستوى","Level")} {level} · {t("السؤال","Question")} {Math.min(round+1,10)}/10 · ⭐ {score} · ⏱ {seconds}{t(" ث","s")}</p></section>}
      <section className="stage">
        <button
          className={"micro" + (mic ? " listening" : "")}
          aria-pressed={mic}
          title={t("يتفاعل الحرف مع شدة الصوت", "The letter reacts to sound")}
          onClick={() => {
            setMessage("");
            toggleMic(!mic);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
            {!mic && <path d="M2 2L22 22" />}
          </svg>
          {mic ? t("إيقاف الميكروفون", "Turn microphone off") : t("تفعيل الميكروفون", "Turn microphone on")}
        </button>
        <span className="counter" dir="ltr">
          {currentIdx + 1} / {LETTERS.length}
        </span>
        <div
          className="model"
          role="button"
          tabIndex={0}
          aria-label={t("استمع إلى الحرف", "Listen to the letter")}
          onPointerDown={(e) => {
            press.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={(e) => {
            if (
              !e.detail ||
              Math.hypot(
                e.clientX - press.current.x,
                e.clientY - press.current.y,
              ) < 9
            )
              playSound();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              playSound();
            }
          }}
        >
          <HologramLetter letter={currentLetter.letter} english={isEnglish} audioLevel={audioLevel} rotating={rotating} />
        </div>
        <button className="rotation" aria-pressed={rotating} title={t("اسحب الحرف لتدويره يدويًا", "Drag the letter to rotate manually")} onClick={()=>setRotating(v=>!v)}>{rotating?t("إيقاف الدوران","Pause rotation"):t("تدوير 360°","Rotate 360°")}</button>
        <h1>{quiz ? t("طابِق الحرف المضيء", "Match the glowing letter") : currentLetter.name}</h1>
      </section>
      <section className="controls">
        {!quiz && (
          <button onClick={prevLetter} className="step">
            {t("السابق", "Previous")}
          </button>
        )}
        <button className="listen" onClick={playSound}>
          <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 4q8 8 0 16" />
          </svg>
          {t("اضغط للنطق", "Listen")}
        </button>
        {!quiz && (
          <button onClick={nextLetter} className="step">
            {t("التالي", "Next")}
          </button>
        )}
      </section>
      {message && <p role="status">{message}</p>}
      {quiz ? (
        <section className="quiz">
          {finished?<><h2>{score>=7?t("أحسنت! اجتزت المستوى","Well done! Level passed"):t("حاول مرة أخرى","Try again")} · {score}/10</h2><button className="mode" onClick={()=>startQuiz(level)}>{t("العب مجدداً","Play again")}</button>{score>=7&&level<5&&<button className="mode" onClick={()=>startQuiz(level+1)}>{t("المستوى التالي","Next level")}</button>}</>:<>
          <div className="options">
            {quizOptions.map((idx) => (
              <button
                key={idx}
                onClick={() => checkAnswer(idx)}
                disabled={!!feedback}
                className={correct && idx === currentIdx ? "right" : ""}
              >
                {LETTERS[idx].letter}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {feedback || t("اختر الحرف المطابق من الخيارات", "Choose the matching letter from the options")}
          </p></>}
        </section>
      ) : (
        <div className="letters">
          {LETTERS.map((a, i) => (
            <button
              aria-label={a.name}
              aria-pressed={i === currentIdx}
              key={a.letter}
              className={learned.includes(a.letter) ? "learned" : ""}
              onClick={() => setCurrentIdx(i)}
            >
              {a.letter}
            </button>
          ))}
        </div>
      )}
      <button className="mode" onClick={flip}>
        {quiz ? t("العودة للتعلّم", "Back to learning") : t("ابدأ الاختبار", "Start quiz")}
      </button>
      {!quiz &&
        totalLearned > 0 &&
        (confirmReset ? (
          <div className="reset">
            <span>{t("مسح تقدّم الحروف؟", "Clear letter progress?")}</span>
            <button
              onClick={() => {
                resetProgress();
                setConfirm(false);
              }}
            >
              {t("مسح", "Clear")}
            </button>
            <button onClick={() => setConfirm(false)}>{t("إلغاء", "Cancel")}</button>
          </div>
        ) : (
          <button className="reset" onClick={() => setConfirm(true)}>
            {t("إعادة تعيين التقدّم", "Reset progress")}
          </button>
        ))}
    </main>
  );
}
