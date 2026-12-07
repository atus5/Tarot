package vn.latrang.tarot.reading;

import java.util.List;

public enum ReadingTopic {
    GENERAL("Quá khứ", "Hiện tại", "Tương lai"),
    LOVE("Điều bạn mong muốn", "Điều cần làm rõ", "Bước tiếp theo"),
    WORK("Điểm tựa của bạn", "Điều cần chú ý", "Hướng đi tiếp theo");

    private final List<String> positions;

    ReadingTopic(String first, String second, String third) {
        this.positions = List.of(first, second, third);
    }

    public List<String> positions() {
        return positions;
    }
}
