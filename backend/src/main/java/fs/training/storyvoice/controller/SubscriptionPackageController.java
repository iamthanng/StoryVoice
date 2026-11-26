package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.SubscriptionPackageResponse;
import fs.training.storyvoice.service.SubscriptionPackageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Client - Gói nạp", description = "API lấy danh sách các gói nạp VIP và mua Xu")
public class SubscriptionPackageController {

    private final SubscriptionPackageService packageService;

    @Operation(summary = "Lấy danh sách tất cả các gói nạp")
    @GetMapping("/packages")
    public ResponseEntity<ApiResponse<List<SubscriptionPackageResponse>>> getAllPackages() {
        return ResponseEntity.ok(ApiResponse.success(packageService.getAllPackages()));
    }
}
