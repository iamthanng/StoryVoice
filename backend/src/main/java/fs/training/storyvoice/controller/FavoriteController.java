package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.FavoriteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
@Tag(name = "Client - Truyện Yêu Thích", description = "APIs quản lý danh sách truyện yêu thích của User")
public class FavoriteController {

    private final FavoriteService favoriteService;

    @Operation(summary = "Thêm hoặc Bỏ yêu thích một truyện (Toggle)")
    @PostMapping("/{storyId}")
    public ResponseEntity<ApiResponse<Boolean>> toggleFavorite(
            @PathVariable Long storyId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        boolean isFavorite = favoriteService.toggleFavorite(storyId, currentUser);
        return ResponseEntity.ok(ApiResponse.success(
                isFavorite ? "Đã thêm vào mục Yêu thích" : "Đã gỡ khỏi mục Yêu thích", 
                isFavorite));
    }

    @Operation(summary = "Kiểm tra xem truyện đã được yêu thích chưa")
    @GetMapping("/{storyId}/status")
    public ResponseEntity<ApiResponse<Boolean>> checkFavoriteStatus(
            @PathVariable Long storyId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(ApiResponse.success(favoriteService.isFavorite(storyId, currentUser)));
    }

    @Operation(summary = "Lấy danh sách truyện yêu thích của User")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StoryResponse>>> getUserFavorites(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<StoryResponse> favorites = favoriteService.getUserFavorites(currentUser, pageable);
        
        return ResponseEntity.ok(ApiResponse.success(favorites));
    }
}
