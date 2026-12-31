# ربط Supabase بتطبيق رحيق — دليل عملي

## قبل البدء: نموذج الحسابات

المخطط المرفق ينشئ **ملفًا مستقلًا لكل طفل تابعًا لحساب وليّ الأمر**؛ أي إن تقدم كل طفل معزول في قاعدة البيانات، لكن الطفل لا يملك كلمة مرور أو جلسة دخول مستقلة. هذا الخيار أنسب كبداية لتطبيق أطفال ويجنب جمع بريد إلكتروني لكل طفل. إذا كان المطلوب دخولًا مستقلًا فعليًا لكل طفل، فلا تشغّل مخطط الملفات كما هو؛ نحتاج أولًا تدفق دعوة/ربط حساب ولي الأمر بحساب الطفل وصلاحياته، مع تجنب مفاتيح الإدارة في التطبيق.

## أ. إنشاء قاعدة البيانات والجداول

1. أنشئ مشروع Supabase جديدًا من لوحة Supabase، وحدد كلمة مرور قاعدة بيانات قوية ومنطقة الاستضافة المناسبة.
2. افتح **SQL Editor → New query**.
3. افتح `SUPABASE-SETUP-AR.sql` وانسخ محتواه كاملًا إلى المحرر.
4. راجع أن المشروع المحدد هو المشروع المقصود، ثم اضغط **Run** مرة واحدة.
5. من **Table Editor** تحقق من ظهور `children` و`game_sessions`. ومن إعدادات كل جدول تحقق من تفعيل **RLS**.
6. أنشئ حساب وليّ أمر للاختبار من **Authentication → Users** أو نفّذ شاشة التسجيل في التطبيق. لا تختبر بصفتك مستخدم `service_role`؛ اختبر كمستخدم عادي.

السياسات تمنع `anon` من الوصول إلى الجداول، وتسمح للمستخدم المصادق أن يدير ملفاته فقط. جلسات اللعب قابلة للقراءة والإضافة فقط من العميل؛ لا توجد سياسة لتعديل جلسة بعد حفظها. لا تنشئ سياسة عامة مثل `using (true)`.

## ب. إعداد مفاتيح المشروع

1. من **Project Settings → API** انسخ Project URL ومفتاح **publishable** (أو `anon` القديم). هذان فقط للعميل.
2. أضف محليًا إلى ملف `.env` في جذر تطبيق Expo (ابدأ بنسخ `.env.example`):

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
EXPO_PUBLIC_APP_URL=https://rahiqbox-lby6fi3g.manus.space
```

3. استعمل المفتاح العام `publishable` (أو `anon` القديم فقط عند الحاجة)؛ عميل التطبيق يقرأ `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` أو `EXPO_PUBLIC_SUPABASE_ANON_KEY`. `.env` مستثنى من Git، فلا ترفع القيم الحقيقية. لا تضع `service_role` أو كلمة مرور قاعدة البيانات في التطبيق أو ملفات `EXPO_PUBLIC_*`؛ فهذه القيم تُضمّن في العميل.
4. بعد تعديل متغيرات Expo أوقف خادم التطوير ثم أعد تشغيله/أعد بناء الويب، لأن `EXPO_PUBLIC_*` تُضمّن في حزمة العميل وقت البناء.

## ج. تثبيت عميل Supabase

من جذر التطبيق:

```bash
pnpm add @supabase/supabase-js
```

أنشئ `lib/supabase.ts`:

```ts
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Supabase is not configured. Set the EXPO_PUBLIC_SUPABASE_* variables.");
}

