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
    static final int FAN_SIZE = 5;
    static final int MAX_CLARIFIERS = 3;
    private static final long READING_TTL = Duration.ofHours(2).toNanos();
    private static final int RECENT_READING_LIMIT = 8192;

    private final TarotDeck deck;
    private final LinkedHashMap<UUID, RecentReading> recentReadings = new LinkedHashMap<>();

    public ReadingService(TarotDeck deck) {
        this.deck = deck;
    }

    public ReadingResponse draw(ReadingTopic topic, ReadingSpread spread) {
        var random = ThreadLocalRandom.current();
        var shuffled = new ArrayList<>(deck.cards());
        Collections.shuffle(shuffled, random);

        var cards = new ArrayList<DrawnCard>();
        var takeaways = new ArrayList<String>();
        var guidance = new ArrayList<Guidance>();
        for (int index = 0; index < spread.size(topic); index++) {
            var card = shuffled.get(index);
            var position = spread.position(topic, index, card.reflections().get(topic));
            var orientation = random.nextBoolean() ? Orientation.UPRIGHT : Orientation.REVERSED;
            var meaning = card.meanings().get(orientation);
            cards.add(describe(card, position.label(), orientation, meaning, position.reflection()));
            takeaways.add(position.label() + " · " + card.nameVi() + "\n" + meaning.takeaway());
            guidance.add(meaning.guidance());
        }

        var action = guidance.get(spread.actionIndex()).action();
        var parts = spread == ReadingSpread.THREE
                ? new GuidanceParts(guidance.getFirst().focus(), action, guidance.getLast().focus()) : null;
        var paragraph = switch (spread) {
            case ONE -> "%s gợi bạn để ý %s. Nếu điều đó đúng với chuyện bạn đang nghĩ tới, hôm nay bạn có thể %s."
                    .formatted(cards.getFirst().nameVi(), guidance.getFirst().focus(), action);
            case THREE -> topic.summarizeGuidance(parts.firstFocus(), parts.action(), parts.lastFocus());
            case WEEKLY -> ("Về chủ đề của tuần, %s gợi bạn để ý %s. %s mở ra cơ hội nhìn kỹ hơn vào %s, "
                    + "còn %s nhắc bạn chuẩn bị cho những lúc %s trở thành thử thách. "
                    + "Khi phải chọn việc để ưu tiên, hãy thử %s theo gợi ý của %s.")
                    .formatted(cards.get(0).nameVi(), guidance.get(0).focus(),
                            cards.get(1).nameVi(), guidance.get(1).focus(),
                            cards.get(2).nameVi(), guidance.get(2).focus(), action, cards.getLast().nameVi());
        };
        var readingId = UUID.randomUUID();
        var reading = new ReadingResponse(readingId, topic, spread, List.copyOf(cards), String.join("\n\n", takeaways),
                paragraph, parts);
        rememberReading(reading, List.copyOf(shuffled.subList(cards.size(), cards.size() + FAN_SIZE)));
        return reading;
    }

    public synchronized Optional<List<DrawnCard>> clarify(UUID readingId, List<Integer> selection) {
        var recent = findRecentReading(readingId);
        if (recent == null) return Optional.empty();
        var opened = recent.opened();
        var previous = List.copyOf(opened.keySet());
        // Older clients ask for the first clarifier with only a reading ID.
        var slots = selection == null ? List.of(previous.isEmpty() ? 1 : previous.getFirst()) : selection;
        if (slots.size() > Math.min(MAX_CLARIFIERS, recent.reading().cards().size())) throw new ClarifierLimit();
        int common = Math.min(previous.size(), slots.size());
        if (!previous.subList(0, common).equals(slots.subList(0, common))) throw new DifferentSelection();
        for (int index = previous.size(); index < slots.size(); index++) {
            var slot = slots.get(index);
            var card = recent.fan().get(slot - 1);
            var orientation = ThreadLocalRandom.current().nextBoolean() ? Orientation.UPRIGHT : Orientation.REVERSED;
            var meaning = card.meanings().get(orientation);
            opened.put(slot, describe(card, "Lá làm rõ", orientation, meaning, meaning.takeaway()));
        }
        return Optional.of(slots.stream().map(opened::get).toList());
    }

    static class ClarifierLimit extends RuntimeException {}
    static class DifferentSelection extends RuntimeException {}

    public synchronized Optional<ReadingContext> context(UUID readingId) {
        var recent = findRecentReading(readingId);
        if (recent == null) return Optional.empty();
        var reading = recent.reading();
        var opened = List.copyOf(recent.opened().values());
        return Optional.of(new ReadingContext(reading.topic(), reading.spread(), reading.cards(),
                opened.isEmpty() ? null : opened.getFirst(), opened));
    }

    private static DrawnCard describe(TarotCard card, String position, Orientation orientation,
                                     Meaning meaning, String reflection) {
        var guidance = meaning.guidance();
        return new DrawnCard(card.id(), card.nameVi(), position, orientation,
                card.imagePath(), meaning.interpretation() + "\n\n" + reflection,
                new CardFollowUp(guidance.focus(), guidance.movingOn()));
    }

    private synchronized void rememberReading(ReadingResponse reading, List<TarotCard> fan) {
        var now = System.nanoTime();
        while (!recentReadings.isEmpty() && (recentReadings.size() >= RECENT_READING_LIMIT
                || recentReadings.firstEntry().getValue().expiredAt(now))) {
            recentReadings.pollFirstEntry();
        }
        recentReadings.put(reading.readingId(), new RecentReading(reading, fan, now, new LinkedHashMap<>()));
    }

    private RecentReading findRecentReading(UUID readingId) {
        var recent = recentReadings.get(readingId);
        if (recent != null && recent.expiredAt(System.nanoTime())) {
            recentReadings.remove(readingId);
            return null;
        }
        return recent;
    }

    private record RecentReading(ReadingResponse reading, List<TarotCard> fan, long drawnAt,
                                 LinkedHashMap<Integer, DrawnCard> opened) {
        boolean expiredAt(long now) {
            return now - drawnAt >= READING_TTL;
        }
    }
}
