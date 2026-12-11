package vn.latrang.tarot;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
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
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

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
                assertThat(meaning.guidance().focus()).isNotBlank();
                assertThat(meaning.guidance().action()).isNotBlank();
                assertThat(meaning.guidance().movingOn()).isNotBlank();
            });
            assertThat(card.meanings().get(Orientation.UPRIGHT).interpretation())
                    .isNotEqualTo(card.meanings().get(Orientation.REVERSED).interpretation());
            assertThat(card.meanings().get(Orientation.UPRIGHT).guidance())
                    .isNotEqualTo(card.meanings().get(Orientation.REVERSED).guidance());
            assertThat(card.meanings().get(Orientation.UPRIGHT).guidance().movingOn())
                    .isNotEqualTo(card.meanings().get(Orientation.REVERSED).guidance().movingOn());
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
                .andExpect(jsonPath("$.spread").value("THREE"))
                .andReturn().getResponse();

        var json = mapper.readTree(response.getContentAsByteArray());
        var cards = json.get("cards");
        var ids = new ArrayList<String>();
        var summaryParts = new ArrayList<String>();
        var guidanceParts = new ArrayList<String>();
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
            var followUp = drawn.get("followUp");
            assertThat(followUp.size()).isEqualTo(2);
            assertThat(followUp.get("focus").asText()).isEqualTo(meaning.guidance().focus());
            assertThat(followUp.get("movingOn").asText()).isEqualTo(meaning.guidance().movingOn());
            summaryParts.add(position + " · " + source.nameVi() + "\n" + meaning.takeaway());
            guidanceParts.add(index == 1 ? meaning.guidance().action() : meaning.guidance().focus());
        }
        assertThat(ids).doesNotHaveDuplicates();
        assertThat(json.get("summary").asText()).isEqualTo(String.join("\n\n", summaryParts));
        assertThat(json.get("guidance").asText()).contains(guidanceParts.toArray(String[]::new))
                .doesNotContain("\n");
        var publicParts = json.get("guidanceParts");
        assertThat(publicParts.isObject()).isTrue();
        assertThat(publicParts.size()).isEqualTo(3);
        assertThat(publicParts.get("firstFocus").asText()).isEqualTo(guidanceParts.get(0));
        assertThat(publicParts.get("action").asText()).isEqualTo(guidanceParts.get(1));
        assertThat(publicParts.get("lastFocus").asText()).isEqualTo(guidanceParts.get(2));
    }

    @ParameterizedTest
    @ValueSource(strings = {"ONE", "WEEKLY"})
    void keepsSpreadPositionsAndCardsForFollowUp(String spread) throws Exception {
        var positions = spread.equals("ONE") ? List.of("Điều cần để ý")
                : List.of("Chủ đề của tuần", "Cơ hội", "Thử thách", "Điều nên ưu tiên");
        var request = mapper.createObjectNode().put("topic", "WORK").put("spread", spread);
        var draw = api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON).content(request.toString()))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.spread").value(spread))
                .andReturn().getResponse();
        var reading = mapper.readTree(draw.getContentAsByteArray());
        var cards = reading.get("cards");
        var ids = new ArrayList<String>();
        assertThat(cards).hasSize(positions.size());
        for (int index = 0; index < positions.size(); index++) {
            var card = cards.get(index);
            ids.add(card.get("id").asText());
            assertThat(card.get("position").asText()).isEqualTo(positions.get(index));
            assertThat(card.get("interpretation").asText()).isNotBlank();
            assertThat(reading.get("guidance").asText()).contains(card.get("nameVi").asText());
        }
        assertThat(ids).doesNotHaveDuplicates();

        var lookup = mapper.createObjectNode().put("readingId", reading.get("readingId").asText()).toString();
        var context = api.perform(post("/api/readings/context").contentType(MediaType.APPLICATION_JSON).content(lookup))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.spread").value(spread))
                .andReturn().getResponse();
        assertThat(mapper.readTree(context.getContentAsByteArray()).get("cards")).isEqualTo(cards);

        var clarifier = api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(lookup))
                .andExpect(status().isOk()).andReturn().getResponse();
        var clarifierId = mapper.readTree(clarifier.getContentAsByteArray()).get("card").get("id").asText();
        assertThat(ids).doesNotContain(clarifierId);
    }

    @Test
    void rejectsAnUnknownSpread() throws Exception {
        api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topic\":\"GENERAL\",\"spread\":\"UNKNOWN\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_SPREAD"));
    }

    @Test
    void clarifierIsFromTheSameShuffleAndStaysTheSameWhenRetried() throws Exception {
        var initial = api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topic\":\"LOVE\"}"))
                .andExpect(status().isOk()).andReturn().getResponse();
        var reading = mapper.readTree(initial.getContentAsByteArray());
        var readingId = reading.get("readingId").asText();
        var request = mapper.createObjectNode().put("readingId", readingId).toString();

        var result = api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.readingId").value(readingId))
                .andReturn().getResponse();

        var card = mapper.readTree(result.getContentAsByteArray()).get("card");
        var id = card.get("id").asText();
        assertThat(reading.get("cards")).hasSize(3).noneMatch(original -> id.equals(original.get("id").asText()));
        assertThat(card.get("position").asText()).isEqualTo("Lá làm rõ");
        var source = deck.cards().stream().filter(entry -> entry.id().equals(id)).findFirst().orElseThrow();
        var meaning = source.meanings().get(Orientation.valueOf(card.get("orientation").asText()));
        assertThat(card.get("nameVi").asText()).isEqualTo(source.nameVi());
        assertThat(card.get("imagePath").asText()).isEqualTo(source.imagePath());
        assertThat(card.get("interpretation").asText()).isEqualTo(meaning.interpretation() + "\n\n" + meaning.takeaway());
        assertThat(card.get("followUp").get("movingOn").asText()).isEqualTo(meaning.guidance().movingOn());

        var retry = api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isOk()).andReturn().getResponse();
        assertThat(mapper.readTree(retry.getContentAsByteArray())).isEqualTo(mapper.readTree(result.getContentAsByteArray()));
    }

    @Test
    void picksSeveralSlotsInOrderAndRetriesWithoutSpendingAgain() throws Exception {
        var start = api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"topic\":\"GENERAL\"}")).andReturn().getResponse();
        var reading = mapper.readTree(start.getContentAsByteArray());
        var id = reading.get("readingId").asText();
        var first = pickSlots(id, "[5]", 200).get("cards").get(0);
        var batch = pickSlots(id, "[5,1,4]", 200).get("cards");
        assertThat(batch).hasSize(3);
        assertThat(batch.get(0)).isEqualTo(first);
        assertThat(pickSlots(id, "[5,1,4]", 200).get("cards")).isEqualTo(batch);
        assertThat(pickSlots(id, "[5]", 200).get("cards").get(0)).isEqualTo(first);
        assertThat(pickSlots(id, "[5,2,4]", 409).get("code").asText()).isEqualTo("CLARIFIER_SELECTION");
        assertThat(pickSlots(id, "[5,1,4,3]", 409).get("code").asText()).isEqualTo("CLARIFIER_LIMIT");

        var ids = new HashSet<String>();
        reading.get("cards").forEach(card -> ids.add(card.get("id").asText()));
        batch.forEach(card -> assertThat(ids.add(card.get("id").asText())).isTrue());
        var context = api.perform(post("/api/readings/context").contentType(MediaType.APPLICATION_JSON)
                .content("{\"readingId\":\"" + id + "\"}")).andReturn().getResponse();
        assertThat(mapper.readTree(context.getContentAsByteArray()).get("clarifiers")).isEqualTo(batch);
    }

    @Test
    void singleCardSpreadHasOneExtraAndRejectsInvalidPositionsBeforeOpeningAny() throws Exception {
        var start = api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"topic\":\"WORK\",\"spread\":\"ONE\"}")).andReturn().getResponse();
        var id = mapper.readTree(start.getContentAsByteArray()).get("readingId").asText();
        for (var invalid : List.of("[]", "[0]", "[6]", "[1,1]", "[2.5]", "[\"2\"]", "[null]")) {
            pickSlots(id, invalid, 400);
        }
        pickSlots(id, "[2,3]", 409);
        assertThat(pickSlots(id, "[4]", 200).get("cards")).hasSize(1);
        pickSlots(id, "[4,2]", 409);
        pickSlots(id, "[1]", 409);
    }

    private JsonNode pickSlots(String id, String slots, int expected) throws Exception {
        var result = api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON)
                .content("{\"readingId\":\"" + id + "\",\"slots\":" + slots + "}"))
                .andExpect(status().is(expected)).andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andReturn().getResponse();
        return mapper.readTree(result.getContentAsByteArray());
    }

    @Test
    void refusesClarifierWhenTheReadingIsUnavailable() throws Exception {
        var request = mapper.createObjectNode().put("readingId", UUID.randomUUID().toString());
        api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(request.toString()))
                .andExpect(status().isNotFound())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("READING_EXPIRED"));
    }

    @Test
    void retrievesTheOriginalSpreadAndOnlyIncludesAnOpenedClarifier() throws Exception {
        var initial = api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topic\":\"WORK\"}"))
                .andExpect(status().isOk()).andReturn().getResponse();
        var reading = mapper.readTree(initial.getContentAsByteArray());
        var lookup = mapper.createObjectNode().put("readingId", reading.get("readingId").asText()).toString();

        var response = api.perform(post("/api/readings/context").contentType(MediaType.APPLICATION_JSON).content(lookup))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.topic").value("WORK"))
                .andReturn().getResponse();
        var context = mapper.readTree(response.getContentAsByteArray());
        assertThat(context.get("cards")).isEqualTo(reading.get("cards"));
        assertThat(context.get("clarifier").isNull()).isTrue();

        var clarifier = api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(lookup))
                .andExpect(status().isOk()).andReturn().getResponse();
        var opened = api.perform(post("/api/readings/context").contentType(MediaType.APPLICATION_JSON).content(lookup))
                .andExpect(status().isOk()).andReturn().getResponse();
        assertThat(mapper.readTree(opened.getContentAsByteArray()).get("clarifier"))
                .isEqualTo(mapper.readTree(clarifier.getContentAsByteArray()).get("card"));
    }

    @Test
    void rejectsMissingReadingContext() throws Exception {
        var lookup = mapper.createObjectNode().put("readingId", UUID.randomUUID().toString());
        api.perform(post("/api/readings/context").contentType(MediaType.APPLICATION_JSON).content(lookup.toString()))
                .andExpect(status().isNotFound())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("READING_EXPIRED"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"readingId\":\"invalid\"}",
            "{\"readingId\":\"7abcb94a-7a5d-449b-8edb-b4b4a990db67\",\"question\":\"sample\"}"})
    void clarifierRejectsAnyDataOtherThanTheReadingId(String request) throws Exception {
        api.perform(post("/api/readings/clarifier").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"topic\":\"UNKNOWN\"}", "{}", "{\"topic\":null}", "{\"topic\":1}"})
    void rejectsInvalidTopics(String request) throws Exception {
        api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_TOPIC"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"extra", "question", "guidanceParts"})
    void rejectsUnexpectedRequestFields(String field) throws Exception {
        var request = mapper.createObjectNode().put("topic", "GENERAL").put(field, "sample");
        api.perform(post("/api/readings").contentType(MediaType.APPLICATION_JSON)
                        .content(request.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }
}
