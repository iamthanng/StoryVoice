package fs.training.storyvoice.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TtsGenerateRequest {
    private String voiceId;
    private String voiceName;
    private Float speed;
}
