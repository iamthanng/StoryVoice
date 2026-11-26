package fs.training.storyvoice.repository;

import fs.training.storyvoice.entity.StoryStats;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface StoryStatsRepository extends JpaRepository<StoryStats, Long> {

    Optional<StoryStats> findByStoryIdAndViewDate(Long storyId, LocalDate viewDate);

    @Query("SELECT s.story.id FROM StoryStats s WHERE s.viewDate >= :startDate GROUP BY s.story.id ORDER BY SUM(s.viewCount) DESC")
    List<Long> findTrendingStoryIds(@Param("startDate") LocalDate startDate, Pageable pageable);
}
