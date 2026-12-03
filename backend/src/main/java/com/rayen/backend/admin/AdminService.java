package com.rayen.backend.admin;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Read-only queries for the admin dashboard, plus the audited CV view. User emails, sign-up and
 * last-login times come from Supabase's auth.users. CV content is only ever returned by
 * viewCv(), which writes an audit-log row first.
 */
@Service
public class AdminService {
    public static final int PAGE_SIZE = 25;
    private static final int TOP = 10;
    private static final int MAX_SERIES_DAYS = 730;

    private final NamedParameterJdbcTemplate db;
    private final StatsScope scope;
    private final ZoneId zone;
    private final JsonMapper json = JsonMapper.builder().build();

    public AdminService(NamedParameterJdbcTemplate db, StatsScope scope,
                        @Value("${app.admin.timezone:Europe/Berlin}") String timezone) {
        this.db = db;
        this.scope = scope;
        this.zone = ZoneId.of(timezone);
    }

    /** Shorthand for StatsScope.external(): no internal account owns this row. */
    private static String ext(String userColumn) {
        return StatsScope.external(userColumn);
    }

    public enum Range {
        TODAY(1), WEEK(7), MONTH(30), ALL(0);

        final int days;

        Range(int days) { this.days = days; }

        public static Range parse(String value) {
            return switch (value == null ? "" : value.toLowerCase(Locale.ROOT)) {
                case "today" -> TODAY;
                case "7d" -> WEEK;
                case "all" -> ALL;
                default -> MONTH;
            };
        }
    }

    public record Kpis(long visitors, long pageViews, long signups, long activeUsers, long cvsScored,
                       Double averageScore, long aiCalls, long inputTokens, long outputTokens, BigDecimal aiCostUsd) {}
    public record DayPoint(LocalDate day, long visitors, long signups) {}
    public record Count(String key, long count) {}
    public record Funnel(long visitors, long signups, long firstScored) {}
    public record Stats(String range, Instant from, Kpis kpis, List<DayPoint> series, List<Count> topPages,
                        List<Count> topCountries, List<Count> topReferrers, List<Count> devices, Funnel funnel) {}
    public record UserRow(UUID id, String email, Instant createdAt, Instant lastSignInAt, String country,
                          String plan, String role, boolean internal, long cvCount) {}
    public record CvRow(UUID id, String ownerEmail, String title, Instant createdAt, Integer lastScore) {}
    public record CvContent(UUID id, String ownerEmail, String title, JsonNode content, String jobDescription,
                            Instant createdAt) {}
    public record AuditRow(long id, Instant createdAt, String adminEmail, UUID cvId, String cvTitle,
                           String ownerEmail, String reason) {}
    public record Page<T>(List<T> items, long total, int page, int pageSize) {}
    /**
     * Onboarding, all time. answered[i] is how many users answered step i + 1 and skippedAt[i] how
     * many pressed "Skip for now" on it; answers maps each question to its count per option.
     */
    public record OnboardingStats(long started, long completed, long skipped, List<Long> answered,
                                  List<Long> skippedAt, Map<String, List<Count>> answers) {}

    /** Visitors are counted on entry views (first view of a visit); signupRate is a percentage, null without visitors. */
    public record TrafficSource(String source, long visitors, long signups, Double signupRate) {}

    /** The range's first instant, but never before the stats start. */
    private Instant from(Range range, LocalDate today) {
        Instant start = scope.start();
        Instant rangeFrom = range == Range.ALL ? Instant.EPOCH
            : today.minusDays(range.days - 1L).atStartOfDay(zone).toInstant();
        return rangeFrom.isAfter(start) ? rangeFrom : start;
    }

    /**
     * Visitors and sign-ups per traffic source, most visitors first. Page views of admins, internal
     * accounts and bots are never recorded; sign-ups by internal accounts are left out here.
     */
    public List<TrafficSource> trafficSources(Range range) {
        var p = new MapSqlParameterSource("from", Timestamp.from(from(range, LocalDate.now(zone))));
        return db.query("""
            with v as (
                select source as key, count(distinct visitor_hash) as visitors from public.page_views
                where entry and source is not null and created_at >= :from group by source),
            s as (
                select pr.signup_source as key, count(*) as signups
                from auth.users u join public.profiles pr on pr.id = u.id
                where u.created_at >= :from and pr.signup_source is not null and\s""" + ext("u.id") + """
                 group by pr.signup_source)
            select coalesce(v.key, s.key) as source, coalesce(v.visitors, 0) as visitor_count,
                   coalesce(s.signups, 0) as signup_count
            from v full join s on s.key = v.key
            order by 2 desc, 3 desc, 1 limit 50""", p, (rs, i) -> {
            long visitors = rs.getLong("visitor_count");
            long signups = rs.getLong("signup_count");
            return new TrafficSource(rs.getString("source"), visitors, signups,
                visitors == 0 ? null : Math.round(signups * 1000.0 / visitors) / 10.0);
        });
    }

