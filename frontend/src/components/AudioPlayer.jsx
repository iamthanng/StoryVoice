import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AudioContext } from '../context/AudioContext';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const AudioPlayer = () => {
  const {
    currentAudio,
    stopAudio,
    isPlaying,
    setIsPlaying,
    currentTime,
    setCurrentTime,
    duration,
    setDuration,
    playbackRate,
    changePlaybackRate,
    audioRef,
  } = useContext(AudioContext);

  const { t } = useTranslation();
  const [volume, setVolume] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const speedOptions = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

  useEffect(() => {
    if (currentAudio?.src && audioRef.current) {
      audioRef.current.src = currentAudio.src;
      audioRef.current.playbackRate = playbackRate;

      // Khôi phục vị trí nghe dở nếu có initialPosition
      if (currentAudio.initialPosition && currentAudio.initialPosition > 0) {
        audioRef.current.currentTime = currentAudio.initialPosition;
        setCurrentTime(currentAudio.initialPosition);
      }

      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentAudio?.src]);

  // Cập nhật currentTime mượt mà theo tần số 60fps (16ms) thay vì 250ms mặc định của HTML5 audio
  useEffect(() => {
    let animId;
    const updateSmoothTime = () => {
      if (audioRef.current && !audioRef.current.paused) {
        setCurrentTime(audioRef.current.currentTime);
        animId = requestAnimationFrame(updateSmoothTime);
      }
    };

    if (isPlaying) {
      animId = requestAnimationFrame(updateSmoothTime);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  const saveProgress = (time) => {
    if (currentAudio?.chapterId && time > 0) {
      api.post('/progress', {
        chapterId: currentAudio.chapterId,
        lastPosition: Math.floor(time),
      }).catch(() => {});
    }
  };

  // Tự động lưu tiến độ định kỳ mỗi 6 giây khi đang phát
  useEffect(() => {
    if (!isPlaying || !currentAudio?.chapterId) return;

    const interval = setInterval(() => {
      if (audioRef.current && !audioRef.current.paused && audioRef.current.currentTime > 0) {
        saveProgress(audioRef.current.currentTime);
      }
    }, 6000);

    return () => clearInterval(interval);
  }, [isPlaying, currentAudio?.chapterId]);

  // Lưu tiến độ trước khi đóng tab / rời trang
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (audioRef.current && audioRef.current.currentTime > 0 && currentAudio?.chapterId) {
        saveProgress(audioRef.current.currentTime);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentAudio?.chapterId]);

  if (!currentAudio) return null;

  const formatTime = (time) => {
    if (!time || isNaN(time)) return '0:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      saveProgress(audioRef.current.currentTime);
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const skipForward = () => {
    if (audioRef.current) {
      const newTime = Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + 10);
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const skipBackward = () => {
    if (audioRef.current) {
      const newTime = Math.max(0, audioRef.current.currentTime - 10);
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleSeek = (e) => {
    if (!audioRef.current) return;
    const newTime = Number(e.target.value);
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (e) => {
    const newVol = Number(e.target.value);
    setVolume(newVol);
    if (audioRef.current) audioRef.current.volume = newVol;
  };

  const handleSelectSpeed = (rate) => {
    changePlaybackRate(rate);
    setShowSpeedMenu(false);
  };

  const progressPercent = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 backdrop-blur-xl bg-[#0a0a0c]/95 border-t border-white/10 shadow-2xl pb-safe">
      <audio
        ref={audioRef}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={() => {
          setIsPlaying(false);
          saveProgress(audioRef.current?.currentTime || 0);
        }}
      />

      {/* Progress Bar (Sleek design) */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-white/10 cursor-pointer group transform -translate-y-full hover:h-2 transition-[height]">
        <div
          className="absolute top-0 left-0 h-full bg-primary relative"
          style={{ width: `${progressPercent}%` }}
        >
          {/* Knob (appears on hover) */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 shadow shadow-black/50 transition-opacity"></div>
        </div>
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={currentTime}
          onChange={handleSeek}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Info Section */}
        <div className="flex-1 min-w-0 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/30 to-purple-600/30 border border-primary/20 flex items-center justify-center shadow-inner shrink-0 text-primary">
            {currentAudio.isVipAudio ? (
              <span className="text-xl">🎙️</span>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {currentAudio.storyId && currentAudio.chapterId ? (
                <Link
                  to={`/story/${currentAudio.storyId}/chapter/${currentAudio.chapterId}`}
                  className="text-gray-100 text-[14px] font-semibold hover:text-primary transition-colors truncate block max-w-[200px] md:max-w-xs"
                >
                  {currentAudio.title || 'Audio'}
                </Link>
              ) : (
                <p className="text-gray-100 text-[14px] font-semibold truncate max-w-[200px] md:max-w-xs">
                  {currentAudio.title || 'Audio'}
                </p>
              )}
              {currentAudio.isVipAudio && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 shrink-0">
                  <span>👑</span> VIP AI ({currentAudio.voiceName || 'Giọng AI'})
                </span>
              )}
            </div>
            <p className="text-gray-400 text-xs truncate mt-0.5">
              {currentAudio.storyTitle ? `${t('audio.story')} ${currentAudio.storyTitle}` : t('audio.defaultTitle')}
            </p>
          </div>
        </div>

        {/* Player Controls Section */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Skip Backward 10s */}
            <button
              onClick={skipBackward}
              className="text-gray-400 hover:text-white transition-colors p-1"
              title="Tua lại 10s"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
                <path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z" />
              </svg>
            </button>

            {/* Play/Pause Button */}
            <button
              onClick={togglePlay}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-primary hover:bg-primary/90 text-white flex items-center justify-center transition-transform hover:scale-105 shadow-[0_4px_16px_rgba(59,130,246,0.5)] group"
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6 ml-0.5">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Skip Forward 10s */}
            <button
              onClick={skipForward}
              className="text-gray-400 hover:text-white transition-colors p-1"
              title="Tua tới 10s"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
                <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" />
              </svg>
            </button>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-gray-400 text-[11px] font-medium min-w-[35px] text-right">
              {formatTime(currentTime)}
            </span>
            <span className="text-gray-600 text-[11px]">/</span>
            <span className="text-gray-400 text-[11px] font-medium min-w-[35px]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Actions Section (Speed, Volume & Close) */}
        <div className="flex-1 flex items-center justify-end gap-3 sm:gap-5">
          {/* Speed Selector */}
          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="px-2 py-1 text-xs font-semibold rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors flex items-center gap-1"
              title="Tốc độ phát"
            >
              <span>{playbackRate}x</span>
            </button>

            {showSpeedMenu && (
              <div className="absolute bottom-full right-0 mb-2 py-1.5 w-24 bg-gray-900/95 border border-white/10 rounded-xl shadow-2xl backdrop-blur-md z-50">
                <div className="px-2 py-1 text-[10px] uppercase font-bold text-gray-400 border-b border-white/5">
                  Tốc độ
                </div>
                {speedOptions.map((rate) => (
                  <button
                    key={rate}
                    onClick={() => handleSelectSpeed(rate)}
                    className={`w-full px-3 py-1 text-xs text-left hover:bg-primary/20 flex items-center justify-between ${
                      playbackRate === rate ? 'text-primary font-bold' : 'text-gray-300'
                    }`}
                  >
                    <span>{rate}x</span>
                    {playbackRate === rate && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Volume Slider */}
          <div className="hidden md:flex items-center gap-3 w-28 group">
            <button className="text-gray-400 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
              </svg>
            </button>
            <div className="relative w-full h-1.5 bg-gray-700 rounded-full flex items-center cursor-pointer">
              <div
                className="absolute left-0 h-full bg-gray-300 rounded-full group-hover:bg-primary transition-colors"
                style={{ width: `${volume * 100}%` }}
              ></div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          <div className="w-px h-6 bg-gray-800 hidden md:block"></div>

          {/* Close Button */}
          <button
            onClick={() => {
              saveProgress(currentTime);
              stopAudio();
            }}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-800/80 text-gray-400 hover:bg-gray-700 hover:text-white transition-colors border border-white/5"
            title={t('audio.close')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
