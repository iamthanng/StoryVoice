import { confirmDialog } from '../../utils/confirm';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  adminGetChapters, adminGetChapterById, adminCreateChapter, adminUpdateChapter,
  adminDeleteChapter, adminUploadAudio,
} from '../../services/adminService';
import { getMediaUrl } from '../../utils/urlHelper';
import { useTranslation } from 'react-i18next';
import { toast } from '../../utils/toast';

const AdminChapters = () => {
  const { storyId } = useParams();
  const { t } = useTranslation();

  const ACCESS_OPTIONS = [
    { value: 'PUBLIC', label: t('admin.chapters.access.public'), color: 'text-green-400' },
    { value: 'MEMBER', label: t('admin.chapters.access.member'), color: 'text-blue-400' },
    { value: 'VIP', label: t('admin.chapters.access.vip'), color: 'text-yellow-400' },
  ];

  const emptyForm = { title: '', content: '', chapterNumber: '', accessLevel: 'PUBLIC', storyId: '', price: 0, isHidden: false, version: null };

  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchKeyword, setSearchKeyword] = useState('');
  const [accessFilter, setAccessFilter] = useState('ALL');
  const [audioFilter, setAudioFilter] = useState('ALL');
  const [visibilityFilter, setVisibilityFilter] = useState('ALL');

  // Modal State
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...emptyForm, storyId });
  const [audioFile, setAudioFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const fetchChapters = () => {
    setLoading(true);
    adminGetChapters(storyId)
      .then((r) => setChapters(r.data.data || []))
      .catch(() => setChapters([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchChapters(); }, [storyId]);

  const openCreate = () => {
    const nextNum = chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber || 0)) + 1 : 1;
    setEditing(null);
    setForm({ ...emptyForm, storyId, chapterNumber: String(nextNum), isHidden: false, version: null });
    setAudioFile(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openEdit = async (c) => {
    setFieldErrors({});
    setAudioFile(null);
    // Lấy nội dung đầy đủ của chương từ API (danh sách không chứa content)
    try {
      const res = await adminGetChapterById(c.id);
      const full = res.data.data;
      setEditing(full);
      setForm({
        title: full.title,
        content: full.content || '',
        chapterNumber: String(full.chapterNumber),
        accessLevel: full.accessLevel,
        price: full.price || 0,
        isHidden: Boolean(full.isHidden),
        version: full.version ?? null,
        storyId,
      });
    } catch {
      // Fallback: dùng dữ liệu có sẵn nếu API lỗi
      setEditing(c);
      setForm({
        title: c.title,
        content: c.content || '',
        chapterNumber: String(c.chapterNumber),
        accessLevel: c.accessLevel,
        price: c.price || 0,
        isHidden: Boolean(c.isHidden),
        version: c.version ?? null,
        storyId,
      });
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      let id = editing?.id;
      const payload = {
        ...form,
        chapterNumber: parseInt(form.chapterNumber),
        storyId: parseInt(storyId),
        isHidden: Boolean(form.isHidden),
      };
      if (editing) {
        await adminUpdateChapter(id, payload);
      } else {
        const res = await adminCreateChapter(payload);
        id = res.data.data?.id;
      }
      if (audioFile && id) {
        await adminUploadAudio(id, audioFile);
      }
      toast.success(t('messages.SAVE_SUCCESS'));
      setShowForm(false);
      fetchChapters();
    } catch (err) {
      if (err.status === 409 || err.errorCode === 'DATA_CONCURRENCY_CONFLICT') {
        toast.warning('Nội dung đã được thay đổi. Vui lòng tải lại trang để xem nội dung mới nhất!');
        setShowForm(false);
        fetchChapters();
      } else if (err.errorCode === 'VALIDATION_FAILED' && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
        toast.error(t('messages.VALIDATION_ERROR'));
      } else {
        toast.error(err.errorCode ? t(`errors.${err.errorCode}`) : err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!await confirmDialog(t('messages.DELETE_CONFIRM', { name: title }))) return;
    try {
      await adminDeleteChapter(id);
      toast.success('Đã xóa chương thành công!');
      fetchChapters();
    } catch (err) {
      if (err.status === 409 || err.errorCode === 'DATA_CONCURRENCY_CONFLICT') {
        toast.warning('Nội dung đã được thay đổi. Vui lòng tải lại trang để xem nội dung mới nhất!');
        fetchChapters();
      } else {
        toast.error(err.errorCode ? t(`errors.${err.errorCode}`) : 'Xóa chương thất bại!');
      }
    }
  };

  // Filter chapters locally for instant search response
  const filteredChapters = chapters.filter((c) => {
    const matchesKeyword =
      !searchKeyword ||
      c.title.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      String(c.chapterNumber).includes(searchKeyword);

    const matchesAccess = accessFilter === 'ALL' || c.accessLevel === accessFilter;

    const matchesAudio =
      audioFilter === 'ALL' ||
      (audioFilter === 'HAS_AUDIO' && c.hasAudio) ||
      (audioFilter === 'NO_AUDIO' && !c.hasAudio);

    const matchesVisibility =
      visibilityFilter === 'ALL' ||
      (visibilityFilter === 'PUBLISHED' && !c.isHidden) ||
      (visibilityFilter === 'HIDDEN' && Boolean(c.isHidden));

    return matchesKeyword && matchesAccess && matchesAudio && matchesVisibility;
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link to="/admin/stories" className="text-textSecondary hover:text-primary text-sm transition-colors">
            {t('admin.common.back')}
          </Link>
          <h1 className="text-3xl font-extrabold text-white">{t('admin.chapters.title')}</h1>
        </div>
        <button onClick={openCreate} className="bg-primary hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl text-sm transition-colors shadow-lg shadow-orange-950/40">
          {t('admin.chapters.addNew')}
        </button>
      </div>

      {/* Filter & Search Controls */}
      <div className="bg-surface rounded-xl p-4 border border-gray-800 mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-textSecondary">🔍</span>
          <input
            type="text"
            placeholder={t('admin.chapters.searchPlaceholder')}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="w-full bg-background border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm"
          />
        </div>
        <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full sm:w-auto">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            className="bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm w-full sm:w-auto"
          >
            <option value="ALL">{t('admin.chapters.filterAllStatus')}</option>
            <option value="PUBLISHED">{t('admin.chapters.filterPublished')}</option>
            <option value="HIDDEN">{t('admin.chapters.filterHidden')}</option>
          </select>
          <select
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value)}
            className="bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm w-full sm:w-auto"
          >
            <option value="ALL">{t('admin.chapters.allAccess')}</option>
            {ACCESS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select
            value={audioFilter}
            onChange={(e) => setAudioFilter(e.target.value)}
            className="bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm w-full sm:w-auto"
          >
            <option value="ALL">{t('admin.chapters.allAudio')}</option>
            <option value="HAS_AUDIO">{t('admin.chapters.hasAudio')}</option>
            <option value="NO_AUDIO">{t('admin.chapters.noAudio')}</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-textSecondary text-center py-10">{t('admin.chapters.loadingList')}</div>
      ) : (
        <div className="bg-surface rounded-xl border border-gray-800 overflow-hidden shadow-xl">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 text-textSecondary text-xs uppercase bg-gray-900/50">
              <tr>
                <th className="text-left p-4 w-16">{t('admin.chapters.number')}</th>
                <th className="text-left p-4">{t('admin.chapters.chapterTitle')}</th>
                <th className="text-left p-4 hidden md:table-cell">{t('admin.chapters.statusCol')}</th>
                <th className="text-left p-4 hidden md:table-cell">{t('admin.chapters.accessLevel')}</th>
                <th className="text-left p-4 hidden md:table-cell">Giá Xu</th>
                <th className="text-left p-4 hidden md:table-cell">{t('admin.chapters.audioCol')}</th>
                <th className="text-right p-4">{t('admin.common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredChapters.map((c) => {
                const acc = ACCESS_OPTIONS.find((o) => o.value === c.accessLevel);
                return (
                  <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="p-4 text-textSecondary font-mono font-semibold">#{c.chapterNumber}</td>
                    <td className="p-4 text-white font-medium">{c.title}</td>
                    <td className="p-4 hidden md:table-cell">
                      {c.isHidden ? (
                        <span className="text-xs font-bold px-2 py-1 rounded bg-gray-500/20 text-gray-400 border border-gray-500/30">
                          {t('admin.chapters.hidden')}
                        </span>
                      ) : (
                        <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/20 text-green-400 border border-green-500/30">
                          {t('admin.chapters.published')}
                        </span>
                      )}
                    </td>
                    <td className={`p-4 hidden md:table-cell text-xs font-bold ${acc?.color || ''}`}>{acc?.label}</td>
                    <td className="p-4 hidden md:table-cell">
                      {c.price > 0 ? (
                        <span className="text-yellow-400 font-bold flex items-center gap-1">🪙 {c.price}</span>
                      ) : (
                        <span className="text-textSecondary">—</span>
                      )}
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      {c.hasAudio ? (
                        <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/20 text-green-400 border border-green-500/30">
                          {t('admin.chapters.hasAudio')}
                        </span>
                      ) : (
                        <span className="text-textSecondary text-xs">{t('admin.common.empty')}</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => openEdit(c)} className="text-xs px-3 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-400 rounded transition-colors font-medium">{t('admin.common.edit')}</button>
                        <button onClick={() => handleDelete(c.id, c.title)} className="text-xs px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded transition-colors font-medium">{t('admin.common.delete')}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredChapters.length === 0 && (
                <tr><td colSpan="7" className="p-12 text-center text-textSecondary">{t('admin.chapters.notFound')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}>
          <div className="bg-surface rounded-2xl border border-gray-700 w-full max-w-2xl shadow-2xl shadow-black/60 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">{editing ? t('admin.chapters.editTitle') : t('admin.chapters.createTitle')}</h2>
              <button onClick={closeForm} className="text-textSecondary hover:text-white text-xl">✕</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-textSecondary text-xs mb-1 uppercase">{t('admin.chapters.form.number')}</label>
                  <input type="number" value={form.chapterNumber} onChange={(e) => setForm({ ...form, chapterNumber: e.target.value })}
                    className="w-full bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm" />
                  {fieldErrors.chapterNumber && <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.chapterNumber}`)}</p>}
                </div>
                <div>
                  <label className="block text-textSecondary text-xs mb-1 uppercase">{t('admin.chapters.form.access')}</label>
                  <select value={form.accessLevel} onChange={(e) => setForm({ ...form, accessLevel: e.target.value })}
                    className="w-full bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm">
                    {ACCESS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                {form.accessLevel === 'VIP' && (
                  <div>
                    <label className="block text-textSecondary text-xs mb-1 uppercase">Giá Xu (Chỉ dành cho VIP/Premium)</label>
                    <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: parseInt(e.target.value) || 0 })} min="0"
                      className="w-full bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm" />
                  </div>
                )}
              </div>

              {/* Trạng thái Ẩn / Công khai */}
              <div className="p-3 rounded-lg bg-gray-900/50 border border-gray-800 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{t('admin.chapters.form.isHidden')}</p>
                  <p className="text-xs text-textSecondary">Nếu bật, độc giả sẽ không thấy và không thể đọc/nghe chương này.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.isHidden)}
                    onChange={(e) => setForm({ ...form, isHidden: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>

              <div>
                <label className="block text-textSecondary text-xs mb-1 uppercase">{t('admin.chapters.form.title')}</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm" />
                {fieldErrors.title && <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.title}`)}</p>}
              </div>
              <div>
                <label className="block text-textSecondary text-xs mb-1 uppercase">{t('admin.chapters.form.content')} *</label>
                <textarea rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
                  required
                  placeholder={t('admin.chapters.form.contentPlaceholder')}
                  className="w-full bg-background border border-gray-700 rounded-lg px-3 py-2 text-textPrimary focus:outline-none focus:border-primary text-sm resize-none font-mono leading-relaxed" />
                {fieldErrors.content && <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.content}`)}</p>}
              </div>
              <div>
                <label className="block text-textSecondary text-xs mb-1 uppercase">{t('admin.chapters.form.audio')}</label>

                {/* Hiện audio player nếu chương đã có audio */}
                {editing?.hasAudio && editing?.audioUrl && !audioFile && (
                  <div className="mb-3 p-3 rounded-lg bg-gray-900/60 border border-green-500/30">
                    <p className="text-xs text-green-400 font-semibold mb-2">{t('admin.chapters.form.currentAudio')}</p>
                    <audio
                      controls
                      src={getMediaUrl(editing.audioUrl)}
                      className="w-full h-9"
                      style={{ accentColor: '#f97316' }}
                    />
                  </div>
                )}

                {/* File mới được chọn → preview luôn */}
                {audioFile && (
                  <div className="mb-3 p-3 rounded-lg bg-gray-900/60 border border-blue-500/30">
                    <p className="text-xs text-blue-400 font-semibold mb-2">{t('admin.chapters.form.newAudio')}{audioFile.name}</p>
                    <audio
                      controls
                      src={URL.createObjectURL(audioFile)}
                      className="w-full h-9"
                      style={{ accentColor: '#f97316' }}
                    />
                  </div>
                )}

                <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0])}
                  className="text-sm text-textSecondary file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-primary/20 file:text-primary cursor-pointer" />
                <p className="text-xs text-textSecondary mt-1">{t('admin.chapters.form.audioHelp')}</p>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeForm} className="px-5 py-2 rounded-lg border border-gray-700 text-textSecondary hover:text-white text-sm transition-colors">{t('admin.common.cancel')}</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-primary hover:bg-orange-600 text-white font-bold text-sm transition-colors disabled:opacity-50">
                  {saving ? t('common.saving') : t('admin.common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminChapters;