    public Stats stats(Range range) {
        LocalDate today = LocalDate.now(zone);
        Instant from = from(range, today);
        var p = new MapSqlParameterSource("from", Timestamp.from(from)).addValue("tz", zone.getId());

        // Page views hold no user id: internal accounts' views are never recorded (TrackingController).
        Map<String, Object> views = db.queryForMap("""
            select count(distinct visitor_hash) as visitors, count(*) as views
            from public.page_views where created_at >= :from""", p);
        long signups = count("select count(*) from auth.users u where u.created_at >= :from and " + ext("u.id"), p);
        long active = count("""
            select count(*) from (
                select id from auth.users where last_sign_in_at >= :from
                union select user_id from public.analyses where created_at >= :from
                union select user_id from public.ai_usage where created_at >= :from and user_id is not null
            ) active where\s""" + ext("active.id"), p);
        Map<String, Object> scores = db.queryForMap(
            "select count(*) as n, avg(overall_score) as average from public.analyses where created_at >= :from and "
                + ext("user_id"), p);
        Map<String, Object> ai = db.queryForMap("""
            select count(*) as calls, coalesce(sum(input_tokens), 0) as input, coalesce(sum(output_tokens), 0) as output,
                   coalesce(sum(cost_usd), 0) as cost
            from public.ai_usage where created_at >= :from and\s""" + ext("user_id"), p);
        Number average = (Number) scores.get("average");
        var kpis = new Kpis(num(views.get("visitors")), num(views.get("views")), signups, active, num(scores.get("n")),
            average == null ? null : Math.round(average.doubleValue() * 10) / 10.0,
            num(ai.get("calls")), num(ai.get("input")), num(ai.get("output")),
            ((BigDecimal) ai.get("cost")).setScale(2, java.math.RoundingMode.HALF_UP));

        long firstScored = count("""
            select count(*) from (select min(created_at) as first from public.analyses
                                  where\s""" + ext("user_id") + """
                                   group by user_id) f
            where f.first >= :from""", p);

        return new Stats(range.name().toLowerCase(Locale.ROOT), from, kpis, series(range, today, from, p),
            counts("select path as key, count(*) as n from public.page_views where created_at >= :from group by path", p),
            counts("""
                select coalesce(country, '') as key, count(distinct visitor_hash) as n
                from public.page_views where created_at >= :from group by country""", p),
            counts("""
                select referrer_domain as key, count(distinct visitor_hash) as n from public.page_views
                where created_at >= :from and referrer_domain is not null group by referrer_domain""", p),
            counts("""
                select device_type as key, count(distinct visitor_hash) as n
                from public.page_views where created_at >= :from group by device_type""", p),
            new Funnel(kpis.visitors(), signups, firstScored));
    }

    public OnboardingStats onboarding() {
        var p = new MapSqlParameterSource("from", Timestamp.from(scope.start()));
        // Answers started since the stats start, by external users only.
        String answers = "(select * from public.onboarding_answers where created_at >= :from and "
            + ext("user_id") + ") oa";
        Map<String, Object> totals = db.queryForMap("""
            select count(*) as started, count(*) filter (where completed) as completed,
                   count(*) filter (where skipped_at_step is not null and not completed) as skipped,
                   count(challenge) as s1, count(found_jobs) as s2, count(search_status) as s3,
                   count(experience_level) as s4, count(*) filter (where cardinality(roles) > 0) as s5,
                   count(*) filter (where cardinality(work_modes) > 0) as s6,
                   count(*) filter (where cardinality(locations) > 0) as s7, count(min_salary) as s8
            from\s""" + answers, p);
        List<Long> answered = new java.util.ArrayList<>();
        for (int step = 1; step <= 8; step++) answered.add(num(totals.get("s" + step)));
        Long[] skippedAt = new Long[8];
        java.util.Arrays.fill(skippedAt, 0L);
        db.query("select skipped_at_step as step, count(*) as n from " + answers
            + " where skipped_at_step is not null group by skipped_at_step", p,
            rs -> { skippedAt[rs.getInt("step") - 1] = rs.getLong("n"); });

        Map<String, List<Count>> counted = new java.util.LinkedHashMap<>();
        for (String column : List.of("challenge", "found_jobs", "search_status", "experience_level", "min_salary")) {
            counted.put(column, db.query("select " + column + " as key, count(*) as n from " + answers
                + " where " + column + " is not null group by 1 order by n desc", p,
                (rs, i) -> new Count(rs.getString("key"), rs.getLong("n"))));
        }
        for (String column : List.of("roles", "work_modes")) {
            counted.put(column, db.query("select v as key, count(*) as n from " + answers + ", unnest(oa."
                + column + ") v group by v order by n desc", p,
                (rs, i) -> new Count(rs.getString("key"), rs.getLong("n"))));
        }
        // Free text: grouped case-insensitively ("berlin" and "Berlin" count together).
        counted.put("locations", db.query("select min(v) as key, count(*) as n from " + answers
            + ", unnest(oa.locations) v group by lower(v) order by n desc limit " + TOP, p,
            (rs, i) -> new Count(rs.getString("key"), rs.getLong("n"))));
        return new OnboardingStats(num(totals.get("started")), num(totals.get("completed")),
            num(totals.get("skipped")), answered, List.of(skippedAt), counted);
    }

