package com.rayen.backend.analysis;

import static com.rayen.backend.analysis.CvAiService.array;
import static com.rayen.backend.analysis.CvAiService.integer;
import static com.rayen.backend.analysis.CvAiService.object;
import static com.rayen.backend.analysis.CvAiService.ordered;
import static com.rayen.backend.analysis.CvAiService.string;

import com.rayen.backend.analysis.CvAnalysis.Change;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Tailoring on the CV's structure: the frontend sends the CV as JSON (contact, summary, sections →
 * entries → title, subtitle, dates, bullets), the AI returns the same JSON with reworded text, and
 * only text values that may change and keep the structure become changes. Each change names the
 * value it replaces by path, so the frontend swaps exactly that line and the structure can't break.
 */
final class StructuredTailoring {
    private StructuredTailoring() {}

    record Entry(String title, String subtitle, String dates, List<String> details, List<String> bullets) {}

    /** kind: experience, projects, education, skills, certifications or other (set by the frontend). */
    record Section(String heading, String kind, List<String> lines, List<Entry> entries) {}

    record Cv(String name, String title, List<String> contact, String summary, List<Section> sections) {}

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final int MAX_CHANGES = 15;

    static final String SYSTEM = """
        You tailor a CV to one job ad, so the applicant can send it for exactly this job.
        """ + CvAiService.SHARED_RULES + """

        Honesty rule, above everything else: only rephrase, reorder and emphasize experience the CV
        already shows. Never invent or add skills, tools, jobs, employers, job titles, numbers, dates
        or degrees. If the job requires something the CV doesn't show, list it in missingKeywords.

        The CV is given as JSON. Return it in cv with exactly the same structure: the same sections in
        the same order with the same heading and kind, the same entries in the same order, and in each
        the same number of lines, details and bullets in the same order. Never add, remove, merge,
        split or move a section, entry, line, detail or bullet.
        You may change only these text values:
        - title: the target title line, moved toward the job title only as far as the CV's real
          experience supports it (keep it empty if it is empty).
        - summary: rewritten to lead with the most relevant real experience, about as long as before
          (keep it empty if it is empty).
        - bullets and details of entries, except in sections of kind "education": each one reworded
          with the job ad's wording where that wording is true for this person.
        - lines of sections of kind "skills": each line keeps its label (the text before ":") and
          exactly the same skills, reordered so the ones the job asks for come first.
        Copy everything else character for character: name, contact, headings, kinds, entry titles,
        subtitles and dates, and every section of kind "education". Change only values where it
        clearly helps for this job, at most 12. Values never contain line breaks or bullet characters.
        reasons: one item per changed value, with its path ("title", "summary",
        "sections/<i>/lines/<k>", "sections/<i>/entries/<j>/bullets/<k>" or
        "sections/<i>/entries/<j>/details/<k>", counting from 0) and one short sentence.

        matchBefore is an honest estimate (0-100) of how well the CV as it is matches the job; matchAfter
        the same estimate with your changes. Requirements the CV doesn't show keep matchAfter down.
        matchedKeywords: the job ad's important keywords that the CV truthfully shows.
        missingKeywords: the job ad's important requirements the CV doesn't show.
        company, jobTitle and location: short clean values from the job ad, never sentences, e.g.
        "Siemens", "Werkstudent AI Engineering", "Munich"; "" if the ad doesn't say.
        workMode: "On-site", "Hybrid" or "Remote"; jobType: "Full-time", "Part-time", "Werkstudent",
        "Internship" or "Mini-job"; "" for either when the ad doesn't say.
        notes: up to 4 short hints, for example where the user should add a real number.""";

    private static final Map<String, Object> STRINGS = array(string("Text, unchanged unless allowed"));

    static final Map<String, Object> SCHEMA = object(ordered(
        "company", string("Company from the job ad, or empty"),
        "jobTitle", string("Job title from the job ad, or empty"),
        "location", string("City from the job ad, or empty"),
        "workMode", Map.of("type", "string", "enum", CvAiService.WORK_MODES),
        "jobType", Map.of("type", "string", "enum", CvAiService.JOB_TYPES),
        "matchBefore", integer("0-100, the CV as it is"),
        "matchAfter", integer("0-100, with all changes applied"),
        "matchedKeywords", array(string("Job keyword the CV truthfully shows")),
        "missingKeywords", array(string("Job requirement the CV doesn't show")),
        "cv", object(ordered(
            "name", string("Unchanged"),
            "title", string("Target title"),
            "contact", array(string("Unchanged")),
            "summary", string("Summary"),
            "sections", array(object(ordered(
                "heading", string("Unchanged"),
                "kind", string("Unchanged"),
                "lines", STRINGS,
                "entries", array(object(ordered(
                    "title", string("Unchanged"),
                    "subtitle", string("Unchanged"),
                    "dates", string("Unchanged"),
                    "details", STRINGS,
                    "bullets", STRINGS)))))))),
        "reasons", array(object(ordered("path", string("Path of the changed value"), "reason", string("One short sentence")))),
        "notes", array(string("Short hint, e.g. where to add a real number"))));

    /** The client's structure, within size limits; null when there is none to use. */
    static Cv read(JsonNode node) {
        if (node == null || !node.isObject() || !node.path("sections").isArray()) return null;
        var sections = new ArrayList<Section>();
        for (JsonNode s : node.path("sections")) {
            if (sections.size() == 30) break;
            var entries = new ArrayList<Entry>();
            for (JsonNode e : s.path("entries")) {
                if (entries.size() == 40) break;
                entries.add(new Entry(str(e, "title"), str(e, "subtitle"), str(e, "dates"),
                    strings(e.path("details")), strings(e.path("bullets"))));
            }
            sections.add(new Section(str(s, "heading"), str(s, "kind"), strings(s.path("lines")), entries));
        }
        return new Cv(str(node, "name"), str(node, "title"), strings(node.path("contact")), str(node, "summary"), sections);
    }

