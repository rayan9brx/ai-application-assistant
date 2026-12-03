package com.rayen.backend.tracking;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Groups a visit's utm_source and referring domain into a traffic source: a known site's name,
 * "Direct" without either, or the domain (or utm_source) itself for any other site.
 * utm_source wins over the referrer.
 */
public final class TrafficSources {
    public static final String DIRECT = "Direct";
    /** Our own site and its subdomains: never a source. */
    private static final String OWN_DOMAIN = "rezumo.eu";
    private static final Pattern SAFE_TAG = Pattern.compile("[a-z0-9._-]{1,100}");

    /** Source name → domains (matched with their subdomains) and the utm_source names that mean it. */
    private static final Map<String, List<String>> SOURCES = new LinkedHashMap<>();
    static {
        SOURCES.put("Google", List.of("google", "google.com", "googleadservices.com"));
        SOURCES.put("Bing", List.of("bing", "bing.com"));
        SOURCES.put("DuckDuckGo", List.of("duckduckgo", "duckduckgo.com", "ddg"));
        SOURCES.put("Ecosia", List.of("ecosia", "ecosia.org"));
        SOURCES.put("Reddit", List.of("reddit", "reddit.com", "redd.it"));
        SOURCES.put("X", List.of("x", "twitter", "x.com", "twitter.com", "t.co"));
        SOURCES.put("LinkedIn", List.of("linkedin", "linkedin.com", "lnkd.in"));
        SOURCES.put("Instagram", List.of("instagram", "instagram.com"));
        SOURCES.put("TikTok", List.of("tiktok", "tiktok.com"));
        SOURCES.put("ChatGPT", List.of("chatgpt", "openai", "chatgpt.com", "chat.openai.com"));
        SOURCES.put("Claude", List.of("claude", "claude.ai"));
        SOURCES.put("Perplexity", List.of("perplexity", "perplexity.ai"));
        SOURCES.put("Gemini", List.of("gemini", "gemini.google.com", "bard.google.com"));
        SOURCES.put("GitHub", List.of("github", "github.com"));
    }

    private TrafficSources() {}

    /** The group for this visit; `referrerDomain` and `utmSource` are already cleaned (or null). */
    public static String group(String utmSource, String referrerDomain) {
        if (utmSource != null) {
            String known = known(utmSource);
            return known != null ? known : utmSource;
        }
        if (referrerDomain == null) return DIRECT;
        String known = known(referrerDomain);
        return known != null ? known : referrerDomain;
    }

    /** Lower-cased UTM tag of plain characters, or null. */
    public static String cleanTag(String value) {
        if (value == null) return null;
        String tag = value.strip().toLowerCase(Locale.ROOT);
        return SAFE_TAG.matcher(tag).matches() ? tag : null;
    }

    /** True for rezumo.eu and its subdomains. */
    public static boolean internal(String host) {
        return host.equals(OWN_DOMAIN) || host.endsWith("." + OWN_DOMAIN);
    }

    private static String known(String value) {
        // Gemini lives on a Google subdomain, so the more specific names are checked first.
        for (String name : List.of("Gemini")) {
            if (matches(value, SOURCES.get(name))) return name;
        }
        for (Map.Entry<String, List<String>> source : SOURCES.entrySet()) {
            if (matches(value, source.getValue())) return source.getKey();
        }
        // Google's country domains: google.de, google.co.uk…
        if (value.matches("(.+\\.)?google\\.[a-z.]{2,6}")) return "Google";
        return null;
    }

    private static boolean matches(String value, List<String> names) {
        for (String name : names) {
            if (value.equals(name) || (name.contains(".") && value.endsWith("." + name))) return true;
        }
        return false;
    }
}
