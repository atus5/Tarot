package vn.latrang.tarot.deck;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;

@Component
public class TarotDeck {
    private static final int FULL_DECK_SIZE = 78;
    private final List<TarotCard> cards;

    public TarotDeck(ObjectMapper mapper) throws IOException {
        var source = new ClassPathResource("deck/cards.vi.json");
        try (var stream = source.getInputStream()) {
            cards = List.copyOf(mapper.readValue(stream, new TypeReference<List<TarotCard>>() {}));
        }
        if (cards.size() != FULL_DECK_SIZE || cards.stream().map(TarotCard::id).distinct().count() != FULL_DECK_SIZE) {
            throw new IllegalStateException("The Tarot deck requires exactly 78 distinct cards");
        }
    }

    public List<TarotCard> cards() {
        return cards;
    }
}
