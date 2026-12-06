package com.rayen.backend.cv;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.rayen.backend.config.UploadExceptionHandler;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.json.JsonMapper;

/**
 * The same CV as .docx (Word list paragraphs, a tab before the dates) and as .pdf (bullet glyphs,
 * right-aligned dates) must give the same text, so the frontend reads the same sections, bullets
 * and contact fields from both. EXPECTED is also the input of the frontend's cv-import.spec.ts.
 */
class SameCvDocxPdfTests {
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new CvExtractionController())
        .setControllerAdvice(new UploadExceptionHandler()).build();

    /** A line of the CV: plain text, a list item, or a title with dates on the right. */
    private record Line(String text, boolean bullet, String dates) {
        static Line text(String text) { return new Line(text, false, null); }
        static Line bullet(String text) { return new Line(text, true, null); }
        static Line dated(String text, String dates) { return new Line(text, false, dates); }
    }

    private static final List<Line> CV = List.of(
        Line.text("Max Mustermann"),
        Line.text("max@example.com · +49 170 1234567 · Berlin · linkedin.com/in/max · github.com/max · max-mustermann.de"),
        Line.text("Profil"),
        Line.text("Informatikstudent mit Erfahrung in Java und Angular."),
        Line.text("Berufserfahrung"),
        Line.dated("Werkstudent | Beispiel GmbH", "03/2023 – heute"),
        Line.bullet("Entwicklung von REST-APIs mit Spring Boot"),
        Line.bullet("Wartung der Angular-Oberfläche"),
        Line.text("Hochschulprojekte"),
        Line.dated("Lernplattform | Angular, Spring", "2024"),
        Line.bullet("Login und Rollen umgesetzt"),
        Line.text("Bildung"),
        Line.dated("B.Sc. Informatik, TU Berlin", "2021 – 2025"),
        Line.bullet("Schwerpunkt Softwaretechnik"),
        Line.text("Zertifikate"),
        Line.dated("Oracle Java SE 17 Developer", "2023"),
        Line.text("Kenntnisse"),
        Line.text("Programmierung: Java, TypeScript, SQL"),
        Line.text("Sprachen"),
        Line.text("Deutsch (Muttersprache), Englisch (C1)"));

    static final String EXPECTED = String.join("\n",
        "Max Mustermann",
        "max@example.com · +49 170 1234567 · Berlin · linkedin.com/in/max · github.com/max · max-mustermann.de",
        "Profil",
        "Informatikstudent mit Erfahrung in Java und Angular.",
        "Berufserfahrung",
        "Werkstudent | Beispiel GmbH   03/2023 – heute",
        "• Entwicklung von REST-APIs mit Spring Boot",
        "• Wartung der Angular-Oberfläche",
        "Hochschulprojekte",
        "Lernplattform | Angular, Spring   2024",
        "• Login und Rollen umgesetzt",
        "Bildung",
        "B.Sc. Informatik, TU Berlin   2021 – 2025",
        "• Schwerpunkt Softwaretechnik",
        "Zertifikate",
        "Oracle Java SE 17 Developer   2023",
        "Kenntnisse",
        "Programmierung: Java, TypeScript, SQL",
        "Sprachen",
        "Deutsch (Muttersprache), Englisch (C1)");

    static byte[] docx() throws Exception {
        var body = new StringBuilder();
        for (Line line : CV) {
            body.append("<w:p>");
            if (line.bullet()) body.append("<w:pPr><w:numPr><w:ilvl w:val=\"0\"/><w:numId w:val=\"1\"/></w:numPr></w:pPr>");
            body.append("<w:r><w:t xml:space=\"preserve\">").append(line.text()).append("</w:t></w:r>");
            if (line.dates() != null) body.append("<w:r><w:tab/><w:t>").append(line.dates()).append("</w:t></w:r>");
            body.append("</w:p>");
        }
        String xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><w:document xmlns:w=\""
            + "http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>" + body + "</w:body></w:document>";
        try (var output = new ByteArrayOutputStream(); var zip = new ZipOutputStream(output)) {
            zip.putNextEntry(new ZipEntry("word/document.xml"));
            zip.write(xml.getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
            zip.finish();
            return output.toByteArray();
        }
    }

    static byte[] pdf() throws Exception {
        try (var document = new PDDocument(); var output = new ByteArrayOutputStream()) {
            var page = new PDPage();
            document.addPage(page);
            var font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (var content = new PDPageContentStream(document, page)) {
                float y = 740;
                for (Line line : CV) {
                    float x = line.bullet() ? 50 : 40;
                    draw(content, font, x, y, line.bullet() ? "•" : line.text());
                    if (line.bullet()) draw(content, font, 60, y, line.text());
                    if (line.dates() != null) draw(content, font, 480, y, line.dates());
                    y -= 15;
                }
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private static void draw(PDPageContentStream content, PDType1Font font, float x, float y, String text) throws Exception {
        content.beginText();
        content.setFont(font, 9);
        content.newLineAtOffset(x, y);
        content.showText(text);
        content.endText();
    }

    private String extract(String name, byte[] bytes) throws Exception {
        String body = mvc.perform(multipart("/api/cv/extract").file(new MockMultipartFile("file", name, "application/octet-stream", bytes)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return JsonMapper.builder().build().readTree(body).path("text").asString();
    }

    @Test
    void docxAndPdfGiveTheSameText() throws Exception {
        assertEquals(EXPECTED, extract("cv.docx", docx()));
        assertEquals(EXPECTED, extract("cv.pdf", pdf()));
    }
}
