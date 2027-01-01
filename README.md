# التعليم الرحيق — الصندوق الضوئي (Noorbox)

تطبيق ويب عربي تفاعلي يساعد المعلمين وأولياء الأمور على تحويل موضوع الدرس إلى أنشطة تعليمية مستلهمة من تقنيات الصندوق الضوئي. الواجهة مبنية باستخدام Expo Router وReact Native Web، والخادم يستخدم Express وtRPC.

## معاينة الألعاب دون خادم مدفوع

بعد تثبيت Node.js وpnpm، يمكن تشغيل المعاينة محليًا من المصدر بدون مفتاح API أو إعداد قاعدة بيانات:

```bash
pnpm install --frozen-lockfile
pnpm build:web
python -m http.server 8080 --directory dist
```

افتح `http://localhost:8080` في المتصفح. يجهّز أمر البناء ملفات `dist/` تلقائيًا لاستضافة ثابتة، بما فيها تشغيل Metro قبل حزم التطبيق وملفات مسارات الواجهة. لن تحتاج الألعاب المحلية إلى خادم مدفوع؛ توليد الدروس بالذكاء الاصطناعي والمزامنة السحابية يحتاجان إعداد خدمات خلفية منفصلة. يمكن أيضًا استخدام `pnpm dev:metro` أثناء تطوير الواجهة.

## التشغيل محليًا مع Gemini

يتطلب Node.js 22 وpnpm 9.12.0. أنشئ مفتاحًا من [Google AI Studio](https://aistudio.google.com/apikey)، ثم انسخ قالب البيئة وعدّل `.env` محليًا:

```bash
cp .env.example .env
# أضف قيمة GEMINI_API_KEY إلى .env محليًا — لا ترفع الملف إلى Git.
pnpm install
pnpm dev
```

يقرأ الخادم المفتاح من `GEMINI_API_KEY`؛ لا تستخدم بادئة `VITE_` أو `EXPO_PUBLIC_`. الافتراضي للنص `gemini-3.5-flash-lite` وللصور `gemini-3.1-flash-lite-image`، ويمكن تغييرهما في `.env` عبر `GEMINI_TEXT_MODEL` و`GEMINI_IMAGE_MODEL`. عند ضبط مفتاح Gemini يستخدم التطبيق Gemini للنصوص والصور؛ وإذا غاب المفتاح يستخدم Manus Forge عند توفر بيانات اعتماده الخادمية. الطلبات ترسل نص الدرس إلى المزود المختار، وقد تنطبق حصص أو رسوم بحسب حساب Google واستخدام API.

للتحقق دون استدعاءات حية أو استهلاك حصة:

```bash
pnpm check
pnpm test
pnpm build
```

## إعداد الإنتاج

توجد قوالب GitHub Actions وsystemd وNginx والنسخ الاحتياطي في مجلد `ops/` و`.github/workflows/`. راجع [دليل إعداد الإنتاج](ops/PRODUCTION-SETUP-AR.md) و[دليل المراقبة والأمن](ops/MONITORING-SECURITY-AR.md) قبل تفعيل أي سير عمل؛ نشر الإنتاج والإرسال للمتاجر معطّلان افتراضيًا حتى تضاف أسرار الحسابات وبيانات الخادم.

## استعادة النسخة من Git bundle

بعد تنزيل حزمة `.bundle`، استعد المشروع وتاريخه محليًا باستخدام Git:

```bash
git clone --branch feat/gemini-api education-rahiq-game-gemini-api.bundle education-rahiq-game
cd education-rahiq-game
```

## AI Studio والنشر

يوثق Google Build Mode استيراد المشروع من GitHub عبر **Add files (+) → Import from GitHub**؛ ولا توثق الصفحة استيراد مشروع كامل مباشرةً من ZIP أو Git bundle. لذلك حزمة ZIP مناسبة للنسخ الاحتياطي والنقل، لكنها ليست بحد ذاتها رابط تشغيل أو طريقة استيراد مضمونة. استيراد المستودع العام يقرأ آخر commit منشور فقط؛ لا يتضمن تغييرات موجودة في حزمة محلية غير مرفوعة.

بعد تجهيز المشروع في Build Mode، يمكن نشره عبر **Publish** إلى Cloud Run والحصول على رابط عام إذا كانت الخطة مؤهلة. اضبط `GEMINI_API_KEY` كقيمة سرية خادمية في بيئة التشغيل، ولا تضعه في ملفات المتصفح أو Git. قد تنطبق قيود Starter Tier ورسوم Cloud Run حسب الحساب والاستخدام.

يتضمن `sync-api-design.md` عقدًا مقترحًا للمزامنة، لكن خادم المزامنة غير منفذ بعد؛ لذلك لا تُرفع الباقات إلى خادم عبر هذا النموذج الأولي. لا تضع أسرارًا أو ملفات `.env` في المستودع.
