package vn.latrang.tarot.reading;

import java.util.UUID;

import vn.latrang.tarot.reading.ReadingResponse.DrawnCard;

public record ClarifierResponse(UUID readingId, DrawnCard card) {}