export const supabase = createClient(url, anonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

لـ Expo Web ستُحفظ جلسة المصادقة في تخزين المتصفح الذي يستخدمه العميل. إذا فعّلت تسجيل الدخول على iOS/Android، اربط خيار `auth.storage` بـ `@react-native-async-storage/async-storage` على المنصات الأصلية، واستخدم تخزين الويب للمتصفح. لا تحفظ كلمات المرور أو رموز الجلسة يدويًا في AsyncStorage.

## د. إنشاء ملف طفل وحفظ التقدم

بعد تسجيل دخول وليّ الأمر:

```ts
const { data: authData } = await supabase.auth.getUser();
if (!authData.user) throw new Error("يلزم تسجيل الدخول أولًا");

const { data: child, error } = await supabase
  .from("children")
  .insert({ guardian_id: authData.user.id, display_name: "النجم الصغير" })
  .select("id, display_name")
  .single();
if (error) throw error;
```

عند نهاية جولة لعبة، استخدم معرف ملف الطفل المختار:

```ts
const { error } = await supabase.from("game_sessions").insert({
  child_id: child.id,
  game_id: "colors",
  level: 1,
  score: 8,
  stars: 2,
});
if (error) throw error;
```

قبل الترحيل، احتفظ بالتخزين المحلي واجعل التطبيق يقرأه عند انقطاع الشبكة. أضف مزامنة تدريجية ومعرّفات جلسات ثابتة لمنع تكرار رفع الجولة عند إعادة المحاولة؛ لا تحذف بيانات الجهاز حتى تتحقق من نجاح الرفع.

## هـ. جلب بيانات الأسبوع وعرض لوحة التقدم

استعلم عن الجلسات للطفل الحالي منذ بداية الأسبوع (توقيت محلي محسوم في التطبيق)، مع ترتيب تنازلي:

```ts
const weekStart = new Date();
weekStart.setHours(0, 0, 0, 0);
weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 1) % 7)); // أسبوع يبدأ السبت

const { data, error } = await supabase
  .from("game_sessions")
  .select("id, game_id, score, stars, played_at")
  .eq("child_id", childId)
  .gte("played_at", weekStart.toISOString())
  .order("played_at", { ascending: false });
if (error) throw error;
```

المكوّن `components/weekly-progress-dashboard.tsx` يستقبل `childName` و` sessions` ويعرض إحصاءات الأسبوع وأيام النشاط وآخر الجولات، بتخطيط مرن للهاتف والحاسوب وباتجاه RTL. استورده في الشاشة المناسبة ومرر له نتائج الاستعلام. لم يُربط المكوّن تلقائيًا بمسارات التطبيق بعد؛ يجب توصيله بتحديد ملف الطفل وحالة التحميل/الخطأ.

## و. اختبار RLS قبل الإطلاق

- سجّل الدخول بحساب وليّ الأمر A، وأنشئ ملف طفل وجلسة؛ تحقق من ظهورهما.
- سجّل الخروج والدخول بحساب وليّ الأمر B؛ تأكد أن ملف وجلسات A غير مرئية، وأن القراءة والإضافة إلى `child_id` تابع لـ A مرفوضة.
- نفّذ الاختبار من التطبيق بالمفتاح العام، لا من SQL Editor بصلاحية المالك فقط؛ SQL Editor قد يتجاوز RLS.
- اختبر الإنترنت المنقطع، انتهاء الجلسة، إعادة المحاولة، وعدم تسجيل جولة واحدة مرتين.

## ز. نشر التحديث وإتاحة الموقع

بعد إضافة العميل والتدفق إلى مصدر Expo، شغّل فحوص TypeScript والاختبارات، ثم صدّر الويب وابنِ APK/IPA عند الحاجة. ارفع النسخة المحدثة إلى مشروع Manus واحفظ checkpoint ثم انشره. رابط النشر نفسه يمكن أن يبقى ثابتًا.

الموقع المنشور حاليًا مضبوط على **خاص**. لجعله عامًا افتح نتيجة النشر واضغط **Change visibility → Public**، ثم تحقق بفتح الرابط في نافذة خاصة دون تسجيل دخول. هذه الخطوة مستقلة عن نشر الكود؛ نجاح النشر لا يجعل الرؤية عامة تلقائيًا.
