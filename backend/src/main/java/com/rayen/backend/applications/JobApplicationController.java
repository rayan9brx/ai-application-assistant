package com.rayen.backend.applications;

import static com.rayen.backend.auth.AccountController.userId;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** The dashboard's applications table. Requires a Supabase access token; the user id comes from it. */
@RestController
@RequestMapping("/api/applications")
public class JobApplicationController {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(JobApplicationController.class);

    private final JobApplicationService applications;

    public JobApplicationController(JobApplicationService applications) {
        this.applications = applications;
    }

    public record ApplicationRequest(UUID cvId, @Size(max = 120) String company, @Size(max = 160) String position,
                                     @Size(max = 120) String location, @Size(max = 20) String workMode,
                                     @Size(max = 20) String jobType, @Size(max = 1000) String jobUrl,
                                     LocalDate date, @Size(max = 20) String status, @Size(max = 5000) String notes) {
        JobApplicationService.Fields fields() {
            return new JobApplicationService.Fields(cvId, company, position, location, workMode, jobType, jobUrl,
                date, status, notes);
        }
    }

    public record ApplicationView(UUID id, UUID cvId, String company, String position, String location,
                                  String workMode, String jobType, String jobUrl, LocalDate date, String status,
                                  String notes, Instant createdAt, Instant updatedAt) {}

    @GetMapping
    public List<ApplicationView> list(@AuthenticationPrincipal Jwt jwt) {
        return applications.list(userId(jwt)).stream().map(JobApplicationController::view).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationView create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ApplicationRequest request) {
        return view(applications.create(userId(jwt), request.fields()));
    }

    @PutMapping("/{id}")
    public ApplicationView update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                  @Valid @RequestBody ApplicationRequest request) {
        return view(applications.update(userId(jwt), id, request.fields()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        applications.delete(userId(jwt), id);
    }

    /** Anything unexpected (database, schema, mapping): the full error goes to the log, a plain message to the user. */
    @ExceptionHandler(RuntimeException.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Map<String, String> unexpected(RuntimeException exception) {
        log.error("Applications request failed", exception);
        return Map.of("message", "Your applications could not be loaded. Please try again.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> failed(ResponseStatusException exception) {
        if (exception.getStatusCode().is5xxServerError()) log.error("Applications request failed", exception);
        else log.info("Applications request rejected: {} {}", exception.getStatusCode().value(), exception.getReason());
        return ResponseEntity.status(exception.getStatusCode())
            .body(Map.of("message", exception.getReason() == null ? "Request failed." : exception.getReason()));
    }

    @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,
        org.springframework.http.converter.HttpMessageNotReadableException.class,
        org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> invalidRequest(Exception exception) {
        // Only the type: the message could echo submitted values.
        log.info("Invalid applications request: {}", exception.getClass().getSimpleName());
        return Map.of("message", "That request is not valid.");
    }

    private static ApplicationView view(JobApplication a) {
        return new ApplicationView(a.getId(), a.getCvId(), a.getCompany(), a.getPosition(), a.getLocation(),
            a.getWorkMode(), a.getJobType(), a.getJobUrl(), a.getDate(), a.getStatus(), a.getNotes(),
            a.getCreatedAt(), a.getUpdatedAt());
    }
}
