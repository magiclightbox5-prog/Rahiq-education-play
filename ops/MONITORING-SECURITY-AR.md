# مراقبة وأمن إنتاج رحيق

هذا الدليل مكمل لـ`PRODUCTION-SETUP-AR.md`، ويستخدم التطبيق الفعلي: Express يستمع افتراضيًا إلى `127.0.0.1:3000` في بيئة الإنتاج، وتتحقق نقطة `/api/health` من أن التطبيق يجيب بطلب HTTP. لا تُشغّل الأوامر على خادم الإنتاج إلا بعد مراجعتها واستبدال قيم النطاق والمسارات.

## ما أُضيف إلى المستودع

- `rahiq.service`: تشغيل Node.js بواسطة systemd، وإرسال stdout/stderr إلى journald، مع إعدادات تقوية أساسية. التطبيق يعمل بالمستخدم `rahiq` ولا يُعرض مباشرة على الإنترنت.
- `rahiq-healthcheck.sh` و`rahiq-healthcheck.service` و`rahiq-healthcheck.timer`: طلب إلى `http://127.0.0.1:3000/api/health` بعد الإقلاع وكل دقيقتين. فشل الطلب يجعل وحدة الفحص تفشل ويُسجّل رسالة في journald/syslog.
- `nginx-rahiq.conf`: تحويل HTTP إلى HTTPS، وإنهاء TLS عبر شهادة Certbot، وتمرير كل المسارات إلى Express على `127.0.0.1:3000`، وحفظ سجلات مستقلة لـNginx.
- `journald-rahiq.conf`: مثال لتفعيل السجلات الدائمة وحد التخزين والاحتفاظ؛ إعداد journald يؤثر في الخادم كله، لا في رحيق وحده.

الفحص الحالي هو **فحص توافر التطبيق فقط**. لا يختبر اتصال MySQL أو Supabase أو Gemini أو تخزين الملفات، ولا يرسل تنبيهًا خارجيًا تلقائيًا. لا يُعد بديلًا لمراقبة مزود الخدمة أو لقياس الأداء والتنبيه خارج الخادم.

## تثبيت مراقبة الصحة

بعد تثبيت Node وخدمة `rahiq` وتشغيلها يدويًا، تحقق من نقطة الصحة:

```bash
curl --fail --show-error http://127.0.0.1:3000/api/health
```

ثم ثبّت وحدات الفحص وفعّل المؤقت:

```bash
sudo install -m 755 ops/rahiq-healthcheck.sh /usr/local/sbin/rahiq-healthcheck
sudo install -m 644 ops/rahiq-healthcheck.service /etc/systemd/system/rahiq-healthcheck.service
sudo install -m 644 ops/rahiq-healthcheck.timer /etc/systemd/system/rahiq-healthcheck.timer
sudo systemctl daemon-reload
sudo systemctl enable --now rahiq-healthcheck.timer
systemctl list-timers rahiq-healthcheck.timer
sudo systemctl start rahiq-healthcheck.service
sudo systemctl status rahiq-healthcheck.service --no-pager
```

فحص المؤقت يسجل الفشل فقط في journald، لتجنب سطر نجاح كل دقيقتين. لعرض سجل التطبيق وآخر أخطاء الفحص:

```bash
sudo journalctl -u rahiq -n 200 --no-pager
sudo journalctl -u rahiq -f
sudo journalctl -u rahiq-healthcheck.service --since today --no-pager
sudo systemctl --failed
```

لا تطبع بيئة الخدمة كاملة أو قيم أسرارها في سجلات الدعم. سجلات Express الحالية تسجل بدء الاستماع وأخطاء بدء التشغيل؛ لا تسجل أجسام الطلبات أو ترويسات المصادقة. إذا أضيف تسجيل لتفاصيل الطلبات، احجب الرموز والبريد والبيانات التعليمية والشخصية، وحدد مدة الاحتفاظ.

### الاحتفاظ بسجلات journald

حزمة النظام قد تحفظ إعدادًا مسبقًا. افحصه أولًا، ثم إن كانت سياسة الخادم تسمح بحد عام قدره 500 MiB واحتفاظ 30 يومًا، ثبّت المثال:

```bash
sudo install -d -m 755 /etc/systemd/journald.conf.d
sudo install -m 644 ops/journald-rahiq.conf /etc/systemd/journald.conf.d/rahiq.conf
sudo systemctl restart systemd-journald
journalctl --disk-usage
```

هذا الإعداد يطبق على **كل** خدمات الخادم؛ عدّل الأرقام بما يناسب القرص وسياسة الاحتفاظ. سجلات Nginx تذهب إلى `/var/log/nginx/rahiq.access.log` و`/var/log/nginx/rahiq.error.log`. تحقّق من إعداد logrotate الذي تثبته حزمة Nginx (`/etc/logrotate.d/nginx`) لتدويرها وضغطها؛ لا تضف قاعدة أخرى متداخلة تغطي الملفات نفسها.

## تهيئة Nginx وCertbot

القالب النهائي `ops/nginx-rahiq.conf` يستمع إلى 80 و443، ويوجه النطاق `www` إلى النطاق الأساسي. غيّر `rahiq.example.com` إلى نطاقك في `server_name` ووجهة إعادة التوجيه ومسارات الشهادة. استخدم `/api/health` للفحص المحلي؛ جميع مسارات الويب وAPI تمر إلى Express، لذا لا تضف `try_files` إلى `index.html` في Nginx.

