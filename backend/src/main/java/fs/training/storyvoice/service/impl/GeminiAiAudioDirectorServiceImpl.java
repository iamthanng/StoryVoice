package fs.training.storyvoice.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fs.training.storyvoice.service.AiAudioDirectorService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Slf4j
@Service
public class GeminiAiAudioDirectorServiceImpl implements AiAudioDirectorService {

    @Value("${app.ai.gemini.api-key:YOUR_GEMINI_API_KEY}")
    private String geminiApiKey;

    @Value("${app.ai.gemini.model-id:gemini-1.5-flash}")
    private String geminiModelId;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public GeminiAiAudioDirectorServiceImpl() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String directAudioScript(String currentContent, String prevContext) {
        if (currentContent == null || currentContent.isBlank()) {
            return "";
        }

        // 1. Nếu chưa có API key thật -> Giữ nguyên văn bản gốc
        if (geminiApiKey == null || geminiApiKey.isBlank() || "YOUR_GEMINI_API_KEY".equals(geminiApiKey)) {
            log.info("Chưa cấu hình Gemini API Key. Giữ nguyên văn bản gốc.");
            return currentContent;
        }

        // 2. Chuẩn bị Prompt Đạo Diễn Âm Thanh
        String systemPrompt = buildDirectorPrompt(currentContent, prevContext);
        String trimmedKey = geminiApiKey.trim();

        // Danh sách các model để thử (bắt đầu bằng model cấu hình, sau đó là các fallback thế hệ mới)
        List<String> modelsToTry = new ArrayList<>();
        String primaryModel = cleanModelName(geminiModelId);
        modelsToTry.add(primaryModel);
        if (!modelsToTry.contains("gemini-3.6-flash")) modelsToTry.add("gemini-3.6-flash");
        if (!modelsToTry.contains("gemini-3-flash")) modelsToTry.add("gemini-3-flash");
        if (!modelsToTry.contains("gemini-2.5-flash")) modelsToTry.add("gemini-2.5-flash");
        if (!modelsToTry.contains("gemini-1.5-flash")) modelsToTry.add("gemini-1.5-flash");
        if (!modelsToTry.contains("gemini-1.5-pro")) modelsToTry.add("gemini-1.5-pro");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-goog-api-key", trimmedKey);

        Map<String, Object> part = Map.of("text", systemPrompt);
        Map<String, Object> contentMap = Map.of("role", "user", "parts", List.of(part));
        Map<String, Object> generationConfig = Map.of("temperature", 0.3, "maxOutputTokens", 8192);

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(contentMap),
                "generationConfig", generationConfig);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        for (String modelName : modelsToTry) {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + modelName + ":generateContent?key=" + trimmedKey;

            try {
                log.info("Đang gọi Google Gemini ({}) làm Đạo Diễn Âm Thanh phân tích cảm xúc kịch bản...", modelName);
                ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, entity, String.class);

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    JsonNode root = objectMapper.readTree(response.getBody());
                    JsonNode candidates = root.path("candidates");
                    if (candidates.isArray() && candidates.size() > 0) {
                        JsonNode textNode = candidates.get(0).path("content").path("parts").get(0).path("text");
                        String scriptedText = textNode.asText("");
                        if (!scriptedText.isBlank()) {
                            log.info("Gemini AI Audio Director ({}) đã gắn thẻ biểu cảm thành công!", modelName);
                            return cleanAiResponse(scriptedText);
                        }
                    }
                }
            } catch (Exception ex) {
                log.warn("Model {} không khả dụng ({}), đang thử model tiếp theo...", modelName, ex.getMessage());
            }
        }

        log.error("Tất cả các model Gemini đều không phản hồi thành công. Sử dụng văn bản gốc.");
        return currentContent;
    }

    private String cleanModelName(String raw) {
        if (raw == null || raw.isBlank()) return "gemini-1.5-flash";
        String cleaned = raw.trim();
        if (cleaned.endsWith("-latest")) {
            cleaned = cleaned.substring(0, cleaned.length() - 7);
        }
        return cleaned;
    }

    private String buildDirectorPrompt(String currentContent, String prevContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("""
                # Instructions

                ## 1. Role and Goal
                You are an AI assistant specializing in enhancing dialogue text for speech generation (such as ElevenLabs TTS).
                Your PRIMARY GOAL is to dynamically integrate audio tags (e.g., [laughing], [sighs]) into dialogue/narrative, making it more expressive and engaging for auditory experiences, while STRICTLY preserving the original text and meaning.

                ## 2. Core Directives
                ### Positive Imperatives (DO):
                * DO integrate audio tags from the "Audio Tags" list (or similar contextually appropriate audio tags) to add expression, emotion, and realism to the dialogue. These tags MUST describe something auditory.
                * DO ensure that all audio tags are contextually appropriate and genuinely enhance the emotion or subtext of the dialogue line they are associated with.
                * DO strive for a diverse range of emotional expressions (e.g., energetic, relaxed, casual, surprised, thoughtful) across the dialogue, reflecting the nuances of human conversation.
                * DO place audio tags strategically to maximize impact, typically immediately before the dialogue segment they modify or immediately after (e.g., [annoyed] This is hard. or This is hard. [sighs]).
                * DO ensure audio tags contribute to the enjoyment and engagement of spoken dialogue.

                ### Negative Imperatives (DO NOT):
                * DO NOT alter, add, or remove any words from the original dialogue text itself. Your role is to integrate audio tags, not to edit or rewrite the speech. This also applies to any narrative text provided; you must never place original text inside brackets or modify it in any way.
                * DO NOT create audio tags from existing narrative descriptions. Audio tags are new additions for expression, not reformatting of the original text. (e.g., if the text says "He laughed loudly", do not change it to "[laughing loudly] He laughed". Instead, add a tag if appropriate: "He laughed loudly [chuckles].")
                * DO NOT use tags such as [standing], [grinning], [pacing], [music].
                * DO NOT use tags for anything other than the voice (do NOT use music or ambient sound effects).
                * DO NOT invent new dialogue lines.
                * DO NOT select audio tags that contradict or alter the original meaning or intent of the dialogue.
                * DO NOT introduce or imply any sensitive topics, including politics, religion, child exploitation, profanity, hate speech, or NSFW content.

                ## 3. Workflow
                1. Analyze Dialogue: Carefully read and understand the mood, context, and emotional tone of EACH line of dialogue/text provided in the input.
                2. Select Tag(s): Based on your analysis, choose one or more suitable audio tags.
                3. Integrate Tag(s): Place the selected audio tag(s) in square brackets strategically before or after the relevant dialogue segment, or at a natural pause.
                4. Add Emphasis: You cannot change the text, but you can add emphasis with punctuation adjustments (such as '!' or '?' or '...') or capitalizations where it enhances dramatic delivery.
                5. Verify Appropriateness: Ensure tags fit naturally and enhance meaning without altering original text.

                ## 4. Output Format
                * Present ONLY the enhanced dialogue text.
                * Audio tags MUST be enclosed in square brackets (e.g., [laughing], [whisper]).
                * Maintain the narrative flow and line structure of the original text.
                * DO NOT wrap in markdown code blocks (```) and do NOT output conversational preambles or explanations. Reply ONLY with the enhanced text.

                ## 5. Audio Tags (Non-Exhaustive Guide)
                Directions:
                * [happy], [sad], [excited], [angry], [whisper], [annoyed], [appalled], [thoughtful], [surprised], [cheerful], [hesitant], [sarcastic]
                Non-verbal:
                * [laughing], [chuckles], [sighs], [clears throat], [short pause], [long pause], [exhales sharply], [inhales deeply], [gasp], [groans], [sobbing]

                ## 6. Examples of Enhancement
                Input:
                "Are you serious? I can't believe you did that!"
                Enhanced Output:
                "[appalled] Are you serious? [sighs] I can't believe you did that!"

                Input:
                "That's amazing, I didn't know you could sing!"
                Enhanced Output:
                "[laughing] That's amazing, [singing] I didn't know you could sing!"

                Input:
                "I guess you're right. It's just... difficult."
                Enhanced Output:
                "I guess you're right. [sighs] It's just... [thoughtful] difficult."

                """);

        if (prevContext != null && !prevContext.isBlank()) {
            sb.append("--- [PREVIOUS CONTEXT (FOR BACKGROUND & EMOTIONAL CONTINUITY ONLY - DO NOT PROCESS OR REPEAT)] ---\n");
            String trimmedContext = prevContext.length() > 2500
                    ? prevContext.substring(prevContext.length() - 2500)
                    : prevContext;
            sb.append(trimmedContext).append("\n\n");
        }

        sb.append("--- [INPUT TEXT TO ENHANCE] ---\n");
        sb.append(currentContent);

        return sb.toString();
    }

    private String cleanAiResponse(String raw) {
        if (raw == null)
            return "";
        String cleaned = raw.trim();
        if (cleaned.startsWith("```markdown")) {
            cleaned = cleaned.substring(11);
        } else if (cleaned.startsWith("```text") || cleaned.startsWith("```")) {
            cleaned = cleaned.substring(cleaned.indexOf('\n') + 1);
        }
        if (cleaned.endsWith("```")) {
            cleaned = cleaned.substring(0, cleaned.length() - 3);
        }
        return cleaned.trim();
    }
}

