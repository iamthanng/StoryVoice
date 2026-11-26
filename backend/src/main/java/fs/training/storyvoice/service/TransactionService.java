package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.request.CreatePaymentRequest;
import fs.training.storyvoice.security.UserPrincipal;
import vn.payos.type.Webhook;
import vn.payos.type.WebhookData;

public interface TransactionService {
    String createPaymentLink(CreatePaymentRequest request, UserPrincipal currentUser);
    void handleWebhook(Webhook webhookBody);
    
    org.springframework.data.domain.Page<fs.training.storyvoice.dto.response.TransactionResponse> getAllTransactions(org.springframework.data.domain.Pageable pageable);
    org.springframework.data.domain.Page<fs.training.storyvoice.dto.response.TransactionResponse> getMyTransactions(UserPrincipal currentUser, org.springframework.data.domain.Pageable pageable);
}
