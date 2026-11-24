import pg from 'pg';
import { Question, Category, INITIAL_CATEGORIES } from '@jawib/shared';
import { SEED_QUESTIONS } from './seeds/questions.js';

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function getPostgresPool(): pg.Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return null;
  }

  if (!pool) {
    // Explicit SSL configuration
    const isSslExplicit = process.env.DB_SSL === 'true';
    const isSslInferred = connectionString.includes('sslmode=require') ||
                          connectionString.includes('.supabase.') ||
                          connectionString.includes('.neon.tech');
    const useSsl = isSslExplicit || isSslInferred;
    const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true';

    pool = new Pool({
      connectionString,
      ssl: useSsl ? { rejectUnauthorized } : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
    });

    pool.on('error', (err) => {
      console.error('[PostgreSQL] Unexpected pool error:', err.message);
    });
  }

  return pool;
}

/**
 * Initializes tables and seeds initial questions if table is empty.
 */
export async function initPostgresDatabase(): Promise<boolean> {
  const p = getPostgresPool();
  if (!p) {
    console.log('[Database] No DATABASE_URL provided. Running in local JSON storage mode.');
    return false;
  }

  try {
    const client = await p.connect();
    try {
      console.log('[PostgreSQL] Connected to database successfully. Checking tables...');

      // 1. Categories table
      await client.query(`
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
      `);

      // 2. Questions table
      await client.query(`
        CREATE TABLE IF NOT EXISTS questions (
          id VARCHAR(64) PRIMARY KEY,
          category_id VARCHAR(64) NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
          language VARCHAR(8) NOT NULL DEFAULT 'ar',
          difficulty VARCHAR(16) NOT NULL,
          prompt TEXT NOT NULL,
          options JSONB NOT NULL,
          correct_option_id VARCHAR(32) NOT NULL,
          explanation TEXT,
          source_reference TEXT,
          media_type VARCHAR(16) NOT NULL,
          media_asset_id VARCHAR(128),
          media_url TEXT,
          youtube_video_id VARCHAR(64),
          clip_start_seconds INT DEFAULT 0,
          clip_end_seconds INT DEFAULT 0,
          status VARCHAR(16) NOT NULL DEFAULT 'published',
          version INT NOT NULL DEFAULT 1,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_questions_cat_status ON questions(category_id, status);
      `);

      // 3. Tournament snapshots table
      await client.query(`
        CREATE TABLE IF NOT EXISTS tournament_snapshots (
          id VARCHAR(64) PRIMARY KEY,
          room_code VARCHAR(16) NOT NULL,
          champion_player_name VARCHAR(128),
          round_count INT NOT NULL,
          players_data JSONB NOT NULL,
          completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // 4. Admin Users table
      await client.query(`
        CREATE TABLE IF NOT EXISTS admin_users (
          id VARCHAR(64) PRIMARY KEY,
          username VARCHAR(64) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          role VARCHAR(32) NOT NULL DEFAULT 'admin',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          last_login_at TIMESTAMP WITH TIME ZONE
        );
      `);

      // 5. Admin Audit Logs table
      await client.query(`
        CREATE TABLE IF NOT EXISTS admin_audit_logs (
          id VARCHAR(64) PRIMARY KEY,
          admin_id VARCHAR(64) NOT NULL,
          action VARCHAR(64) NOT NULL,
          target_type VARCHAR(64) NOT NULL,
          target_id VARCHAR(64),
          details JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Seed categories if empty
      const catCountRes = await client.query('SELECT COUNT(*) FROM categories');
      if (parseInt(catCountRes.rows[0].count, 10) === 0) {
        console.log('[PostgreSQL] Seeding initial categories...');
        for (const cat of INITIAL_CATEGORIES) {
          await client.query(
            `INSERT INTO categories (id, name_ar, name_en, description_ar, icon, color, enabled)
             VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
            [cat.id, cat.nameAr, cat.nameEn, cat.descriptionAr || '', cat.icon, cat.color, cat.enabled]
          );
        }
      }

      // Seed questions if empty
      const qCountRes = await client.query('SELECT COUNT(*) FROM questions');
      const qCount = parseInt(qCountRes.rows[0].count, 10);
      if (qCount === 0) {
        console.log(`[PostgreSQL] Seeding ${SEED_QUESTIONS.length} questions into database...`);
        for (const q of SEED_QUESTIONS) {
          await client.query(
            `INSERT INTO questions (
              id, category_id, language, difficulty, prompt, options, correct_option_id,
              explanation, source_reference, media_type, media_asset_id, media_url,
              youtube_video_id, clip_start_seconds, clip_end_seconds, status, version
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            ON CONFLICT (id) DO NOTHING`,
            [
              q.id,
              q.categoryId,
              q.language || 'ar',
              q.difficulty || 'medium',
              q.prompt,
              JSON.stringify(q.options),
              q.correctOptionId,
              q.explanation || null,
              q.sourceReference || null,
              q.mediaType || 'text',
              q.mediaAssetId || null,
              q.mediaUrl || null,
              q.youtubeVideoId || null,
              q.clipStartSeconds || 0,
              q.clipEndSeconds || 0,
              q.status || 'published',
              q.version || 1,
            ]
          );
        }
        console.log('[PostgreSQL] Questions seeded successfully.');
      } else {
        console.log(`[PostgreSQL] Database contains ${qCount} questions.`);
      }

      return true;
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.error('[PostgreSQL] Failed to initialize database:', err.message);
    return false;
  }
}

/**
 * Loads questions from PostgreSQL database.
 */
export async function fetchQuestionsFromPostgres(filters?: {
  categoryId?: string;
  status?: string;
}): Promise<Question[]> {
  const p = getPostgresPool();
  if (!p) return [];

  let query = 'SELECT * FROM questions WHERE 1=1';
  const params: any[] = [];

  if (filters?.categoryId) {
    params.push(filters.categoryId);
    query += ` AND category_id = $${params.length}`;
  }

  if (filters?.status) {
    params.push(filters.status);
    query += ` AND status = $${params.length}`;
  }

  query += ' ORDER BY created_at ASC';

  const res = await p.query(query, params);
  return res.rows.map(mapRowToQuestion);
}

export async function insertQuestionPostgres(q: Question): Promise<void> {
  const p = getPostgresPool();
  if (!p) return;

  await p.query(
    `INSERT INTO questions (
      id, category_id, language, difficulty, prompt, options, correct_option_id,
      explanation, source_reference, media_type, media_asset_id, media_url,
      youtube_video_id, clip_start_seconds, clip_end_seconds, status, version, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
    ON CONFLICT (id) DO UPDATE SET
      category_id = EXCLUDED.category_id,
      language = EXCLUDED.language,
      difficulty = EXCLUDED.difficulty,
      prompt = EXCLUDED.prompt,
      options = EXCLUDED.options,
      correct_option_id = EXCLUDED.correct_option_id,
      explanation = EXCLUDED.explanation,
      source_reference = EXCLUDED.source_reference,
      media_type = EXCLUDED.media_type,
      media_asset_id = EXCLUDED.media_asset_id,
      media_url = EXCLUDED.media_url,
      youtube_video_id = EXCLUDED.youtube_video_id,
      clip_start_seconds = EXCLUDED.clip_start_seconds,
      clip_end_seconds = EXCLUDED.clip_end_seconds,
      status = EXCLUDED.status,
      version = EXCLUDED.version + 1,
      updated_at = CURRENT_TIMESTAMP`,
    [
      q.id,
      q.categoryId,
      q.language || 'ar',
      q.difficulty || 'medium',
      q.prompt,
      JSON.stringify(q.options),
      q.correctOptionId,
      q.explanation || null,
      q.sourceReference || null,
      q.mediaType || 'text',
      q.mediaAssetId || null,
      q.mediaUrl || null,
      q.youtubeVideoId || null,
      q.clipStartSeconds || 0,
      q.clipEndSeconds || 0,
      q.status || 'published',
      q.version || 1,
      q.createdAt || new Date().toISOString(),
      q.updatedAt || new Date().toISOString(),
    ]
  );
}

export async function deleteQuestionPostgres(id: string): Promise<boolean> {
  const p = getPostgresPool();
  if (!p) return false;
  const res = await p.query('DELETE FROM questions WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function fetchCategoriesFromPostgres(): Promise<Category[]> {
  const p = getPostgresPool();
  if (!p) return [];

  const res = await p.query('SELECT * FROM categories ORDER BY created_at ASC');
  return res.rows.map((row) => ({
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    descriptionAr: row.description_ar,
    icon: row.icon,
    color: row.color,
    enabled: row.enabled,
  }));
}

export async function insertCategoryPostgres(cat: Category): Promise<void> {
  const p = getPostgresPool();
  if (!p) return;

  await p.query(
    `INSERT INTO categories (id, name_ar, name_en, description_ar, icon, color, enabled)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET
       name_ar = EXCLUDED.name_ar,
       name_en = EXCLUDED.name_en,
       description_ar = EXCLUDED.description_ar,
       icon = EXCLUDED.icon,
       color = EXCLUDED.color,
       enabled = EXCLUDED.enabled`,
    [cat.id, cat.nameAr, cat.nameEn, cat.descriptionAr || '', cat.icon, cat.color, cat.enabled]
  );
}

export async function saveTournamentSnapshotPostgres(snapshot: {
  id: string;
  roomCode: string;
  championPlayerName: string;
  roundCount: number;
  playersData: any;
}): Promise<void> {
  const p = getPostgresPool();
  if (!p) return;

  await p.query(
    `INSERT INTO tournament_snapshots (id, room_code, champion_player_name, round_count, players_data)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      snapshot.id,
      snapshot.roomCode,
      snapshot.championPlayerName,
      snapshot.roundCount,
      JSON.stringify(snapshot.playersData),
    ]
  );
}

export async function fetchTournamentSnapshotsPostgres(): Promise<any[]> {
  const p = getPostgresPool();
  if (!p) return [];

  const res = await p.query('SELECT * FROM tournament_snapshots ORDER BY completed_at DESC LIMIT 50');
  return res.rows.map((row) => ({
    id: row.id,
    roomCode: row.room_code,
    championPlayerName: row.champion_player_name,
    roundCount: row.round_count,
    playersData: typeof row.players_data === 'string' ? JSON.parse(row.players_data) : row.players_data,
    completedAt: row.completed_at?.toISOString?.() || row.completed_at,
  }));
}

function mapRowToQuestion(row: any): Question {
  return {
    id: row.id,
    categoryId: row.category_id,
    language: row.language,
    difficulty: row.difficulty,
    prompt: row.prompt,
    options: typeof row.options === 'string' ? JSON.parse(row.options) : row.options,
    correctOptionId: row.correct_option_id,
    explanation: row.explanation,
    sourceReference: row.source_reference,
    mediaType: row.media_type,
    mediaAssetId: row.media_asset_id,
    mediaUrl: row.media_url,
    youtubeVideoId: row.youtube_video_id,
    clipStartSeconds: row.clip_start_seconds,
    clipEndSeconds: row.clip_end_seconds,
    status: row.status,
    version: row.version,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}
