import { toast } from '../utils/toast';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getStoryById } from '../services/storyService';
import { getChaptersByStory } from '../services/chapterService';
import { getMediaUrl } from '../utils/urlHelper';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const AccessBadge = ({ chapter }) => {
  const { t } = useTranslation();
  
  // Nếu người dùng đã mở khóa hoặc có quyền đọc (!chapter.isLocked)
  if (chapter.isLocked === false) {
    if (chapter.accessLevel === 'VIP') {
      return (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-emerald-500/15 text-emerald-400 border-emerald-500/30 flex items-center gap-1 shadow-sm">
          <span>🔓</span> {t('story.access.unlocked') || 'Đã mở khóa'}
        </span>
      );
    }
    if (chapter.accessLevel === 'MEMBER') {
      return (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-blue-500/15 text-blue-400 border-blue-500/30 flex items-center gap-1">
          <span>👤</span> {t('story.access.public')}
        </span>
      );
    }
    return (
      <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-green-500/15 text-green-400 border-green-500/30">
        {t('story.access.public')}
      </span>
    );
  }

  // Nếu chương đang bị khóa (isLocked === true)
  if (chapter.accessLevel === 'VIP') {
    return (
      <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-yellow-500/20 text-yellow-400 border-yellow-500/40 flex items-center gap-1 shadow-sm">
        <span>🔒</span> VIP {chapter.price > 0 && `/ 🪙 ${chapter.price} Xu`}
      </span>
    );
  }

  if (chapter.accessLevel === 'MEMBER') {
    return (
      <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-blue-500/20 text-blue-400 border-blue-500/40 flex items-center gap-1">
        <span>🔒</span> {t('story.access.member')}
      </span>
    );
  }

  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-green-500/20 text-green-400 border-green-500/40">
      {t('story.access.public')}
    </span>
  );
};

