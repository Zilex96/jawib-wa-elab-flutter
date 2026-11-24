import readline from 'readline';
import { hashPassword } from '../auth/adminAuth.js';
import { getPostgresPool, initPostgresDatabase } from '../database/postgres.js';
import crypto from 'crypto';

async function bootstrap() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (query: string): Promise<string> => {
    return new Promise((resolve) => rl.question(query, resolve));
  };

  console.log('==============================================');
  console.log('  تهيئة حساب مدير لعبة «جاوب والعب» الآمن');
  console.log('==============================================');

  const username = (await question('اسم المستخدم للمدير (default: admin): ')).trim() || 'admin';
  const password = (await question('كلمة المرور: ')).trim();

  if (!password || password.length < 8) {
    console.error('خطأ: يجب أن تكون كلمة المرور 8 أحرف على الأقل.');
    rl.close();
    process.exit(1);
  }

  const hash = await hashPassword(password);
  console.log('\n✅ تم توليد تجزئة كلمة المرور بنجاح:');
  console.log(`ADMIN_USERNAME=${username}`);
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);

  if (process.env.DATABASE_URL) {
    console.log('\nجارٍ الحفظ في قاعدة بيانات PostgreSQL...');
    await initPostgresDatabase();
    const pool = getPostgresPool();
    if (pool) {
      const id = `admin_${crypto.randomBytes(8).toString('hex')}`;
      await pool.query(
        `INSERT INTO admin_users (id, username, password_hash, role)
         VALUES ($1, $2, $3, 'owner')
         ON CONFLICT (username) DO UPDATE
         SET password_hash = $3, role = 'owner'`,
        [id, username, hash]
      );
      console.log('✅ تم حفظ حساب المدير في جدول admin_users بنجاح.');
    }
  } else {
    console.log('\n💡 يمكنك إضافة هذه المتغيرات إلى ملف .env أو إعدادات السيرفر.');
  }

  rl.close();
}

bootstrap().catch(console.error);
