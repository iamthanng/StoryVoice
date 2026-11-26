import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllStories } from '../services/storyService';
import { getMediaUrl } from '../utils/urlHelper';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const HomePage = () => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentProgress, setRecentProgress] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  
  const [trendingPeriod, setTrendingPeriod] = useState('day');
  const [trendingStories, setTrendingStories] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(false);

  useEffect(() => {
    const fetchStories = async () => {
      try {
        const response = await getAllStories(0, 10);
        setStories(response.data.data?.content || []);
      } catch (error) {
        console.error("Lỗi khi lấy danh sách truyện", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStories();
  }, []);

  useEffect(() => {
    if (user) {
      setLoadingProgress(true);
      api.get('/progress/recent?limit=5')
        .then(res => setRecentProgress(res.data.data || []))
        .catch(err => console.error("Error fetching recent progress", err))
        .finally(() => setLoadingProgress(false));
    } else {
      setRecentProgress([]);
    }
  }, [user]);

  useEffect(() => {
    setLoadingTrending(true);
    api.get(`/stories/trending?period=${trendingPeriod}&limit=10`)
      .then(res => setTrendingStories(res.data.data || []))
      .catch(err => console.error("Error fetching trending stories", err))
      .finally(() => setLoadingTrending(false));
  }, [trendingPeriod]);

  return (
    <div>
      <div className="bg-gradient-to-r from-surface to-background rounded-2xl p-8 mb-10 border border-gray-800">
        <h1 className="text-4xl font-extrabold text-white mb-4">
          {t('home.hero.title1')}<span className="text-primary">{t('home.hero.title2')}</span>
        </h1>
        <p className="text-textSecondary text-lg max-w-2xl mb-6">
          {t('home.hero.subtitle')}
        </p>
        <button 
          onClick={() => navigate('/browse')}
          className="bg-primary hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition-colors"
        >
          {t('home.hero.exploreBtn')}
        </button>
      </div>

      {/* RECENT PROGRESS SECTION */}
      {user && recentProgress.length > 0 && (
        <div className="mb-10">
          <div className="flex justify-between items-end mb-6">
            <h2 className="text-2xl font-bold text-white border-b-2 border-primary pb-2 inline-block">
              Tiếp tục đọc
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentProgress.map((prog) => (
              <Link 
                key={prog.id} 
                to={`/story/${prog.storyId}/chapter/${prog.chapterId}`}
                className="flex gap-4 p-4 bg-surface rounded-xl border border-gray-800 hover:border-primary/50 transition-colors group"
              >
                <div className="w-16 h-24 flex-shrink-0 bg-gray-800 rounded overflow-hidden">
                  {prog.coverImage ? (
                    <img src={getMediaUrl(prog.coverImage)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-textSecondary">No Image</div>
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h3 className="text-white font-bold text-sm truncate group-hover:text-primary transition-colors mb-1">{prog.storyTitle}</h3>
                  <p className="text-textSecondary text-xs mb-2 truncate">Đang đọc: Chương {prog.chapterNumber} - {prog.chapterTitle}</p>
                  <p className="text-primary text-xs font-semibold">Đọc tiếp →</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* TRENDING SECTION */}
      <div className="mb-10 bg-surface rounded-2xl p-6 border border-gray-800">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            🔥 Bảng Xếp Hạng
          </h2>
          <div className="flex bg-background rounded-lg p-1 border border-gray-700">
            {['day', 'week', 'month'].map(period => (
              <button
                key={period}
                onClick={() => setTrendingPeriod(period)}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                  trendingPeriod === period 
                    ? 'bg-primary text-white' 
                    : 'text-textSecondary hover:text-white'
                }`}
              >
                {period === 'day' ? 'Hôm nay' : period === 'week' ? 'Tuần này' : 'Tháng này'}
              </button>
            ))}
          </div>
        </div>

        {loadingTrending ? (
          <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex-shrink-0 w-32">
                <div className="bg-gray-800 h-48 rounded-lg mb-2"></div>
                <div className="bg-gray-800 h-3 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : trendingStories.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar snap-x snap-mandatory">
            {trendingStories.map((story, index) => (
              <Link 
                to={`/story/${story.id}`} 
                key={story.id} 
                className="group flex-shrink-0 w-32 snap-start relative"
              >
                <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-primary text-white font-black flex items-center justify-center text-lg z-10 shadow-lg border-2 border-surface">
                  {index + 1}
                </div>
                <div className="relative overflow-hidden rounded-lg aspect-[2/3] mb-2 bg-gray-800">
                  {story.coverImage ? (
                    <img
                      src={getMediaUrl(story.coverImage)}
                      alt={story.title}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex justify-center items-center text-textSecondary text-xs text-center p-2">
                      {t('home.noImage')}
                    </div>
                  )}
                </div>
                <h3 className="text-white font-semibold text-xs line-clamp-2 group-hover:text-primary transition-colors text-center">
                  {story.title}
                </h3>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-textSecondary text-sm">
            Chưa có dữ liệu thống kê.
          </div>
        )}
      </div>

      <div className="flex justify-between items-end mb-6">
        <h2 className="text-2xl font-bold text-white border-b-2 border-primary pb-2 inline-block">{t('home.recentlyUpdated')}</h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-surface h-64 rounded-lg w-full mb-3"></div>
              <div className="bg-surface h-4 rounded w-3/4 mb-2"></div>
              <div className="bg-surface h-3 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : stories.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {stories.map((story) => (
            <Link to={`/story/${story.id}`} key={story.id} className="group cursor-pointer">
              <div className="relative overflow-hidden rounded-lg aspect-[2/3] mb-3 bg-surface">
                {story.coverImage ? (
                  <img
                    src={getMediaUrl(story.coverImage)}
                    alt={story.title}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex justify-center items-center text-textSecondary bg-gray-800">
                    {t('home.noImage')}
                  </div>
                )}
                {story.status === 'COMPLETED' && (
                  <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">
                    {t('home.status.full')}
                  </div>
                )}
              </div>
              <h3 className="text-white font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
                {story.title}
              </h3>
              <p className="text-textSecondary text-xs mt-1 truncate">
                {story.authorName || t('home.authorUpdating')}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-10 bg-surface rounded-lg border border-gray-800 text-textSecondary">
          {t('home.noStories')}
        </div>
      )}
    </div>
  );
};

export default HomePage;
