package com.rayen.backend.tracking;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Who is on the site right now, kept in memory only (never in the database). Each open tab
 * pings every 30 seconds with a random session id; a session ends 2 minutes after its last ping.
 * Only the approximate city, country and coordinates are kept, never the IP.
 */
@Service
public class LiveVisitors {
    static final Duration TTL = Duration.ofMinutes(2);
    /** Caps memory if someone floods the ping endpoint with fresh session ids. */
    private static final int MAX_SESSIONS = 5000;

    private record Session(String country, String city, Double latitude, Double longitude, String path, Instant since, Instant seen) {}

    /** `secondsOnSite`: since this tab's first ping. */
    public record Visitor(String country, String city, String path, long secondsOnSite) {}
    public record Place(String country, String city, double latitude, double longitude, int visitors) {}
    public record Snapshot(int online, List<Place> places, List<Visitor> visitors) {
        public static final Snapshot EMPTY = new Snapshot(0, List.of(), List.of());
    }

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final AnalyticsService analytics;
    private final GeoIp geo;

    public LiveVisitors(AnalyticsService analytics, GeoIp geo) {
        this.analytics = analytics;
        this.geo = geo;
    }

    /** One heartbeat. The IP is used for the exclusion check and the GeoIP lookup, then dropped. */
    public void ping(String sessionId, String path, String ip, String userAgent) {
        String cleanPath = AnalyticsService.cleanPath(path);
        if (cleanPath == null || !analytics.counts(ip, userAgent)) return;
        Instant now = Instant.now();
        Session known = sessions.get(sessionId);
        if (known == null && sessions.size() >= MAX_SESSIONS) {
            expire();
            if (sessions.size() >= MAX_SESSIONS) return;
        }
        if (known != null) {
            sessions.put(sessionId, new Session(known.country(), known.city(), known.latitude(), known.longitude(), cleanPath, known.since(), now));
        } else {
            GeoIp.Point point = geo.locate(ip);
            sessions.put(sessionId, new Session(point.country(), point.city(), point.latitude(), point.longitude(), cleanPath, now, now));
        }
    }

    public Snapshot snapshot() {
        Instant now = Instant.now();
        Instant cutoff = now.minus(TTL);
        List<Session> live = sessions.values().stream().filter(s -> s.seen().isAfter(cutoff))
            .sorted(Comparator.comparing(Session::seen).reversed()).toList();
        Map<String, Place> places = new LinkedHashMap<>();
        for (Session s : live) {
            if (s.latitude() == null || s.longitude() == null) continue;
            String key = s.country() + "|" + s.city() + "|" + s.latitude() + "|" + s.longitude();
            Place old = places.get(key);
            places.put(key, new Place(s.country(), s.city(), s.latitude(), s.longitude(), old == null ? 1 : old.visitors() + 1));
        }
        List<Place> byCount = new ArrayList<>(places.values());
        byCount.sort(Comparator.comparingInt(Place::visitors).reversed());
        List<Visitor> visitors = live.stream().limit(200)
            .map(s -> new Visitor(s.country(), s.city(), s.path(), Duration.between(s.since(), now).toSeconds())).toList();
        return new Snapshot(live.size(), byCount, visitors);
    }

    @Scheduled(fixedDelay = 30_000)
    public void expire() {
        Instant cutoff = Instant.now().minus(TTL);
        sessions.values().removeIf(s -> !s.seen().isAfter(cutoff));
    }
}
