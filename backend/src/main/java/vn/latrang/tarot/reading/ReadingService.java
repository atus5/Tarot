package vn.latrang.tarot.reading;

import org.springframework.stereotype.Service;
import vn.latrang.tarot.deck.Orientation;
import vn.latrang.tarot.deck.TarotCard.Guidance;
import vn.latrang.tarot.deck.TarotDeck;
import vn.latrang.tarot.reading.ReadingResponse.CardFollowUp;
import vn.latrang.tarot.reading.ReadingResponse.DrawnCard;
import vn.latrang.tarot.reading.ReadingResponse.GuidanceParts;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class ReadingService {
    private final TarotDeck deck;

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
            var cardGuidance = meaning.guidance();

            cards.add(new DrawnCard(card.id(), card.nameVi(), position, orientation,
                    card.imagePath(), meaning.interpretation() + "\n\n" + reflection,
                    new CardFollowUp(cardGuidance.focus(), cardGuidance.movingOn())));
            takeaways.add(position + " · " + card.nameVi() + "\n" + meaning.takeaway());
            guidance.add(cardGuidance);
        }

        var parts = new GuidanceParts(guidance.get(0).focus(), guidance.get(1).action(), guidance.get(2).focus());
        var paragraph = topic.summarizeGuidance(parts.firstFocus(), parts.action(), parts.lastFocus());
        return new ReadingResponse(UUID.randomUUID(), topic, List.copyOf(cards), String.join("\n\n", takeaways),
                paragraph, parts);
    }
}
