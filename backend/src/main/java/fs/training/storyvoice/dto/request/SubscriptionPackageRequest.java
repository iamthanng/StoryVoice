package fs.training.storyvoice.dto.request;

import fs.training.storyvoice.enums.PackageType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SubscriptionPackageRequest {
    
    @NotBlank(message = "FIELD_REQUIRED")
    private String name;
    
    private String description;
    
    @NotNull(message = "FIELD_REQUIRED")
    @Min(value = 0, message = "INVALID_DATA")
    private Integer price;
    
    @NotNull(message = "FIELD_REQUIRED")
    private PackageType type;
    
    // Dành cho gói VIP
    private Integer durationDays;
    
    // Dành cho gói mua Xu
    private Integer coinAmount;
    
    @NotNull(message = "FIELD_REQUIRED")
    private Boolean isActive;
}
