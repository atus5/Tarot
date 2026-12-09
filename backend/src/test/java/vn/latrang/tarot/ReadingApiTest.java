package vn.latrang.tarot;

import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import vn.latrang.tarot.deck.Orientation;
import vn.latrang.tarot.deck.TarotCard;
import vn.latrang.tarot.deck.TarotDeck;
import vn.latrang.tarot.reading.ReadingTopic;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ReadingApiTest {
    @Autowired MockMvc api;
    @Autowired ObjectMapper mapper;
    @Autowired TarotDeck deck;

    @Test
    void loadsEveryArcanaWithArtAndCompleteReadingText() {
        var expectedIds = new ArrayList<>(List.of(
                "the-fool", "the-magician", "the-high-priestess", "the-empress", "the-emperor", "the-hierophant",
                "the-lovers", "the-chariot", "strength", "the-hermit", "wheel-of-fortune", "justice",
                "the-hanged-man", "death", "temperance", "the-devil", "the-tower", "the-star", "the-moon",
                "the-sun", "judgement", "the-world"));
        var ranks = List.of("ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
                "page", "knight", "queen", "king");
        for (var suit : List.of("wands", "cups", "swords", "pentacles")) {
            ranks.forEach(rank -> expectedIds.add(rank + "-of-" + suit));
        }

        assertThat(deck.cards()).extracting(TarotCard::id).containsExactlyInAnyOrderElementsOf(expectedIds);
        assertThat(deck.cards()).extracting(TarotCard::nameVi).doesNotHaveDuplicates();
        for (var card : deck.cards()) {
            assertThat(card.nameVi()).isNotBlank();
            assertThat(card.imagePath()).isEqualTo("/cards/" + card.id() + ".webp");
            assertThat(card.meanings()).containsOnlyKeys(Orientation.values());
            assertThat(card.meanings().values()).allSatisfy(meaning -> {
                assertThat(meaning.interpretation()).isNotBlank();
                assertThat(meaning.takeaway()).isNotBlank();
            });
            assertThat(card.meanings().get(Orientation.UPRIGHT).interpretation())
                    .isNotEqualTo(card.meanings().get(Orientation.REVERSED).interpretation());
            assertThat(card.reflections()).containsOnlyKeys(ReadingTopic.values());
            for (var topic : ReadingTopic.values()) {
                assertThat(card.reflections().get(topic)).hasSize(topic.positions().size())
                        .allSatisfy(reflection -> assertThat(reflection).isNotBlank());
            }
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"GENERAL", "LOVE", "WORK"})
    void drawsThreeDistinctCardsWithOrderedPositionsAndMatchingMeanings(String code) throws Exception {
        var topic = ReadingTopic.valueOf(code);
        var request = mapper.createObjectNode().put("topic", code);
        var response = api.perform(post("/api/readings")
                        .contentType(MediaType.APPLICATION_JSON).content(request.toString()))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.readingId").isString())
                .andExpect(jsonPath("$.topic").value(code))
                .andReturn().getResponse();

        var json = mapper.readTree(response.getContentAsByteArray());
        var cards = json.get("cards");
        var ids = new ArrayList<String>();
        var summaryParts = new ArrayList<String>();
        assertThat(cards).hasSize(3);
        for (int index = 0; index < cards.size(); index++) {
            var drawn = cards.get(index);
            var id = drawn.get("id").asText();
            ids.add(id);
            var source = deck.cards().stream().filter(card -> card.id().equals(id)).findFirst().orElseThrow();
            var meaning = source.meanings().get(Orientation.valueOf(drawn.get("orientation").asText()));
            var position = topic.positions().get(index);
            assertThat(drawn.get("position").asText()).isEqualTo(position);
            assertThat(drawn.get("nameVi").asText()).isEqualTo(source.nameVi());
            assertThat(drawn.get("imagePath").asText()).isEqualTo(source.imagePath());
            assertThat(drawn.get("interpretation").asText())
                    .isEqualTo(meaning.interpretation() + "\n\n" + source.reflections().get(topic).get(index));
            summaryParts.add(position + " · " + source.nameVi() + "\n" + meaning.takeaway());
        }
        assertThat(ids).doesNotHaveDuplicates();
        assertThat(json.get("summary").asText()).isEqualTo(String.join("\n\n", summaryParts));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"topic\":\"UNKNOWN\"}", "{}", "{\"topic\":null}", "{\"topic\":1}"})
    void rejectsInvalidTopics(String request) throws Exception {
        api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_TOPIC"));
    }

    @Test
    void rejectsUnexpectedRequestFields() throws Exception {
        api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topic\":\"GENERAL\",\"extra\":\"sample\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }
}