    static String json(Cv cv) {
        return JSON.writeValueAsString(cv);
    }

    /**
     * The changes in the AI's CV, validated against the original: same sections (heading, kind),
     * entries and line/detail/bullet counts, in the same order. With `strict` a broken structure
     * throws (one retry); otherwise every part that doesn't match keeps its original text. Name,
     * contact, headings, entry titles, subtitles, dates and education are never changed.
     */
    static List<Change> changes(Cv original, JsonNode tailored, JsonNode reasonList, boolean strict) {
        if (!tailored.isObject()) throw new ClaudeClient.InvalidAiResponseException();
        if (strict && !sameShape(original, tailored)) throw new ClaudeClient.InvalidAiResponseException();
        var reasons = new HashMap<String, String>();
        for (JsonNode item : reasonList) reasons.putIfAbsent(item.path("path").asString(""), item.path("reason").asString(""));

        var out = new ArrayList<Change>();
        add(out, reasons, "title", "title", original.title(), tailored.path("title"));
        add(out, reasons, "summary", "summary", original.summary(), tailored.path("summary"));
        JsonNode sections = tailored.path("sections");
        for (int i = 0; i < original.sections().size() && i < sections.size(); i++) {
            Section section = original.sections().get(i);
            JsonNode t = sections.get(i);
            if (!section.heading().equals(t.path("heading").asString("")) || section.kind().equals("education")) continue;
            String base = "sections/" + i;
            if (section.kind().equals("skills")) {
                addAll(out, reasons, "skills", base + "/lines/", section.lines(), t.path("lines"));
            }
            JsonNode entries = t.path("entries");
            if (entries.size() != section.entries().size()) continue;
            for (int j = 0; j < section.entries().size(); j++) {
                Entry entry = section.entries().get(j);
                JsonNode e = entries.get(j);
                if (!entry.title().equals(e.path("title").asString("")) || !entry.dates().equals(e.path("dates").asString(""))) continue;
                addAll(out, reasons, "bullets", base + "/entries/" + j + "/bullets/", entry.bullets(), e.path("bullets"));
                addAll(out, reasons, "bullets", base + "/entries/" + j + "/details/", entry.details(), e.path("details"));
            }
        }
        return out.size() <= MAX_CHANGES ? out : out.subList(0, MAX_CHANGES);
    }

    /** Same sections, headings, kinds, entries and counts of lines, details and bullets. */
    static boolean sameShape(Cv original, JsonNode tailored) {
        JsonNode sections = tailored.path("sections");
        if (sections.size() != original.sections().size()) return false;
        for (int i = 0; i < sections.size(); i++) {
            Section s = original.sections().get(i);
            JsonNode t = sections.get(i);
            if (!s.heading().equals(t.path("heading").asString("")) || t.path("lines").size() != s.lines().size()
                || t.path("entries").size() != s.entries().size()) return false;
            for (int j = 0; j < s.entries().size(); j++) {
                Entry e = s.entries().get(j);
                JsonNode te = t.path("entries").get(j);
                if (te.path("bullets").size() != e.bullets().size() || te.path("details").size() != e.details().size()) return false;
            }
        }
        return true;
    }

    // A list is used only when its length matches: a merged or split bullet keeps the original list.
    private static void addAll(List<Change> out, Map<String, String> reasons, String section, String prefix,
                               List<String> original, JsonNode values) {
        if (!values.isArray() || values.size() != original.size()) return;
        for (int k = 0; k < original.size(); k++) add(out, reasons, section, prefix + k, original.get(k), values.get(k));
    }

    private static void add(List<Change> out, Map<String, String> reasons, String section, String path,
                            String original, JsonNode value) {
        if (original.isBlank() || !value.isString()) return;
        String replacement = clean(value.asString());
        if (replacement.isEmpty() || replacement.equals(clean(original))) return;
        // A rewrite, never a new paragraph.
        if (replacement.length() > Math.max(300, original.length() * 2)) return;
        if (section.equals("skills") && !sameSkills(original, replacement)) return;
        out.add(new Change(section, original, replacement, clip(reasons.getOrDefault(path, ""), 300), path));
    }

    /** One line: no line breaks, no leading bullet marker. */
    static String clean(String value) {
        return value.replaceAll("\\s+", " ").strip().replaceFirst("^[-•*–▪●◦‣·]\\s*", "").strip();
    }

    /** Same label (before ":") and the same skills, in any order. */
    static boolean sameSkills(String original, String replacement) {
        return label(original).equals(label(replacement))
            && CvAiService.skillTokens(rest(original)).equals(CvAiService.skillTokens(rest(replacement)));
    }

    private static String label(String line) {
        int colon = line.indexOf(':');
        return colon < 0 ? "" : clean(line.substring(0, colon)).toLowerCase(Locale.ROOT);
    }

    private static String rest(String line) {
        int colon = line.indexOf(':');
        return colon < 0 ? line : line.substring(colon + 1);
    }

    private static String str(JsonNode node, String name) {
        return clip(node.path(name).asString(""), 3000);
    }

    private static List<String> strings(JsonNode node) {
        var items = new ArrayList<String>();
        for (JsonNode item : node) {
            if (items.size() == 60) break;
            items.add(clip(item.asString(""), 3000));
        }
        return items;
    }

    private static String clip(String text, int max) {
        String value = text.strip();
        return value.length() <= max ? value : value.substring(0, max);
    }
}
