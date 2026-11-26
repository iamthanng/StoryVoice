import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getElevenLabsVoices, generateUserTtsAudio } from '../services/audioService';

const VoiceCustomizerModal = ({ isOpen, onClose, chapterId, user, onAudioGenerated }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [voices, setVoices] = useState([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [selectedVoiceId, setSelectedVoiceId] = useState('');
  const [speed, setSpeed] = useState(1.0);
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL'); // ALL, female, male

  // Preview Audio state
  const [previewingVoiceId, setPreviewingVoiceId] = useState(null);
  const previewAudioRef = useRef(new Audio());
  
  // Generating state
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isVip = Boolean(user?.isVip || user?.role === 'ROLE_ADMIN');

  useEffect(() => {
    if (isOpen) {
      fetchVoices();
      // Load preference from localStorage if any
      const savedVoiceId = localStorage.getItem('storyvoice_preferred_voice_id');
      const savedSpeed = localStorage.getItem('storyvoice_preferred_speed');
      if (savedVoiceId) setSelectedVoiceId(savedVoiceId);
      if (savedSpeed) setSpeed(parseFloat(savedSpeed));
    } else {
      stopPreview();
    }
  }, [isOpen]);

  useEffect(() => {
    const audio = previewAudioRef.current;
    const handleEnded = () => setPreviewingVoiceId(null);
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, []);

  const fetchVoices = async (forceRefresh = false) => {
    setLoadingVoices(true);
    setErrorMsg('');
    try {
      const res = await getElevenLabsVoices(forceRefresh);
      const list = res.data?.data || [];
      setVoices(list);
      if (list.length > 0 && (!selectedVoiceId || !list.some((v) => v.voiceId === selectedVoiceId))) {
        setSelectedVoiceId(list[0].voiceId);
      }
    } catch (err) {
      console.error('Failed to load voices', err);
      setErrorMsg(t('voiceCustomizer.fetchError'));
    } finally {
      setLoadingVoices(false);
    }
  };

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setPreviewingVoiceId(null);
  };

  const handleTogglePreview = (e, voice) => {
    e.stopPropagation();
    if (!voice.previewUrl) {
      alert(t('voiceCustomizer.noPreview'));
      return;
    }

    if (previewingVoiceId === voice.voiceId) {
      stopPreview();
    } else {
      stopPreview();
      setPreviewingVoiceId(voice.voiceId);
      previewAudioRef.current.src = voice.previewUrl;
      previewAudioRef.current.play().catch((err) => {
        console.error('Audio play error', err);
        setPreviewingVoiceId(null);
      });
    }
  };

  const handleGenerate = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!isVip) {
      navigate('/subscription');
      return;
    }

    const currentVoice = voices.find((v) => v.voiceId === selectedVoiceId);
    const voiceName = currentVoice ? currentVoice.name : 'AI Voice';

    setIsGenerating(true);
    setErrorMsg('');

    try {
      // Lưu lại lựa chọn
      localStorage.setItem('storyvoice_preferred_voice_id', selectedVoiceId);
      localStorage.setItem('storyvoice_preferred_speed', speed.toString());

      const res = await generateUserTtsAudio(chapterId, {
        voiceId: selectedVoiceId,
        voiceName: voiceName,
        speed: speed,
      });

      stopPreview();
      onClose();
      if (onAudioGenerated) {
        onAudioGenerated(res.data?.data);
      }
    } catch (err) {
      console.error('Lỗi khi tạo audio TTS', err);
      setErrorMsg(err.response?.data?.message || t('voiceCustomizer.generateError'));
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  const filteredVoices = voices.filter((v) => {
    const matchName = v.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const gender = v.labels?.gender?.toLowerCase();
    const matchGender = genderFilter === 'ALL' || (genderFilter === 'female' && gender === 'female') || (genderFilter === 'male' && gender === 'male');
    return matchName && matchGender;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#12131a] border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-primary/10 via-purple-900/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center text-xl">
              👑
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                {t('voiceCustomizer.title')}
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">
                  {t('voiceCustomizer.badge')}
                </span>
              </h3>
              <p className="text-xs text-gray-400">{t('voiceCustomizer.subtitle')}</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopPreview();
              onClose();
            }}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {/* VIP Status Banner if not VIP */}
          {!isVip && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-transparent border border-amber-500/30 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">✨</span>
                <div>
                  <h4 className="text-sm font-semibold text-amber-200">{t('voiceCustomizer.vipBannerTitle')}</h4>
                  <p className="text-xs text-amber-300/80">{t('voiceCustomizer.vipBannerDesc')}</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/subscription')}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 hover:opacity-90 transition-opacity shrink-0 shadow-lg shadow-amber-500/20"
              >
                {t('voiceCustomizer.upgradeVipBtn')}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 text-xs rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Speed Configuration */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                <span>⚡ {t('voiceCustomizer.speedLabel')}</span>
                <span className="text-primary font-bold">{speed}x</span>
              </label>
              <div className="flex gap-1.5">
                {[0.75, 1.0, 1.25].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-all ${
                      speed === s
                        ? 'bg-primary text-white font-bold shadow-md shadow-primary/30'
                        : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <div className="flex justify-between text-[10px] text-gray-500 mt-1">
              <span>{t('voiceCustomizer.speedSlow')}</span>
              <span>{t('voiceCustomizer.speedNormal')}</span>
              <span>{t('voiceCustomizer.speedFast')}</span>
            </div>
          </div>

          {/* Voices Selection List */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <label className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                  <span>🎙️ {t('voiceCustomizer.selectVoiceTitle')}</span>
                  <span className="text-xs text-gray-400 font-normal">{t('voiceCustomizer.voicesAvailable', { count: filteredVoices.length })}</span>
                </label>
                <button
                  type="button"
                  onClick={() => fetchVoices(true)}
                  disabled={loadingVoices}
                  className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  title={t('voiceCustomizer.refreshTitle')}
                >
                  <svg className={`w-3.5 h-3.5 ${loadingVoices ? 'animate-spin text-primary' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={t('voiceCustomizer.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary w-32 sm:w-40"
                />
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-gray-300 focus:outline-none focus:border-primary"
                >
                  <option value="ALL" className="bg-gray-900">{t('voiceCustomizer.genderAll')}</option>
                  <option value="female" className="bg-gray-900">{t('voiceCustomizer.genderFemale')}</option>
                  <option value="male" className="bg-gray-900">{t('voiceCustomizer.genderMale')}</option>
                </select>
              </div>
            </div>

            {loadingVoices ? (
              <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-3">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs">{t('voiceCustomizer.loadingVoices')}</span>
              </div>
            ) : filteredVoices.length === 0 ? (
              <div className="py-10 text-center text-gray-500 text-xs bg-white/[0.02] rounded-xl border border-white/5">
                {t('voiceCustomizer.noVoicesFound')}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {filteredVoices.map((voice) => {
                  const isSelected = selectedVoiceId === voice.voiceId;
                  const isPreviewing = previewingVoiceId === voice.voiceId;
                  const gender = voice.labels?.gender;

                  return (
                    <div
                      key={voice.voiceId}
                      onClick={() => setSelectedVoiceId(voice.voiceId)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-primary/10 border-primary shadow-lg shadow-primary/10'
                          : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06] hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0 ${
                            gender === 'female'
                              ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {gender === 'female' ? '👩' : '👨'}
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                            {voice.name}
                            {isSelected && <span className="text-primary text-xs">●</span>}
                          </h5>
                          <p className="text-[11px] text-gray-400 truncate">
                            {voice.description || (gender === 'female' ? t('voiceCustomizer.femaleDefaultDesc') : t('voiceCustomizer.maleDefaultDesc'))}
                          </p>
                        </div>
                      </div>

                      {/* Preview Button */}
                      {voice.previewUrl && (
                        <button
                          type="button"
                          onClick={(e) => handleTogglePreview(e, voice)}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform hover:scale-105 shrink-0 ${
                            isPreviewing
                              ? 'bg-primary text-white shadow-md shadow-primary/40 animate-pulse'
                              : 'bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white'
                          }`}
                          title={isPreviewing ? t('voiceCustomizer.stopPreview') : t('voiceCustomizer.playPreview')}
                        >
                          {isPreviewing ? (
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                            </svg>
                          ) : (
                            <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-4">
          <div className="text-xs text-gray-400 flex items-center gap-1.5">
            <span>💡</span>
            <span>{t('voiceCustomizer.karaokeHint')}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopPreview();
                onClose();
              }}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
            >
              {t('voiceCustomizer.cancel')}
            </button>

            {isVip ? (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || !selectedVoiceId}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-white transition-all hover:shadow-lg hover:shadow-primary/30 flex items-center gap-2 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>{t('voiceCustomizer.generating')}</span>
                  </>
                ) : (
                  <>
                    <span>🎙️</span>
                    <span>{t('voiceCustomizer.generateBtn')}</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/subscription')}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 hover:opacity-90 transition-opacity shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
              >
                <span>👑</span>
                <span>{t('voiceCustomizer.upgradeToUseBtn')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceCustomizerModal;
