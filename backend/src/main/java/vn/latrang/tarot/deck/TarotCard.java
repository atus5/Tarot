package vn.latrang.tarot.deck;

import vn.latrang.tarot.reading.ReadingTopic;

import java.util.List;
import java.util.Map;

public record TarotCard(
        String id,
        String nameVi,
        String imagePath,
        Map<Orientation, Meaning> meanings,
        Map<ReadingTopic, List<String>> reflections
) {
    public record Meaning(String interpretation, String takeaway, Guidance guidance) {}

    public record Guidance(String focus, String action, String movingOn) {}
}
