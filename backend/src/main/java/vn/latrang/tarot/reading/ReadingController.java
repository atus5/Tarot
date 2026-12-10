package vn.latrang.tarot.reading;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ReadingController {
    private final ReadingService readings;

    public ReadingController(ReadingService readings) {
        this.readings = readings;
    }

    @PostMapping(path = "/api/readings", consumes = "application/json", produces = "application/json")
    public ResponseEntity<?> draw(@RequestBody ReadingRequest request) {
        if (request.topic() == null) {
            throw new InvalidTopicException();
        }
        ReadingTopic topic;
        try {
            topic = ReadingTopic.valueOf(request.topic());
        } catch (IllegalArgumentException exception) {
            throw new InvalidTopicException();
        }
        ReadingSpread spread;
        try {
            spread = request.spread() == null ? ReadingSpread.THREE : ReadingSpread.valueOf(request.spread());
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                    .body(new ApiError("INVALID_SPREAD", "Bạn hãy chọn một kiểu trải hợp lệ."));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(readings.draw(topic, spread));
    }

    @PostMapping(path = "/api/readings/clarifier", consumes = "application/json", produces = "application/json")
    public ResponseEntity<?> clarify(@RequestBody ReadingIdRequest request) {
        if (request.readingId() == null) return invalidRequest();

        var response = readings.clarify(request.readingId());
        if (response.isEmpty()) {
            return ResponseEntity.status(404).cacheControl(CacheControl.noStore())
                    .body(new ApiError("READING_EXPIRED", "Lượt này đã hết hiệu lực để rút thêm lá."));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(response.get());
    }

    @PostMapping(path = "/api/readings/context", consumes = "application/json", produces = "application/json")
    public ResponseEntity<?> context(@RequestBody ReadingIdRequest request) {
        if (request.readingId() == null) return invalidRequest();

        var response = readings.context(request.readingId());
        if (response.isEmpty()) {
            return ResponseEntity.status(404).cacheControl(CacheControl.noStore())
                    .body(new ApiError("READING_EXPIRED", "Mã lượt trải đã hết hiệu lực."));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(response.get());
    }

    @ExceptionHandler(InvalidTopicException.class)
    ResponseEntity<ApiError> invalidTopic() {
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                .body(new ApiError("INVALID_TOPIC", "Bạn hãy chọn một chủ đề hợp lệ."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> invalidRequest() {
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                .body(new ApiError("INVALID_REQUEST", "Dữ liệu lượt trải chưa hợp lệ."));
    }

    private static class InvalidTopicException extends RuntimeException {}

    public record ApiError(String code, String message) {}
}
