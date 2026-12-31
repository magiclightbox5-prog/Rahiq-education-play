# دعم الجوال عبر WebView — شرح الكود الكامل

هذا الملف يشرح كيف جُعلت لعبة الديناصور المرفقة (ملف HTML واحد) تعمل على iOS و Android داخل تطبيق Expo، **دون تعديل ملف اللعبة نفسه**، وكيف يصل تقدم الطفل إلى نظام النجوم في توتة.

## 1) لماذا WebView أصلًا؟

ملف `assets/dino-game/dino-game.html` لعبة ويب مكتفية ذاتيًا (سحب وإفلات، كومبو، تلميحات، نطق أسماء الديناصورات). React Native لا يشغّل HTML، فالخيارات:

| الخيار | النتيجة |
| --- | --- |
| إعادة كتابة اللعبة بـ RN | تفقد «كما هي» وتستهلك وقتًا كبيرًا |
| `react-native-webview` | تشغيل الملف نفسه داخل متصفح مضمّن — الخيار المعتمد |
| الويب فقط | اللعبة لا تعمل على الجوال — مرفوض |

المبدأ: **الملف لا يُعدَّل، والتطبيق فقط يراقب النتيجة.**

## 2) تثبيت الحزمة

```bash
pnpm add -w react-native-webview
```

تظهر في `package.json`: `"react-native-webview": "^17.2.0"`. لا تحتاج أي إعداد إضافي في Expo (لا prebuild مطلوب في Managed Workflow).

## 3) الملفان المنصّيان (platform-specific files)

Metro يختار الملف حسب المنصة تلقائيًا، فلا حاجة لشروط `Platform.OS` داخل المكوّن:

- `components/dino-webview.tsx` — نسخة iOS/Android (تستخدم `WebView`).
- `components/dino-webview.web.tsx` — نسخة الويب، تعيد `null` فقط.

الفائدة من نسخة الويب الفارغة: `react-native-webview` لا يدخل حزمة الويب إطلاقًا، فلا يتضخم البناء ولا يفشل.

```tsx
// components/dino-webview.web.tsx
export interface DinoWebViewProps {
  html: string;
  onProgress: (score: number) => void;
  onWin: (score: number) => void;
}

export function DinoWebView(_props: DinoWebViewProps) {
  return null;
}
```

## 4) جسر WebView الكامل

```tsx
// components/dino-webview.tsx
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const BRIDGE_SCRIPT = `
(function () {
  var sentDone = -1;
  var sentWin = false;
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
      var doc = frame && frame.contentDocument;
      if (!doc) return;
      var doneEl = doc.getElementById('done');
      var msgEl = doc.getElementById('msg');
      var n = doneEl ? parseInt(doneEl.textContent || '', 10) : NaN;
      if (!isNaN(n) && n !== sentDone) { sentDone = n; post('progress', n); }
      var msg = msgEl ? (msgEl.textContent || '') : '';
      var won = /أحسنت|رائع|مذهل|win/i.test(msg) && n >= 8;
      if (won && !sentWin) { sentWin = true; post('win', 8); }
    } catch (e) {}
  }
  setInterval(tick, 800);
  tick();
  true;
})();
`;

export function DinoWebView({ html, onProgress, onWin }: DinoWebViewProps) {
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
```

### نقاط مهمة في هذا الكود

1. **`#preview` وليس `document`**: ملف اللعبة قشرة صغيرة فيها `<iframe id="preview">` تُعرض داخلها اللعبة الحقيقية من `<template>`. لذلك يجب النزول إلى `frame.contentDocument`. (على الويب نستخدم `<iframe srcDoc>` مباشرة، فالوصول إلى `contentDocument` مسموح لأنه same-origin.)
2. **`injectedJavaScriptBeforeContentLoaded` + `injectedJavaScript`**: الأول يضمن بدء المؤقّت مبكرًا، والثاني يعيد الحقن بعد اكتمال التحميل. كلاهما آمن لأن السكربت idempotent (لا يرسل نفس القيمة مرتين بفضل `sentDone`).
3. **`postMessage` مع JSON**: رسالة واحدة بصيغة `{type, score}`؛ لا نمرر نصًا حرًا حتى لا يلتبس التقدم بالفوز.
4. **`domStorageEnabled={false}`**: اللعبة لا تحتاج تخزينًا محليًا، وإغلاقه يقلّل السطح المتاح للبيانات.
5. **حماية من التكرار**: `sentWin` يضمن إرسال حدث الفوز مرة واحدة فقط.

