package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.response.TtsResult;
import fs.training.storyvoice.dto.response.VoiceResponse;

import java.util.List;

public interface TextToSpeechService {
    TtsResult generateSpeechWithTimestamps(String text, String customVoiceId, Float speed);
    List<VoiceResponse> getAvailableVoices();
    List<VoiceResponse> getAvailableVoices(boolean forceRefresh);
}
