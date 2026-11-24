# دليل نشر وتشغيل لعبة «جاوب والعب» على استضافة Hostinger 🚀
> **«جاوب صح… العبها صح!»**  
> دليل تقني شامل ومفصل لنشر واجهة Flutter Web وخادم Node.js/Socket.IO وقاعدة بيانات PostgreSQL على Hostinger.

---

## 🏗️ 1. المعمارية العامة ومبدأ النشر (Architecture Overview)

للحفاظ على موقعك الأساسي على Hostinger دون أي مساس أو تأثير، ولتوفير أداء فائق وسرعة استجابة فورية لبطاقات الألعاب والويب سوكيت، تم تصميم اللعبة لتعمل بنظام **النطاقات الفرعية المستقلة (Subdomains)**:

```
                          ┌──────────────────────────────────────────────┐
                          │   نطاقك الأساسي (يبقى دون تغيير على Hostinger)   │
                          │            https://yourdomain.com            │
                          └──────────────────────────────────────────────┘
                                                  │
                 ┌────────────────────────────────┼────────────────────────────────┐
                 │                                │                                │
                 ▼                                ▼                                ▼
  ┌──────────────────────────────┐ ┌──────────────────────────────┐ ┌──────────────────────────────┐
  │   واجهة اللعبة (Flutter Web)  │ │  خادم الألعاب (Node/Socket)  │ │      لوحة الإدارة (Admin)     │
  │    play.yourdomain.com       │ │     api.yourdomain.com       │ │     admin.yourdomain.com     │
  │   (ملفات ثنائية ثابتة Web)    │ │   (خادم دائم WebSockets WSS)  │ │   (لوحة بنك الأسئلة والتحكم)   │
  └──────────────────────────────┘ └──────────────────────────────┘ └──────────────────────────────┘
                                                  │
                                                  ▼
                                   ┌──────────────────────────────┐
                                   │ قاعدة بيانات PostgreSQL الدائمة │
                                   │  (الأسئلة، الفئات، البطولات) │
                                   └──────────────────────────────┘
```

---

## ⚠️ 2. متطلبات باقة Hostinger وتوضيح هام جداً

### لماذا نحتاج إلى خادم افتراضي خاص (Hostinger KVM VPS)؟
1. **الاستضافة المشتركة (Shared / Cloud Web Hosting)**:
   - مصممة للمواقع الثابتة ومواقع PHP/WordPress.
   - **لا تدعم** تشغيل عمليات خادم دائمة (Long-running Background Daemons) مثل Node.js.
   - **لا تدعم** اتصالات الويب سوكيت المفتوحة باستمرار (Persistent Bidirectional WebSockets)، حيث تقوم بإغلاق الاتصال بعد مهلة زمنية قصيرة (Connection Timeout).
2. **خادم Hostinger KVM VPS (نوصي بـ VPS 1 أو VPS 2)**:
   - يمنحك صلاحية جذر كاملة (Root Access).
   - يشغل محرك Node.js مع بروتوكول Socket.IO (WSS) بكفاءة تامة.
   - يشغل خادم قاعدة بيانات PostgreSQL عالي الأداء مع التخزين المحلي الآمن.
   - يتيح تثبيت Nginx و Certbot لتوفير شهادات SSL مجانية وتشفير كامل للبيانات.

> **ملاحظة ذكية**: يمكنك إما تشغيل كل المنظومة (Flutter Web + Node Server + PostgreSQL) على نفس خادم الـ VPS بسهولة عبر Nginx، أو رفع ملفات Flutter Web الثابتة إلى استضافتك المشتركة الحالية في مجلد نطاق فرعي (`public_html/play`)، مع توجيه `api.yourdomain.com` إلى الـ VPS.

---

## 🛠️ 3. الخطوة الأولى: إعداد خادم الـ VPS ونظام التشغيل

اتصل بالخادم عبر SSH (باستخدام برامج مثل PuTTY أو PowerShell أو Terminal):
```bash
ssh root@YOUR_SERVER_IP
```

### أ) تحديث حزم النظام:
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ufw build-essential
```

### ب) تثبيت Node.js (الإصدار 20 LTS أو 22 LTS):
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v # يجب أن يظهر v20.x.x
npm -v
```

### ج) تثبيت مدير العمليات PM2:
```bash
sudo npm install -g pm2
```

### د) تثبيت وإعداد خادم قاعدة البيانات PostgreSQL:
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

إنشاء قاعدة بيانات اللعبة ومستخدم خاص بها بكلمة مرور قوية:
```bash
sudo -u postgres psql
```
داخل موجه `psql`:
```sql
CREATE DATABASE jawib_db;
CREATE USER jawib_user WITH ENCRYPTED PASSWORD 'YOUR_STRONG_DB_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE jawib_db TO jawib_user;
ALTER DATABASE jawib_db OWNER TO jawib_user;
\q
```

