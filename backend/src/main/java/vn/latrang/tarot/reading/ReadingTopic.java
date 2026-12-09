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

    String summarizeGuidance(String firstFocus, String action, String lastFocus) {
        var template = switch (this) {
            case GENERAL -> "Hãy nhìn lại xem %s đã ảnh hưởng thế nào đến chuyện bạn đang cân nhắc. "
                    + "Bước nhỏ bạn có thể thử là %s. Từ điều bạn nhận ra, hãy xem lại %s trước khi quyết định.";
            case LOVE -> "Khi nghĩ về điều bạn mong muốn trong chuyện tình cảm, hãy để ý %s. "
                    + "Bạn có thể %s, rồi dành thời gian cân nhắc %s trước khi chọn bước tiếp theo.";
            case WORK -> "Xem kinh nghiệm của bạn với %s có ích gì cho công việc hiện tại. "
                    + "Bạn có thể %s trước, rồi dựa vào kết quả để cân nhắc %s.";
        };
        return template.formatted(firstFocus, action, lastFocus);
    }
}
