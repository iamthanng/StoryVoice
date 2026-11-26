package fs.training.storyvoice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AudioStorageResult {
    private String url;
    private Integer duration; // Thời lượng audio (giây)
}
