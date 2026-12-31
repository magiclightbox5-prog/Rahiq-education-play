# إعداد إنتاج رحيق — دليل التشغيل

هذا الدليل يصف ملفات التشغيل المرفقة بالمشروع. لا تُفعّل سير نشر الخادم أو إرسال المتاجر قبل ضبط القيم والأسرار المطلوبة؛ سير العملان مقيدان افتراضيًا بمتغيري GitHub، وكلاهما متوقف ما لم يضبط المالك المتغير إلى `true`.

## 1. تطبيق Express عبر systemd

يستخدم الخادم `dist/` و`server-dist/` اللذين ينتجهما `pnpm build`، ويخدم مسارات Expo Router الداخلية عبر fallback إلى `index.html`. راجع `ops/rahiq.service`؛ اضبط اسم المستخدم ومسار Node و`WorkingDirectory` إذا اختلفت بيئتكم. قالب النشر الآلي يفترض `/srv/rahiq`, المستخدم `rahiq`، وخدمة systemd باسم `rahiq`.

على الخادم:

```bash
sudo useradd --system --home /srv/rahiq --shell /usr/sbin/nologin rahiq
sudo install -d -o rahiq -g rahiq /srv/rahiq/releases
sudo install -d -m 750 /etc/rahiq
sudo install -m 644 ops/rahiq.service /etc/systemd/system/rahiq.service
sudo install -m 600 /dev/null /etc/rahiq/rahiq.env
sudo nano /etc/rahiq/rahiq.env
```

املأ `/etc/rahiq/rahiq.env` بقيم الإنتاج من مدير الأسرار، ولا تضع قيمًا حقيقية في GitHub أو ملفات عامة. قد تحتاج البيئة إلى `PORT=3000`, `DATABASE_URL`, `MANUS_JWT_SECRET`, `MANUS_PROJECT_ID`, إعداد OAuth وForge/Gemini. يجب إتاحة متغيرات Expo العامة المطلوبة وقت بناء الواجهة في بيئة البناء، لا كأسرار خادم بعد البناء.

أنشئ الإصدار الأول بـ`pnpm install --frozen-lockfile && pnpm build` وانشر مجلدي `dist/` و`server-dist/` مع `package.json` و`pnpm-lock.yaml`، ثم ثبّت الاعتمادات الإنتاجية وشغّل الخدمة. بعد اكتمال الإصدار الأول:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now rahiq
sudo systemctl status rahiq
curl -fsS http://127.0.0.1:3000/api/health
```

تتطلب النشر الآلي صلاحية sudo محدودة للمستخدم المنفذ كي يكتب تحت `/srv/rahiq` ويعيد تشغيل خدمة `rahiq`. لا تمنح مستخدم GitHub وصول root تفاعليًا أو كلمات مرور؛ استخدم مفتاح نشر مقيّدًا وقواعد `sudoers` محدودة.

## 2. Nginx والنطاق وHTTPS

انسخ `ops/nginx-rahiq.conf` إلى موقع Nginx، واستبدل `app.example.com` بالنطاق الحقيقي. لا تضف `try_files`؛ مرّر جميع المسارات إلى Express حتى يبقى مسار API وfallback الخاص بـExpo سليمين:

```bash
sudo ln -s /etc/nginx/sites-available/rahiq /etc/nginx/sites-enabled/rahiq
sudo nginx -t && sudo systemctl reload nginx
```

في DNS، وجّه سجل `A` إلى IPv4 العام للخادم، وسجل `AAAA` فقط إن كان IPv6 مهيأ. بعد ظهور DNS من الإنترنت، ثبّت شهادة TLS:

```bash
sudo apt update
sudo apt install nginx certbot python3-certbot-nginx
sudo ufw allow 'Nginx Full'
sudo certbot --nginx -d app.example.com
sudo certbot renew --dry-run
```

إذا كان هناك `www`، أضفه إلى `server_name` وإلى أمر Certbot. بعد ذلك اختبر `https://app.example.com/`, `/family-games`, `/assembly-games`, و`/api/health`.

## 3. النشر التلقائي للويب من GitHub Actions

الملف `.github/workflows/deploy-web.yml` يبني الويب والخادم، يرفع الأرشيف عبر SSH، وينشئ إصدارًا جديدًا ويعيد تشغيل systemd مع فحص صحة وتراجع إلى الإصدار السابق عند الفشل. يبقى معطّلًا إلى أن تجهزوا الخادم ثم تضبطوا إعدادات مستودع GitHub.

أضف المتغيرات (Settings → Secrets and variables → Actions → Variables):

- `PROD_DEPLOY_ENABLED=true` بعد اختبار النشر اليدوي.
- `PROD_HOST`: عنوان الخادم.
- `PROD_USER`: مستخدم SSH محدود الصلاحيات.
- `PROD_APP_DIR=/srv/rahiq`.
- `PROD_SERVICE_NAME=rahiq`.
- `PROD_APP_USER=rahiq`.
- `PROD_PORT=3000`.

وأضف الأسرار (Secrets):

