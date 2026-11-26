package fs.training.storyvoice.service.impl;

import fs.training.storyvoice.dto.request.SubscriptionPackageRequest;
import fs.training.storyvoice.entity.SubscriptionPackage;
import fs.training.storyvoice.enums.ErrorCode;
import fs.training.storyvoice.exception.AppException;

import fs.training.storyvoice.dto.response.SubscriptionPackageResponse;
import fs.training.storyvoice.repository.SubscriptionPackageRepository;
import fs.training.storyvoice.service.SubscriptionPackageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SubscriptionPackageServiceImpl implements SubscriptionPackageService {

    private final SubscriptionPackageRepository packageRepository;

    @Override
    @Transactional(readOnly = true)
    public List<SubscriptionPackageResponse> getAllPackages() {
        return packageRepository.findAll().stream()
                .filter(pkg -> pkg.getIsActive() != null && pkg.getIsActive())
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubscriptionPackageResponse> getAllPackagesAdmin() {
        return packageRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public SubscriptionPackageResponse createPackage(SubscriptionPackageRequest request) {
        SubscriptionPackage pkg = SubscriptionPackage.builder()
                .name(request.getName())
                .description(request.getDescription())
                .type(request.getType())
                .durationDays(request.getDurationDays())
                .coinAmount(request.getCoinAmount())
                .priceVnd(request.getPrice())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();
        
        return toResponse(packageRepository.save(pkg));
    }

    @Override
    @Transactional
    public SubscriptionPackageResponse updatePackage(Long id, SubscriptionPackageRequest request) {
        SubscriptionPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION)); // TODO Add specific ErrorCode

        pkg.setName(request.getName());
        pkg.setDescription(request.getDescription());
        pkg.setType(request.getType());
        pkg.setDurationDays(request.getDurationDays());
        pkg.setCoinAmount(request.getCoinAmount());
        pkg.setPriceVnd(request.getPrice());
        pkg.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);

        return toResponse(packageRepository.save(pkg));
    }

    @Override
    @Transactional
    public void deletePackage(Long id) {
        SubscriptionPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION));
        
        packageRepository.delete(pkg);
    }
    
    private SubscriptionPackageResponse toResponse(SubscriptionPackage pkg) {
        return SubscriptionPackageResponse.builder()
                .id(pkg.getId())
                .name(pkg.getName())
                .description(pkg.getDescription())
                .type(pkg.getType())
                .durationDays(pkg.getDurationDays())
                .coinAmount(pkg.getCoinAmount())
                .priceVnd(pkg.getPriceVnd())
                .isActive(pkg.getIsActive())
                .build();
    }
}
