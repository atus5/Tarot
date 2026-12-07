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
    public ResponseEntity<ReadingResponse> draw(@RequestBody ReadingRequest request) {
        if (request.topic() == null) {
            throw new InvalidTopicException();
        }
        ReadingTopic topic;
        try {
            topic = ReadingTopic.valueOf(request.topic());
        } catch (IllegalArgumentException exception) {
            throw new InvalidTopicException();
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(readings.draw(topic));
    }

    @ExceptionHandler(InvalidTopicException.class)
    ResponseEntity<ApiError> invalidTopic() {
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                .body(new ApiError("INVALID_TOPIC", "Bạn hãy chọn một chủ đề hợp lệ."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> invalidRequest() {
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                .body(new ApiError("INVALID_REQUEST", "Lượt trải chỉ nhận mã chủ đề."));
    }

    private static class InvalidTopicException extends RuntimeException {}

    public record ApiError(String code, String message) {}
}
