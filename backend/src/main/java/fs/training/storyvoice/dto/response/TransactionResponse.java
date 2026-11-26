package fs.training.storyvoice.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class TransactionResponse {
    private Long id;
    private Long orderCode; // payos order code
    private Long userId;
    private String username;
    private Long packageId;
    private String packageName;
    private Integer amount;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
