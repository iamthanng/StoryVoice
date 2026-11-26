package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.CreatePaymentRequest;
import fs.training.storyvoice.entity.SubscriptionPackage;
import fs.training.storyvoice.entity.Transaction;
import fs.training.storyvoice.entity.User;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.enums.PackageType;
import fs.training.storyvoice.enums.TransactionStatus;
import fs.training.storyvoice.exception.AppException;
import fs.training.storyvoice.repository.SubscriptionPackageRepository;
import fs.training.storyvoice.repository.TransactionRepository;
import fs.training.storyvoice.repository.UserRepository;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.TransactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.payos.PayOS;
import vn.payos.type.CheckoutResponseData;
import vn.payos.type.PaymentData;
import vn.payos.type.Webhook;
import vn.payos.type.WebhookData;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final SubscriptionPackageRepository packageRepository;
    private final UserRepository userRepository;
    private final PayOS payOS;

    @Override
    @Transactional
    public String createPaymentLink(CreatePaymentRequest request, UserPrincipal currentUser) {
        SubscriptionPackage pkg = packageRepository.findById(request.getPackageId())
                .orElseThrow(() -> new AppException(ErrorCode.VALIDATION_FAILED));

        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        Long orderCode = System.currentTimeMillis() / 1000; // Unique order code

        Transaction transaction = Transaction.builder()
                .orderCode(orderCode)
                .user(user)
                .subscriptionPackage(pkg)
                .amountVnd(pkg.getPriceVnd())
                .status(TransactionStatus.PENDING)
                .build();
        
        transactionRepository.save(transaction);

        String description = "Nạp " + pkg.getName();
        if (description.length() > 25) {
            description = description.substring(0, 25);
        }

        PaymentData paymentData = PaymentData.builder()
                .orderCode(orderCode)
                .amount(pkg.getPriceVnd())
                .description(description)
                .returnUrl(request.getReturnUrl())
                .cancelUrl(request.getCancelUrl())
                .build();

        try {
            CheckoutResponseData data = payOS.createPaymentLink(paymentData);
            return data.getCheckoutUrl();
        } catch (Exception e) {
            log.error("Error creating PayOS payment link: ", e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }

    @Override
    @Transactional
    public void handleWebhook(Webhook webhookBody) {
        try {
            WebhookData data = payOS.verifyPaymentWebhookData(webhookBody);
            
            if ("00".equals(data.getCode()) || "success".equalsIgnoreCase(data.getCode())) {
                Long orderCode = data.getOrderCode();
                Transaction transaction = transactionRepository.findByOrderCode(orderCode)
                        .orElse(null);
                
                if (transaction != null && transaction.getStatus() == TransactionStatus.PENDING) {
                    transaction.setStatus(TransactionStatus.SUCCESS);
                    transactionRepository.save(transaction);
                    
                    User user = userRepository.findByIdWithLock(transaction.getUser().getId())
                            .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
                    SubscriptionPackage pkg = transaction.getSubscriptionPackage();
                    
                    if (pkg.getType() == PackageType.VIP) {
                        LocalDateTime now = LocalDateTime.now();
                        if (user.getVipExpiration() == null || user.getVipExpiration().isBefore(now)) {
                            user.setVipExpiration(now.plusDays(pkg.getDurationDays()));
                        } else {
                            user.setVipExpiration(user.getVipExpiration().plusDays(pkg.getDurationDays()));
                        }
                    } else if (pkg.getType() == PackageType.COIN) {
                        user.setCoinBalance(user.getCoinBalance() + pkg.getCoinAmount());
                    }
                    userRepository.save(user);
                    log.info("Successfully processed webhook for order {}", orderCode);
                }
            }
        } catch (Exception e) {
            log.error("Error verifying webhook data: ", e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }
    @Override
    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<fs.training.storyvoice.dto.response.TransactionResponse> getAllTransactions(org.springframework.data.domain.Pageable pageable) {
        return transactionRepository.findAll(pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<fs.training.storyvoice.dto.response.TransactionResponse> getMyTransactions(UserPrincipal currentUser, org.springframework.data.domain.Pageable pageable) {
        return transactionRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId(), pageable).map(this::toResponse);
    }

    private fs.training.storyvoice.dto.response.TransactionResponse toResponse(Transaction transaction) {
        return fs.training.storyvoice.dto.response.TransactionResponse.builder()
                .id(transaction.getId())
                .orderCode(transaction.getOrderCode())
                .userId(transaction.getUser() != null ? transaction.getUser().getId() : null)
                .username(transaction.getUser() != null ? transaction.getUser().getUsername() : null)
                .packageId(transaction.getSubscriptionPackage() != null ? transaction.getSubscriptionPackage().getId() : null)
                .packageName(transaction.getSubscriptionPackage() != null ? transaction.getSubscriptionPackage().getName() : null)
                .amount(transaction.getAmountVnd())
                .status(transaction.getStatus().name())
                .createdAt(transaction.getCreatedAt())
                .updatedAt(transaction.getUpdatedAt())
                .build();
    }
}