## 5) الربط داخل مشغّل اللعبة

`components/dino-game-embed.tsx` يختار المسار حسب المنصة:

```tsx
) : Platform.OS === 'web' ? (
  <iframe
    ref={iframeRef}
    title="لعبة الديناصورات"
    srcDoc={html}
    style={{ width: '100%', height: 720, border: 0, borderRadius: 18, backgroundColor: '#fff9e6' }}
  />
) : (
  <DinoWebView
    html={html}
    onProgress={(score) => setManualScore(Math.max(0, Math.min(DINO_TOTAL, score)))}
    onWin={(score) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finalScore = Math.max(0, Math.min(DINO_TOTAL, score));
      sfx('win');
      setDoneScore(finalScore);
      onFinish(finalScore, DINO_TOTAL);
    }}
  />
)}
```

- `manualScore` يُحدَّث من الجسر، فيظهر العدّاد `س / 8` أعلى الشاشة مباشرة.
- `finishedRef` يمنع احتساب النتيجة مرتين (مرة من الجسر ومرة من زر الإنهاء اليدوي).
- `onFinish(score, DINO_TOTAL)` هو نفس المسار المستخدم على الويب، فيمرّ عبر `recordPlayResult` في `shared/play-games.ts` ويُحفظ في AsyncStorage.

## 6) تحميل ملف HTML داخل التطبيق

الملف يُقرأ عبر `expo-asset` لا عبر `require` مباشر، لأن الملف نصّي وليس صورة:

```tsx
const DINO_HTML = require('@/assets/dino-game/dino-game.html');

const asset = Asset.fromModule(DINO_HTML);
await asset.downloadAsync();
const uri = asset.localUri ?? asset.uri;
const text = await (await fetch(uri)).text();
setHtml(text);
```

النص الناتج يُمرَّر كما هو إلى `source={{ html }}` في WebView أو إلى `srcDoc` في iframe.

## 7) نجوم اللعبة

في `shared/play-games.ts`:

```ts
export const DINO_TOTAL = 8;
export const dinoStarsFor = (placed: number) => (placed >= 8 ? 3 : placed >= 6 ? 2 : placed > 0 ? 1 : 0);
export const dinoScoreRatio = (placed: number) => Math.max(0, Math.min(1, placed / DINO_TOTAL));
```

ثمانية ديناصورات ← ثلاث نجوم كاملة، وستة أو سبعة ← نجمتان، وأي تركيب جزئي ← نجمة واحدة (لا صفر محبط للطفل).

## 8) اختبارات التحقق

`tests/dino-puzzle.test.ts` يغطي:

- `dino-puzzle` موجود في قائمة `GameId` ويُسجَّل في التقدم.
- عتبات النجوم الثمانية صحيحة.
- `dinoScoreRatio` محصور بين 0 و1.

وفي `tests/stage-music.test.ts` (15 اختبارًا) نتأكد أن موسيقى المراحل لا تنشئ مشغّلات زائدة عند التبديل السريع — وهو نفس نمط التحقق المطلوب لأي إضافة صوتية جديدة.

## 9) خطوات التشغيل على الجوال

```bash
pnpm install
pnpm start          # ثم اضغط a أو i، أو امسح رمز QR بتطبيق Expo Go
```

ملاحظة: على Expo Go تعمل `react-native-webview` لأنها ضمن وحدات Expo المدعومة. إن استخدمت Development Build، أعد بناء التطبيق بعد التثبيت (`npx expo run:android` أو `run:ios`).

## 10) قائمة تحقق سريعة قبل النشر

- [ ] `pnpm check` نظيف (TypeScript).
- [ ] `pnpm test` ينجح بالكامل.
- [ ] `pnpm build:web` ينجح، ولعبة الديناصور تعمل في المتصفح.
- [ ] على الجوال: العدّاد يتغير أثناء اللعب، وشاشة النتيجة تظهر تلقائيًا عند إكمال الثمانية.
- [ ] زر «أنهيتُ التركيب» يعمل كبديل عند أي ظرف.
- [ ] ملف `assets/dino-game/dino-game.html` لم يُعدَّل (بصمة MD5: `e5cda4baee2f46b6d31d2ed84a5f4a10`).
