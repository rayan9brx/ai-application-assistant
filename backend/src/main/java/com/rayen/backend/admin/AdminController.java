package com.rayen.backend.admin;

import com.rayen.backend.admin.AdminService.*;
import com.rayen.backend.tracking.AnalyticsService;
import com.rayen.backend.tracking.LiveVisitors;
import com.rayen.backend.tracking.PromptLogService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * /api/admin/**. SecurityConfig lets a request through only when AdminAccess confirms the JWT
 * user has role 'admin' in the database (401 without a token, 403 for everyone else).
 * There is deliberately no endpoint that exports CVs in bulk.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AdminService admin;
    private final AnalyticsService analytics;
    private final PromptLogService prompts;
    private final LiveVisitors live;

    public AdminController(AdminService admin, AnalyticsService analytics, PromptLogService prompts, LiveVisitors live) {
        this.live = live;
        this.admin = admin;
        this.analytics = analytics;
        this.prompts = prompts;
    }

    public record ViewRequest(@NotBlank @Size(min = 3, max = 300) String reason) {}

    @GetMapping("/stats")
    public Stats stats(@RequestParam(defaultValue = "30d") String range) {
        return admin.stats(Range.parse(range));
    }

    /** Visitors, sign-ups and sign-up rate per traffic source, for the same ranges as /stats. */
    @GetMapping("/traffic-sources")
    public List<AdminService.TrafficSource> trafficSources(@RequestParam(defaultValue = "30d") String range) {
        try {
            return admin.trafficSources(Range.parse(range));
        } catch (org.springframework.dao.DataAccessException exception) {
            // Logged with the database's reason (e.g. a missing column) so it shows in the server log.
            org.slf4j.LoggerFactory.getLogger(AdminController.class).warn("Traffic sources failed: {}",
                exception.getMostSpecificCause().getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Couldn't load traffic sources.");
        }
    }

    /** Visitors seen in the last 2 minutes, from memory only. */
    @GetMapping("/live")
    public LiveVisitors.Snapshot live() {
        // Never an error for the dashboard: an empty snapshot just shows 0 online.
        try {
            return live.snapshot();
        } catch (RuntimeException exception) {
            return LiveVisitors.Snapshot.EMPTY;
        }
    }

    @GetMapping("/onboarding")
    public OnboardingStats onboarding() {
        return admin.onboarding();
    }

    public record StatsSettings(Instant statsStartAt) {}

    /** The time every admin number is counted from. */
    @GetMapping("/settings")
    public StatsSettings settings() {
        return new StatsSettings(admin.statsStart());
    }

    /** `all=true` lists every account (also older and internal ones), so they can be flagged. */
    @GetMapping("/users")
    public AdminService.Page<UserRow> users(@RequestParam(defaultValue = "") String q,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "false") boolean all) {
        return admin.users(q, page, all);
    }

    public record InternalRequest(boolean internal) {}

    /** "Internal / test account": the user's data is left out of every admin stat. */
    @PutMapping("/users/{id}/internal")
    public InternalRequest setInternal(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                       @RequestBody InternalRequest request) {
        admin.setInternal(UUID.fromString(jwt.getSubject()), id, request.internal());
        return request;
    }

    @GetMapping("/cvs")
    public AdminService.Page<CvRow> cvs(@RequestParam(defaultValue = "") String q,
                                        @RequestParam(defaultValue = "0") int page) {
        return admin.cvs(q, page);
    }

    /** POST, not GET, so the reason is in the body and the view is never cached or prefetched. */
    @PostMapping("/cvs/{id}/view")
    public CvContent viewCv(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                            @Valid @RequestBody ViewRequest request) {
        return admin.viewCv(UUID.fromString(jwt.getSubject()), id, request.reason());
    }

    public record Deleted(int deleted) {}

    /** This browser's own visits (same IP and user agent), as far back as the hashes can be rebuilt. */
    @DeleteMapping("/page-views/mine")
    public Deleted deleteMyPageViews(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        int deleted = analytics.deleteVisitor(request.getRemoteAddr(), request.getHeader(HttpHeaders.USER_AGENT));
        admin.logAction(UUID.fromString(jwt.getSubject()), "Deleted " + deleted + " page views of own browser");
        return new Deleted(deleted);
    }

    /** All page views from `from` to `to` (yyyy-mm-dd, inclusive), for clearing test data. */
    @DeleteMapping("/page-views")
    public Deleted deletePageViews(@AuthenticationPrincipal Jwt jwt, @RequestParam String from, @RequestParam String to) {
        LocalDate start;
        LocalDate end;
        try {
            start = LocalDate.parse(from);
            end = LocalDate.parse(to);
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Give both dates as yyyy-mm-dd.");
        }
        if (end.isBefore(start)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The end date is before the start date.");
        if (ChronoUnit.DAYS.between(start, end) > 366) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pick a range of at most one year.");
        }
        int deleted = analytics.deleteBetween(start, end);
        admin.logAction(UUID.fromString(jwt.getSubject()), "Deleted " + deleted + " page views from " + start + " to " + end);
        return new Deleted(deleted);
    }

    /** "What users ask for": smart-prompt requests per route and the 20 latest. */
    @GetMapping("/prompts")
    public PromptLogService.PromptInsights prompts() {
        return prompts.insights();
    }

    @GetMapping("/audit")
    public AdminService.Page<AuditRow> audit(@RequestParam(defaultValue = "0") int page) {
        return admin.audit(page);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> failed(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
            .body(Map.of("message", exception.getReason() == null ? "Request failed." : exception.getReason()));
    }

    @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,
        org.springframework.http.converter.HttpMessageNotReadableException.class,
        org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> invalidRequest() {
        return Map.of("message", "Give a reason of 3 to 300 characters.");
    }
}
