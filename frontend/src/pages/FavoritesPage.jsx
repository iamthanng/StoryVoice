import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getMediaUrl } from '../utils/urlHelper';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const FavoritesPage = () => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    setLoading(true);
    api.get(`/favorites?page=${page}&size=12`)
      .then(res => {
        const pageData = res.data.data;
        setStories(pageData?.content || []);
        setTotalPages(pageData?.totalPages || 0);
      })
      .catch(err => console.error("Error fetching favorites", err))
      .finally(() => setLoading(false));
  }, [user, page, navigate]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-8 border-b border-gray-800 pb-4">
        <span className="text-3xl">❤️</span>
        <h1 className="text-3xl font-extrabold text-white">{t('favorites.title')}</h1>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-surface h-52 rounded-lg mb-3" />
              <div className="bg-surface h-3 rounded w-3/4 mb-2" />
              <div className="bg-surface h-3 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : stories.length === 0 ? (
        <div className="text-center py-20 bg-surface rounded-xl border border-gray-800 text-textSecondary">
          {t('favorites.empty')}
          <div className="mt-4">
            <Link to="/browse" className="text-primary font-bold hover:underline">{t('favorites.exploreNow')}</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
          {stories.map((story) => (
            <Link to={`/story/${story.id}`} key={story.id} className="group">
              <div className="relative overflow-hidden rounded-xl aspect-[2/3] mb-3 bg-surface shadow-md shadow-black/40">
                {story.coverImage ? (
                  <img src={getMediaUrl(story.coverImage)} alt={story.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-textSecondary text-xs bg-gray-800">{t('favorites.noImage')}</div>
                )}
                {story.status === 'COMPLETED' && (
                  <span className="absolute top-1.5 right-1.5 bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">{t('favorites.statusFull')}</span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-white line-clamp-2 group-hover:text-primary transition-colors leading-snug">{story.title}</h3>
              <p className="text-xs text-textSecondary mt-1 truncate">{story.authorName || t('favorites.authorUpdating')}</p>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <button onClick={() => setPage(page - 1)} disabled={page === 0} className="px-4 py-2 rounded-lg bg-surface border border-gray-700 text-textSecondary hover:text-white disabled:opacity-30 transition-colors text-sm">{t('favorites.prev')}</button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            const p = totalPages <= 7 ? i : Math.max(0, page - 3) + i;
            if (p >= totalPages) return null;
            return (
              <button key={p} onClick={() => setPage(p)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors border ${p === page ? 'bg-primary border-primary text-white' : 'bg-surface border-gray-700 text-textSecondary hover:text-white'}`}>{p + 1}</button>
            );
          })}
          <button onClick={() => setPage(page + 1)} disabled={page >= totalPages - 1} className="px-4 py-2 rounded-lg bg-surface border border-gray-700 text-textSecondary hover:text-white disabled:opacity-30 transition-colors text-sm">{t('favorites.next')}</button>
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
