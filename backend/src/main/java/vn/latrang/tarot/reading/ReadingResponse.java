package vn.latrang.tarot.reading;

import vn.latrang.tarot.deck.Orientation;

import java.util.List;
import java.util.UUID;

public record ReadingResponse(
        UUID readingId,
        ReadingTopic topic,
        ReadingSpread spread,
        List<DrawnCard> cards,
        String summary,
        String guidance,
        GuidanceParts guidanceParts
) {
    public record GuidanceParts(String firstFocus, String action, String lastFocus) {}

    public record CardFollowUp(String focus, String movingOn) {}

    public record ReadingContext(ReadingTopic topic, ReadingSpread spread, List<DrawnCard> cards,
                                 DrawnCard clarifier, List<DrawnCard> clarifiers) {}

    public record DrawnCard(
            String id,
            String nameVi,
            String position,
            Orientation orientation,
            String imagePath,
            String interpretation,
            CardFollowUp followUp
    ) {}
}
