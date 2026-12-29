package edu.campus.rooms;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


@RestController
public class ApiNotFoundController {

    @RequestMapping("/api/**")
    public ResponseEntity<Map<String, Object>> notFound() {
        return ResponseEntity.status(404).body(Api.map("success", false, "message", "API endpoint not found."));
    }
}
