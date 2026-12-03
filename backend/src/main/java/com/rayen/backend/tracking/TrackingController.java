package com.rayen.backend.tracking;

import com.rayen.backend.admin.AdminAccess;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.bind.annotation.*;

/**
 * POST /api/track: one page view from the Angular router. Public (guests browse the marketing
 * pages), sets no cookie, and always answers 204 so it can never break a page. A valid token is
 * read only to skip admins and to remember a signed-in user's country; a bad one is ignored.
 */
@RestController
public class TrackingController {
    private static final Logger log = LoggerFactory.getLogger(TrackingController.class);

    private final AnalyticsService analytics;
    private final LiveVisitors live;
    private final AdminAccess admins;
    private final JwtDecoder jwtDecoder;

    public TrackingController(AnalyticsService analytics, LiveVisitors live, AdminAccess admins, JwtDecoder jwtDecoder) {
        this.analytics = analytics;
        this.live = live;
        this.admins = admins;
        this.jwtDecoder = jwtDecoder;
    }

    /** `entry` is the first view of a visit; only it sends `referrer` (a domain) and the UTM tags. */
    public record PageView(@NotBlank @Size(max = 500) String path, Boolean entry, @Size(max = 2000) String referrer,
                           @Size(max = 200) String utmSource, @Size(max = 200) String utmCampaign) {}

    @PostMapping("/api/track")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void track(@Valid @RequestBody PageView view, HttpServletRequest request) {
        try {
            UUID user = userFromToken(jwtDecoder, request.getHeader(HttpHeaders.AUTHORIZATION));
            // Page views store no user id, so internal accounts (admins included) are dropped here.
            if (user != null && admins.isInternal(user)) return;
            // Older clients send no `entry` flag: a view with a referrer was their first.
            boolean entry = view.entry() != null ? view.entry() : view.referrer() != null;
            analytics.record(view.path(), entry, view.referrer(), view.utmSource(), view.utmCampaign(),
                request.getRemoteAddr(),
                request.getHeader(HttpHeaders.USER_AGENT), request.getServerName(), user);
        } catch (RuntimeException exception) {
            log.warn("Page view not recorded: {}", exception.getClass().getSimpleName());
        }
    }

    /** A random id per browser tab, so one visitor with two tabs counts twice, like a real presence count. */
    public record Ping(@NotBlank @Pattern(regexp = "[A-Za-z0-9-]{8,64}") String session,
                       @NotBlank @Size(max = 500) String path) {}

    /** POST /api/live/ping: the "Live now" heartbeat, every 30s while the tab is visible. Same exclusions as /api/track. */
    @PostMapping("/api/live/ping")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ping(@Valid @RequestBody Ping ping, HttpServletRequest request) {
        try {
            UUID user = userFromToken(jwtDecoder, request.getHeader(HttpHeaders.AUTHORIZATION));
            if (user != null && admins.isInternal(user)) return;
            live.ping(ping.session(), ping.path(), request.getRemoteAddr(), request.getHeader(HttpHeaders.USER_AGENT));
        } catch (RuntimeException exception) {
            log.warn("Live ping not recorded: {}", exception.getClass().getSimpleName());
        }
    }

    @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,
        org.springframework.http.converter.HttpMessageNotReadableException.class})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ignoreInvalid() {}

    /** The user id of a valid Bearer token, or null; never throws for a missing or bad token. */
    static UUID userFromToken(JwtDecoder jwtDecoder, String header) {
        if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) return null;
        try {
            return UUID.fromString(jwtDecoder.decode(header.substring(7).strip()).getSubject());
        } catch (JwtException | IllegalArgumentException | NullPointerException exception) {
            return null;
        }
    }
}
