package fs.training.storyvoice.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fs.training.storyvoice.dto.response.TtsResult;
import fs.training.storyvoice.dto.response.VoiceResponse;
import fs.training.storyvoice.service.TextToSpeechService;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.enums.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service tích hợp ElevenLabs Text-to-Speech API.
 * Hỗ trợ:
 * 1. Lấy danh sách Voices (kèm preview_url) và Caching.
 * 2. Tạo Audio kèm Timestamps Alignment (chạy chữ) cho cá nhân hóa.
 */
@Slf4j
@Service
public class ElevenLabsTextToSpeechServiceImpl implements TextToSpeechService {

    @Value("${app.tts.elevenlabs.api-key}")
    private String apiKey;

    @Value("${app.tts.elevenlabs.voice-id:ehjy2c1Wl03Sf3q6R7UY}")
    private String defaultVoiceId;

    @Value("${app.tts.elevenlabs.model-id:eleven_v2_5_flash}")
    private String defaultModelId;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    // In-memory cache cho danh sách Voices
    private List<VoiceResponse> cachedVoices = new ArrayList<>();
    private long lastVoicesFetchTime = 0;
    private static final long VOICES_CACHE_TTL_MS = 2 * 60 * 1000; // Cache 2 phút

    public ElevenLabsTextToSpeechServiceImpl() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Lấy danh sách toàn bộ các giọng đọc từ ElevenLabs API (bao gồm cả premade,
     * generated, cloned).
     */
    @Override
    public List<VoiceResponse> getAvailableVoices() {
        return getAvailableVoices(false);
    }

    public List<VoiceResponse> getAvailableVoices(boolean forceRefresh) {
        long now = System.currentTimeMillis();
        if (!forceRefresh && !cachedVoices.isEmpty() && (now - lastVoicesFetchTime < VOICES_CACHE_TTL_MS)) {
            return cachedVoices;
        }

        if (apiKey == null || apiKey.isBlank() || "YOUR_ELEVENLABS_API_KEY".equals(apiKey)) {
            log.warn("Chưa cấu hình API Key thật cho ElevenLabs!");
            return cachedVoices != null ? cachedVoices : List.of();
        }

        // Lấy danh sách các giọng Generated từ ElevenLabs v2 API
        String url = "https://api.elevenlabs.io/v2/voices?category=generated";
        HttpHeaders headers = new HttpHeaders();
        headers.set("xi-api-key", apiKey);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        try {
            log.info("Đang gọi ElevenLabs API lấy danh sách giọng đọc generated: {}", url);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode voicesNode = root.path("voices");

                List<VoiceResponse> result = new ArrayList<>();
                if (voicesNode.isArray()) {
                    for (JsonNode node : voicesNode) {
                        Map<String, String> labels = new HashMap<>();
                        JsonNode labelsNode = node.path("labels");
                        if (labelsNode.isObject()) {
                            labelsNode.fields()
                                    .forEachRemaining(entry -> labels.put(entry.getKey(), entry.getValue().asText()));
                        }

                        String previewUrl = node.path("preview_url").asText(null);
                        if (previewUrl == null && node.has("samples") && node.get("samples").isArray()
                                && node.get("samples").size() > 0) {
                            previewUrl = node.get("samples").get(0).path("preview_url").asText(null);
                        }

                        VoiceResponse voice = VoiceResponse.builder()
                                .voiceId(node.path("voice_id").asText())
                                .name(node.path("name").asText())
                                .previewUrl(previewUrl)
                                .category("generated")
                                .description(node.path("description").asText(""))
                                .labels(labels)
                                .build();
                        result.add(voice);
                    }
                }

                if (!result.isEmpty()) {
                    this.cachedVoices = result;
                    this.lastVoicesFetchTime = now;
                    log.info("Lấy thành công {} giọng đọc từ ElevenLabs API", result.size());
                    return result;
                }
            }
        } catch (Exception ex) {
            log.error("Lỗi khi gọi ElevenLabs Voices API: {}. Sử dụng danh sách Voices fallback/mock", ex.getMessage());
        }

        return this.cachedVoices != null ? this.cachedVoices : List.of();
    }

    /**
     * Gọi ElevenLabs Text-to-Speech API with timestamps
     * Endpoint: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128
     */
    @Override
    public TtsResult generateSpeechWithTimestamps(String text, String customVoiceId, Float speed) {
        if (text == null || text.isBlank()) {
            throw new AppException(ErrorCode.TTS_TEXT_EMPTY);
        }

        if (apiKey == null || apiKey.isBlank() || "YOUR_ELEVENLABS_API_KEY".equals(apiKey)) {
            log.error("Chưa cấu hình API Key ElevenLabs trong application.properties!");
            throw new AppException(ErrorCode.TTS_API_FAILED);
        }

        String voiceId = (customVoiceId != null && !customVoiceId.isBlank()) ? customVoiceId : defaultVoiceId;
        String url = "https://api.elevenlabs.io/v1/text-to-speech/" + voiceId
                + "/with-timestamps?output_format=mp3_44100_128";

        HttpHeaders headers = new HttpHeaders();
        headers.set("xi-api-key", apiKey);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));

        float actualSpeed = (speed != null && speed >= 0.5f && speed <= 2.0f) ? speed : 1.0f;

        Map<String, Object> body = new HashMap<>();
        body.put("text", text);
        body.put("model_id", defaultModelId);

        Map<String, Object> voiceSettings = new HashMap<>();
        voiceSettings.put("speed", actualSpeed);
        body.put("voice_settings", voiceSettings);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        try {
            log.info("Đang gọi ElevenLabs TTS (with-timestamps) cho văn bản dài {} ký tự (Voice ID: {}, Speed: {})...",
                    text.length(), voiceId, actualSpeed);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                String audioBase64 = root.path("audio_base64").asText();
                JsonNode alignmentNode = root.path("alignment");
                String alignmentJson = alignmentNode.isMissingNode() ? "{}"
                        : objectMapper.writeValueAsString(alignmentNode);

                byte[] audioBytes = Base64.getDecoder().decode(audioBase64);
                log.info("Gọi ElevenLabs TTS with-timestamps thành công, nhận về {} bytes audio MP3",
                        audioBytes.length);

                return TtsResult.builder()
                        .audioBytes(audioBytes)
                        .alignmentJson(alignmentJson)
                        .build();
            } else {
                throw new AppException(ErrorCode.TTS_API_FAILED);
            }
        } catch (AppException e) {
            throw e;
        } catch (Exception ex) {
            log.error("Lỗi khi gọi ElevenLabs TTS with-timestamps API: {}", ex.getMessage(), ex);
            throw new AppException(ErrorCode.TTS_API_FAILED);
        }
    }
}
