# إعداد إنتاج رحيق — دليل التشغيل

هذا الدليل يصف ملفات التشغيل المرفقة بالمشروع. لا تُفعّل سير نشر الخادم أو إرسال المتاجر قبل ضبط القيم والأسرار المطلوبة؛ سير العملان مقيدان افتراضيًا بمتغيري GitHub، وكلاهما متوقف ما لم يضبط المالك المتغير إلى `true`.

## 1. تطبيق Express عبر systemd

يستخدم الخادم `dist/` و`server-dist/` اللذين ينتجهما `pnpm build`، ويخدم مسارات Expo Router عبر fallback إلى `index.html`. الافتراضيات المثبتة في التطبيق والسكربت هي `/srv/rahiq`، والمستخدم الخادمي `rahiq`، وخدمة systemd باسم `rahiq`، والمنفذ المحلي `3000` على `127.0.0.1`.

على الخادم:

```bash
sudo useradd --system --user-group --home-dir /var/lib/rahiq --shell /usr/sbin/nologin rahiq
sudo install -d -o root -g rahiq -m 750 /srv/rahiq /srv/rahiq/releases /etc/rahiq
sudo install -o root -g root -m 644 ops/rahiq.service /etc/systemd/system/rahiq.service
sudo install -o root -g rahiq -m 640 ops/rahiq.env.example /etc/rahiq/rahiq.env
sudo nano /etc/rahiq/rahiq.env
```

يتضمن `ops/rahiq.env.example` القيم غير السرية `NODE_ENV=production`, `HOST=127.0.0.1`, و`PORT=3000`. املأ القيم الاختيارية التي تتطلبها ميزات المشروع من مدير أسرار الخادم: `DATABASE_URL`, `MANUS_JWT_SECRET`, `MANUS_PROJECT_ID`, إعداد OAuth وForge/Gemini. لا تضع أسرارًا في Git أو في قيم Expo العامة؛ متغيرات Expo العامة المطلوبة تُضبط وقت بناء الواجهة. احفظ الملف بصلاحيات `root:rahiq` و`0640`.

ثبّت Node.js 24 وCorepack/pnpm 9.12.0 على الخادم لمطابقة بيئة CI، وتأكد أن `node` متاح في `/usr/bin/node` وأن `corepack` متاح لمستخدم `rahiq`. ثبّت مشغّل النشر الجذري مرة واحدة بعد مراجعة السكربت:

```bash
sudo install -o root -g root -m 755 ops/deploy-on-server.sh /usr/local/sbin/rahiq-deploy
sudo systemctl daemon-reload
```

في أول تثبيت، جهّز مستخدم النشر وقاعدة `sudoers` في القسم 6. من نسخة موثوقة للمستودع، نفّذ اختبار النشر اليدوي التالي بعد ضبط متغير `PROD_HOST` واختبار مفتاح SSH وبصمة المضيف:

```bash
pnpm install --frozen-lockfile
pnpm check && pnpm test && pnpm build
RELEASE_ID=$(git rev-parse HEAD)
printf '%s\n' "$RELEASE_ID" > release-id
tar -czf rahiq-release.tgz release-id dist server-dist package.json pnpm-lock.yaml
rm -f release-id
scp -i "$HOME/.ssh/rahiq-deploy" -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$HOME/.ssh/known_hosts" \
  rahiq-release.tgz "rahiq-deploy@$PROD_HOST:/tmp/rahiq-release.tgz"
ssh -i "$HOME/.ssh/rahiq-deploy" -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$HOME/.ssh/known_hosts" \
  "rahiq-deploy@$PROD_HOST" 'sudo -n /usr/local/sbin/rahiq-deploy'
rm -f rahiq-release.tgz
```

السكربت ينشئ الإصدار تحت `/srv/rahiq/releases/<commit>`، ويحرك رابط `/srv/rahiq/current`، ويعيد تشغيل الخدمة ويفحص `/api/health`، ثم يتراجع عند الفشل. بعد نجاح أول إصدار فعّل الخدمة عند الإقلاع: `sudo systemctl enable rahiq`.

## 2. Nginx والنطاق وHTTPS