---

## 📂 4. الخطوة الثانية: جلب السورس كود وتثبيت الاعتماديات

### أ) إنشاء مسار العمل واستنساخ المشروع:
```bash
mkdir -p /var/www/jawib
cd /var/www/jawib
git clone <YOUR_REPOSITORY_URL> .
```

### ب) تثبيت حزم الاعتماديات وتجميع حزم المشروع:
```bash
npm ci
npm run build --workspaces
```

---

## 🔐 5. الخطوة الثالثة: ضبط متغيرات البيئة وتوليد حساب المدير

### أ) إنشاء ملف البيئة الإنتاجي `apps/server/.env`:
```bash
nano apps/server/.env
```
ضع الإعدادات التالية (مع استبدال القيم الحقيقية بنطاقك وكلمات مرورك):
```env
PORT=4000
NODE_ENV=production

# رابط الاتصال بقاعدة بيانات PostgreSQL
DATABASE_URL=postgresql://jawib_user:YOUR_STRONG_DB_PASSWORD@localhost:5432/jawib_db

# النطاقات المسموح لها بالاتصال (CORS) - مفصولة بفواصل
CORS_ORIGIN=https://play.yourdomain.com,https://admin.yourdomain.com,https://yourdomain.com

# رابط واجهة اللعبة لتوليد روابط الدعوة ومشاركتها
PUBLIC_PLAY_URL=https://play.yourdomain.com

# كلمة مرور المشرف الافتراضية
ADMIN_INITIAL_PASSWORD=YourAdminSecretPassword2026!
```
احفظ الملف واخرج (`Ctrl+O` ثم `Enter` ثم `Ctrl+X`).

### ب) تشغيل أداة التجهيز الأولي المشفرة (Admin Bootstrap):
يقوم هذا الأمر بتهيئة جداول PostgreSQL وتشفير كلمة مرور المدير وتخزينها في قاعدة البيانات تلقائياً:
```bash
cd /var/www/jawib/apps/server
npm run admin:bootstrap
```
> **ملاحظة أمان**: سيقوم السكربت بتشفير كلمة المرور باستخدام `bcrypt` (12 Salt Rounds) وضمان عدم تسريبها.

---

## 🚀 6. الخطوة الرابعة: تشغيل الخادم الخلفي بشكل دائم عبر PM2

من داخل مجلد السيرفر `/var/www/jawib/apps/server`:
```bash
pm2 start dist/server.js --name "jawib-server"
pm2 save
pm2 startup
```
*(اتبع الأمر الذي يقترحه PM2 لتفعيل الإقلاع التلقائي مع إعادة تشغيل السيرفر).*

للتحقق من سلامة تشغيل السيرفر وسجلاته في أي وقت:
```bash
pm2 status
pm2 logs jawib-server
```

---

## 🌐 7. الخطوة الخامسة: إعداد Nginx وشهادة التشفير SSL (Let's Encrypt)

### أ) تثبيت Nginx و Certbot:
```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

### ب) إنشاء ملف تكوين Nginx للمشروع:
```bash
sudo nano /etc/nginx/sites-available/jawib.conf
```
ضع المحتوى التالي:
```nginx
# 1. تكوين خادم الـ API و WebSockets
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;

        # ترويسات دعم ترقية الويب سوكيت الحيوية
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # مهلة الويب سوكيت لتجنب قطع الجلسات الطويلة
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}

# 2. تكوين واجهة اللعبة (Flutter Web Client)
server {
    server_name play.yourdomain.com;
    root /var/www/jawib/apps/flutter_client/build/web;
    index index.html;

    # دعم التوجيه في تطبيقات الصفحة الواحدة (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # التخزين المؤقت للأصول الثابتة
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|wasm)$ {
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}

