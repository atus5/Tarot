package vn.latrang.tarot.deck;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;

@Component
public class TarotDeck {
    private final List<TarotCard> cards;

    public TarotDeck(ObjectMapper mapper) throws IOException {
        var source = new ClassPathResource("deck/cards.vi.json");
        try (var stream = source.getInputStream()) {
            cards = List.copyOf(mapper.readValue(stream, new TypeReference<List<TarotCard>>() {}));
        }
        if (cards.size() < 6 || cards.stream().map(TarotCard::id).distinct().count() != cards.size()) {
            throw new IllegalStateException("The sample Tarot deck requires at least six distinct cards");
        }
    }

    public List<TarotCard> cards() {
        return cards;
    }
}
