package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.StoryRequest;
import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.entity.Author;
import fs.training.storyvoice.entity.Genre;
import fs.training.storyvoice.entity.Story;
import fs.training.storyvoice.mapper.StoryMapper;
import fs.training.storyvoice.repository.AuthorRepository;
import fs.training.storyvoice.repository.ChapterRepository;
import fs.training.storyvoice.repository.GenreRepository;
import fs.training.storyvoice.repository.StoryRepository;
import fs.training.storyvoice.service.FileStorageService;
import fs.training.storyvoice.service.StoryService;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.enums.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

import fs.training.storyvoice.enums.StoryStatus;
import fs.training.storyvoice.enums.UserRole;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
@RequiredArgsConstructor
public class StoryServiceImpl implements StoryService {

    private final StoryRepository storyRepository;
    private final GenreRepository genreRepository;
    private final AuthorRepository authorRepository;
    private final ChapterRepository chapterRepository;
    private final StoryMapper storyMapper;
    private final FileStorageService fileStorageService;

    @PersistenceContext
    private EntityManager entityManager;

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(UserRole.ROLE_ADMIN.name()));
    }

    @Transactional(readOnly = true)
    public Page<StoryResponse> getStories(Long genreId, Long authorId, String keyword, Pageable pageable) {
        boolean isAdmin = isCurrentUserAdmin();
        Page<Story> stories;

        if (isAdmin) {
            if (StringUtils.hasText(keyword)) {
                stories = storyRepository.searchStories(keyword.trim(), pageable);
            } else if (genreId != null) {
                stories = storyRepository.findByGenreId(genreId, pageable);
            } else if (authorId != null) {
                stories = storyRepository.findByAuthorId(authorId, pageable);
            } else {
                stories = storyRepository.findAll(pageable);
            }
        } else {
            // Độc giả chỉ xem các truyện không bị Ẩn (status != HIDDEN)
            if (StringUtils.hasText(keyword)) {
                stories = storyRepository.searchPublicStories(keyword.trim(), StoryStatus.HIDDEN, pageable);
            } else if (genreId != null) {
                stories = storyRepository.findByGenreIdAndStatusNot(genreId, StoryStatus.HIDDEN, pageable);
            } else if (authorId != null) {
                stories = storyRepository.findByAuthorIdAndStatusNot(authorId, StoryStatus.HIDDEN, pageable);
            } else {
                stories = storyRepository.findByStatusNot(StoryStatus.HIDDEN, pageable);
            }
        }

        return stories.map(story -> {
            StoryResponse response = storyMapper.toStoryResponse(story);
            long count = isAdmin
                    ? chapterRepository.countByStoryId(story.getId())
                    : chapterRepository.countByStoryIdAndIsHiddenFalse(story.getId());
            response.setTotalChapters(count);
            return response;
        });
    }

    @Transactional(readOnly = true)
    public StoryResponse getStoryById(Long id) {
        boolean isAdmin = isCurrentUserAdmin();
        Story story = isAdmin
                ? storyRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND))
                : storyRepository.findByIdAndStatusNot(id, StoryStatus.HIDDEN).orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        StoryResponse response = storyMapper.toStoryResponse(story);
        long count = isAdmin
                ? chapterRepository.countByStoryId(story.getId())
                : chapterRepository.countByStoryIdAndIsHiddenFalse(story.getId());
        response.setTotalChapters(count);
        return response;
    }

    @Transactional
    public StoryResponse createStory(StoryRequest request) {
        Author author = authorRepository.findById(request.getAuthorId())
                .orElseThrow(() -> new AppException(ErrorCode.AUTHOR_NOT_FOUND));
        Genre genre = genreRepository.findById(request.getGenreId())
                .orElseThrow(() -> new AppException(ErrorCode.GENRE_NOT_FOUND));

        Story story = storyMapper.toStory(request);
        story.setAuthor(author);
        story.setGenre(genre);

        // File upload is handled via a separate API

        Story savedStory = storyRepository.save(story);
        StoryResponse response = storyMapper.toStoryResponse(savedStory);
        response.setTotalChapters(0L);
        return response;
    }

    @Transactional
    public StoryResponse updateStory(Long id, StoryRequest request) {
        Story story = storyRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        // Kiểm tra xung đột phiên bản (Optimistic Locking) khi nhiều Admin sửa cùng lúc
        if (request.getVersion() != null && !request.getVersion().equals(story.getVersion())) {
            throw new AppException(ErrorCode.DATA_CONCURRENCY_CONFLICT);
        }

        Author author = authorRepository.findById(request.getAuthorId())
                .orElseThrow(() -> new AppException(ErrorCode.AUTHOR_NOT_FOUND));
        Genre genre = genreRepository.findById(request.getGenreId())
                .orElseThrow(() -> new AppException(ErrorCode.GENRE_NOT_FOUND));

        storyMapper.updateStoryFromRequest(request, story);
        story.setAuthor(author);
        story.setGenre(genre);

        // Cover image update is handled via a separate API

        Story updatedStory = storyRepository.save(story);
        StoryResponse response = storyMapper.toStoryResponse(updatedStory);
        response.setTotalChapters(chapterRepository.countByStoryId(updatedStory.getId()));
        return response;
    }

    @Transactional
    public StoryResponse uploadCoverImage(Long id, MultipartFile coverImage) {
        Story story = storyRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        if (coverImage != null && !coverImage.isEmpty()) {
            if (StringUtils.hasText(story.getCoverImage())) {
                fileStorageService.deleteFile(story.getCoverImage());
            }
            String newImagePath = fileStorageService.storeCoverImage(coverImage);
            story.setCoverImage(newImagePath);
            storyRepository.save(story);
        }
        
        StoryResponse response = storyMapper.toStoryResponse(story);
        response.setTotalChapters(chapterRepository.countByStoryId(story.getId()));
        return response;
    }

    @Transactional
    public void deleteStory(Long id) {
        Story story = storyRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        if (StringUtils.hasText(story.getCoverImage())) {
            fileStorageService.deleteFile(story.getCoverImage());
        }

        // Delete all related records manually to prevent foreign key constraint violations
        List<Long> chapterIds = entityManager.createQuery("SELECT c.id FROM Chapter c WHERE c.story.id = :storyId", Long.class)
                .setParameter("storyId", id)
                .getResultList();

        if (!chapterIds.isEmpty()) {
            entityManager.createQuery("DELETE FROM UserUnlockedChapter u WHERE u.chapter.id IN :chapterIds")
                    .setParameter("chapterIds", chapterIds).executeUpdate();
            
            entityManager.createQuery("DELETE FROM ReadingProgress r WHERE r.chapter.id IN :chapterIds")
                    .setParameter("chapterIds", chapterIds).executeUpdate();
            
            List<String> audioPaths = entityManager.createQuery("SELECT a.filePath FROM AudioFile a WHERE a.chapter.id IN :chapterIds", String.class)
                    .setParameter("chapterIds", chapterIds).getResultList();
            for (String path : audioPaths) {
                fileStorageService.deleteFile(path);
            }
            
            entityManager.createQuery("DELETE FROM AudioFile a WHERE a.chapter.id IN :chapterIds")
                    .setParameter("chapterIds", chapterIds).executeUpdate();
            
            entityManager.createQuery("DELETE FROM Chapter c WHERE c.story.id = :storyId")
                    .setParameter("storyId", id).executeUpdate();
        }

        entityManager.createQuery("DELETE FROM StoryStats s WHERE s.story.id = :storyId")
                .setParameter("storyId", id).executeUpdate();
                
        entityManager.createQuery("DELETE FROM RatingComment c WHERE c.story.id = :storyId")
                .setParameter("storyId", id).executeUpdate();
                
        entityManager.createQuery("DELETE FROM Favorite f WHERE f.story.id = :storyId")
                .setParameter("storyId", id).executeUpdate();

        storyRepository.delete(story);
    }
}