const StoryDetailPage = () => {
  const { id } = useParams();
  const [story, setStory] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [avgRating, setAvgRating] = useState(0);
  const [submittingComment, setSubmittingComment] = useState(false);
  const { t } = useTranslation();
  const { user } = React.useContext(AuthContext);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [storyRes, chaptersRes, commentsRes, ratingRes] = await Promise.all([
          getStoryById(id),
          getChaptersByStory(id),
          api.get(`/stories/${id}/comments`),
          api.get(`/stories/${id}/rating`)
        ]);
        setStory(storyRes.data.data);
        setChapters(chaptersRes.data.data || []);
        setComments(commentsRes.data.data?.content || []);
        setAvgRating(ratingRes.data.data || 0);
      } catch (err) {
        setError(t('story.fetchError'));
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Increment view count
    api.post(`/stories/${id}/view`).catch(err => console.error("Error incrementing view", err));

    if (user) {
      api.get(`/favorites/${id}/status`)
        .then(res => setIsFavorite(res.data.data))
        .catch(err => console.error("Error fetching favorite status", err));
    }
  }, [id, user]);

  const handleToggleFavorite = async () => {
    if (!user) {
      toast.error("Vui lòng đăng nhập để lưu truyện yêu thích.");
      return;
    }
    setFavoriteLoading(true);
    try {
      const res = await api.post(`/favorites/${id}`);
      setIsFavorite(res.data.data); // data is boolean
    } catch (err) {
      console.error(err);
      toast.error("Đã xảy ra lỗi khi cập nhật danh sách yêu thích.");
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Vui lòng đăng nhập để bình luận.");
      return;
    }
    if (!newComment.trim()) return;
    
    setSubmittingComment(true);
    try {
      const res = await api.post('/comments', {
        storyId: id,
        rating: newRating,
        comment: newComment
      });
      // Prepend the new comment to the list
      setComments([res.data.data, ...comments]);
      setNewComment('');
      
      // Update average rating
      const ratingRes = await api.get(`/stories/${id}/rating`);
      setAvgRating(ratingRes.data.data || 0);
    } catch (err) {
      console.error(err);
      toast.error("Đã xảy ra lỗi khi đăng bình luận.");
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) return (
    <div className="animate-pulse space-y-6">
      <div className="flex gap-8">
        <div className="bg-surface rounded-xl w-48 h-72 flex-shrink-0" />
        <div className="flex-1 space-y-4 pt-4">
          <div className="bg-surface h-8 rounded w-3/4" />
          <div className="bg-surface h-4 rounded w-1/3" />
          <div className="bg-surface h-4 rounded w-full" />
          <div className="bg-surface h-4 rounded w-5/6" />
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div className="text-center py-20 text-red-400">{error}</div>
  );

  if (!story) return null;

  const formatDuration = (sec) => {
    if (!sec || isNaN(sec)) return '';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div>
      {/* Story Info Section */}
      <div className="flex flex-col md:flex-row gap-8 mb-10 p-6 bg-surface rounded-2xl border border-gray-800">
        <div className="w-full md:w-48 flex-shrink-0">
          {story.coverImage ? (
            <img
              src={getMediaUrl(story.coverImage)}
              alt={story.title}
              className="rounded-xl w-full object-cover aspect-[2/3] shadow-lg shadow-black/50"
            />
          ) : (
            <div className="rounded-xl w-full aspect-[2/3] bg-gray-800 flex items-center justify-center text-textSecondary">
              {t('story.noCover')}
            </div>
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-extrabold text-white mb-2">{story.title}</h1>
          <div className="flex items-center gap-2 mb-3">
            <div className="flex text-yellow-400 text-sm">
              {'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}
            </div>
            <span className="text-textSecondary text-sm">({avgRating.toFixed(1)}/5)</span>
          </div>
          <p className="text-textSecondary mb-1">
            <span className="text-textPrimary">{t('story.author')}</span> {story.authorName || t('story.updating')}
          </p>
          <p className="text-textSecondary mb-1">
            <span className="text-textPrimary">{t('story.genre')}</span> {story.genreName || t('story.updating')}
          </p>
          <p className="text-textSecondary mb-4">
            <span className="text-textPrimary">{t('story.statusLabel')}</span>{' '}
            <span className={story.status === 'COMPLETED' ? 'text-green-400' : 'text-blue-400'}>
              {story.status === 'COMPLETED' ? t('story.statusCompleted') : t('story.statusOngoing')}
            </span>
          </p>
          <p className="text-textSecondary text-sm leading-relaxed line-clamp-5">
            {story.description || t('story.noDescription')}
          </p>
          {chapters.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-5">
              <Link
                to={`/story/${id}/chapter/${chapters[0]?.id}`}
                className="inline-block bg-primary hover:bg-orange-600 text-white font-bold py-2 px-6 rounded-lg transition-colors shadow-lg shadow-orange-950/40"
              >
                {t('story.readFirstChapter')}
              </Link>
              <button
                onClick={handleToggleFavorite}
                disabled={favoriteLoading}
                className={`flex items-center gap-2 font-bold py-2 px-4 rounded-lg transition-colors border ${
                  isFavorite 
                    ? 'bg-red-500/10 text-red-500 border-red-500/50 hover:bg-red-500/20' 
                    : 'bg-surface text-textSecondary border-gray-700 hover:text-white hover:bg-gray-800'
                }`}
              >
                <span className="text-xl leading-none">{isFavorite ? '❤️' : '🤍'}</span>
                {isFavorite ? 'Đã Lưu' : 'Yêu Thích'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chapter List */}
      <h2 className="text-xl font-bold text-white mb-4 border-b border-gray-800 pb-3">
        {t('story.chapterList')} ({chapters.length} {t('story.chaptersCount')})
      </h2>
      {chapters.length === 0 ? (
        <div className="text-center py-10 bg-surface rounded-lg border border-gray-800 text-textSecondary">
          {t('story.noChapters')}
        </div>
      ) : (
        <div className="space-y-2">
          {chapters.map((chapter) => (
            <Link
              key={chapter.id}
              to={`/story/${id}/chapter/${chapter.id}`}
              className="flex items-center justify-between p-4 bg-surface hover:bg-gray-800 rounded-lg border border-gray-800 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <span className="text-textSecondary text-sm w-8">#{chapter.chapterNumber}</span>
                <span className="text-textPrimary group-hover:text-primary transition-colors">
                  {chapter.title}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {chapter.hasAudio && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 flex items-center gap-1.5">
                    <span>🎧</span>
                    <span>{chapter.duration ? formatDuration(chapter.duration) : t('story.hasAudio')}</span>
                  </span>
                )}
                <AccessBadge chapter={chapter} />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Comments Section */}
      <div className="mt-16 mb-10">
        <h2 className="text-xl font-bold text-white mb-6 border-b border-gray-800 pb-3">
          Đánh giá & Bình luận
        </h2>
        
        {/* Comment Form */}
        <form onSubmit={handleSubmitComment} className="bg-surface p-6 rounded-xl border border-gray-800 mb-8">
          <div className="mb-4">
            <label className="block text-textSecondary text-sm mb-2">Đánh giá của bạn:</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setNewRating(star)}
                  className={`text-2xl transition-colors ${newRating >= star ? 'text-yellow-400' : 'text-gray-600'}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div className="mb-4">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Chia sẻ cảm nhận của bạn về truyện này..."
              className="w-full bg-background border border-gray-700 rounded-lg p-3 text-textPrimary focus:outline-none focus:border-primary transition-colors min-h-[100px]"
              required
            ></textarea>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingComment || !newComment.trim()}
              className="bg-primary hover:bg-orange-600 text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:opacity-50"
            >
              {submittingComment ? 'Đang gửi...' : 'Gửi bình luận'}
            </button>
          </div>
        </form>

        {/* Comment List */}
        <div className="space-y-4">
          {comments.length === 0 ? (
            <div className="text-center py-8 text-textSecondary bg-surface rounded-lg border border-gray-800">
              Chưa có bình luận nào. Hãy là người đầu tiên đánh giá truyện này!
            </div>
          ) : (
            comments.map(comment => (
              <div key={comment.id} className="bg-surface p-5 rounded-lg border border-gray-800">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold uppercase">
                      {comment.username.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-white font-semibold text-sm">{comment.username}</h4>
                      <div className="flex text-yellow-400 text-xs mt-0.5">
                        {'★'.repeat(comment.rating)}{'☆'.repeat(5 - comment.rating)}
                      </div>
                    </div>
                  </div>
                  <span className="text-textSecondary text-xs">
                    {new Date(comment.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <p className="text-textPrimary text-sm mt-3 whitespace-pre-wrap leading-relaxed">
                  {comment.comment}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default StoryDetailPage;