# 3. تكوين لوحة الإدارة (Admin Panel)
server {
    server_name admin.yourdomain.com;
    root /var/www/jawib/apps/web/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

تفعيل الإعداد واختبار سلامة Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/jawib.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### ج) استخراج شهادات SSL المجانية لجميع النطاقات الفرعية:
```bash
sudo certbot --nginx -d api.yourdomain.com -d play.yourdomain.com -d admin.yourdomain.com
```
سيقوم Certbot بتحديث إعدادات Nginx وإعادة توجيه HTTP تلقائياً إلى HTTPS المشفر.

---

## 📱 8. الخطوة السادسة: بناء ملفات الواجهات للإنتاج

### أ) بناء واجهة Flutter Web المخصصة للإنتاج:
على جهاز التطوير أو الخادم (إذا كان Flutter مثبتاً):
```bash
cd apps/flutter_client
flutter clean
flutter pub get
flutter build web --release \
  --dart-define=SERVER_URL=https://api.yourdomain.com \
  --dart-define=PLAY_URL=https://play.yourdomain.com
```
المجلد الناتج سيكون في: `apps/flutter_client/build/web`.
انقله إلى مسار الخادم: `/var/www/jawib/apps/flutter_client/build/web`.

### ب) بناء لوحة الإدارة (Admin Panel):
```bash
cd /var/www/jawib/apps/web
VITE_API_URL=https://api.yourdomain.com npm run build
```
المجلد الناتج سيكون في: `/var/www/jawib/apps/web/dist`.

---

## 🌍 9. الخطوة السابعة: ربط سجلات DNS في لوحة تحكم Hostinger (hPanel)

ادخل إلى حسابك في **Hostinger** -> **DNS Zone Editor** لنطاقك `yourdomain.com`، وأضف السجلات التالية:

| النوع (Type) | الاسم (Name / Host) | القيمة (Points to / Value) | TTL | الغرض |
| :--- | :--- | :--- | :--- | :--- |
| **A Record** | `api` | `عنوان_IP_الخاص_بالـVPS` | 3600 | خادم الألعاب والويب سوكيت |
| **A Record** | `play` | `عنوان_IP_الخاص_بالـVPS` | 3600 | واجهة لعب فلاتر في المتصفح |
| **A Record** | `admin` | `عنوان_IP_الخاص_بالـVPS` | 3600 | لوحة إدارة الأسئلة والغرف |

*(نطاقك الأساسي `@` أو `www` يظل موجهاً كما هو دون أي تعديل).*

---

## 🔍 10. التحقق النهائي من عمل النظام (Verification Checklist)

1. **فحص صحة الخادم (API Health Check)**:
   افتح في المتصفح: `https://api.yourdomain.com/api/ready`
   يجب أن يعيد:
   ```json
   {"success":true,"database":"connected","roomsActive":0,"uptime":...}
   ```
2. **فحص واجهة اللعبة (Flutter Web)**:
   افتح: `https://play.yourdomain.com`
   - يجب أن تظهر واجهة «جاوب والعب» مع خيار اللعب الفردي مع الكمبيوتر وإنشاء الغرف الجماعية.
   - أنشئ غرفة جديدة وتأكد من عمل زر **«نسخ رابط الدعوة 🔗»**.
   - افتح الرابط المنسوخ في نافذة متصفح خفية أخرى، وتأكد من الدخول المباشر للاعب الثاني.
   - اضغط `F5` في أحد المتصفحات، وتأكد من استعادة الجلسة والبطاقات فورياً دون فقدان الدور.
3. **فحص لوحة الإدارة**:
   افتح: `https://admin.yourdomain.com`
   - قم بتسجيل الدخول بكلمة المرور المحددة في `.env`.
   - راقب الغرف النشطة وبنك الأسئلة وإمكانية التصدير والاستيراد.

---

## 🛠️ 11. حل المشاكل الشائعة (Troubleshooting)

### المشكلة: ظهور خطأ `502 Bad Gateway` عند فتح `api.yourdomain.com`
- **السبب**: خادم Node.js متوقف أو غير مشغل على المنفذ 4000.
- **الحل**: نفذ `pm2 status` وتحقق من السجلات عبر `pm2 logs jawib-server`. تأكد من أن المنفذ في ملف `.env` هو `4000`.

### المشكلة: فشل اتصال الويب سوكيت (`WebSocket connection to 'wss://api...' failed`)
- **السبب**: نقص ترويسات ترقية الاتصال في Nginx.
- **الحل**: تأكد من وجود السطرين التاليين داخل إعداد Nginx لموقع الـ API:
  ```nginx
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  ```
  ثم نفذ `sudo nginx -t && sudo systemctl reload nginx`.

### المشكلة: خطأ CORS عند محاولة اللعبة الاتصال بالـ API
- **السبب**: عنوان `play.yourdomain.com` غير مدرج في متغير `CORS_ORIGIN`.
- **الحل**: عدل ملف `apps/server/.env` وأضف الرابط إلى `CORS_ORIGIN=...`، ثم أعد تشغيل السيرفر `pm2 restart jawib-server`.

### المشكلة: خطأ في الاتصال بقاعدة بيانات PostgreSQL
- **السبب**: كلمة المرور أو اسم المستخدم غير صحيح في `DATABASE_URL`، أو خدمة postgres متوقفة.
- **الحل**: تأكد من تشغيل الخدمة `sudo systemctl status postgresql`، وتأكد من صحة نص الاتصال:
  `postgresql://jawib_user:PASSWORD@localhost:5432/jawib_db`.