    /** Visitors and sign-ups per day in the admin time zone, with zero days filled in. */
    private List<DayPoint> series(Range range, LocalDate today, Instant from, MapSqlParameterSource p) {
        Map<LocalDate, Long> visitors = byDay("""
            select (created_at at time zone cast(:tz as text))::date as day, count(distinct visitor_hash) as n
            from public.page_views where created_at >= :from group by 1""", p);
        Map<LocalDate, Long> signups = byDay("""
            select (u.created_at at time zone cast(:tz as text))::date as day, count(*) as n
            from auth.users u where u.created_at >= :from and\s""" + ext("u.id") + " group by 1", p);
        // From the range's first day, but never before the stats start.
        LocalDate start = from.atZone(zone).toLocalDate();
        if (range != Range.ALL) {
            LocalDate rangeStart = today.minusDays(range.days - 1L);
            if (rangeStart.isAfter(start)) start = rangeStart;
        }
        if (start.isAfter(today)) start = today;
        if (ChronoUnit.DAYS.between(start, today) > MAX_SERIES_DAYS) start = today.minusDays(MAX_SERIES_DAYS);
        List<DayPoint> points = new ArrayList<>();
        for (LocalDate day = start; !day.isAfter(today); day = day.plusDays(1)) {
            points.add(new DayPoint(day, visitors.getOrDefault(day, 0L), signups.getOrDefault(day, 0L)));
        }
        return points;
    }

    /**
     * Users who signed up since the stats start and aren't internal. With `everyone`, every account
     * instead, so older or internal accounts can still be found and flagged. cvCount counts CVs
     * since the stats start.
     */
    public Page<UserRow> users(String query, int page, boolean everyone) {
        String q = clean(query);
        var p = paging(page).addValue("pattern", like(q)).addValue("from", Timestamp.from(scope.start()));
        List<String> conditions = new ArrayList<>();
        if (!q.isEmpty()) conditions.add("u.email ilike :pattern");
        if (!everyone) {
            conditions.add("u.created_at >= :from");
            conditions.add(ext("u.id"));
        }
        String where = conditions.isEmpty() ? "" : "where " + String.join(" and ", conditions);
        long total = count("select count(*) from auth.users u " + where, p);
        List<UserRow> rows = db.query("""
            select u.id, u.email, u.created_at, u.last_sign_in_at, pr.country,
                   coalesce(pr.plan, 'free') as plan, coalesce(pr.role, 'user') as role,
                   coalesce(pr.is_internal or pr.role = 'admin', false) as internal,
                   (select count(*) from public.cvs c where c.user_id = u.id and c.created_at >= :from) as cv_count
            from auth.users u left join public.profiles pr on pr.id = u.id
            """ + where + " order by u.created_at desc limit :limit offset :offset", p,
            (rs, i) -> new UserRow(rs.getObject("id", UUID.class), rs.getString("email"), instant(rs, "created_at"),
                instant(rs, "last_sign_in_at"), rs.getString("country"), rs.getString("plan"), rs.getString("role"),
                rs.getBoolean("internal"), rs.getLong("cv_count")));
        return new Page<>(rows, total, Math.max(page, 0), PAGE_SIZE);
    }

