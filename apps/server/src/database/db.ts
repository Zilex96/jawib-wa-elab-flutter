import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Category, Question, INITIAL_CATEGORIES } from '@jawib/shared';
import { SEED_QUESTIONS } from './seeds/questions.js';
import {
  fetchQuestionsFromPostgres,
  fetchCategoriesFromPostgres,
  insertQuestionPostgres,
  deleteQuestionPostgres,
  insertCategoryPostgres,
  saveTournamentSnapshotPostgres,
  fetchTournamentSnapshotsPostgres,
  getPostgresPool,
} from './postgres.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export interface DatabaseState {
  categories: Category[];
  questions: Question[];
  version: number;
}

function sanitizeCsvField(val: string): string {
  if (!val) return '""';
  // Neutralize spreadsheet formula injection characters
  let safe = val;
  if (/^[=+\-@\t\r]/.test(safe)) {
    safe = `'${safe}`;
  }
  return `"${safe.replace(/"/g, '""')}"`;
}

export class QuestionDatabase {
  private state: DatabaseState = {
    categories: [],
    questions: [],
    version: 1,
  };

  constructor() {
    this.init();
  }

  private init(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.state = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to parse database file, reinitializing with seeds...', err);
        this.resetWithSeeds();
      }
    } else {
      this.resetWithSeeds();
    }
  }

  private resetWithSeeds(): void {
    this.state = {
      categories: [...INITIAL_CATEGORIES],
      questions: [...SEED_QUESTIONS],
      version: 1,
    };
    this.save();
  }

  private save(): void {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Failed to persist database state:', err);
    }
  }

  public async syncWithPostgres(): Promise<void> {
    if (!process.env.DATABASE_URL) return;
    try {
      const [cats, questions] = await Promise.all([
        fetchCategoriesFromPostgres(),
        fetchQuestionsFromPostgres(),
      ]);

      if (cats.length > 0) {
        this.state.categories = cats;
      }
      if (questions.length > 0) {
        this.state.questions = questions;
      }
      console.log(`[Database] تم مزامنة ${this.state.categories.length} فئات و ${this.state.questions.length} أسئلة مع PostgreSQL.`);
    } catch (err: any) {
      console.error('[Database] Failed to sync with PostgreSQL:', err.message);
    }
  }

  // ================= Categories =================
  public getCategories(): Category[] {
    return this.state.categories.map((cat) => ({
      ...cat,
      questionCount: this.state.questions.filter((q) => q.categoryId === cat.id && q.status === 'published').length,
    }));
  }

  public getCategoryById(id: string): Category | undefined {
    return this.state.categories.find((c) => c.id === id);
  }

  public async createCategory(category: Omit<Category, 'questionCount'>): Promise<Category> {
    if (this.state.categories.some((c) => c.id === category.id)) {
      throw new Error(`الفئة بالمعرف ${category.id} موجودة مسبقاً.`);
    }
    const newCat: Category = { ...category, enabled: true };
    this.state.categories.push(newCat);
    this.save();

    if (getPostgresPool()) {
      await insertCategoryPostgres(newCat).catch((err) => {
        console.error('[PostgreSQL] Error inserting category:', err.message);
      });
    }

    return newCat;
  }

  public async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const idx = this.state.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new Error(`الفئة بالمعرف ${id} غير موجودة.`);
    }
    const updated: Category = {
      ...this.state.categories[idx],
      ...updates,
      id, // protect ID from being overwritten
    };
    this.state.categories[idx] = updated;
    this.save();

    if (getPostgresPool()) {
      await insertCategoryPostgres(updated).catch((err) => {
        console.error('[PostgreSQL] Error updating category:', err.message);
      });
    }

    return updated;
  }

  // ================= Questions =================
  public getQuestions(filters?: {
    categoryId?: string;
    difficulty?: string;
    status?: string;
    search?: string;
  }): Question[] {
    let list = this.state.questions;

    if (filters?.categoryId) {
      list = list.filter((q) => q.categoryId === filters.categoryId);
    }
    if (filters?.difficulty) {
      list = list.filter((q) => q.difficulty === filters.difficulty);
    }
    if (filters?.status) {
      list = list.filter((q) => q.status === filters.status);
    }
    if (filters?.search) {
      const s = filters.search.toLowerCase();
      list = list.filter((q) => q.prompt.toLowerCase().includes(s) || q.explanation?.toLowerCase().includes(s));
    }

    return list;
  }

  public getQuestionById(id: string): Question | undefined {
    return this.state.questions.find((q) => q.id === id);
  }

  public async createQuestion(question: Omit<Question, 'id' | 'version' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Question> {
    const id = question.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const newQ: Question = {
      ...question,
      id,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.state.questions.push(newQ);
    this.save();

    if (getPostgresPool()) {
      await insertQuestionPostgres(newQ).catch((err) => {
        console.error('[PostgreSQL] Error inserting question:', err.message);
      });
    }

    return newQ;
  }

  public async updateQuestion(id: string, updates: Partial<Question>): Promise<Question> {
    const idx = this.state.questions.findIndex((q) => q.id === id);
    if (idx === -1) {
      throw new Error(`السؤال بالمعرف ${id} غير موجود.`);
    }

    // Protect immutable fields
    const { id: _ignoredId, createdAt: _ignoredCreatedAt, ...safeUpdates } = updates;

    const updated: Question = {
      ...this.state.questions[idx],
      ...safeUpdates,
      id,
      version: (this.state.questions[idx].version || 1) + 1,
      updatedAt: new Date().toISOString(),
    };

    this.state.questions[idx] = updated;
    this.save();

    if (getPostgresPool()) {
      await insertQuestionPostgres(updated).catch((err) => {
        console.error('[PostgreSQL] Error updating question:', err.message);
      });
    }

    return updated;
  }

  public async deleteQuestion(id: string): Promise<void> {
    const idx = this.state.questions.findIndex((q) => q.id === id);
    if (idx === -1) {
      throw new Error(`السؤال بالمعرف ${id} غير موجود.`);
    }

    this.state.questions.splice(idx, 1);
    this.save();

    if (getPostgresPool()) {
      await deleteQuestionPostgres(id).catch((err) => {
        console.error('[PostgreSQL] Error deleting question:', err.message);
      });
    }
  }

  public async importQuestions(questions: any[]): Promise<{ added: number; updated: number; errors: Array<{ row: number; error: string }> }> {
    let added = 0;
    let updated = 0;
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt || !Array.isArray(q.options) || q.options.length !== 4 || !q.correctOptionId) {
        errors.push({ row: i + 1, error: 'يجب أن يحتوي السؤال على نص و4 خيارات محددة وإجابة صحيحة.' });
        continue;
      }

      const existingIdx = q.id ? this.state.questions.findIndex((item) => item.id === q.id) : -1;
      if (existingIdx !== -1) {
        const updatedQ: Question = {
          ...this.state.questions[existingIdx],
          ...q,
          version: (this.state.questions[existingIdx].version || 1) + 1,
          updatedAt: new Date().toISOString(),
        };
        this.state.questions[existingIdx] = updatedQ;
        if (getPostgresPool()) {
          await insertQuestionPostgres(updatedQ).catch(() => {});
        }
        updated++;
      } else {
        const id = q.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newQ: Question = {
          ...q,
          id,
          version: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        this.state.questions.push(newQ);
        if (getPostgresPool()) {
          await insertQuestionPostgres(newQ).catch(() => {});
        }
        added++;
      }
    }

    this.save();
    return { added, updated, errors };
  }

  public exportQuestions(format: 'json' | 'csv'): string {
    if (format === 'json') {
      return JSON.stringify(this.state.questions, null, 2);
    } else {
      // CSV format with anti-formula injection sanitization
      const header = 'id,categoryId,difficulty,status,prompt,opt1,opt2,opt3,opt4,correctOptionId,sourceReference\n';
      const rows = this.state.questions.map((q) => {
        const p = sanitizeCsvField(q.prompt);
        const o1 = sanitizeCsvField(q.options[0]?.text || '');
        const o2 = sanitizeCsvField(q.options[1]?.text || '');
        const o3 = sanitizeCsvField(q.options[2]?.text || '');
        const o4 = sanitizeCsvField(q.options[3]?.text || '');
        const src = sanitizeCsvField(q.sourceReference || '');
        return `${q.id},${q.categoryId},${q.difficulty},${q.status},${p},${o1},${o2},${o3},${o4},${q.correctOptionId},${src}`;
      });
      return header + rows.join('\n');
    }
  }

  public async recordTournamentResult(roomCode: string, championPlayerName: string, roundCount: number, playersData: any): Promise<void> {
    const id = `snap_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    if (getPostgresPool()) {
      await saveTournamentSnapshotPostgres({
        id,
        roomCode,
        championPlayerName,
        roundCount,
        playersData,
      }).catch((err) => {
        console.error('[PostgreSQL] Failed to save tournament snapshot:', err.message);
      });
    }
  }

  public async getTournamentHistory(): Promise<any[]> {
    if (getPostgresPool()) {
      return fetchTournamentSnapshotsPostgres();
    }
    return [];
  }
}

export const db = new QuestionDatabase();
