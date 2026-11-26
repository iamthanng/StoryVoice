package fs.training.storyvoice.entity;

import fs.training.storyvoice.enums.PackageType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "packages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubscriptionPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PackageType type;

    // Chỉ dùng cho gói VIP (Số ngày VIP được cộng)
    @Column(name = "duration_days")
    private Integer durationDays;

    // Chỉ dùng cho gói Xu (Số Xu được cộng)
    @Column(name = "coin_amount")
    private Integer coinAmount;

    // Giá tiền VND (Mệnh giá thực tế)
    @Column(name = "price_vnd", nullable = false)
    private Integer priceVnd;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
