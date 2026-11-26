import api from './api';
import { getMediaUrl } from '../utils/urlHelper';

// Lấy danh sách các giọng đọc từ ElevenLabs
export const getElevenLabsVoices = (refresh = false) => {
  return api.get('/audio/voices', {
    params: refresh ? { refresh: true } : {},
  });
};

// Tạo hoặc lấy Audio AI cá nhân hóa (Dành cho VIP)
export const generateUserTtsAudio = (chapterId, { voiceId, voiceName, speed = 1.0 }) => {
  return api.post(
    `/chapters/${chapterId}/tts`,
    {
      voiceId,
      voiceName,
      speed,
    },
    {
      timeout: 90000, // 90 giây cho việc sinh giọng đọc AI & phân tích đạo diễn Gemini
    }
  );
};

// Lấy thông tin audio cá nhân của user cho chapter
export const getUserChapterAudio = (chapterId) => {
  return api.get(`/chapters/${chapterId}/user-audio`);
};

// Helper lấy full URL của audio
export const getFullAudioUrl = (audioUrl) => getMediaUrl(audioUrl);
