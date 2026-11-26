package fs.training.storyvoice.dto.response;

import fs.training.storyvoice.enums.PackageType;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SubscriptionPackageResponse {
    private Long id;
    private String name;
    private String description;
    private PackageType type;
    private Integer durationDays;
    private Integer coinAmount;
    private Integer priceVnd;
    private Boolean isActive;
}
