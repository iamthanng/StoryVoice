package fs.training.storyvoice.service;

import fs.training.storyvoice.dto.response.AudioStorageResult;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {
    String storeCoverImage(MultipartFile file);
    String storeAudioFile(MultipartFile file);
    AudioStorageResult storeAudioFileWithResult(MultipartFile file);
    String storeTtsAudioBytes(byte[] audioBytes, String filename);
    AudioStorageResult storeTtsAudioBytesWithResult(byte[] audioBytes, String filename);
    void deleteFile(String fileUrl);
}
