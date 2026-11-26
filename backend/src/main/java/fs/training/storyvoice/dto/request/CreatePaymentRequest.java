package fs.training.storyvoice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreatePaymentRequest {
    @NotNull(message = "FIELD_REQUIRED")
    private Long packageId;

    @NotBlank(message = "FIELD_REQUIRED")
    private String returnUrl;

    @NotBlank(message = "FIELD_REQUIRED")
    private String cancelUrl;
}
