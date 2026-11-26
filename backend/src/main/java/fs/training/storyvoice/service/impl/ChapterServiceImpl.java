package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.ChapterRequest;
import fs.training.storyvoice.dto.response.ChapterResponse;
import fs.training.storyvoice.dto.response.UserAudioResponse;
import fs.training.storyvoice.entity.AudioFile;
import fs.training.storyvoice.entity.Chapter;
import fs.training.storyvoice.entity.Story;
import fs.training.storyvoice.entity.User;
import fs.training.storyvoice.entity.UserUnlockedChapter;
import fs.training.storyvoice.enums.AccessLevel;
import fs.training.storyvoice.enums.AudioSource;
import fs.training.storyvoice.mapper.ChapterMapper;
import fs.training.storyvoice.repository.AudioFileRepository;
import fs.training.storyvoice.repository.ChapterRepository;
import fs.training.storyvoice.repository.StoryRepository;
import fs.training.storyvoice.repository.UserRepository;
import fs.training.storyvoice.repository.UserUnlockedChapterRepository;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.repository.*;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.AccessControlService;
import fs.training.storyvoice.service.ChapterService;
import fs.training.storyvoice.service.FileStorageService;
import fs.training.storyvoice.dto.response.AudioStorageResult;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.enums.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import fs.training.storyvoice.enums.StoryStatus;
import fs.training.storyvoice.enums.UserRole;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
@RequiredArgsConstructor
public class ChapterServiceImpl implements ChapterService {

    private final ChapterRepository chapterRepository;
    private final StoryRepository storyRepository;
    private final AudioFileRepository audioFileRepository;
    private final UserRepository userRepository;
    private final UserUnlockedChapterRepository userUnlockedChapterRepository;
    private final ReadingProgressRepository readingProgressRepository;
    private final ChapterMapper chapterMapper;
    private final AccessControlService accessControlService;
    private final FileStorageService fileStorageService;

    @PersistenceContext
    private EntityManager entityManager;

