package fs.training.storyvoice.util;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;

@Slf4j
public class AudioDurationUtil {

    private static final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Trích xuất thời lượng (giây) từ alignmentJson của ElevenLabs TTS.
     */
    public static Integer extractDurationFromAlignment(String alignmentJson) {
        if (alignmentJson == null || alignmentJson.isBlank()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(alignmentJson);
            JsonNode endTimes = root.get("character_end_times_seconds");
            if (endTimes != null && endTimes.isArray() && !endTimes.isEmpty()) {
                double maxEnd = 0.0;
                for (JsonNode node : endTimes) {
                    if (node.isNumber() && node.asDouble() > maxEnd) {
                        maxEnd = node.asDouble();
                    }
                }
                if (maxEnd > 0) {
                    return (int) Math.round(maxEnd);
                }
            }
        } catch (Exception e) {
            log.warn("Không thể trích xuất duration từ alignmentJson: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Ước tính / Trích xuất thời lượng (giây) của file âm thanh MP3.
     */
    public static Integer extractMp3Duration(File file) {
        if (file == null || !file.exists() || file.length() == 0) {
            return null;
        }

        try (InputStream is = new FileInputStream(file)) {
            byte[] header = new byte[10];
            int read = is.read(header);
            if (read < 10) return null;

            int id3Size = 0;
            // Kiểm tra ID3v2 Tag
            if (header[0] == 'I' && header[1] == 'D' && header[2] == '3') {
                id3Size = ((header[6] & 0x7F) << 21)
                        | ((header[7] & 0x7F) << 14)
                        | ((header[8] & 0x7F) << 7)
                        | (header[9] & 0x7F);
                id3Size += 10; // Bao gồm 10 bytes header ID3
            }

            long audioDataSize = file.length() - id3Size;
            if (audioDataSize <= 0) {
                audioDataSize = file.length();
            }

            // Mặc định bitrate chuẩn thông dụng là 128 kbps (16 KB/s)
            // Có thể scan frame header đầu tiên để lấy bitrate chính xác nếu có
            int bitrate = getFirstMp3FrameBitrate(file, id3Size);
            if (bitrate <= 0) {
                bitrate = 128; // kbps
            }

            long durationSeconds = (audioDataSize * 8) / (bitrate * 1000L);
            return (int) Math.max(1, durationSeconds);
        } catch (Exception e) {
            log.warn("Không thể đọc thời lượng file MP3 '{}': {}", file.getName(), e.getMessage());
            // Fallback ước lượng theo 128kbps
            return (int) Math.max(1, file.length() / 16000);
        }
    }

    private static int getFirstMp3FrameBitrate(File file, int offset) {
        try (FileInputStream fis = new FileInputStream(file)) {
            if (offset > 0) {
                long skipped = fis.skip(offset);
                if (skipped < offset) return 128;
            }

            byte[] buffer = new byte[4096];
            int bytesRead = fis.read(buffer);
            if (bytesRead < 4) return 128;

            for (int i = 0; i < bytesRead - 3; i++) {
                // Frame sync: 11 bits 1s (0xFF & 0xE0)
                if ((buffer[i] & 0xFF) == 0xFF && (buffer[i + 1] & 0xE0) == 0xE0) {
                    int version = (buffer[i + 1] >> 3) & 0x03; // MPEG-1: 3 (11)
                    int layer = (buffer[i + 1] >> 1) & 0x03;   // Layer III: 1 (01)
                    int bitrateIndex = (buffer[i + 2] >> 4) & 0x0F;

                    if (version == 3 && layer == 1 && bitrateIndex > 0 && bitrateIndex < 15) {
                        int[] bitratesMpeg1Layer3 = {0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320};
                        return bitratesMpeg1Layer3[bitrateIndex];
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return 128;
    }
}