    /** Sets "Internal / test account". Admins always count as internal, so their flag can't be changed. */
    public void setInternal(UUID adminId, UUID userId, boolean internal) {
        var p = new MapSqlParameterSource("id", userId).addValue("internal", internal);
        List<String> found = db.query("""
            select coalesce(pr.role, 'user') as role from auth.users u
            left join public.profiles pr on pr.id = u.id where u.id = :id""", p, (rs, i) -> rs.getString("role"));
        if (found.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found.");
        if ("admin".equals(found.get(0))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admins always count as internal.");
        }
        db.update("""
            insert into public.profiles (id, is_internal) values (:id, :internal)
            on conflict (id) do update set is_internal = excluded.is_internal""", p);
        logAction(adminId, (internal ? "Marked " : "Unmarked ") + userId + " as internal / test account");
    }

    public Instant statsStart() {
        return scope.start();
    }

    /** Metadata only: no CV content leaves this method. */
    public Page<CvRow> cvs(String query, int page) {
        String q = clean(query);
        var p = paging(page).addValue("pattern", like(q)).addValue("from", Timestamp.from(scope.start()));
        // Only CVs created since the stats start, by external users.
        String where = "where c.created_at >= :from and " + ext("c.user_id")
            + (q.isEmpty() ? "" : " and (u.email ilike :pattern or c.title ilike :pattern)");
        long total = count("select count(*) from public.cvs c join auth.users u on u.id = c.user_id " + where, p);
        List<CvRow> rows = db.query("""
            select c.id, u.email, c.title, c.created_at,
                   (select a.overall_score from public.analyses a where a.cv_id = c.id
                    order by a.created_at desc limit 1) as last_score
            from public.cvs c join auth.users u on u.id = c.user_id
            """ + where + " order by c.created_at desc limit :limit offset :offset", p,
            (rs, i) -> new CvRow(rs.getObject("id", UUID.class), rs.getString("email"), rs.getString("title"),
                instant(rs, "created_at"), (Integer) rs.getObject("last_score")));
        return new Page<>(rows, total, Math.max(page, 0), PAGE_SIZE);
    }

    /** Logs the view (admin, CV, reason) and only then returns the content, in one transaction. */
    @Transactional
    public CvContent viewCv(UUID adminId, UUID cvId, String reason) {
        String why = reason == null ? "" : reason.strip();
        if (why.length() < 3 || why.length() > 300) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Give a reason of 3 to 300 characters.");
        }
        var p = new MapSqlParameterSource("cv", cvId).addValue("admin", adminId).addValue("reason", why);
        List<CvContent> found = db.query("""
            select c.id, u.email, c.title, c.content::text as content, c.job_description, c.created_at
            from public.cvs c join auth.users u on u.id = c.user_id where c.id = :cv""", p,
            (rs, i) -> new CvContent(rs.getObject("id", UUID.class), rs.getString("email"), rs.getString("title"),
                json.readTree(rs.getString("content")), rs.getString("job_description"), instant(rs, "created_at")));
        if (found.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "CV not found.");
        db.update("insert into public.admin_audit_log (admin_id, cv_id, reason) values (:admin, :cv, :reason)", p);
        return found.get(0);
    }

    /** Audit-log row for an admin action that isn't about one CV (e.g. deleting page views). */
    public void logAction(UUID adminId, String reason) {
        db.update("insert into public.admin_audit_log (admin_id, reason) values (:admin, :reason)",
            new MapSqlParameterSource("admin", adminId).addValue("reason", reason));
    }

    public Page<AuditRow> audit(int page) {
        var p = paging(page);
        long total = count("select count(*) from public.admin_audit_log", p);
        List<AuditRow> rows = db.query("""
            select l.id, l.created_at, a.email as admin_email, l.cv_id, c.title, o.email as owner_email, l.reason
            from public.admin_audit_log l
            left join auth.users a on a.id = l.admin_id
            left join public.cvs c on c.id = l.cv_id
            left join auth.users o on o.id = c.user_id
            order by l.created_at desc limit :limit offset :offset""", p,
            (rs, i) -> new AuditRow(rs.getLong("id"), instant(rs, "created_at"), rs.getString("admin_email"),
                rs.getObject("cv_id", UUID.class), rs.getString("title"), rs.getString("owner_email"),
                rs.getString("reason")));
        return new Page<>(rows, total, Math.max(page, 0), PAGE_SIZE);
    }

    private long count(String sql, MapSqlParameterSource p) {
        Long value = db.queryForObject(sql, p, Long.class);
        return value == null ? 0 : value;
    }

    private List<Count> counts(String sql, MapSqlParameterSource p) {
        return db.query(sql + " order by n desc limit " + TOP, p, (rs, i) -> new Count(rs.getString("key"), rs.getLong("n")));
    }

    private Map<LocalDate, Long> byDay(String sql, MapSqlParameterSource p) {
        Map<LocalDate, Long> result = new HashMap<>();
        db.query(sql, p, rs -> {
            result.put(rs.getObject("day", LocalDate.class), rs.getLong("n"));
        });
        return result;
    }

    private static MapSqlParameterSource paging(int page) {
        int safe = Math.min(Math.max(page, 0), 10_000);
        return new MapSqlParameterSource("limit", PAGE_SIZE).addValue("offset", safe * PAGE_SIZE);
    }

    private static String clean(String query) {
        if (query == null) return "";
        String q = query.strip();
        return q.length() > 100 ? q.substring(0, 100) : q;
    }

    /** An ILIKE pattern that treats % and _ in the search text literally. */
    private static String like(String q) {
        return "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    private static long num(Object value) {
        return value == null ? 0 : ((Number) value).longValue();
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
