package com.rayen.backend.cv;

import java.io.IOException;
import java.io.Writer;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;

/**
 * The text of a PDF CV in reading order, as close as possible to what DocxText gives for the same
 * CV in Word: lines sorted by their position on the page, a wide gap inside a line (right-aligned
 * dates) kept as three spaces like Word's tab, and bullet glyphs (Symbol/Wingdings "", "▪"…)
 * written as "• ", so both formats are read the same way afterwards.
 */
final class PdfText {
    /** A gap wider than this (in points) inside a line is a column gap, not a word space. */
    private static final float COLUMN_GAP = 18;

    private PdfText() {}

    static void write(PDDocument document, Writer output) throws IOException {
        var stripper = new Stripper();
        stripper.setSortByPosition(true);
        stripper.setLineSeparator("\n");
        stripper.setParagraphStart("");
        stripper.setParagraphEnd("");
        stripper.writeText(document, output);
    }

    /** Bullet glyphs at the start of a line, including Symbol / Wingdings private-use code points. */
    static String bullets(String line) {
        return line.replaceFirst("^(\\s*)[\\uf0b7\\uf0a7\\uf076\\uf0d8\\uf0fc\\u2022\\u25aa\\u25cf\\u25e6\\u2023\\u25a0\\u25ba\\u27a2\\u2713]\\s*", "$1• ");
    }

    private static final class Stripper extends PDFTextStripper {
        private float lastEnd = Float.NaN;
        private float lastY = Float.NaN;

        Stripper() {
            super();
        }

        @Override
        protected void writeString(String text, List<TextPosition> positions) throws IOException {
            if (!positions.isEmpty()) {
                TextPosition first = positions.get(0);
                boolean sameLine = !Float.isNaN(lastY) && Math.abs(first.getYDirAdj() - lastY) < first.getHeightDir();
                if (sameLine && first.getXDirAdj() - lastEnd > COLUMN_GAP) writeString("  ");
                TextPosition last = positions.get(positions.size() - 1);
                lastEnd = last.getXDirAdj() + last.getWidthDirAdj();
                lastY = last.getYDirAdj();
            }
            writeString(text);
        }

        @Override
        protected void writeLineSeparator() throws IOException {
            super.writeLineSeparator();
            lastEnd = Float.NaN;
            lastY = Float.NaN;
        }
    }
}