- `PROD_SSH_KEY`: مفتاح خاص للنشر، ومفتاحه العام على الخادم.
- `PROD_KNOWN_HOSTS`: بصمة/سطر موثوق تم التحقق منه مستقلًا.

أنشئ بيئة GitHub باسم `production` واستخدم مراجعة نشر إلزامية إن أردت موافقة بشرية قبل النشر. يجب أن يكون `corepack pnpm` وNode.js مثبتين على الخادم. لا يُفعّل سير العمل تلقائيًا قبل وجود المتغيرات والأسرار.

## 4. بناء Expo وEAS Submit

الملف `.github/workflows/eas-submit.yml` مهيأ للبناء والإرسال بعد كل push إلى `main`، لكنه معطّل حتى تضبطوا `EAS_SUBMIT_ENABLED=true`.

قبل تفعيله:

1. سجّل الدخول إلى حساب Expo واربط المشروع مرة واحدة باستخدام `eas init`; احفظ `extra.eas.projectId` في إعداد Expo.
2. أنشئ Expo access token وخزّنه في GitHub Secret باسم `EXPO_TOKEN`.
3. ثبّت نهائيًا اسم التطبيق وBundle ID/Package Name قبل أول إصدار.
4. أعد بيانات اعتماد التوقيع في EAS. اربط Google Play Service Account key بإعدادات EAS، وأكمل بيانات App Store Connect وبيانات مفتاح API.
5. أضف `ascAppId` الحقيقي إلى ملف `eas.json` في ملف الإرسال الخاص بـiOS عند توافره.

الإعداد الحالي لـAndroid يحدد المسار `internal` لاختبار Google Play. إرسال Android إلى هذا المسار لا ينشره للجمهور. سير العمل يرفع iOS إلى App Store Connect/TestFlight؛ إرسال الإصدار العام يتطلب إعداد بيانات المتجر ومراجعة Apple. لا تغيّر مسار Android إلى `production` ولا تفعّل الإرسال قبل تأكيد سياسة الإصدار ومراجعة بيانات المتجر.

## 5. النسخ الاحتياطي الدوري

المصدر يحتوي MySQL عبر `DATABASE_URL` وDrizzle، كما توجد بيانات تقدم مرتبطة بـSupabase وتخزين ملفات عبر Forge/S3. ملفات `ops/backup-mysql.sh` و`ops/rahiq-backup.service` و`ops/rahiq-backup.timer` تنفذ نسخة محلية من قاعدة MySQL ويمكنها أرشفة مجلد محلي اختياري فقط. هذه **ليست خطة استعادة كاملة** للبيانات المخزنة على Supabase أو Forge/S3، ولا تعتبر نسخًا خارج الموقع.

على الخادم بعد توفير `mysqldump`:

```bash
sudo apt install mysql-client
sudo install -d -m 700 /var/backups/rahiq
sudo install -m 600 ops/backup.env.example /etc/rahiq/backup.env
sudo nano /etc/rahiq/backup.env
sudo nano /etc/rahiq/mysql-backup.cnf
sudo chmod 600 /etc/rahiq/backup.env /etc/rahiq/mysql-backup.cnf
sudo install -m 755 ops/backup-mysql.sh /usr/local/sbin/rahiq-backup-mysql
sudo install -m 644 ops/rahiq-backup.service /etc/systemd/system/rahiq-backup.service
sudo install -m 644 ops/rahiq-backup.timer /etc/systemd/system/rahiq-backup.timer
sudo systemctl daemon-reload
sudo systemctl enable --now rahiq-backup.timer
systemctl list-timers rahiq-backup.timer
```

صيغة `/etc/rahiq/mysql-backup.cnf`، بقيم حقيقية محلية فقط:

```ini
[client]
host=127.0.0.1
user=backup_user
password=REPLACE_ON_SERVER
```

امنح المستخدم `backup_user` صلاحية قراءة/نسخ البيانات اللازمة فقط، ولا تحط كلمة المرور في وسيطات سطر الأوامر أو المستودع. عدّل `MYSQL_DATABASE` في `/etc/rahiq/backup.env`. الجدولة الافتراضية يومية 02:30 حسب المنطقة الزمنية المحلية للخادم؛ اضبط التوقيت حسب سياسة التشغيل.

تُحفظ النسخة المحلية مضغوطة لمدة 14 يومًا، في `/var/backups/rahiq` وبصلاحيات مقيدة. قبل الاعتماد عليها، اختبر استعادة نسخة في بيئة غير إنتاجية، ثم أضف نسخًا مشفرًا خارج الخادم (مثل restic إلى تخزين بعيد) واحتفاظًا متعدد المدد. اعتمد آلية مزود Supabase لنسخ قاعدة البيانات، وخطة منفصلة لحفظ ملفات Forge/S3؛ لا يشمل سكربت MySQL هذين المصدرين. يمكن تعيين `BACKUP_FILES_DIR` لمجلد محلي بعينه، ولا ينبغي استخدامه كبديل عن نسخ كائنات S3.
