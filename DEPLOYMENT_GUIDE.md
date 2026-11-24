# دليل ربط ونشر لعبة «جاوب والعب» مع خادم أونلاين وقاعدة بيانات الأسئلة
# Jawib Wa El'ab - Online Server & Questions Database Integration Guide

هذا الدليل يوضح بالكامل الكود المصدري وخطوات ربط اللعبة (تطبيق فلاتر) بسيرفر أونلاين للألعاب الجماعية، وتوصيله بقاعدة بيانات سحابية للأسئلة مع إرشادات النشر خطوة بخطوة.

---

## 🏛️ 1. المخطط المعماري للنظام (System Architecture)

```mermaid
graph TD
    A[تطبيق فلاتر - هاتف أندرويد / آيفون] -->|WSS / HTTPS| C[خادم اللعبة Node.js & Socket.IO]
    B[تطبيق فلاتر - متصفح الويب] -->|WSS / HTTPS| C
    C -->|PostgreSQL Pool| D[(قاعدة بيانات الأسئلة PostgreSQL / Supabase)]
    C -->|REST API| E[لوحة تحكم وإدارة الأسئلة]
```

1. **العميل (Flutter Client)**: يتصل عبر Socket.IO (للعب المباشر وتزامن البطاقات) و REST API (لإنشاء الغرف).
2. **الخادم (Game Server)**: مكتوب بـ TypeScript/Node.js، يدير الغرف، منطق البطاقات، التحديات، وحساب النقاط.
3. **قاعدة بيانات الأسئلة (Questions DB)**: PostgreSQL سحابية تحوي بنك الأسئلة، الفئات، وسجلات المباريات.

---

## 📱 2. كود ربط تطبيق فلاتر بالسيرفر الأونلاين (Flutter Client Integration)

