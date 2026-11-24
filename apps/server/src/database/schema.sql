-- =======================================================
-- مخطط قاعدة بيانات لعبة «جاوب والعب» (PostgreSQL Schema)
-- Published by Grim Games | تطوير محمد المغلق - MJA
-- =======================================================

-- 1. جدول الفئات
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

-- 2. جدول الأسئلة
CREATE TABLE IF NOT EXISTS questions (
    id VARCHAR(64) PRIMARY KEY,
    category_id VARCHAR(64) NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    language VARCHAR(8) NOT NULL DEFAULT 'ar',
    difficulty VARCHAR(16) NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    prompt TEXT NOT NULL,
    options JSONB NOT NULL, -- [{"id": "opt_1", "text": "..."}, ...]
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

CREATE INDEX IF NOT EXISTS idx_questions_cat_status ON questions(category_id, status);

-- 3. جدول لقطات وسجلات البطولات (Audit & Snapshots)
CREATE TABLE IF NOT EXISTS tournament_snapshots (
    id VARCHAR(64) PRIMARY KEY,
    room_code VARCHAR(16) NOT NULL,
    champion_player_name VARCHAR(128),
    round_count INT NOT NULL,
    players_data JSONB NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
