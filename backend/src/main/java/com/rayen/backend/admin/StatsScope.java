package com.rayen.backend.admin;

import java.sql.Timestamp;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * What the admin dashboard counts: only data created after admin_settings.stats_start_at, and
 * nothing by internal accounts (profiles.is_internal, and every admin). No data is deleted.
 */
@Component
public class StatsScope {
    private final JdbcTemplate jdbc;

    public StatsScope(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** SQL condition: true when `userColumn` is null (a guest) or belongs to an external user. */
    public static String external(String userColumn) {
        return "not exists (select 1 from public.profiles internal_profile where internal_profile.id = " + userColumn
            + " and (internal_profile.is_internal or internal_profile.role = 'admin'))";
    }

    public Instant start() {
        Timestamp value = jdbc.queryForObject("select stats_start_at from public.admin_settings where id", Timestamp.class);
        return value == null ? Instant.EPOCH : value.toInstant();
    }

    /** Starts counting again from now; returns the new start. */
    public Instant reset() {
        Timestamp value = jdbc.queryForObject("""
            insert into public.admin_settings (id, stats_start_at, updated_at) values (true, now(), now())
            on conflict (id) do update set stats_start_at = now(), updated_at = now()
            returning stats_start_at""", Timestamp.class);
        return value == null ? Instant.now() : value.toInstant();
    }
}
