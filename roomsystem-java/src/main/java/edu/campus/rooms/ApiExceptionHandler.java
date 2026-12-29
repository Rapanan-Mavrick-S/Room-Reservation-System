package edu.campus.rooms;

import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;


@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Object> handleApiException(ApiException error) {
        Map<String, Object> body = Api.map("success", false, "message", error.getMessage());
        return ResponseEntity.status(error.getStatus()).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> handleUnexpected(Exception error) {
        System.err.println("UNEXPECTED ERROR: " + error);
        error.printStackTrace();
        Map<String, Object> body = Api.map("success", false, "message", "Something went wrong on the server.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

  
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception error, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        String message = "Request failed.";
        if (statusCode.value() == 400) {
            message = "Invalid request.";
        } else if (statusCode.value() == 404) {
            message = "Not found.";
        } else if (statusCode.value() == 405) {
            message = "Method not allowed.";
        } else if (statusCode.value() == 415) {
            message = "Unsupported content type.";
        }
        Map<String, Object> json = Api.map("success", false, "message", message);
        return ResponseEntity.status(statusCode).headers(headers).body(json);
    }
}