يستمع التطبيق في الإنتاج إلى `127.0.0.1:3000`، ويجب أن يمر كل من صفحات Expo Router وAPI إلى Express دون `try_files`. ابدأ بـ`ops/nginx-bootstrap.conf` بعد استبدال `rahiq.example.com` بنطاقك، وفعّله كإعداد HTTP مؤقت. جهّز `/var/www/html`، ثم اختبر Nginx واطلب الشهادة عبر webroot:

```bash
sudo install -d -m 755 /var/www/html
sudo install -m 644 ops/nginx-bootstrap.conf /etc/nginx/sites-available/rahiq
sudo ln -s /etc/nginx/sites-available/rahiq /etc/nginx/sites-enabled/rahiq
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/html -d rahiq.example.com -d www.rahiq.example.com
```

في DNS، وجّه سجل `A` إلى IPv4 العام للخادم، وسجل `AAAA` فقط إن كان IPv6 مهيأ. بعد إصدار الشهادة، استبدل الإعداد المؤقت بقالب `ops/nginx-rahiq.conf`، وغيّر أسماء النطاقات فيه، ثم اختبر Nginx وأعد تحميله. تأكد من وجود ملفات إعداد Certbot المشار إليها في قالب TLS.

```bash
sudo ufw allow 'Nginx Full'
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --dry-run
```

اختبر `https://rahiq.example.com/`, `/family-games`, `/assembly-games`, و`/api/health`. قالب HTTPS يوجه `www` إلى النطاق الأساسي ويسجل طلبات Nginx في `/var/log/nginx/rahiq.*.log`.

للمراقبة، سجلات journald، فحص الصحة المتكرر، وتعليمات أمن الخادم، راجع [دليل المراقبة والأمن](MONITORING-SECURITY-AR.md). لا ينبه فاحص الصحة الحالي إلى جهة خارجية؛ أضف مراقبًا خارجيًا تملكه إذا لزم التنبيه عند تعطل الخادم بالكامل.

## 3. النشر التلقائي للويب من GitHub Actions

الملف `.github/workflows/deploy-web.yml` يبني الويب والخادم، يرفع الأرشيف عبر SSH، وينشئ إصدارًا جديدًا ويعيد تشغيل systemd مع فحص صحة وتراجع إلى الإصدار السابق عند الفشل. يبقى معطّلًا إلى أن تجهزوا الخادم ثم تضبطوا إعدادات مستودع GitHub.

أضف المتغيرات (Settings → Secrets and variables → Actions → Variables):

- `PROD_HOST`: عنوان IPv4 أو اسم DNS للخادم، بلا `user@` أو منفذ.
- `PROD_USER=rahiq-deploy` (اختياري؛ هذا هو الافتراضي).
- `PROD_DEPLOY_ENABLED=true` **فقط بعد** تهيئة الخادم واختبار الاتصال والنشر.
- `EXPO_PUBLIC_APP_URL=https://اسم-نطاقك`: عنوان الموقع العام الذي يضمّنه Expo في نسخة الويب.
- `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` عند استخدام Supabase بالواجهة.

وأضف الأسرار (Secrets):

- `PROD_SSH_KEY`: مفتاح خاص للنشر، ومفتاحه العام على الخادم.
- `PROD_KNOWN_HOSTS`: بصمة/سطر موثوق تم التحقق منه مستقلًا.

سير العمل يستخدم افتراضيًا المسار `/srv/rahiq` والخدمة `rahiq` والمستخدم `rahiq` والمنفذ `3000` من سكربت root ثابت في `/usr/local/sbin/rahiq-deploy`؛ لم تعد هذه القيم تمرر عبر سطر SSH. يقتصر التنفيذ على `main`، ويمنع تشغيل عمليتي نشر في الوقت نفسه. يرفع الأرشيف إلى `/tmp/rahiq-release.tgz` ثم يشغّل `sudo -n /usr/local/sbin/rahiq-deploy` بلا وسائط.

