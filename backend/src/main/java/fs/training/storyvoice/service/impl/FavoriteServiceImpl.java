package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.entity.Favorite;
import fs.training.storyvoice.entity.Story;
import fs.training.storyvoice.entity.User;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.mapper.StoryMapper;
import fs.training.storyvoice.repository.FavoriteRepository;
import fs.training.storyvoice.repository.StoryRepository;
import fs.training.storyvoice.repository.UserRepository;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.FavoriteService;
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
public class FavoriteServiceImpl implements FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final StoryRepository storyRepository;
    private final UserRepository userRepository;
    private final StoryMapper storyMapper;

    @Override
    @Transactional
    public boolean toggleFavorite(Long storyId, UserPrincipal user) {
        if (user == null) {
            throw new AppException(ErrorCode.LOGIN_REQUIRED);
        }

        Optional<Favorite> existingFavorite = favoriteRepository.findByUserIdAndStoryId(user.getId(), storyId);
        
        if (existingFavorite.isPresent()) {
            favoriteRepository.deleteByUserIdAndStoryId(user.getId(), storyId);
            log.info("User {} bỏ yêu thích truyện {}", user.getId(), storyId);
            return false;
        } else {
            User userEntity = userRepository.findById(user.getId())
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
            Story storyEntity = storyRepository.findById(storyId)
                    .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));
            
            Favorite favorite = Favorite.builder()
                    .user(userEntity)
                    .story(storyEntity)
                    .build();
            favoriteRepository.save(favorite);
            log.info("User {} thêm yêu thích truyện {}", user.getId(), storyId);
            return true;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isFavorite(Long storyId, UserPrincipal user) {
        if (user == null) return false;
        return favoriteRepository.existsByUserIdAndStoryId(user.getId(), storyId);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<StoryResponse> getUserFavorites(UserPrincipal user, Pageable pageable) {
        if (user == null) {
            throw new AppException(ErrorCode.LOGIN_REQUIRED);
        }
        
        Page<Favorite> favorites = favoriteRepository.findByUserId(user.getId(), pageable);
        return favorites.map(fav -> storyMapper.toStoryResponse(fav.getStory()));
    }
}
