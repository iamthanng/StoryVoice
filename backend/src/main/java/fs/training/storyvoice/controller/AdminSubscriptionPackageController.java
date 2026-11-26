package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.request.SubscriptionPackageRequest;
import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.SubscriptionPackageResponse;
import fs.training.storyvoice.service.SubscriptionPackageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/packages")
@RequiredArgsConstructor
@Tag(name = "Admin - Quản lý Gói nạp", description = "APIs quản lý các gói VIP và Xu cho Admin")
public class AdminSubscriptionPackageController {

    private final SubscriptionPackageService packageService;

    @Operation(summary = "Lấy danh sách tất cả các gói nạp (Admin)")
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<List<SubscriptionPackageResponse>>> getAllPackagesAdmin() {
        return ResponseEntity.ok(ApiResponse.success(packageService.getAllPackagesAdmin()));
    }

    @Operation(summary = "Tạo mới gói nạp")
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> createPackage(
            @Valid @RequestBody SubscriptionPackageRequest request) {
        return ResponseEntity.ok(ApiResponse.success(packageService.createPackage(request)));
    }

    @Operation(summary = "Cập nhật thông tin gói nạp")
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> updatePackage(
            @PathVariable Long id,
            @Valid @RequestBody SubscriptionPackageRequest request) {
        return ResponseEntity.ok(ApiResponse.success(packageService.updatePackage(id, request)));
    }

    @Operation(summary = "Xóa gói nạp")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deletePackage(@PathVariable Long id) {
        packageService.deletePackage(id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
