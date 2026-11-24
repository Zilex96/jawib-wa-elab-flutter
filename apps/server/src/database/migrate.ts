import dotenv from 'dotenv';
import { initPostgresDatabase } from './postgres.js';

dotenv.config();

async function runMigration() {
  console.log('--- تشغيل ترحيل وإعداد قاعدة البيانات (PostgreSQL Migration) ---');
  if (!process.env.DATABASE_URL) {
    console.error('❌ خطأ: لم يتم العثور على DATABASE_URL في متغيرات البيئة (.env).');
    console.log('مثال: DATABASE_URL=postgresql://postgres:password@db.supabase.co:5432/postgres');
    process.exit(1);
  }

  const success = await initPostgresDatabase();
  if (success) {
    console.log('✅ تم إعداد الجداول وتغذية بنك الأسئلة بالكامل بنجاح!');
    process.exit(0);
  } else {
    console.error('❌ فشل الاتصال بقاعدة البيانات أو تنفيذ الاستعلامات.');
    process.exit(1);
  }
}

runMigration();
