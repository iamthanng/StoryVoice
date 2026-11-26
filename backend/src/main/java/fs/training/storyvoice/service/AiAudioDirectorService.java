package fs.training.storyvoice.service;

public interface AiAudioDirectorService {
    /**
     * Đóng vai trò Đạo Diễn Âm Thanh AI: Phân tích ngữ cảnh chương trước và nội dung chương hiện tại,
     * tự động gắn các thẻ biểu cảm âm thanh ElevenLabs (như [chuckles], [sighs], [whispers], [gasp], <break time="1s"/>)
     * vào các đoạn hội thoại đắt giá trước khi gửi sang TTS.
     *
     * @param currentContent Nội dung chương hiện tại cần đọc
     * @param prevContext Tóm tắt hoặc nội dung chương trước làm ngữ cảnh
     * @return Văn bản kịch bản đã được gắn thẻ biểu cảm
     */
    String directAudioScript(String currentContent, String prevContext);
}
