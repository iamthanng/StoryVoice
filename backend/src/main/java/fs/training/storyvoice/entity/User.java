package fs.training.storyvoice.entity;

import fs.training.storyvoice.enums.UserRole;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @Builder.Default
    @Column(name = "is_vip", nullable = false)
    private Boolean isVip = false;

    @Column(name = "vip_expiration")
    private LocalDateTime vipExpiration;

    @Builder.Default
    @Column(name = "coin_balance", nullable = false)
    private Integer coinBalance = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.isVip == null) {
            this.isVip = false;
        }
        if (this.role == null) {
            this.role = UserRole.ROLE_MEMBER;
        }
        if (this.coinBalance == null) {
            this.coinBalance = 0;
        }
    }
}
