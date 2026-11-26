package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.response.StoryResponse;
import fs.training.storyvoice.entity.Story;
import fs.training.storyvoice.entity.StoryStats;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.mapper.StoryMapper;
import fs.training.storyvoice.repository.StoryRepository;
import fs.training.storyvoice.repository.StoryStatsRepository;
import fs.training.storyvoice.service.StoryStatsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class StoryStatsServiceImpl implements StoryStatsService {

    private final StoryStatsRepository storyStatsRepository;
    private final StoryRepository storyRepository;
    private final StoryMapper storyMapper;

    @Override
    @Transactional
    public void incrementView(Long storyId) {
        LocalDate today = LocalDate.now();
        Optional<StoryStats> existing = storyStatsRepository.findByStoryIdAndViewDate(storyId, today);
        
        if (existing.isPresent()) {
            StoryStats stats = existing.get();
            stats.setViewCount(stats.getViewCount() + 1);
            // No need to save manually because of @Transactional and dirty checking
        } else {
            Story story = storyRepository.findById(storyId)
                    .orElseThrow(() -> new AppException(ErrorCode.STORY_NOT_FOUND));
            
            StoryStats newStats = StoryStats.builder()
                    .story(story)
                    .viewDate(today)
                    .viewCount(1L)
                    .build();
            storyStatsRepository.save(newStats);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<StoryResponse> getTrendingStories(String period, int limit) {
        LocalDate startDate;
        LocalDate today = LocalDate.now();
        
        switch (period != null ? period.toLowerCase() : "day") {
            case "week":
                startDate = today.minusDays(7);
                break;
            case "month":
                startDate = today.minusDays(30);
                break;
            case "day":
            default:
                startDate = today;
                break;
        }

        List<Long> trendingStoryIds = storyStatsRepository.findTrendingStoryIds(startDate, PageRequest.of(0, limit));
        
        return trendingStoryIds.stream()
                .map(id -> storyRepository.findById(id))
                .filter(Optional::isPresent)
                .map(opt -> storyMapper.toStoryResponse(opt.get()))
                .collect(Collectors.toList());
    }
}
