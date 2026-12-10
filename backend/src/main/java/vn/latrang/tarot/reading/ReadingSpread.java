package vn.latrang.tarot.reading;

import java.util.List;

public enum ReadingSpread {
    ONE(0, new Position("Điều cần để ý", "Ý nghĩa của lá này gợi bạn chú ý đến điều gì trong hôm nay?")),
    THREE(1),
    WEEKLY(3,
            new Position("Chủ đề của tuần", "Trong tuần này, chuyện nào có thể khiến ý nghĩa của lá bài trở nên gần với bạn?"),
            new Position("Cơ hội", "Từ lời nhắc của lá này, bạn có thể chủ động đón lấy cơ hội nhỏ nào?"),
            new Position("Thử thách", "Bạn có thể chuẩn bị gì nếu gặp một tình huống giống điều lá này gợi ra?"),
            new Position("Điều nên ưu tiên", "Bạn muốn dành thời gian cho việc nào trước khi tuần này kết thúc?"));

    private final int actionIndex;
    private final List<Position> positions;

    ReadingSpread(int actionIndex, Position... positions) {
        this.actionIndex = actionIndex;
        this.positions = List.of(positions);
    }

    int size(ReadingTopic topic) {
        return this == THREE ? topic.positions().size() : positions.size();
    }

    Position position(ReadingTopic topic, int index, List<String> topicReflections) {
        return this == THREE ? new Position(topic.positions().get(index), topicReflections.get(index))
                : positions.get(index);
    }

    int actionIndex() {
        return actionIndex;
    }

    record Position(String label, String reflection) {}
}