لأن ملف TLS النهائي يشير إلى شهادة موجودة، ابدأ بإعداد HTTP مؤقت يضم سجل `A` الصحيح ومسار ACME `/.well-known/acme-challenge/`، ثم اختبر Nginx وأصدر الشهادة بطريقة webroot:

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/html -d rahiq.example.com -d www.rahiq.example.com
```

تأكد أن مسار التحدي يعمل من الإنترنت وأن سجلات DNS لكلا الاسمين تشير للخادم. بعد نجاح Certbot، ثبّت قالب TLS النهائي في `sites-available`، حدّث اسم النطاق، ثم:

```bash
sudo nginx -t
sudo systemctl reload nginx
sudo certbot renew --dry-run
```

على بعض الأنظمة ينشئ Certbot ملفي `/etc/letsencrypt/options-ssl-nginx.conf` و`/etc/letsencrypt/ssl-dhparams.pem`؛ لا تفعّل القالب النهائي حتى تتأكد من وجودهما. افتح في الجدار الناري 80 و443، وأبقِ 3000 محليًا. رأس HSTS موجود في كتلة TLS؛ لا تضف `includeSubDomains` أو `preload` إلا بعد التأكد أن كل نطاقاتك الفرعية تعمل دائمًا عبر HTTPS.

## قائمة أمن الخادم

1. **النظام والشبكة:** حدّث النظام وحزم Node/Nginx بانتظام؛ فعّل جدارًا ناريًا يسمح بـSSH من عناوين موثوقة إن أمكن، و80/443 فقط للعامة. لا تفتح MySQL أو 3000 للإنترنت. راقب مساحة القرص والذاكرة وانتهاء الشهادة.
2. **SSH:** استخدم مفاتيح فقط، عطّل دخول root وكلمات المرور بعد اختبار مفتاح بديل صالح، وقيّد SSH بمصدر موثوق. لا تقطع جلسة الإدارة الحالية قبل التأكد من نجاح الدخول بحسابك الجديد.
3. **مبدأ أقل صلاحية:** لا تشغّل Node كـroot. استخدم `rahiq` للتطبيق وحساب قاعدة بيانات محدودًا على قاعدة التطبيق. ملف `/etc/rahiq/rahiq.env` مملوك لـroot ومقروء للمجموعة المخصصة فقط؛ لا تطبع محتواه في السجلات أو أوامر التشخيص.
4. **الأسرار:** خزّن أسرار GitHub Actions في GitHub **Secrets** لا Variables، واستخدم مفتاح نشر مستقلًا قابلًا للإلغاء. خزّن أسرار تشغيل التطبيق في ملف الخادم أو مدير أسرار، لا في GitHub Actions ولا داخل حزمة النشر. لا تضع أسرارًا في متغيرات Expo العامة؛ تلك تصل إلى العميل.
5. **النشر:** اترك `PROD_DEPLOY_ENABLED` و`EAS_SUBMIT_ENABLED` غير مفعّلين إلى أن تكتمل التجربة. استخدم GitHub Environment باسم `production` مع موافقة مراجِع، وقيود الفرع، ومراجعة التغييرات. امنح مستخدم النشر أقل صلاحيات ممكنة؛ لا تمنحه shell بصلاحيات root أو `sudo` عامًّا. راجع طريقة تشغيل `deploy-on-server.sh` وسياسة sudoers قبل تمكين السير الآلي.
6. **اعتماديات GitHub Actions:** حدّث الإجراءات وتابع إشعاراتها الأمنية؛ في بيئات تتطلب أقصى ثبات، ثبّت Actions إلى commit SHA موثوق بدل الاكتفاء بوسم متغير، مع آلية مدروسة لتحديثه.
7. **TLS والترويسات:** استخدم شهادة صالحة وجدّدها تلقائيًا، واختبر `certbot renew --dry-run`. لا تضف سياسة CSP عامة عشوائيًا لأنها قد تعطل ملفات Expo أو تسجيل الدخول؛ صممها بعد فحص الموارد الفعلية.
8. **البيانات والاستعادة:** استخدم نسخًا مشفرة خارج الخادم، واختبر الاستعادة دوريًا. نسخة MySQL وحدها لا تشمل Supabase أو ملفات Forge/S3؛ اتبع نسخ كل مزود على حدة.
9. **الخصوصية والاستجابة:** قلّل البيانات المسجلة، واضبط مدة احتفاظ وحذف واضحة، وراقب فشل الدخول واستهلاك الموارد ومحاولات المسح. جهّز إجراءً لإلغاء المفاتيح وتدويرها وعزل الخادم عند الاشتباه باختراق.

## التنبيه الخارجي ومقاييس الأداء

المؤقت المرفق يكتب حالة الفشل داخل الخادم ولا يرسل بريدًا أو رسالة خارجية. للتنبيه عند تعطل الخادم نفسه، استخدم مراقبًا خارجيًا يفحص `https://<نطاقك>/api/health` من خارج الشبكة، واضبط جهة تنبيه تملكها. لا تضع رمز خدمة التنبيه في مستودع عام. فحص `/api/health` الحالي لا يختبر قاعدة البيانات أو الخدمات الخارجية؛ أضف فحوص اعتماد منفصلة ومحدودة عند الحاجة دون كشف تفاصيل البنية للعموم.
