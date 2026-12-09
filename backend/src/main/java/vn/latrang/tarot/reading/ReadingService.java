package vn.latrang.tarot.reading;

import org.springframework.stereotype.Service;
import vn.latrang.tarot.deck.Orientation;
import vn.latrang.tarot.deck.TarotCard;
import vn.latrang.tarot.deck.TarotCard.Guidance;
import vn.latrang.tarot.deck.TarotCard.Meaning;
import vn.latrang.tarot.deck.TarotDeck;
import vn.latrang.tarot.reading.ReadingResponse.CardFollowUp;
import vn.latrang.tarot.reading.ReadingResponse.DrawnCard;
import vn.latrang.tarot.reading.ReadingResponse.GuidanceParts;
import vn.latrang.tarot.reading.ReadingResponse.ReadingContext;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class ReadingService {
    private static final long READING_TTL = Duration.ofHours(2).toNanos();
    private static final int RECENT_READING_LIMIT = 8192;

    private final TarotDeck deck;
    private final LinkedHashMap<UUID, RecentReading> recentReadings = new LinkedHashMap<>();

    public ReadingService(TarotDeck deck) {
        this.deck = deck;
    }

    public ReadingResponse draw(ReadingTopic topic) {
        var random = ThreadLocalRandom.current();
        var shuffled = new ArrayList<>(deck.cards());
        Collections.shuffle(shuffled, random);

        var cards = new ArrayList<DrawnCard>();
        var takeaways = new ArrayList<String>();
        var guidance = new ArrayList<Guidance>();
        for (int index = 0; index < topic.positions().size(); index++) {
            var card = shuffled.get(index);
            var position = topic.positions().get(index);
            var orientation = random.nextBoolean() ? Orientation.UPRIGHT : Orientation.REVERSED;
            var meaning = card.meanings().get(orientation);
            var reflection = card.reflections().get(topic).get(index);
            cards.add(describe(card, position, orientation, meaning, reflection));
            takeaways.add(position + " · " + card.nameVi() + "\n" + meaning.takeaway());
            guidance.add(meaning.guidance());
        }

        var parts = new GuidanceParts(guidance.get(0).focus(), guidance.get(1).action(), guidance.get(2).focus());
        var paragraph = topic.summarizeGuidance(parts.firstFocus(), parts.action(), parts.lastFocus());
        var readingId = UUID.randomUUID();
        var clarifierDirection = random.nextBoolean() ? Orientation.UPRIGHT : Orientation.REVERSED;
        var nextCard = shuffled.get(cards.size());
        var nextMeaning = nextCard.meanings().get(clarifierDirection);
        var clarifier = describe(nextCard, "Lá làm rõ", clarifierDirection, nextMeaning, nextMeaning.takeaway());
        var reading = new ReadingResponse(readingId, topic, List.copyOf(cards), String.join("\n\n", takeaways),
                paragraph, parts);
        rememberReading(reading, clarifier);
        return reading;
    }

    public synchronized Optional<ClarifierResponse> clarify(UUID readingId) {
        var recent = findRecentReading(readingId);
        if (recent == null) return Optional.empty();
        if (!recent.clarifierOpened()) {
            recentReadings.put(readingId, new RecentReading(recent.reading(), recent.clarifier(), recent.drawnAt(), true));
        }
        return Optional.of(new ClarifierResponse(readingId, recent.clarifier()));
    }

    public synchronized Optional<ReadingContext> context(UUID readingId) {
        var recent = findRecentReading(readingId);
        if (recent == null) return Optional.empty();
        var reading = recent.reading();
        return Optional.of(new ReadingContext(reading.topic(), reading.cards(), recent.clarifierOpened() ? recent.clarifier() : null));
    }

    private static DrawnCard describe(TarotCard card, String position, Orientation orientation,
                                     Meaning meaning, String reflection) {
        var guidance = meaning.guidance();
        return new DrawnCard(card.id(), card.nameVi(), position, orientation,
                card.imagePath(), meaning.interpretation() + "\n\n" + reflection,
                new CardFollowUp(guidance.focus(), guidance.movingOn()));
    }

    private synchronized void rememberReading(ReadingResponse reading, DrawnCard clarifier) {
        var now = System.nanoTime();
        while (!recentReadings.isEmpty() && (recentReadings.size() >= RECENT_READING_LIMIT
                || recentReadings.firstEntry().getValue().expiredAt(now))) {
            recentReadings.pollFirstEntry();
        }
        // Keep the next card from this shuffle so retries return the same result.
        recentReadings.put(reading.readingId(), new RecentReading(reading, clarifier, now, false));
    }

    private RecentReading findRecentReading(UUID readingId) {
        var recent = recentReadings.get(readingId);
        if (recent != null && recent.expiredAt(System.nanoTime())) {
            recentReadings.remove(readingId);
            return null;
        }
        return recent;
    }

    private record RecentReading(ReadingResponse reading, DrawnCard clarifier, long drawnAt, boolean clarifierOpened) {
        boolean expiredAt(long now) {
            return now - drawnAt >= READING_TTL;
        }
    }
}
