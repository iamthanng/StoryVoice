package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.request.CreatePaymentRequest;
import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.payos.type.Webhook;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
@Tag(name = "Client - Giao dịch / Nạp tiền", description = "API liên quan đến thanh toán PayOS")
public class TransactionController {

    private final TransactionService transactionService;

    @Operation(summary = "Tạo link thanh toán PayOS (Checkout URL)")
    @PostMapping("/create-payment-link")
    public ResponseEntity<ApiResponse<String>> createPaymentLink(
            @jakarta.validation.Valid @RequestBody CreatePaymentRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        String checkoutUrl = transactionService.createPaymentLink(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(checkoutUrl));
    }

    @Operation(summary = "Webhook PayOS gọi về khi thanh toán thành công")
    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(@RequestBody Webhook webhookBody) {
        transactionService.handleWebhook(webhookBody);
        return ResponseEntity.ok("ok");
    }

    @Operation(summary = "Lấy danh sách lịch sử giao dịch cá nhân")
    @GetMapping("/my-history")
    public ResponseEntity<ApiResponse<org.springframework.data.domain.Page<fs.training.storyvoice.dto.response.TransactionResponse>>> getMyHistory(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        org.springframework.data.domain.PageRequest pageRequest = org.springframework.data.domain.PageRequest.of(page, size);
        return ResponseEntity.ok(ApiResponse.success(transactionService.getMyTransactions(currentUser, pageRequest)));
    }
}
