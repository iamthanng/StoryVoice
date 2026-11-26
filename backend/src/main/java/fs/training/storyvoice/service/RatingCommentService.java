package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.request.CommentRequest;
import fs.training.storyvoice.dto.response.CommentResponse;
import fs.training.storyvoice.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface RatingCommentService {
    
    CommentResponse addComment(CommentRequest request, UserPrincipal user);
    
    Page<CommentResponse> getStoryComments(Long storyId, Pageable pageable);
    
    Double getAverageRating(Long storyId);
}
