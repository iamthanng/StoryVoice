package fs.training.storyvoice.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CommentRequest {
    @NotNull(message = "FIELD_REQUIRED")
    private Long storyId;

    @NotNull(message = "FIELD_REQUIRED")
    @Min(value = 1, message = "INVALID_RATING")
    @Max(value = 5, message = "INVALID_RATING")
    private Integer rating;

    @NotBlank(message = "FIELD_REQUIRED")
    @Size(max = 500, message = "FIELD_TOO_LONG")
    private String comment;
}
