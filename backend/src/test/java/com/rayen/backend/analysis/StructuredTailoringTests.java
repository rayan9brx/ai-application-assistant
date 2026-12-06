package com.rayen.backend.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.rayen.backend.analysis.CvAnalysis.Change;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** The AI's tailored CV must keep the structure; whatever breaks it keeps the original text. */
class StructuredTailoringTests {
    private static final JsonMapper JSON = JsonMapper.builder().build();

    // Experience, projects, education, certificates and skills, as the frontend sends them.
    private static final String CV = """
        {"name":"Max Mustermann","title":"Softwareentwickler","contact":["max@example.com · Berlin"],
         "summary":"Informatikstudent mit Erfahrung in Java und Angular.",
         "sections":[
          {"heading":"Berufserfahrung","kind":"experience","lines":[],"entries":[
            {"title":"Werkstudent | Beispiel GmbH","subtitle":"","dates":"2023 – heute","details":[],
             "bullets":["Entwicklung von REST-APIs","Wartung der Angular-Oberfläche"]}]},
          {"heading":"Hochschulprojekte","kind":"projects","lines":[],"entries":[
            {"title":"Lernplattform","subtitle":"","dates":"2024","details":[],"bullets":["Login umgesetzt"]}]},
          {"heading":"Bildung","kind":"education","lines":[],"entries":[
            {"title":"B.Sc. Informatik","subtitle":"","dates":"2021 – 2025","details":[],"bullets":["Schwerpunkt Softwaretechnik"]}]},
          {"heading":"Zertifikate","kind":"certifications","lines":[],"entries":[
            {"title":"Oracle Java SE 17","subtitle":"","dates":"2023","details":[],"bullets":[]}]},
          {"heading":"Kenntnisse","kind":"skills","lines":["Programmierung: Java, TypeScript, SQL"],"entries":[]}]}""";

    private static StructuredTailoring.Cv original() {
        return StructuredTailoring.read(JSON.readTree(CV));
    }

    private static ObjectNode copy() {
        return (ObjectNode) JSON.readTree(CV);
    }

    private static ObjectNode entry(ObjectNode cv, int section, int entry) {
        return (ObjectNode) cv.get("sections").get(section).get("entries").get(entry);
    }

    private static List<Change> changes(JsonNode tailored, boolean strict) {
        return StructuredTailoring.changes(original(), tailored, JSON.createArrayNode(), strict);
    }

    @Test
    void reworded_text_becomes_changes_with_paths() {
        ObjectNode cv = copy();
        cv.put("summary", "Informatikstudent mit Praxis in Java, Spring Boot und Angular.");
        ((ArrayNode) entry(cv, 0, 0).get("bullets")).set(0, "REST-APIs mit Spring Boot entwickelt");
        ((ArrayNode) entry(cv, 1, 0).get("bullets")).set(0, "• Login mit Rollen umgesetzt");
        ((ArrayNode) cv.get("sections").get(4).get("lines")).set(0, "Programmierung: SQL, Java, TypeScript");

        var changes = changes(cv, true);
        assertThat(changes).extracting(Change::path).containsExactly(
            "summary", "sections/0/entries/0/bullets/0", "sections/1/entries/0/bullets/0", "sections/4/lines/0");
        assertThat(changes.get(2).replacement()).isEqualTo("Login mit Rollen umgesetzt");
    }

    @Test
    void contact_names_dates_and_education_never_change() {
        ObjectNode cv = copy();
        cv.put("name", "Someone Else");
        ((ArrayNode) cv.get("contact")).set(0, "other@example.com");
        entry(cv, 0, 0).put("dates", "2020 – heute");
        ((ArrayNode) entry(cv, 0, 0).get("bullets")).set(0, "Changed, but the entry's dates were changed too");
        ((ArrayNode) entry(cv, 2, 0).get("bullets")).set(0, "Schwerpunkt KI");

        assertThat(changes(cv, true)).isEmpty();
    }

    @Test
    void merged_bullets_are_retried_then_keep_the_original() {
        ObjectNode cv = copy();
        var bullets = (ArrayNode) entry(cv, 0, 0).get("bullets");
        bullets.removeAll();
        bullets.add("REST-APIs und Angular-Oberfläche entwickelt");
        cv.put("summary", "Informatikstudent mit Praxis in Java und Angular.");

        assertThatThrownBy(() -> changes(cv, true)).isInstanceOf(ClaudeClient.InvalidAiResponseException.class);
        assertThat(changes(cv, false)).extracting(Change::path).containsExactly("summary");
    }

    @Test
    void a_moved_section_is_retried_then_ignored() {
        ObjectNode cv = copy();
        var sections = (ArrayNode) cv.get("sections");
        JsonNode projects = sections.remove(1);
        sections.insert(0, projects);

        assertThatThrownBy(() -> changes(cv, true)).isInstanceOf(ClaudeClient.InvalidAiResponseException.class);
        assertThat(changes(cv, false)).isEmpty();
    }

    @Test
    void skills_lines_may_only_be_reordered() {
        ObjectNode cv = copy();
        ((ArrayNode) cv.get("sections").get(4).get("lines")).set(0, "Programmierung: Java, Kubernetes, SQL");

        assertThat(changes(cv, true)).isEmpty();
    }
}
