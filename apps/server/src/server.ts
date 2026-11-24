import dotenv from 'dotenv';
import { createGameApp } from './app.js';
import { initPostgresDatabase } from './database/postgres.js';
import { db } from './database/db.js';

dotenv.config();

const { server, roomManager } = createGameApp();

const PORT = process.env.PORT || 4000;

server.listen(PORT, async () => {
  console.log(`=========================================`);
  console.log(`  سيرفر لعبة «جاوب والعب» يعمل الآن بنجاح!`);
  console.log(`  المنفذ: http://localhost:${PORT}`);
  console.log(`  تطوير: محمد المغلق - MJA | ناشر: Grim Games`);
  console.log(`=========================================`);

  if (process.env.DATABASE_URL) {
    console.log('[PostgreSQL] جارٍ الاتصال بقاعدة البيانات السحابية...');
    const ok = await initPostgresDatabase();
    if (ok) {
      await db.syncWithPostgres();
    } else {
      console.error('[PostgreSQL] تحذير: فشل الاتصال بقاعدة البيانات المحددة في DATABASE_URL.');
      if (process.env.NODE_ENV === 'production') {
        console.error('[Production] في بيئة الإنتاج، يتطلب النظام اتصالاً ناجحاً بقاعدة البيانات.');
      }
    }
  } else {
    console.log('[Database] يتم استخدام التخزين المحلي (JSON Storage). يمكنك تفعيل PostgreSQL بتحديد DATABASE_URL.');
  }
});

// Graceful Shutdown
function handleShutdown(signal: string) {
  console.log(`\n[Server] تلقى إشارة ${signal}، جاري إيقاف الخدمة بانتظام...`);
  server.close(() => {
    console.log('[Server] تم إغلاق السيرفر بنجاح.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
