package fs.training.storyvoice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoiceResponse {
    private String voiceId;
    private String name;
    private String previewUrl;
    private String category;
    private String description;
    private Map<String, String> labels;
}
