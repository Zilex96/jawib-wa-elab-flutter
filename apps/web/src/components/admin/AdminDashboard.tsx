import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Smartphone,
  CheckCircle,
  Clock,
  Trash2,
  Edit,
  FolderPlus,
  Layers,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { Question, Category, QuestionOption } from '@jawib/shared';

const SERVER_URL = 'http://localhost:4000';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'questions' | 'categories' | 'import_export'>('questions');

  const [categories, setCategories] = useState<Category[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State for New/Editing Question
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);
  const [isCreatingQuestion, setIsCreatingQuestion] = useState(false);

  // New Category State
  const [newCatId, setNewCatId] = useState('');
  const [newCatNameAr, setNewCatNameAr] = useState('');
  const [newCatDescAr, setNewCatDescAr] = useState('');

  // Mobile Preview State
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchCategories();
      fetchQuestions();
    }
  }, [isOpen]);

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${SERVER_URL}/api/admin/categories`);
      const json = await res.json();
      if (json.success) setCategories(json.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchQuestions = async () => {
    try {
      const res = await fetch(`${SERVER_URL}/api/admin/questions`);
      const json = await res.json();
      if (json.success) setQuestions(json.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    try {
      const isEdit = Boolean(editingQuestion.id);
      const url = isEdit
        ? `${SERVER_URL}/api/admin/questions/${editingQuestion.id}`
        : `${SERVER_URL}/api/admin/questions`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingQuestion),
      });

      const json = await res.json();
      if (json.success) {
        setEditingQuestion(null);
        setIsCreatingQuestion(false);
        fetchQuestions();
        fetchCategories();
      } else {
        alert(json.error || 'حدث خطأ في حفظ السؤال');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا السؤال؟')) return;
    try {
      await fetch(`${SERVER_URL}/api/admin/questions/${id}`, { method: 'DELETE' });
      fetchQuestions();
      fetchCategories();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatId || !newCatNameAr) return;

    try {
      const res = await fetch(`${SERVER_URL}/api/admin/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newCatId,
          nameAr: newCatNameAr,
          descriptionAr: newCatDescAr,
          icon: 'Sparkles',
          color: '#3B82F6',
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNewCatId('');
        setNewCatNameAr('');
        setNewCatDescAr('');
        fetchCategories();
      } else {
        alert(json.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleExport = (format: 'json' | 'csv') => {
    window.open(`${SERVER_URL}/api/admin/questions/export?format=${format}`, '_blank');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const res = await fetch(`${SERVER_URL}/api/admin/questions/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questions: parsed }),
        });
        const json = await res.json();
        if (json.success) {
          alert(`تم الاستيراد بنجاح! تم إضافة ${json.data.added} وتحديث ${json.data.updated}.`);
          fetchQuestions();
          fetchCategories();
        } else {
          alert(json.error);
        }
      } catch (err: any) {
        alert('ملف JSON غير صالح: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  const filteredQuestions = questions.filter((q) => {
    if (selectedCategoryFilter && q.categoryId !== selectedCategoryFilter) return false;
    if (searchQuery) {
      const s = searchQuery.toLowerCase();
      return (
        q.prompt.toLowerCase().includes(s) ||
        q.options.some((o) => o.text.toLowerCase().includes(s)) ||
        (q.sourceReference && q.sourceReference.toLowerCase().includes(s))
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
      <div className="bg-slate-900 border border-indigo-900 rounded-3xl max-w-6xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-indigo-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">لوحة إدارة المحتوى وبنك الأسئلة</h2>
              <p className="text-[11px] text-slate-400">إدارة الفئات، مراجعة الأسئلة، والمعاينة الحية على الهاتف</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tabs */}
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveTab('questions')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  activeTab === 'questions' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                الأسئلة ({questions.length})
              </button>
              <button
                onClick={() => setActiveTab('categories')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  activeTab === 'categories' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                الفئات ({categories.length})
              </button>
              <button
                onClick={() => setActiveTab('import_export')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  activeTab === 'import_export' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                استيراد وتصدير
              </button>
            </div>

            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Main Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'questions' && (
              <>
                {/* Search & Actions Bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث في الأسئلة والخيارات والمصادر..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                      />
                    </div>

                    <select
                      value={selectedCategoryFilter}
                      onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    >
                      <option value="">جميع الفئات</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      setEditingQuestion({
                        categoryId: categories[0]?.id || 'social_history',
                        difficulty: 'medium',
                        prompt: '',
                        options: [
                          { id: 'opt_1', text: '' },
                          { id: 'opt_2', text: '' },
                          { id: 'opt_3', text: '' },
                          { id: 'opt_4', text: '' },
                        ],
                        correctOptionId: 'opt_1',
                        explanation: '',
                        sourceReference: '',
                        mediaType: 'text',
                        status: 'published',
                      });
                      setIsCreatingQuestion(true);
                    }}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة سؤال جديد</span>
                  </button>
                </div>

                {/* Questions List */}
                <div className="space-y-2">
                  {filteredQuestions.map((q) => {
                    const cat = categories.find((c) => c.id === q.categoryId);
                    return (
                      <div
                        key={q.id}
                        className="bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded border border-purple-800/40">
                              {cat?.nameAr || q.categoryId}
                            </span>
                            <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                              {q.difficulty}
                            </span>
                            {q.sourceReference && (
                              <span className="text-[10px] text-slate-400 truncate max-w-xs">
                                المصدر: {q.sourceReference}
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-sm text-white leading-snug">{q.prompt}</h4>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-2 text-xs text-slate-400">
                            {q.options.map((opt) => (
                              <div
                                key={opt.id}
                                className={`px-2 py-1 rounded-lg truncate ${
                                  opt.id === q.correctOptionId
                                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 font-bold'
                                    : 'bg-slate-900 text-slate-400'
                                }`}
                              >
                                {opt.id === q.correctOptionId ? '✓ ' : '• '} {opt.text}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            onClick={() => setPreviewQuestion(q)}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 border border-slate-800"
                            title="معاينة على الهاتف"
                          >
                            <Smartphone className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingQuestion({ ...q });
                              setIsCreatingQuestion(true);
                            }}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800"
                            title="تعديل"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-400 border border-slate-800"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Categories Management Tab */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                {/* Add Category Form */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <FolderPlus className="w-4 h-4 text-emerald-400" />
                    <span>إضافة فئة جديدة فورياً (دون الحاجة لتعديل الكود)</span>
                  </h3>
                  <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={newCatId}
                      onChange={(e) => setNewCatId(e.target.value)}
                      placeholder="المعرف الإنجليزي (e.g. sports)"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      required
                    />
                    <input
                      type="text"
                      value={newCatNameAr}
                      onChange={(e) => setNewCatNameAr(e.target.value)}
                      placeholder="الاسم العربي (e.g. الرياضة وكرة القدم)"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                    >
                      حفظ الفئة
                    </button>
                  </form>
                </div>

                {/* Categories List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <div key={cat.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-white">{cat.nameAr}</h4>
                        <p className="text-xs text-slate-400">{cat.descriptionAr || cat.nameEn}</p>
                        <span className="text-[10px] text-amber-400 mt-1 inline-block">
                          {cat.questionCount || 0} أسئلة معتمدة
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800/40">
                        مفعلة
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Import & Export Tab */}
            {activeTab === 'import_export' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Export */}
                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <Download className="w-4 h-4 text-sky-400" />
                      <span>تصدير بنك الأسئلة</span>
                    </h3>
                    <p className="text-xs text-slate-400">تنزيل نسخة احتياطية من الأسئلة المعتمدة بصيغة JSON أو CSV.</p>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleExport('json')}
                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                      >
                        تصدير JSON
                      </button>
                      <button
                        onClick={() => handleExport('csv')}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                      >
                        تصدير CSV
                      </button>
                    </div>
                  </div>

                  {/* Import */}
                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <Upload className="w-4 h-4 text-emerald-400" />
                      <span>استيراد أسئلة جديدة (JSON)</span>
                    </h3>
                    <p className="text-xs text-slate-400">رفع ملف JSON مطابق للمخطط مع التحقق التلقائي من الصحة.</p>
                    <div className="pt-2">
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportFile}
                        className="text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Question Edit / Create Modal or Drawer */}
          {isCreatingQuestion && editingQuestion && (
            <div className="w-full md:w-96 bg-slate-950 border-r border-indigo-950 p-4 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="font-bold text-sm text-white">
                  {editingQuestion.id ? 'تعديل السؤال' : 'إضافة سؤال جديد'}
                </h3>
                <button
                  onClick={() => {
                    setIsCreatingQuestion(false);
                    setEditingQuestion(null);
                  }}
                  className="p-1 hover:bg-slate-800 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveQuestion} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">الفئة:</label>
                  <select
                    value={editingQuestion.categoryId}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, categoryId: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">نص السؤال:</label>
                  <textarea
                    rows={3}
                    value={editingQuestion.prompt || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, prompt: e.target.value })}
                    placeholder="اكتب نص السؤال هنا..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">الخيارات الأربعة (حدد الإجابة الصحيحة):</label>
                  <div className="space-y-2">
                    {editingQuestion.options?.map((opt, idx) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correctOpt"
                          checked={editingQuestion.correctOptionId === opt.id}
                          onChange={() => setEditingQuestion({ ...editingQuestion, correctOptionId: opt.id })}
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) => {
                            const newOpts = [...(editingQuestion.options || [])] as [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
                            newOpts[idx] = { ...newOpts[idx], text: e.target.value };
                            setEditingQuestion({ ...editingQuestion, options: newOpts });
                          }}
                          placeholder={`الخيار ${idx + 1}`}
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                          required
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">التفسير والشرح:</label>
                  <input
                    type="text"
                    value={editingQuestion.explanation || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                    placeholder="سبب صحة الإجابة..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">المصدر والتوثيق:</label>
                  <input
                    type="text"
                    value={editingQuestion.sourceReference || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, sourceReference: e.target.value })}
                    placeholder="اسم الكتاب أو المرجع المعتمد..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع الوسائط:</label>
                  <select
                    value={editingQuestion.mediaType || 'text'}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, mediaType: e.target.value as any })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                  >
                    <option value="text">نص فقط</option>
                    <option value="image">صورة</option>
                    <option value="video">مقطع فيديو</option>
                    <option value="youtube">مقطع YouTube</option>
                  </select>
                </div>

                {editingQuestion.mediaType === 'youtube' && (
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">معرف يوتيوب (Video ID):</label>
                    <input
                      type="text"
                      value={editingQuestion.youtubeVideoId || ''}
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, youtubeVideoId: e.target.value })}
                      placeholder="e.g. dQw4w9WgXcQ"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white"
                    />
                  </div>
                )}

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                  >
                    حفظ التغييرات
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingQuestion(false);
                      setEditingQuestion(null);
                    }}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Live Mobile Phone Mockup Preview */}
          {previewQuestion && (
            <div className="w-full md:w-80 bg-slate-950 border-r border-indigo-950 p-4 flex flex-col items-center justify-center">
              <div className="flex items-center justify-between w-full mb-2">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                  <Smartphone className="w-4 h-4 text-sky-400" /> معاينة الهاتف الحية
                </span>
                <button onClick={() => setPreviewQuestion(null)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Phone Frame */}
              <div className="w-64 h-[450px] bg-slate-900 border-4 border-slate-800 rounded-[36px] shadow-2xl p-3 flex flex-col justify-between overflow-hidden relative">
                {/* Notch */}
                <div className="w-24 h-4 bg-slate-800 rounded-full mx-auto mb-2 flex-shrink-0" />

                <div className="flex-1 flex flex-col justify-between space-y-2 text-center">
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span className="bg-purple-950 text-purple-300 px-2 py-0.5 rounded-full">
                      {categories.find((c) => c.id === previewQuestion.categoryId)?.nameAr || ''}
                    </span>
                    <span className="font-mono text-amber-400">10 ث</span>
                  </div>

                  <h5 className="font-bold text-xs text-white leading-relaxed">
                    {previewQuestion.prompt}
                  </h5>

                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    {previewQuestion.options.map((o) => (
                      <div
                        key={o.id}
                        className={`p-2 rounded-xl text-[11px] font-medium border ${
                          o.id === previewQuestion.correctOptionId
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        {o.text}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Home bar */}
                <div className="w-20 h-1 bg-slate-700 rounded-full mx-auto mt-2 flex-shrink-0" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
