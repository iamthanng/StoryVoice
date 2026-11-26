package fs.training.storyvoice.dto.response;

import fs.training.storyvoice.enums.AudioSource;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserAudioResponse {
    private Long id;
    private String filePath;
    private AudioSource source;
    private String voiceId;
    private String voiceName;
    private Float speed;
    private String timestampsJson;
    private Integer duration;
    private LocalDateTime createdAt;
}
