package vn.latrang.tarot.reading;

import vn.latrang.tarot.deck.Orientation;

import java.util.List;
import java.util.UUID;

public record ReadingResponse(
        UUID readingId,
        ReadingTopic topic,
        List<DrawnCard> cards,
        String summary
) {
    public record DrawnCard(
            String id,
            String nameVi,
            String position,
            Orientation orientation,
            String imagePath,
            String interpretation
    ) {}
}