تمت إضافة فئة الإعدادات العامة [`AppConfig`](file:///c:/Users/c2s/Desktop/jawib-wa-elab%20flutter/apps/flutter_client/lib/core/app_config.dart) والتي تقرأ عنوان السيرفر ديناميكياً أثناء البناء والتشغيل:

```dart
// apps/flutter_client/lib/core/app_config.dart
import 'package:flutter/foundation.dart';

class AppConfig {
  static const String serverUrl = String.fromEnvironment(
    'SERVER_URL',
    defaultValue: 'http://localhost:4000',
  );

  static String getServerUrl() {
    if (kIsWeb && serverUrl == 'http://localhost:4000') {
      final origin = Uri.base.origin;
      if (!origin.contains('localhost') && !origin.contains('127.0.0.1')) {
        return origin;
      }
    }
    return serverUrl;
  }
}
```

### أوامر تشغيل وبناء تطبيق فلاتر بعنوان السيرفر الأونلاين:

#### تشغيل التطبيق على الهاتف أو المحاكي مع السيرفر السحابي:
```bash
flutter run -d chrome --dart-define=SERVER_URL=https://your-game-server.com
```

#### بناء ملف APK للأندرويد جاهز للنشر واللعب أونلاين:
```bash
flutter build apk --release --dart-define=SERVER_URL=https://your-game-server.com
```
*(الملف الناتج سيكون في: `apps/flutter_client/build/app/outputs/flutter-apk/app-release.apk`)*

#### بناء موقع الويب:
```bash
flutter build web --release --dart-define=SERVER_URL=https://your-game-server.com
```

---

## 🗄️ 3. ربط بنك الأسئلة بقاعدة بيانات سحابية (Online Questions Database)

تم دعم **PostgreSQL** بالكامل. عند تعيين المتغير `DATABASE_URL` في ملف `.env` يقوم السيرفر تلقائياً بإنشاء الجداول ونقل الأسئلة إليها فوراً.

### مخطط قاعدة البيانات (Schema):
الملف متوفر في [`apps/server/src/database/schema.sql`](file:///c:/Users/c2s/Desktop/jawib-wa-elab%20flutter/apps/server/src/database/schema.sql):

```sql
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(64) PRIMARY KEY,
    name_ar VARCHAR(255) NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    description_ar TEXT,
    icon VARCHAR(64) NOT NULL DEFAULT 'Sparkles',
    color VARCHAR(32) NOT NULL DEFAULT '#3B82F6',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
    id VARCHAR(64) PRIMARY KEY,
    category_id VARCHAR(64) NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    language VARCHAR(8) NOT NULL DEFAULT 'ar',
    difficulty VARCHAR(16) NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    prompt TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_option_id VARCHAR(32) NOT NULL,
    explanation TEXT,
    source_reference TEXT,
    media_type VARCHAR(16) NOT NULL CHECK (media_type IN ('text', 'image', 'video', 'youtube')),
    media_asset_id VARCHAR(128),
    media_url TEXT,
    youtube_video_id VARCHAR(64),
    clip_start_seconds INT DEFAULT 0,
    clip_end_seconds INT DEFAULT 0,
    status VARCHAR(16) NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### الخيارات السحابية المجانية لقاعدة البيانات:
1. **[Supabase](https://supabase.com)** (موصى به - مجاني ويوفر لوحة تحكم رسومية كاملة لتعديل الأسئلة مباشرة).
2. **[Neon.tech](https://neon.tech)** (قاعدة بيانات Serverless PostgreSQL مجانية وسريعة جداً).

### تشغيل الترحيل والتغذية الأولية للأسئلة بضغطة زر:
في مجلد `apps/server`:
```bash
npm run db:migrate
```
يقوم هذا الأمر بإنشاء الجداول في قاعدتك السحابية ونقل أكثر من 120 سؤالاً عربياً مع خياراتها وتصنيفاتها وشروحاتها تلقائياً.

---

## 🚀 4. خيارات نشر السيرفر أونلاين (Online Server Hosting Options)

### الخيار الأول: النشر السحابي السهل (Render / Railway)

1. ارفع المشروع على حسابك في GitHub.
2. اذهب إلى [Render.com](https://render.com) وأنشئ **Web Service** جديد.
3. حدد فرع المشروع وأضف الإعدادات التالية:
   - **Root Directory**: فارغ أو جذر المشروع
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node apps/server/dist/server.js`
4. في قسم **Environment Variables** أضف:
   - `PORT`: `4000`
   - `NODE_ENV`: `production`
   - `DATABASE_URL`: رابط قاعدة البيانات من Supabase أو Render Postgres.
5. انسخ الرابط الممنوح لك (مثلاً: `https://jawib-server.onrender.com`) واستخدمه في فلاتر!

---

### الخيار الثاني: النشر على سيرفر خاص (VPS - Ubuntu) باستخدام Docker

تم تجهيز ملفات Docker الكاملة في المشروع:
- [`Dockerfile`](file:///c:/Users/c2s/Desktop/jawib-wa-elab%20flutter/Dockerfile)
- [`docker-compose.yml`](file:///c:/Users/c2s/Desktop/jawib-wa-elab%20flutter/docker-compose.yml)

#### خطوات التشغيل على السيرفر:
```bash
# 1. الدخول إلى مجلد المشروع
cd jawib-wa-elab

# 2. تشغيل السيرفر وقاعدة البيانات معاً في الخلفية
docker compose up -d --build

# 3. التحقق من السجلات وعمل النظام
docker compose logs -f
```

#### إعداد Nginx مع شهادة الأمان المجانية (SSL / WSS):
```nginx
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
ثم تفعيل SSL عبر Certbot:
```bash
sudo certbot --nginx -d api.yourdomain.com
```

---

## ✍️ 5. كيفية إضافة وإدارة الأسئلة في قاعدة البيانات

### 1. عبر طلب REST API مباشر (مثلاً باستخدام Postman أو cURL):
```http
POST https://api.yourdomain.com/api/admin/questions
Content-Type: application/json

{
  "categoryId": "social_history",
  "language": "ar",
  "difficulty": "medium",
  "prompt": "ما هو أول جامع بُني في مصر والقارة الإفريقية؟",
  "options": [
    { "id": "opt_1", "text": "جامع عمرو بن العاص" },
    { "id": "opt_2", "text": "الجامع الأزهر" },
    { "id": "opt_3", "text": "جامع أحمد بن طولون" },
    { "id": "opt_4", "text": "جامع السلطان حسن" }
  ],
  "correctOptionId": "opt_1",
  "explanation": "بناه القائد عمرو بن العاص عام 642 ميلادي في مدينة الفسطاط.",
  "mediaType": "text",
  "status": "published"
}
```

### 2. استيراد دفعة أسئلة مجمعة (Bulk Import):
```http
POST https://api.yourdomain.com/api/admin/questions/import
Content-Type: application/json

{
  "questions": [
    { ... },
    { ... }
  ]
}
```

### 3. التعديل المباشر من لوحة تحكم Supabase:
إذا استخدمت Supabase، ستجد جدول `questions` جاهزاً ويمكنك إضافة وتعديل الأسئلة باللغة العربية والخيارات مباشرة كأنك تعمل على جدول Excel!
