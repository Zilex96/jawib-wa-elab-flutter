import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { QuestionOption } from '@jawib/shared';
import { db } from '../database/db.js';
import {
  requireAdminAuth,
  getAdminByUsername,
  verifyPassword,
  createAdminSession,
  revokeAdminSession,
  isIpRateLimited,
  recordFailedLogin,
  resetLoginAttempts,
} from '../auth/adminAuth.js';
import { RoomManager, roomManager as defaultRoomManager } from '../game/RoomManager.js';

const router = Router();

// Validation Schemas
const QuestionOptionSchema = z.object({
  id: z.string().min(1, 'معرف الخيار مطلوب'),
  text: z.string().min(1, 'نص الخيار مطلوب'),
});

const QuestionInputSchema = z.object({
  categoryId: z.string().min(1, 'الفئة مطلوبة'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  prompt: z.string().min(3, 'نص السؤال يجب أن يكون 3 أحرف على الأقل'),
  options: z.array(QuestionOptionSchema).length(4, 'يجب تقديم 4 خيارات بالضبط'),
  correctOptionId: z.string().min(1, 'معرف الإجابة الصحيحة مطلوب'),
  explanation: z.string().optional(),
  sourceReference: z.string().optional(),
  mediaType: z.enum(['text', 'image', 'video', 'youtube']).default('text'),
  mediaUrl: z.string().optional(),
  youtubeVideoId: z.string().optional(),
  clipStartSeconds: z.number().nonnegative().optional().default(0),
  clipEndSeconds: z.number().nonnegative().optional().default(0),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
}).refine(
  (data) => data.options.some((opt) => opt.id === data.correctOptionId),
  {
    message: 'يجب أن تتطابق الإجابة الصحيحة مع أحد الخيارات الأربعة',
    path: ['correctOptionId'],
  }
).refine(
  (data) => {
    const ids = new Set(data.options.map((o) => o.id));
    return ids.size === 4;
  },
  {
    message: 'يجب أن تكون معرفات الخيارات الأربعة فريدة وغير متكررة',
    path: ['options'],
  }
);

// ================= Admin Auth Routes (Public) =================
router.post('/login', async (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';

  if (isIpRateLimited(ip)) {
    return res.status(429).json({
      ok: false,
      code: 'TOO_MANY_ATTEMPTS',
      messageAr: 'تم حظر محاولات الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة. يرجى المحاولة بعد 15 دقيقة.',
    });
  }

  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({
      ok: false,
      code: 'MISSING_FIELDS',
      messageAr: 'يرجى تزويد اسم المستخدم وكلمة المرور.',
    });
  }

  const admin = await getAdminByUsername(username);
  if (!admin) {
    const rate = recordFailedLogin(ip);
    return res.status(401).json({
      ok: false,
      code: 'INVALID_CREDENTIALS',
      messageAr: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
      remainingAttempts: rate.remainingAttempts,
    });
  }

  const valid = await verifyPassword(password, admin.passwordHash);
  if (!valid) {
    const rate = recordFailedLogin(ip);
    return res.status(401).json({
      ok: false,
      code: 'INVALID_CREDENTIALS',
      messageAr: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
      remainingAttempts: rate.remainingAttempts,
    });
  }

  resetLoginAttempts(ip);
  const token = createAdminSession({
    id: admin.id,
    username: admin.username,
    role: admin.role,
  });

  // Set secure HttpOnly cookie
  res.cookie('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  });

  res.json({
    ok: true,
    token,
    user: {
      id: admin.id,
      username: admin.username,
      role: admin.role,
    },
  });
});

router.post('/logout', (req: Request, res: Response) => {
  const token = req.cookies?.admin_token || req.headers.authorization?.split(' ')[1];
  if (token) {
    revokeAdminSession(token);
  }
  res.clearCookie('admin_token');
  res.json({ ok: true, messageAr: 'تم تسجيل الخروج بنجاح.' });
});

router.get('/me', requireAdminAuth, (req: Request, res: Response) => {
  res.json({ ok: true, user: req.adminUser });
});

// ================= Protected Categories API =================
router.get('/categories', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const categories = db.getCategories();
    res.json({ success: true, data: categories });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/categories', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { id, nameAr, nameEn, descriptionAr, icon, color } = req.body;
    if (!id || !nameAr) {
      return res.status(400).json({ success: false, error: 'المعرف والاسم العربي مطلوبان.' });
    }
    const cat = await db.createCategory({
      id: id.toLowerCase().replace(/\s+/g, '_'),
      nameAr,
      nameEn: nameEn || nameAr,
      descriptionAr: descriptionAr || '',
      icon: icon || 'Sparkles',
      color: color || '#3B82F6',
      enabled: true,
    });
    res.json({ success: true, data: cat });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/categories/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateCategory(req.params.id, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ================= Protected Questions API =================
router.get('/questions', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { categoryId, difficulty, status, search } = req.query;
    const questions = db.getQuestions({
      categoryId: categoryId as string,
      difficulty: difficulty as string,
      status: status as string,
      search: search as string,
    });
    res.json({ success: true, count: questions.length, data: questions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// NOTE: /questions/export is declared BEFORE /questions/:id to avoid routing collision!
router.get('/questions/export', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const data = db.exportQuestions(format);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="questions_export.csv"');
    } else {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="questions_export.json"');
    }

    res.send(data);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/questions/:id', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const question = db.getQuestionById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, error: 'السؤال غير موجود.' });
    }
    res.json({ success: true, data: question });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/questions', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const parsed = QuestionInputSchema.safeParse(req.body);
    if (!parsed.success) {
      const errList = (parsed.error as any).issues || (parsed.error as any).errors || [];
      return res.status(400).json({
        success: false,
        error: errList.map((e: any) => e.message).join(' | ') || 'بيانات السؤال غير صالحة',
      });
    }

    const newQ = await db.createQuestion({
      ...parsed.data,
      options: parsed.data.options as [QuestionOption, QuestionOption, QuestionOption, QuestionOption],
      language: 'ar',
    });

    res.json({ success: true, data: newQ });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/questions/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateQuestion(req.params.id, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/questions/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    await db.deleteQuestion(req.params.id);
    res.json({ success: true, message: 'تم حذف السؤال بنجاح.' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/questions/import', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions)) {
      return res.status(400).json({ success: false, error: 'البيانات المرسلة يجب أن تكون مصفوفة أسئلة.' });
    }
    const result = await db.importQuestions(questions);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ================= Active Rooms & History Management =================
router.get('/rooms', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const mgr: RoomManager = req.app.get('roomManager') || defaultRoomManager;
    const rooms = mgr.getAllRoomsInfo();
    res.json({ success: true, data: rooms });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/rooms/:code', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const mgr: RoomManager = req.app.get('roomManager') || defaultRoomManager;
    const room = mgr.getRoomByCode(req.params.code);
    if (!room) {
      return res.status(404).json({ success: false, error: 'الغرفة غير موجودة.' });
    }
    mgr.forceCloseRoom(room.id, 'تم إغلاق الغرفة بواسطة إدارة اللعبة.');
    res.json({ success: true, message: 'تم إغلاق الغرفة بنجاح.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/history', requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const history = await db.getTournamentHistory();
    res.json({ success: true, data: history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
