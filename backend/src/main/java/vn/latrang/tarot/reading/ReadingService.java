package vn.latrang.tarot.reading;

import org.springframework.stereotype.Service;
import vn.latrang.tarot.deck.Orientation;
import vn.latrang.tarot.deck.TarotDeck;
import vn.latrang.tarot.reading.ReadingResponse.DrawnCard;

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
        for (int index = 0; index < topic.positions().size(); index++) {
            var card = shuffled.get(index);
            var position = topic.positions().get(index);
            var orientation = random.nextBoolean() ? Orientation.UPRIGHT : Orientation.REVERSED;
            var meaning = card.meanings().get(orientation);
            var reflection = card.reflections().get(topic).get(index);

            cards.add(new DrawnCard(card.id(), card.nameVi(), position, orientation,
                    card.imagePath(), meaning.interpretation() + "\n\n" + reflection));
            takeaways.add(position + " · " + card.nameVi() + "\n" + meaning.takeaway());
        }

        return new ReadingResponse(UUID.randomUUID(), topic, List.copyOf(cards), String.join("\n\n", takeaways));
    }
}
