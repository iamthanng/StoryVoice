package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.request.TtsGenerateRequest;
import fs.training.storyvoice.dto.response.ChapterResponse;
import fs.training.storyvoice.dto.response.UserAudioResponse;
import fs.training.storyvoice.dto.response.VoiceResponse;
import fs.training.storyvoice.security.UserPrincipal;

import java.util.List;

public interface AudioService {
    ChapterResponse generateOrGetUserTtsAudio(Long chapterId, TtsGenerateRequest request, UserPrincipal currentUser);
    List<VoiceResponse> getAvailableVoices();
    List<VoiceResponse> getAvailableVoices(boolean forceRefresh);
    UserAudioResponse getUserAudioForChapter(Long chapterId, UserPrincipal currentUser);
}