أنشئ GitHub Environment باسم `production`، وقيّد النشر إلى `main`، وفعّل مراجعة بشرية قبل النشر. لا تضف مستخدم SSH إلى مجموعة `sudo` ولا تمنحه shell root. امنح أمر `sudo` المحدد في القسم 6 فقط. يظل سير العمل متوقفًا ما لم يكن `PROD_DEPLOY_ENABLED=true`؛ لا تفعله قبل إكمال الاختبار اليدوي.

قيم `EXPO_PUBLIC_*` عامة وتدخل حزمة العميل؛ لا تضع فيها كلمة مرور أو service-role key أو مفتاح Gemini. مفاتيح الخادم وقاعدة البيانات توضع فقط في `/etc/rahiq/rahiq.env` على الخادم، لا في GitHub Actions ولا في أرشيف الإصدار.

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

## 6. جدار الحماية وصلاحيات مستخدم النشر

### UFW

تحقق من منفذ SSH الفعلي قبل تفعيل الجدار الناري. إذا لم يكن SSH على المنفذ 22، أضف السماح للمنفذ الصحيح بدل قاعدة `OpenSSH`. لا تغلق جلسة الإدارة الحالية إلى أن تختبر اتصالًا جديدًا. افتح SSH وHTTP/HTTPS فقط؛ لا تضف أي قاعدة عامة للمنفذين 3000 أو 3306.

```bash
sudo apt install ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw limit OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw status numbered
sudo ufw enable
sudo ufw status verbose
```

إذا كان لديك عنوان إدارة ثابت، يمكن استبدال قاعدة `OpenSSH` بقاعدة مصدر محدد بعد التأكد من العنوان والمنفذ، مثل `sudo ufw allow from 203.0.113.10 to any port 22 proto tcp`. احذف أي سماح قديم للمنفذ `3000` أو `3306` بعد فحص `sudo ufw status numbered`. احتفظ بالسماح الصادر حتى يستطيع التطبيق الاتصال بمزودي قاعدة البيانات وGemini/Supabase وCertbot.

### فصل حساب التطبيق عن حساب النشر

خدمة Node تعمل بالمستخدم النظامي `rahiq` غير التفاعلي، ولا يملك هذا المستخدم shell دخول أو صلاحية sudo. ملفات الإصدارات تحت `/srv/rahiq/releases` يملكها `root:rahiq` ويستطيع التطبيق قراءتها فقط؛ بيانات التشغيل القابلة للكتابة تكون في `/var/lib/rahiq`. يحتفظ ملف الأسرار `/etc/rahiq/rahiq.env` بملكية `root:rahiq` وصلاحية `0640`.

أنشئ حساب SSH منفصلًا للنشر، وضع المفتاح العام الذي يقابل Secret `PROD_SSH_KEY` في `authorized_keys` مع قيد `restrict`:

```bash
sudo useradd --create-home --user-group --shell /bin/bash rahiq-deploy
sudo install -d -o rahiq-deploy -g rahiq-deploy -m 700 /home/rahiq-deploy/.ssh
sudoedit /home/rahiq-deploy/.ssh/authorized_keys
sudo chown rahiq-deploy:rahiq-deploy /home/rahiq-deploy/.ssh/authorized_keys
sudo chmod 600 /home/rahiq-deploy/.ssh/authorized_keys
sudo install -o root -g root -m 755 ops/deploy-on-server.sh /usr/local/sbin/rahiq-deploy
sudo install -o root -g root -m 440 ops/rahiq-deploy.sudoers.example /etc/sudoers.d/rahiq-deploy
sudo visudo -cf /etc/sudoers.d/rahiq-deploy
sudo -l -U rahiq-deploy
```

أضف السطر العام فقط داخل `authorized_keys` بالشكل `restrict ssh-ed25519 AAAA... github-actions-rahiq`. قاعدة sudoers المرفقة تسمح بتشغيل سكربت root المحدد **بلا وسائط فقط**؛ لا تضف `ALL`, أو shell، أو wildcard. احتفظ بمفتاح SSH الخاص في GitHub Secret وبصمة الخادم الموثوقة في `PROD_KNOWN_HOSTS`. لا تفعّل `PROD_DEPLOY_ENABLED` إلا بعد التحقق من صلاحية `sudo -n /usr/local/sbin/rahiq-deploy` ومن عمل استعادة الإصدار وفحص الصحة.
