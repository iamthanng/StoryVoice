package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.request.CommentRequest;
import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.CommentResponse;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.RatingCommentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Client - Đánh giá và Bình luận", description = "APIs đánh giá sao và bình luận cho truyện")
public class RatingCommentController {

    private final RatingCommentService ratingCommentService;

    @Operation(summary = "Lấy danh sách bình luận của một truyện")
    @GetMapping("/stories/{storyId}/comments")
    public ResponseEntity<ApiResponse<Page<CommentResponse>>> getStoryComments(
            @PathVariable Long storyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        Pageable pageable = PageRequest.of(page, size);
        Page<CommentResponse> comments = ratingCommentService.getStoryComments(storyId, pageable);
        return ResponseEntity.ok(ApiResponse.success(comments));
    }

    @Operation(summary = "Lấy điểm đánh giá trung bình của một truyện")
    @GetMapping("/stories/{storyId}/rating")
    public ResponseEntity<ApiResponse<Double>> getAverageRating(
            @PathVariable Long storyId) {
        Double avg = ratingCommentService.getAverageRating(storyId);
        return ResponseEntity.ok(ApiResponse.success(avg));
    }

    @Operation(summary = "Thêm hoặc Cập nhật đánh giá & bình luận")
    @PostMapping("/comments")
    public ResponseEntity<ApiResponse<CommentResponse>> addComment(
            @Valid @RequestBody CommentRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        
        CommentResponse response = ratingCommentService.addComment(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Đánh giá thành công", response));
    }
}
