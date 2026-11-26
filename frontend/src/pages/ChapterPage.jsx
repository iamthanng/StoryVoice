import React, { useEffect, useState, useContext, useRef, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getChapterContent, getChaptersByStory, getFullAudioUrl } from '../services/chapterService';
import { AuthContext } from '../context/AuthContext';
import { AudioContext } from '../context/AudioContext';
import VoiceCustomizerModal from '../components/VoiceCustomizerModal';
import api from '../services/api';
import { useTranslation } from 'react-i18next';
import { confirmDialog } from '../utils/confirm';
import { toast } from '../utils/toast';

const AccessDeniedScreen = ({ accessLevel, chapter, onUnlock, isUnlocking }) => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);

  const config = {
    MEMBER: {
      title: t('chapter.access.memberTitle'),
      desc: t('chapter.access.memberDesc'),
      link: '/login',
      linkLabel: t('chapter.access.loginNow'),
    },
    VIP: {
      title: 'Chương Dành Cho VIP / Trả Phí',
      desc: 'Chương này yêu cầu tài khoản VIP hoặc mở khóa bằng Xu.',
      link: '/deposit',
      linkLabel: 'Nâng cấp VIP',
    },
  };
  const { title, desc, link, linkLabel } = config[accessLevel] || config.MEMBER;
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-6xl mb-4">🔐</div>
      <h2 className="text-2xl font-bold text-white mb-3">{title}</h2>
      <p className="text-textSecondary mb-6 max-w-sm">{desc}</p>

      {accessLevel === 'VIP' && user && (
        <div className="bg-surface border border-gray-800 p-6 rounded-2xl max-w-md w-full mb-6">
          <div className="flex justify-between items-center mb-6">
            <span className="text-textSecondary">Số dư hiện tại:</span>
            <div className="flex items-center gap-1 bg-gray-800 px-3 py-1 rounded-full">
              <span className="text-yellow-400">🪙</span>
              <span className="text-white font-bold">{user?.coinBalance || 0}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onUnlock}
            disabled={isUnlocking}
            className={`w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-lg shadow-orange-950/50 mb-3 flex items-center justify-center gap-2 ${
              isUnlocking ? 'opacity-60 cursor-not-allowed' : ''
            }`}
          >
            <span>{isUnlocking ? 'Đang mở khóa...' : 'Mở khóa chương này'}</span>
            <span className="bg-black/20 px-2 py-0.5 rounded text-sm">{chapter?.price || 0} Xu</span>
          </button>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-700"></div>
            <span className="flex-shrink-0 mx-4 text-textSecondary text-sm">Hoặc</span>
            <div className="flex-grow border-t border-gray-700"></div>
          </div>
        </div>
      )}

      <Link
        to={link}
        className={
          accessLevel === 'VIP'
            ? 'text-primary font-semibold hover:underline'
            : 'bg-primary hover:bg-orange-600 text-white font-bold py-2 px-6 rounded-lg transition-colors'
        }
      >
        {linkLabel}
      </Link>
    </div>
  );
};

