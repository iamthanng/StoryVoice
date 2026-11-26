package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.request.SubscriptionPackageRequest;
import fs.training.storyvoice.dto.response.SubscriptionPackageResponse;
import java.util.List;

public interface SubscriptionPackageService {
    List<SubscriptionPackageResponse> getAllPackages();
    
    // Admin features
    List<SubscriptionPackageResponse> getAllPackagesAdmin();
    SubscriptionPackageResponse createPackage(SubscriptionPackageRequest request);
    SubscriptionPackageResponse updatePackage(Long id, SubscriptionPackageRequest request);
    void deletePackage(Long id);
}
