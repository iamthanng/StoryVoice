package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.service.StoryStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import fs.training.storyvoice.security.UserPrincipal;

import java.util.List;

@RestController
@RequestMapping("/api/stories")
@RequiredArgsConstructor
@Tag(name = "Client - Thống kê Truyện", description = "APIs thống kê và bảng xếp hạng truyện")
public class StoryStatsController {

    private final StoryStatsService storyStatsService;

    @Operation(summary = "Tăng lượt xem cho truyện")
    @PostMapping("/{id}/view")
    public ResponseEntity<ApiResponse<Void>> incrementView(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        
        // Nếu là Admin thì không tính view
        if (currentUser != null && currentUser.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ADMIN"))) {
            return ResponseEntity.ok(ApiResponse.success(null));
        }

        storyStatsService.incrementView(id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @Operation(summary = "Lấy danh sách top truyện thịnh hành (Trending)")
    @GetMapping("/trending")
    public ResponseEntity<ApiResponse<List<StoryResponse>>> getTrendingStories(
            @RequestParam(defaultValue = "day") String period,
            @RequestParam(defaultValue = "10") int limit) {
        
        List<StoryResponse> trendingStories = storyStatsService.getTrendingStories(period, limit);
        return ResponseEntity.ok(ApiResponse.success(trendingStories));
    }
}