const ChapterPage = () => {
  const { storyId, chapterId } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useContext(AuthContext);
  const { currentAudio, playAudio, currentTime, isPlaying } = useContext(AudioContext);
  const { t } = useTranslation();

  const [chapter, setChapter] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(null);

  // Modal Voice & Karaoke state
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isKaraokeEnabled, setIsKaraokeEnabled] = useState(true);
  const [isAutoScrollPaused, setIsAutoScrollPaused] = useState(false);
  const [scrollDirection, setScrollDirection] = useState(null); // 'UP' | 'DOWN' | null (vị trí từ đang đọc so với màn hình)
  const activeWordRef = useRef(null);

  // Font Size Settings (15px, 18px, 21px, 24px)
  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem('storyvoice_reader_font_size') || '18px';
  });

  const isVip = Boolean(user?.isVip || user?.role === 'ROLE_ADMIN');

  const fetchChapter = async () => {
    setLoading(true);
    setAccessDenied(null);

    try {
      const chaptersListRes = await getChaptersByStory(storyId);
      const list = chaptersListRes.data.data || [];
      setChapters(list);

      try {
        const chapterRes = await getChapterContent(chapterId);
        setChapter(chapterRes.data.data);
      } catch (err) {
        if (err.status === 403 || err.status === 401 || err.status === 402) {
          const errorCode = err.errorCode;
          const level =
            errorCode === 'PAYMENT_REQUIRED' || errorCode === 'VIP_REQUIRED' || errorCode === 'INSUFFICIENT_COINS'
              ? 'VIP'
              : 'MEMBER';
          setAccessDenied(level);
          const basicInfo = list.find((c) => String(c.id) === String(chapterId));
          if (basicInfo) setChapter(basicInfo);
        }
      }
    } catch (err) {
      console.error('Error fetching story chapters', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChapter();
  }, [chapterId, storyId]);

  const formatTime = (time) => {
    if (!time || isNaN(time)) return '0:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleFontSizeChange = (newSize) => {
    setFontSize(newSize);
    localStorage.setItem('storyvoice_reader_font_size', newSize);
  };

  // Play Official Audio (Admin uploaded)
  const handlePlayOfficialAudio = () => {
    if (!user) return navigate('/login');
    if (chapter?.officialAudioUrl) {
      const fullUrl = getFullAudioUrl(chapter.officialAudioUrl);
      const resumePos = chapter?.lastPosition && chapter.lastPosition > 5 ? chapter.lastPosition : 0;
      
      playAudio({
        src: fullUrl,
        title: chapter.title,
        storyTitle: chapter.storyTitle,
        chapterId: chapterId,
        storyId: storyId,
        isVipAudio: false,
        initialPosition: resumePos,
      });

      if (resumePos > 0) {
        toast.info(`Tiếp tục nghe từ ${formatTime(resumePos)}`);
      }
    }
  };

  // Play User's Personalized VIP AI Audio
  const handlePlayUserVipAudio = () => {
    if (!user) return navigate('/login');
    if (!isVip) return navigate('/deposit');

    const userAudio = chapter?.userAudio;
    if (userAudio?.filePath) {
      const fullUrl = getFullAudioUrl(userAudio.filePath);
      const resumePos = chapter?.lastPosition && chapter.lastPosition > 5 ? chapter.lastPosition : 0;

      playAudio({
        src: fullUrl,
        title: chapter.title,
        storyTitle: chapter.storyTitle,
        chapterId: chapterId,
        storyId: storyId,
        isVipAudio: true,
        voiceName: userAudio.voiceName,
        timestampsJson: userAudio.timestampsJson,
        initialPosition: resumePos,
      });

      if (resumePos > 0) {
        toast.info(`Tiếp tục nghe từ ${formatTime(resumePos)}`);
      }
    } else {
      setIsVoiceModalOpen(true);
    }
  };

  // Callback when new personalized audio is generated from modal
  const handleAudioGenerated = (updatedChapter) => {
    if (updatedChapter) {
      setChapter((prev) => ({
        ...prev,
        ...updatedChapter,
      }));

      const userAudio = updatedChapter.userAudio;
      if (userAudio?.filePath) {
        const fullUrl = getFullAudioUrl(userAudio.filePath);
        playAudio({
          src: fullUrl,
          title: updatedChapter.title || chapter?.title,
          storyTitle: updatedChapter.storyTitle || chapter?.storyTitle,
          chapterId: chapterId,
          storyId: storyId,
          isVipAudio: true,
          voiceName: userAudio.voiceName,
          timestampsJson: userAudio.timestampsJson,
          initialPosition: 0,
        });
      }
    }
  };

  const handleUnlock = async () => {
    if (isUnlocking) return;
    if (!user) return navigate('/login');
    if (user.coinBalance < (chapter?.price || 0)) {
      if (await confirmDialog('Bạn không đủ Xu để mở khóa chương này. Vui lòng nạp thêm Xu.')) {
        navigate('/deposit');
      }
      return;
    }

    setIsUnlocking(true);
    try {
      if (await confirmDialog(`Bạn có chắc muốn mở khóa chương này với giá ${chapter?.price || 0} Xu?`)) {
        await api.post(`/chapters/${chapterId}/unlock`);
        toast.success('Mở khóa thành công!');
        fetchChapter();
        if (refreshUser) refreshUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi mở khóa chương');
    } finally {
      setIsUnlocking(false);
    }
  };

  // Check which audio is currently playing in global player
  const isPlayingOfficial =
    currentAudio?.src && chapter?.officialAudioUrl && currentAudio.src === getFullAudioUrl(chapter.officialAudioUrl);
  const isPlayingVip =
    currentAudio?.src && chapter?.userAudio?.filePath && currentAudio.src === getFullAudioUrl(chapter.userAudio.filePath);

  // ----------------------------------------------------
  // Karaoke Word-Level Highlighting Logic
  // ----------------------------------------------------
  const alignmentData = useMemo(() => {
    if (!chapter?.userAudio?.timestampsJson) return null;
    try {
      const parsed = JSON.parse(chapter.userAudio.timestampsJson);
      if (parsed.characters && parsed.character_start_times_seconds && parsed.character_end_times_seconds) {
        return parsed;
      }
    } catch (e) {
      console.warn('Cannot parse timestampsJson', e);
    }
    return null;
  }, [chapter?.userAudio?.timestampsJson]);

  // Gom các ký tự liên tiếp thành từng Từ (Word) chuẩn ngôn ngữ, tự động lọc bỏ các thẻ kỹ thuật (<break.../>, [...])
  const wordsList = useMemo(() => {
    if (!alignmentData?.characters) return [];
    const { characters, character_start_times_seconds, character_end_times_seconds } = alignmentData;
    const rawWords = [];
    let currentWord = '';
    let start = null;
    let end = null;
    let inTag = false;
    let inBracket = false;

    for (let i = 0; i < characters.length; i++) {
      const char = characters[i];
      const s = character_start_times_seconds[i];
      const e = character_end_times_seconds[i];

      // Bỏ qua các thẻ kỹ thuật SSML <break ... /> và Audio Tags [...]
      if (char === '<') {
        if (currentWord.length > 0) {
          rawWords.push({
            text: currentWord,
            startTime: start,
            endTime: end,
            isSpace: false,
          });
          currentWord = '';
          start = null;
          end = null;
        }
        inTag = true;
        continue;
      }
      if (inTag) {
        if (char === '>') inTag = false;
        continue;
      }

      if (char === '[') {
        if (currentWord.length > 0) {
          rawWords.push({
            text: currentWord,
            startTime: start,
            endTime: end,
            isSpace: false,
          });
          currentWord = '';
          start = null;
          end = null;
        }
        inBracket = true;
        continue;
      }
      if (inBracket) {
        if (char === ']') inBracket = false;
        continue;
      }

      if (/\s/.test(char)) {
        if (currentWord.length > 0) {
          rawWords.push({
            text: currentWord,
            startTime: start,
            endTime: end,
            isSpace: false,
          });
          currentWord = '';
          start = null;
          end = null;
        }
        rawWords.push({
          text: char,
          isSpace: true,
        });
      } else {
        if (currentWord.length === 0) {
          start = s;
        }
        currentWord += char;
        end = e;
      }
    }

    if (currentWord.length > 0) {
      rawWords.push({
        text: currentWord,
        startTime: start,
        endTime: end,
        isSpace: false,
      });
    }

    // Tinh chỉnh: Kéo dài endTime của mỗi từ đến khi từ tiếp theo bắt đầu để không bị hở nhịp
    const finalWords = [];
    for (let i = 0; i < rawWords.length; i++) {
      const item = { ...rawWords[i] };
      if (!item.isSpace && item.startTime != null) {
        let nextWordStart = null;
        for (let j = i + 1; j < rawWords.length; j++) {
          if (!rawWords[j].isSpace && rawWords[j].startTime != null) {
            nextWordStart = rawWords[j].startTime;
            break;
          }
        }
        if (nextWordStart != null && nextWordStart > item.startTime) {
          item.effectiveEndTime = nextWordStart;
        } else {
          item.effectiveEndTime = (item.endTime || item.startTime) + 0.3;
        }
      }
      finalWords.push(item);
    }

    return finalWords;
  }, [alignmentData]);

  // Tìm index của Từ (Word) hiện tại đang được đọc theo currentTime
  const activeWordIndex = useMemo(() => {
    if (!wordsList.length || !isPlayingVip || !isPlaying) return -1;
    for (let i = 0; i < wordsList.length; i++) {
      const w = wordsList[i];
      if (!w.isSpace && w.startTime != null) {
        const endTime = w.effectiveEndTime || (w.endTime + 0.1);
        if (currentTime >= w.startTime && currentTime < endTime) {
          return i;
        }
      }
    }
    return -1;
  }, [wordsList, isPlayingVip, isPlaying, currentTime]);

  // Nhận diện khi người dùng tự tay cuộn chuột/vuốt màn hình để tạm ngưng auto-scroll
  useEffect(() => {
    const handleUserScroll = (e) => {
      // Khi user chủ động cuộn chuột hoặc chạm vuốt
      if (e.isTrusted) {
        setIsAutoScrollPaused(true);
      }
    };

    window.addEventListener('wheel', handleUserScroll, { passive: true });
    window.addEventListener('touchmove', handleUserScroll, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleUserScroll);
      window.removeEventListener('touchmove', handleUserScroll);
    };
  }, []);

  // Kiểm tra vị trí của từ đang đọc so với khung nhìn (Viewport)
  const checkWordPosition = useCallback(() => {
    if (!activeWordRef.current) {
      setScrollDirection(null);
      return;
    }
    const rect = activeWordRef.current.getBoundingClientRect();
    const windowHeight = window.innerHeight;

    // Nếu từ nằm phía trên màn hình quá 100px
    if (rect.bottom < 100) {
      setScrollDirection('UP');
    }
    // Nếu từ nằm phía dưới màn hình quá 100px
    else if (rect.top > windowHeight - 120) {
      setScrollDirection('DOWN');
    } else {
      setScrollDirection(null);
    }
  }, []);

  useEffect(() => {
    checkWordPosition();
    const interval = setInterval(checkWordPosition, 300);
    return () => clearInterval(interval);
  }, [checkWordPosition]);

  // Hàm cuộn mượt mà về vị trí từ đang đọc
  const scrollToActiveWord = () => {
    if (activeWordRef.current) {
      activeWordRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      setIsAutoScrollPaused(false);
      setScrollDirection(null);
    }
  };

  // Tự động cuộn êm ái khi không bị user tạm dừng
  useEffect(() => {
    if (isKaraokeEnabled && activeWordIndex !== -1 && activeWordRef.current && !isAutoScrollPaused) {
      const rect = activeWordRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      // Chỉ cuộn khi từ đang đọc bắt đầu vượt ra khỏi vùng 25% - 75% giữa màn hình (tránh giật màn hình liên tục)
      if (rect.top < windowHeight * 0.25 || rect.bottom > windowHeight * 0.75) {
        activeWordRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
  }, [activeWordIndex, isKaraokeEnabled, isAutoScrollPaused]);

  // Navigation helpers
  const currentIndex = chapters.findIndex((c) => String(c.id) === String(chapterId));
  const prevChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  const nextChapter = currentIndex < chapters.length - 1 ? chapters[currentIndex + 1] : null;

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-4">
        <div className="bg-surface h-8 rounded w-3/4 mb-6" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="bg-surface h-4 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return <AccessDeniedScreen accessLevel={accessDenied} chapter={chapter} onUnlock={handleUnlock} isUnlocking={isUnlocking} />;
  }

  return (
    <div className="max-w-3xl mx-auto pb-28 relative">
      {/* Header & Quick Settings */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to={`/story/${storyId}`} className="text-textSecondary hover:text-primary text-sm transition-colors">
            {t('chapter.backToList')}
          </Link>
          <h1 className="text-3xl font-extrabold text-white mt-2 mb-1">{chapter?.title}</h1>
          <p className="text-textSecondary text-sm">
            {t('chapter.chapterLabel')} {chapter?.chapterNumber}
          </p>
        </div>

        {/* Reader Font Size Settings */}
        <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0 self-start sm:self-auto">
          <span className="text-[11px] text-gray-400 font-semibold px-2">Cỡ chữ:</span>
          {[
            { label: 'A-', size: '15px' },
            { label: 'A', size: '18px' },
            { label: 'A+', size: '21px' },
            { label: 'A++', size: '24px' },
          ].map((f) => (
            <button
              key={f.size}
              type="button"
              onClick={() => handleFontSizeChange(f.size)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                fontSize === f.size
                  ? 'bg-primary text-white shadow-md shadow-primary/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Audio & Voice Customization Control Panel */}
      <div className="mb-8 p-5 bg-gradient-to-br from-[#13141d] to-[#0c0d12] rounded-2xl border border-white/10 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Guest User State */}
          {!user ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-xl">
                🎧
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Nghe truyện bằng Audio hoặc Giọng đọc AI</p>
                <p className="text-xs text-textSecondary">
                  Vui lòng{' '}
                  <Link to="/login" className="text-primary font-bold hover:underline">
                    Đăng nhập
                  </Link>{' '}
                  để nghe audio của chương này.
                </p>
              </div>
            </div>
          ) : (
            /* Logged-in User Audio Controls */
            <div className="flex flex-wrap items-center gap-3">
              {/* 1. Official Audio Button (if available) */}
              {chapter?.hasOfficialAudio && (
                <button
                  onClick={handlePlayOfficialAudio}
                  className={`flex items-center gap-2 font-bold py-2.5 px-4 rounded-xl transition-all text-xs shadow-md ${
                    isPlayingOfficial
                      ? 'bg-primary text-white shadow-primary/30 animate-pulse'
                      : 'bg-white/10 hover:bg-white/20 text-gray-200'
                  }`}
                >
                  <span>{isPlayingOfficial ? '🎵' : '▶'}</span>
                  <span>Audio Mặc Định (Admin)</span>
                </button>
              )}

              {/* 2. Personalized AI Voice Button */}
              {isVip ? (
                chapter?.userAudio ? (
                  <button
                    onClick={handlePlayUserVipAudio}
                    className={`flex items-center gap-2 font-bold py-2.5 px-4 rounded-xl transition-all text-xs shadow-lg ${
                      isPlayingVip
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 shadow-amber-500/30 animate-pulse'
                        : 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white hover:opacity-90 shadow-amber-900/20'
                    }`}
                  >
                    <span>👑</span>
                    <span>
                      {isPlayingVip ? 'Đang Phát Giọng Cá Nhân' : 'Phát Giọng AI Cá Nhân'} (
                      {chapter.userAudio.voiceName || 'Giọng AI'})
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsVoiceModalOpen(true)}
                    className="flex items-center gap-2 font-bold py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition-all text-xs shadow-lg shadow-purple-900/30"
                  >
                    <span>✨</span>
                    <span>Tạo Giọng Đọc AI Cá Nhân</span>
                  </button>
                )
              ) : (
                /* Regular Member: Suggest VIP Customization */
                <button
                  onClick={() => setIsVoiceModalOpen(true)}
                  className="flex items-center gap-2 font-semibold py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/30 transition-all text-xs"
                >
                  <span>👑</span>
                  <span>Tùy Chỉnh Giọng AI (VIP)</span>
                </button>
              )}
            </div>
          )}

          {/* Karaoke Toggle Switch */}
          {user && isPlayingVip && alignmentData && (
            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
              <span className="text-xs text-gray-300 font-medium">📜 Chạy chữ</span>
              <button
                onClick={() => setIsKaraokeEnabled(!isKaraokeEnabled)}
                className={`w-9 h-5 rounded-full transition-colors relative p-0.5 ${
                  isKaraokeEnabled ? 'bg-primary' : 'bg-gray-700'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full transition-transform ${
                    isKaraokeEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        {/* Notice for regular members without official audio */}
        {user && !isVip && !chapter?.hasOfficialAudio && (
          <div className="text-xs text-gray-400 bg-white/[0.02] p-3 rounded-xl border border-white/5 flex items-center justify-between gap-3">
            <span>ℹ️ Chương này chưa có audio mặc định từ Admin. Bạn có thể nâng cấp VIP để tạo giọng đọc AI riêng!</span>
            <button
              onClick={() => navigate('/subscription')}
              className="text-amber-400 font-bold hover:underline shrink-0"
            >
              Nâng cấp VIP →
            </button>
          </div>
        )}
      </div>

      {/* Chapter Content with Karaoke Synchronized Highlighting (Word-Level & Fluid Transitions) */}
      <article
        style={{ fontSize: fontSize }}
        className="prose prose-invert max-w-none leading-8 md:leading-9 text-textPrimary whitespace-pre-wrap transition-all duration-200"
      >
        {chapter?.content ? (
          isKaraokeEnabled && isPlayingVip && wordsList.length > 0 ? (
            // Render text with fluid word-level highlight
            <span>
              {wordsList.map((item, index) => {
                if (item.isSpace) {
                  return <span key={index}>{item.text}</span>;
                }
                const isActive = index === activeWordIndex;
                const isPast = activeWordIndex !== -1 && index < activeWordIndex;

                return (
                  <span
                    key={index}
                    ref={isActive ? activeWordRef : null}
                    className={
                      isActive
                        ? 'bg-gradient-to-r from-amber-400/30 via-yellow-400/25 to-amber-400/30 text-amber-200 font-bold px-1.5 py-0.5 rounded-lg ring-1 ring-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.3)] transition-all duration-200 ease-out inline-block scale-[1.02]'
                        : isPast
                        ? 'text-gray-300 transition-colors duration-300'
                        : 'text-textSecondary/80 transition-colors duration-300'
                    }
                  >
                    {item.text}
                  </span>
                );
              })}
            </span>
          ) : (
            chapter.content
          )
        ) : (
          t('chapter.contentEmpty')
        )}
      </article>

      {/* Floating Action Button: Scroll back to current playing position */}
      {isKaraokeEnabled && isPlayingVip && (scrollDirection || isAutoScrollPaused) && activeWordIndex !== -1 && (
        <button
          type="button"
          onClick={scrollToActiveWord}
          className="fixed bottom-24 right-6 sm:right-10 z-40 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-500 text-white font-bold text-xs py-2.5 px-4 rounded-full shadow-2xl shadow-primary/50 border border-white/20 flex items-center gap-2 transition-all hover:scale-105 animate-bounce"
        >
          {scrollDirection === 'UP' ? (
            <span>⬆️ Cuộn lên đoạn đang đọc</span>
          ) : scrollDirection === 'DOWN' ? (
            <span>⬇️ Cuộn xuống đoạn đang đọc</span>
          ) : (
            <span>🎯 Về đoạn đang đọc</span>
          )}
        </button>
      )}

      {/* Chapter Navigation */}
      <div className="flex justify-between mt-12 pt-6 border-t border-gray-800">
        {prevChapter ? (
          <Link
            to={`/story/${storyId}/chapter/${prevChapter.id}`}
            className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors text-sm"
          >
            ← {prevChapter.title}
          </Link>
        ) : (
          <span />
        )}
        {nextChapter ? (
          <Link
            to={`/story/${storyId}/chapter/${nextChapter.id}`}
            className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors text-sm"
          >
            {nextChapter.title} →
          </Link>
        ) : (
          <span />
        )}
      </div>

      {/* Voice Customizer Modal */}
      <VoiceCustomizerModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        chapterId={chapterId}
        user={user}
        onAudioGenerated={handleAudioGenerated}
      />
    </div>
  );
};

export default ChapterPage;
