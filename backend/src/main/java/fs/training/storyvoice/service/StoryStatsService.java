package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.response.StoryResponse;

import java.util.List;

public interface StoryStatsService {
    
    void incrementView(Long storyId);
    
    List<StoryResponse> getTrendingStories(String period, int limit);
}
