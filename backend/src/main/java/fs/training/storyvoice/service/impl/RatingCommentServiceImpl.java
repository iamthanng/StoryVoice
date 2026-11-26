package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.CommentRequest;
import fs.training.storyvoice.dto.response.CommentResponse;
import fs.training.storyvoice.entity.RatingComment;
import fs.training.storyvoice.entity.Story;
import fs.training.storyvoice.entity.User;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.repository.RatingCommentRepository;
import fs.training.storyvoice.repository.StoryRepository;
import fs.training.storyvoice.repository.UserRepository;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.RatingCommentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class RatingCommentServiceImpl implements RatingCommentService {

    private final RatingCommentRepository ratingCommentRepository;
    private final StoryRepository storyRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public CommentResponse addComment(CommentRequest request, UserPrincipal user) {
        if (user == null) {
            throw new AppException(ErrorCode.LOGIN_REQUIRED);
        }

        User userEntity = userRepository.findById(user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        Story storyEntity = storyRepository.findById(request.getStoryId())
                .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));

        // Check if user already commented, then update it. Otherwise create new.
        Optional<RatingComment> existing = ratingCommentRepository.findByUserIdAndStoryId(user.getId(), request.getStoryId());
        
        RatingComment comment;
        if (existing.isPresent()) {
            comment = existing.get();
            comment.setRating(request.getRating());
            comment.setComment(request.getComment());
        } else {
            comment = RatingComment.builder()
                    .user(userEntity)
                    .story(storyEntity)
                    .rating(request.getRating())
                    .comment(request.getComment())
                    .build();
        }

        RatingComment saved = ratingCommentRepository.save(comment);
        log.info("User {} đã thêm/cập nhật đánh giá cho truyện {}", user.getId(), request.getStoryId());

        return toCommentResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CommentResponse> getStoryComments(Long storyId, Pageable pageable) {
        if (!storyRepository.existsById(storyId)) {
            throw new AppException(ErrorCode.STORY_NOT_FOUND);
        }
        
        Page<RatingComment> comments = ratingCommentRepository.findByStoryIdOrderByCreatedAtDesc(storyId, pageable);
        return comments.map(this::toCommentResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Double getAverageRating(Long storyId) {
        Double avg = ratingCommentRepository.getAverageRatingByStoryId(storyId);
        return avg != null ? avg : 0.0;
    }

    private CommentResponse toCommentResponse(RatingComment rc) {
        return CommentResponse.builder()
                .id(rc.getId())
                .userId(rc.getUser().getId())
                .username(rc.getUser().getUsername())
                .rating(rc.getRating())
                .comment(rc.getComment())
                .createdAt(rc.getCreatedAt())
                .build();
    }
}
