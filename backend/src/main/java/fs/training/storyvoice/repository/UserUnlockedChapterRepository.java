package fs.training.storyvoice.repository;

import fs.training.storyvoice.entity.UserUnlockedChapter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserUnlockedChapterRepository extends JpaRepository<UserUnlockedChapter, Long> {
    Optional<UserUnlockedChapter> findByUserIdAndChapterId(Long userId, Long chapterId);
    boolean existsByUserIdAndChapterId(Long userId, Long chapterId);
}
