package fs.training.storyvoice.controller;

import fs.training.storyvoice.dto.request.TtsGenerateRequest;
import fs.training.storyvoice.dto.response.ApiResponse;
import fs.training.storyvoice.dto.response.ChapterResponse;
import fs.training.storyvoice.dto.response.UserAudioResponse;
import fs.training.storyvoice.dto.response.VoiceResponse;
import fs.training.storyvoice.security.UserPrincipal;
import fs.training.storyvoice.service.AudioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Client - Audio & TTS", description = "APIs nghe audio, chọn giọng đọc ElevenLabs, gọi TTS AI cá nhân hóa")
public class AudioController {

    private final AudioService audioService;

    @Operation(summary = "Lấy danh sách các giọng đọc ElevenLabs có hỗ trợ nghe thử Preview")
    @GetMapping("/audio/voices")
    public ResponseEntity<ApiResponse<List<VoiceResponse>>> getVoices(
            @RequestParam(required = false, defaultValue = "false") boolean refresh) {
        List<VoiceResponse> voices = audioService.getAvailableVoices(refresh);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách giọng đọc thành công", voices));
    }

    @Operation(summary = "Lấy thông tin Audio cá nhân của người dùng cho chương cụ thể")
    @GetMapping("/chapters/{chapterId}/user-audio")
    public ResponseEntity<ApiResponse<UserAudioResponse>> getUserAudio(
            @PathVariable Long chapterId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        UserAudioResponse response = audioService.getUserAudioForChapter(chapterId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Lấy audio cá nhân thành công", response));
    }

    @Operation(summary = "Tạo Audio AI cá nhân hóa (Dành riêng cho VIP) với Voice và Speed tự chọn")
    @PostMapping("/chapters/{chapterId}/tts")
    public ResponseEntity<ApiResponse<ChapterResponse>> generateOrGetTts(
            @PathVariable Long chapterId,
            @RequestBody(required = false) TtsGenerateRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        ChapterResponse response = audioService.generateOrGetUserTtsAudio(chapterId, request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Lấy file audio TTS cá nhân hóa thành công", response));
    }
}
