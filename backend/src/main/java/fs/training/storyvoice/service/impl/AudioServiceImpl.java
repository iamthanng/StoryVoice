package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.TtsGenerateRequest;
import fs.training.storyvoice.dto.response.ChapterResponse;
import fs.training.storyvoice.dto.response.TtsResult;
import fs.training.storyvoice.dto.response.UserAudioResponse;
import fs.training.storyvoice.dto.response.VoiceResponse;
import fs.training.storyvoice.entity.AudioFile;
import fs.training.storyvoice.entity.Chapter;
import fs.training.storyvoice.entity.User;
import fs.training.storyvoice.enums.AudioSource;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.mapper.ChapterMapper;
import fs.training.storyvoice.repository.AudioFileRepository;
import fs.training.storyvoice.repository.ChapterRepository;
import fs.training.storyvoice.repository.UserRepository;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.*;
import fs.training.storyvoice.util.AudioDurationUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AudioServiceImpl implements AudioService {

    private final ChapterRepository chapterRepository;
    private final AudioFileRepository audioFileRepository;
    private final UserRepository userRepository;
    private final AccessControlService accessControlService;
    private final TextToSpeechService textToSpeechService;
    private final AiAudioDirectorService aiAudioDirectorService;
    private final FileStorageService fileStorageService;
    private final ChapterMapper chapterMapper;

    /**
     * Lấy danh sách các giọng đọc ElevenLabs (có link preview mẫu âm thanh).
     */
    @Override
    public List<VoiceResponse> getAvailableVoices() {
        return getAvailableVoices(false);
    }

    @Override
    public List<VoiceResponse> getAvailableVoices(boolean forceRefresh) {
        return textToSpeechService.getAvailableVoices(forceRefresh);
    }

    /**
     * Lấy thông tin Audio cá nhân của User tại chương cụ thể.
     */
    @Override
    @Transactional(readOnly = true)
    public UserAudioResponse getUserAudioForChapter(Long chapterId, UserPrincipal currentUser) {
        if (currentUser == null) return null;

        return audioFileRepository.findByChapterIdAndUserId(chapterId, currentUser.getId())
                .map(this::toUserAudioResponse)
                .orElse(null);
    }

    /**
     * Logic Sinh & Cá nhân hóa Audio TTS cho Tài khoản VIP:
     *   1. Kiểm tra Đăng nhập & Quyền VIP (Chỉ VIP / Admin mới được tự chọn giọng & sinh audio AI).
     *   2. Kiểm tra Quyền truy cập nội dung chương.
     *   3. Smart Cache: Kiểm tra xem đã có file âm thanh cùng (chapterId, voiceId, speed) trên server chưa.
     *      - Nếu ĐÃ CÓ: Tái sử dụng file MP3 + Timestamps (0đ phí API, 0s trễ).
     *      - Nếu CHƯA CÓ:
     *          a. Lấy ngữ cảnh chương trước (nếu có).
     *          b. Đưa qua Gemini AI Audio Director để phân tích cảm xúc & gắn thẻ [chuckles], [sighs], [whispers]...
     *          c. Gọi ElevenLabs TTS with-timestamps để tạo âm thanh giàu cảm xúc.
     *   4. Lưu/Cập nhật bản ghi AudioFile liên kết với currentUser.
     *   5. Trả về ChapterResponse kèm đầy đủ thông tin userAudio & timestamps.
     */
    @Override
    @Transactional
    public ChapterResponse generateOrGetUserTtsAudio(Long chapterId, TtsGenerateRequest request, UserPrincipal currentUser) {
        // 1. Kiểm tra đăng nhập
        if (currentUser == null) {
            throw new AppException(ErrorCode.LOGIN_REQUIRED);
        }

        // 2. Phân quyền: Bắt buộc tài khoản phải là VIP hoặc ADMIN
        if (!currentUser.hasActiveVip() && !currentUser.isAdmin()) {
            log.warn("Người dùng ID {} không có quyền VIP khi yêu cầu tạo TTS cá nhân hóa", currentUser.getId());
            throw new AppException(ErrorCode.VIP_REQUIRED);
        }

        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        // 3. Kiểm tra quyền xem chương truyện
        accessControlService.checkAccess(currentUser, chapter);

        String voiceId = (request != null && request.getVoiceId() != null && !request.getVoiceId().isBlank())
                ? request.getVoiceId().trim()
                : null;
        String voiceName = (request != null && request.getVoiceName() != null) ? request.getVoiceName().trim() : "Default Voice";
        Float speed = (request != null && request.getSpeed() != null) ? request.getSpeed() : 1.0f;

        // 4. Kiểm tra: Mỗi người dùng chỉ được tạo giọng AI 1 lần duy nhất cho mỗi chương
        Optional<AudioFile> existingUserAudioOpt = audioFileRepository.findByChapterIdAndUserId(chapterId, currentUser.getId());
        if (existingUserAudioOpt.isPresent()) {
            AudioFile existingAudio = existingUserAudioOpt.get();
            log.info("Chương {} đã được tạo giọng AI trước đó cho User {}. Trả về bản ghi hiện tại.", chapterId, currentUser.getId());
            ChapterResponse response = chapterMapper.toChapterResponse(chapter);
            response.setIsLocked(false);
            response.setHasAudio(true);
            response.setAudioUrl(existingAudio.getFilePath());
            response.setAudioSource(existingAudio.getSource());
            response.setDuration(existingAudio.getDuration());
            response.setUserAudio(toUserAudioResponse(existingAudio));

            audioFileRepository.findFirstByChapterIdAndSource(chapterId, AudioSource.UPLOAD)
                    .ifPresent(off -> {
                        response.setHasOfficialAudio(true);
                        response.setOfficialAudioUrl(off.getFilePath());
                    });

            return response;
        }

        String storedPath;
        String timestampsJson;

        // 5. Smart Cache: Tìm kiếm file âm thanh đã tồn tại trên server trùng chapterId, voiceId, speed
        Optional<AudioFile> cachedFileOpt = (voiceId != null)
                ? audioFileRepository.findFirstByChapterIdAndVoiceIdAndSpeed(chapterId, voiceId, speed)
                : Optional.empty();

        if (cachedFileOpt.isPresent()) {
            AudioFile cachedFile = cachedFileOpt.get();
            log.info("Tái sử dụng file TTS cache trên server cho Chapter: {}, Voice: {}, Speed: {}", chapterId, voiceId, speed);
            storedPath = cachedFile.getFilePath();
            timestampsJson = cachedFile.getTimestampsJson();
            if (voiceName.equals("Default Voice") && cachedFile.getVoiceName() != null) {
                voiceName = cachedFile.getVoiceName();
            }
        } else {
            // Lấy ngữ cảnh nội dung chương trước (nếu có)
            String prevChapterContext = null;
            if (chapter.getStory() != null && chapter.getChapterNumber() != null) {
                Optional<Chapter> prevChapterOpt = chapterRepository
                        .findFirstByStoryIdAndChapterNumberLessThanOrderByChapterNumberDesc(chapter.getStory().getId(), chapter.getChapterNumber());
                if (prevChapterOpt.isPresent()) {
                    prevChapterContext = prevChapterOpt.get().getContent();
                }
            }

            // Đưa văn bản qua AI Audio Director (Google Gemini) để phân tích cảm xúc và gắn các thẻ biểu cảm
            String directedScript = aiAudioDirectorService.directAudioScript(chapter.getContent(), prevChapterContext);

            // Gọi ElevenLabs TTS with-timestamps với kịch bản âm thanh giàu cảm xúc
            log.info("Gọi ElevenLabs TTS with-timestamps cho Chapter: {}, Voice: {}, Speed: {}", chapterId, voiceId, speed);
            TtsResult ttsResult = textToSpeechService.generateSpeechWithTimestamps(directedScript, voiceId, speed);

            String filename = "chapter_" + chapterId + "_" + (voiceId != null ? voiceId : "default") + "_" + System.currentTimeMillis() + ".mp3";
            storedPath = fileStorageService.storeTtsAudioBytes(ttsResult.getAudioBytes(), filename);
            timestampsJson = ttsResult.getAlignmentJson();
        }

        // 5. Lưu hoặc Cập nhật bản ghi AudioFile sở hữu bởi User hiện tại
        User userEntity = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        AudioFile userAudioFile = audioFileRepository.findByChapterIdAndUserId(chapterId, currentUser.getId())
                .orElseGet(() -> AudioFile.builder()
                        .chapter(chapter)
                        .user(userEntity)
                        .source(AudioSource.TTS)
                        .build());

        Integer duration = AudioDurationUtil.extractDurationFromAlignment(timestampsJson);
        userAudioFile.setFilePath(storedPath);
        userAudioFile.setVoiceId(voiceId);
        userAudioFile.setVoiceName(voiceName);
        userAudioFile.setSpeed(speed);
        userAudioFile.setTimestampsJson(timestampsJson);
        userAudioFile.setDuration(duration);
        audioFileRepository.save(userAudioFile);

        // 6. Xây dựng response
        ChapterResponse response = chapterMapper.toChapterResponse(chapter);
        response.setIsLocked(false);
        response.setHasAudio(true);
        response.setAudioUrl(storedPath);
        response.setAudioSource(AudioSource.TTS);
        response.setDuration(duration);
        response.setUserAudio(toUserAudioResponse(userAudioFile));

        // Bổ sung thông tin audio mặc định nếu có
        audioFileRepository.findFirstByChapterIdAndSource(chapterId, AudioSource.UPLOAD)
                .ifPresent(off -> {
                    response.setHasOfficialAudio(true);
                    response.setOfficialAudioUrl(off.getFilePath());
                });

        return response;
    }

    private UserAudioResponse toUserAudioResponse(AudioFile audioFile) {
        if (audioFile == null) return null;
        return UserAudioResponse.builder()
                .id(audioFile.getId())
                .filePath(audioFile.getFilePath())
                .source(audioFile.getSource())
                .voiceId(audioFile.getVoiceId())
                .voiceName(audioFile.getVoiceName())
                .speed(audioFile.getSpeed())
                .timestampsJson(audioFile.getTimestampsJson())
                .duration(audioFile.getDuration())
                .createdAt(audioFile.getCreatedAt())
                .build();
    }
}
