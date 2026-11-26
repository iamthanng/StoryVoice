package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface FavoriteService {
    
    /**
     * Toggle trạng thái Yêu thích của một truyện.
     * Nếu đã yêu thích thì bỏ, nếu chưa thì thêm vào.
     * @return true nếu đang yêu thích (sau khi toggle), false nếu đã bỏ.
     */
    boolean toggleFavorite(Long storyId, UserPrincipal user);
    
    /**
     * Kiểm tra xem user hiện tại có đang yêu thích truyện này không.
     */
    boolean isFavorite(Long storyId, UserPrincipal user);
    
    /**
     * Lấy danh sách truyện yêu thích của user.
     */
    Page<StoryResponse> getUserFavorites(UserPrincipal user, Pageable pageable);
}