    private boolean isUserAdmin(UserPrincipal currentUser) {
        if (currentUser != null) {
            return currentUser.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals(UserRole.ROLE_ADMIN.name()));
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(UserRole.ROLE_ADMIN.name()));
    }

    // ---------------------------------------------------------------
    // Danh sách chương (ẩn content để tiết kiệm băng thông)
    // ---------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<ChapterResponse> getChaptersByStoryId(Long storyId, UserPrincipal currentUser) {
        Story story = storyRepository.findById(storyId)
                .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        boolean isAdmin = isUserAdmin(currentUser);

        // Nếu truyện đang Ẩn mà người xem không phải Admin -> báo không tìm thấy
        if (!isAdmin && story.getStatus() == StoryStatus.HIDDEN) {
            throw new AppException(ErrorCode.STORY_NOT_FOUND);
        }

        List<Chapter> chapterList = isAdmin
                ? chapterRepository.findByStoryIdOrderByChapterNumberAsc(storyId)
                : chapterRepository.findByStoryIdAndIsHiddenFalseOrderByChapterNumberAsc(storyId);

        return chapterList.stream()
                .map(chapter -> {
                    ChapterResponse response = chapterMapper.toChapterResponse(chapter);
                    response.setIsLocked(!accessControlService.canAccessChapter(currentUser, chapter));
                    response.setContent(null); // Ẩn nội dung trong danh sách

                    Optional<AudioFile> officialAudioOpt = audioFileRepository.findFirstByChapterIdAndSource(chapter.getId(), AudioSource.UPLOAD);
                    Optional<AudioFile> userAudioOpt = (currentUser != null)
                            ? audioFileRepository.findByChapterIdAndUserId(chapter.getId(), currentUser.getId())
                            : Optional.empty();

                    if (officialAudioOpt.isPresent()) {
                        AudioFile off = officialAudioOpt.get();
                        response.setHasAudio(true);
                        response.setHasOfficialAudio(true);
                        response.setOfficialAudioUrl(off.getFilePath());
                        response.setAudioUrl(off.getFilePath());
                        response.setAudioSource(AudioSource.UPLOAD);
                        response.setDuration(off.getDuration());
                    } else if (userAudioOpt.isPresent()) {
                        AudioFile usr = userAudioOpt.get();
                        response.setHasAudio(true);
                        response.setAudioUrl(usr.getFilePath());
                        response.setAudioSource(usr.getSource());
                        response.setDuration(usr.getDuration());
                    } else {
                        response.setHasAudio(false);
                        response.setHasOfficialAudio(false);
                    }
                    return response;
                })
                .collect(Collectors.toList());
    }

    // ---------------------------------------------------------------
    // Đọc nội dung đầy đủ một chương (có kiểm tra quyền)
    // ---------------------------------------------------------------
    @Transactional(readOnly = true)
    public ChapterResponse getChapterContent(Long chapterId, UserPrincipal currentUser) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        boolean isAdmin = isUserAdmin(currentUser);

        // Nếu không phải Admin và chương bị ẩn hoặc truyện bị ẩn -> Chặn truy cập
        if (!isAdmin) {
            if (Boolean.TRUE.equals(chapter.getIsHidden()) ||
                    (chapter.getStory() != null && chapter.getStory().getStatus() == StoryStatus.HIDDEN)) {
                throw new AppException(ErrorCode.CHAPTER_NOT_FOUND);
            }
        }

        accessControlService.checkAccess(currentUser, chapter);

        ChapterResponse response = chapterMapper.toChapterResponse(chapter);
        response.setIsLocked(false);

        // 1. Kiểm tra Audio chính thức (Admin upload)
        Optional<AudioFile> officialAudioOpt = audioFileRepository.findFirstByChapterIdAndSource(chapter.getId(), AudioSource.UPLOAD);
        if (officialAudioOpt.isPresent()) {
            AudioFile off = officialAudioOpt.get();
            response.setHasOfficialAudio(true);
            response.setOfficialAudioUrl(off.getFilePath());
            response.setHasAudio(true);
            response.setAudioUrl(off.getFilePath());
            response.setAudioSource(AudioSource.UPLOAD);
            response.setDuration(off.getDuration());
        } else {
            response.setHasOfficialAudio(false);
            response.setHasAudio(false);
        }

        // 2. Kiểm tra Audio cá nhân của User (nếu đã đăng nhập)
        if (currentUser != null) {
            Optional<AudioFile> userAudioOpt = audioFileRepository.findByChapterIdAndUserId(chapter.getId(), currentUser.getId());
            if (userAudioOpt.isPresent()) {
                AudioFile userAudio = userAudioOpt.get();
                UserAudioResponse userAudioRes = UserAudioResponse.builder()
                        .id(userAudio.getId())
                        .filePath(userAudio.getFilePath())
                        .source(userAudio.getSource())
                        .voiceId(userAudio.getVoiceId())
                        .voiceName(userAudio.getVoiceName())
                        .speed(userAudio.getSpeed())
                        .timestampsJson(userAudio.getTimestampsJson())
                        .duration(userAudio.getDuration())
                        .createdAt(userAudio.getCreatedAt())
                        .build();

                response.setUserAudio(userAudioRes);
                // Nếu User là VIP và có audio riêng, ưu tiên nạp audio cá nhân
                response.setHasAudio(true);
                response.setAudioUrl(userAudio.getFilePath());
                response.setAudioSource(userAudio.getSource());
                response.setDuration(userAudio.getDuration());
            }

            // 3. Lấy vị trí tiến độ đọc/nghe dở của người dùng
            if (chapter.getStory() != null) {
                readingProgressRepository.findFirstByUserIdAndChapterStoryIdOrderByUpdatedAtDesc(currentUser.getId(), chapter.getStory().getId())
                        .ifPresent(rp -> {
                            if (rp.getChapter() != null && rp.getChapter().getId().equals(chapter.getId())) {
                                response.setLastPosition(rp.getLastPosition());
                            }
                        });
            }
        }

        return response;
    }

    // ---------------------------------------------------------------
    // Admin CRUD
    // ---------------------------------------------------------------
    @Transactional
    public ChapterResponse createChapter(ChapterRequest request) {
        Story story = storyRepository.findById(request.getStoryId())
                .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        Chapter chapter = chapterMapper.toChapter(request);
        chapter.setStory(story);
        if (request.getIsHidden() != null) {
            chapter.setIsHidden(request.getIsHidden());
        }
        Chapter saved = chapterRepository.save(chapter);

        ChapterResponse response = chapterMapper.toChapterResponse(saved);
        response.setIsLocked(false);
        response.setHasAudio(false);
        return response;
    }

    @Transactional
    public ChapterResponse updateChapter(Long id, ChapterRequest request) {
        Chapter chapter = chapterRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        // Kiểm tra xung đột phiên bản (Optimistic Locking) khi nhiều Admin sửa cùng lúc
        if (request.getVersion() != null && !request.getVersion().equals(chapter.getVersion())) {
            throw new AppException(ErrorCode.DATA_CONCURRENCY_CONFLICT);
        }

        chapterMapper.updateChapterFromRequest(request, chapter);
        if (request.getIsHidden() != null) {
            chapter.setIsHidden(request.getIsHidden());
        }
        Chapter updated = chapterRepository.save(chapter);

        ChapterResponse response = chapterMapper.toChapterResponse(updated);
        response.setIsLocked(false);

        Optional<AudioFile> audioOpt = audioFileRepository.findFirstByChapterIdOrderByCreatedAtDesc(updated.getId());
        if (audioOpt.isPresent()) {
            response.setHasAudio(true);
            response.setAudioUrl(audioOpt.get().getFilePath());
            response.setAudioSource(audioOpt.get().getSource());
            response.setDuration(audioOpt.get().getDuration());
        } else {
            response.setHasAudio(false);
        }

        return response;
    }

    @Transactional
    public ChapterResponse uploadAudio(Long id, MultipartFile audioFile) {
        Chapter chapter = chapterRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        if (audioFile != null && !audioFile.isEmpty()) {
            AudioStorageResult result = fileStorageService.storeAudioFileWithResult(audioFile);
            AudioFile audio = AudioFile.builder()
                    .chapter(chapter)
                    .filePath(result.getUrl())
                    .duration(result.getDuration())
                    .source(AudioSource.UPLOAD)
                    .build();
            audioFileRepository.save(audio);
        }

        ChapterResponse response = chapterMapper.toChapterResponse(chapter);
        response.setIsLocked(false);

        Optional<AudioFile> audioOpt = audioFileRepository.findFirstByChapterIdOrderByCreatedAtDesc(chapter.getId());
        if (audioOpt.isPresent()) {
            response.setHasAudio(true);
            response.setAudioUrl(audioOpt.get().getFilePath());
            response.setAudioSource(audioOpt.get().getSource());
            response.setDuration(audioOpt.get().getDuration());
        } else {
            response.setHasAudio(false);
        }

        return response;
    }

    @Transactional
    public void deleteChapter(Long id) {
        Chapter chapter = chapterRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        List<AudioFile> audioFiles = audioFileRepository.findByChapterId(id);
        for (AudioFile audio : audioFiles) {
            fileStorageService.deleteFile(audio.getFilePath());
        }

        entityManager.createQuery("DELETE FROM UserUnlockedChapter u WHERE u.chapter.id = :chapterId")
                .setParameter("chapterId", id).executeUpdate();
        
        entityManager.createQuery("DELETE FROM ReadingProgress r WHERE r.chapter.id = :chapterId")
                .setParameter("chapterId", id).executeUpdate();
                
        entityManager.createQuery("DELETE FROM AudioFile a WHERE a.chapter.id = :chapterId")
                .setParameter("chapterId", id).executeUpdate();

        chapterRepository.delete(chapter);
    }

    // ---------------------------------------------------------------
    // Mở khóa chương bằng Xu
    // ---------------------------------------------------------------
    @Transactional
    public ChapterResponse unlockChapter(Long id, UserPrincipal currentUser) {
        if (currentUser == null) {
            throw new AppException(ErrorCode.LOGIN_REQUIRED);
        }

        Chapter chapter = chapterRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CHAPTER_NOT_FOUND));

        if (chapter.getAccessLevel() != AccessLevel.VIP) {
            // Nếu chương không phải là VIP/PREMIUM, không cần mở khóa
            return getChapterContent(id, currentUser);
        }

        if (currentUser.hasActiveVip()) {
            // Đã là VIP thì không mất xu
            return getChapterContent(id, currentUser);
        }

        // Khóa bản ghi User (Pessimistic Write) để tuần tự hóa các giao dịch xu của cùng 1 user,
        // tránh race condition / lost update khi có nhiều request gửi đồng thời.
        User user = userRepository.findByIdWithLock(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        if (userUnlockedChapterRepository.existsByUserIdAndChapterId(currentUser.getId(), id)) {
            // Đã mua rồi -> trả về idempotent, không trừ xu lại
            return getChapterContent(id, currentUser);
        }

        Integer price = chapter.getPrice() != null ? chapter.getPrice() : 0;
        
        if (user.getCoinBalance() < price) {
            throw new AppException(ErrorCode.INSUFFICIENT_COINS);
        }

        // Trừ xu và lưu lịch sử
        user.setCoinBalance(user.getCoinBalance() - price);
        userRepository.save(user);

        UserUnlockedChapter unlocked = UserUnlockedChapter.builder()
                .user(user)
                .chapter(chapter)
                .pricePaid(price)
                .build();
        userUnlockedChapterRepository.save(unlocked);

        return getChapterContent(id, currentUser);
    }
}
