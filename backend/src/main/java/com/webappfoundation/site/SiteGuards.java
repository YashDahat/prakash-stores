package com.webappfoundation.site;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Collection;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

/** Small shared validation helpers for the site features (static only, not a bean). */
public final class SiteGuards {

    public static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private SiteGuards() {
    }

    public static Integer requireUser(Integer userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in to continue");
        }
        return userId;
    }

    public static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    public static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    public static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    public static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    public static LocalTime nowTime() {
        return LocalTime.now(ZONE);
    }

    public static String clean(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    /** Trim; null when blank; enforce required + max length. */
    public static String text(String raw, int max, String field, boolean required) {
        String t = clean(raw);
        if (t == null) {
            if (required) {
                throw bad(field + " is required");
            }
            return null;
        }
        if (t.length() > max) {
            throw bad(field + " must be at most " + max + " characters");
        }
        return t;
    }

    /** Normalise an Indian mobile number to +91XXXXXXXXXX (10 digits starting 6-9). */
    public static String mobile(String raw, String field, boolean required) {
        String t = clean(raw);
        if (t == null) {
            if (required) {
                throw bad(field + " is required");
            }
            return null;
        }
        String digits = t.replaceAll("[\\s\\-()]", "");
        if (digits.startsWith("+91")) {
            digits = digits.substring(3);
        } else if (digits.startsWith("91") && digits.length() == 12) {
            digits = digits.substring(2);
        } else if (digits.startsWith("0") && digits.length() == 11) {
            digits = digits.substring(1);
        }
        if (!digits.matches("[6-9]\\d{9}")) {
            throw bad(field + " must be a 10-digit Indian mobile number starting with 6, 7, 8 or 9");
        }
        return "+91" + digits;
    }

    public static boolean truthy(String v) {
        String s = v == null ? "" : v.trim().toLowerCase(Locale.ROOT);
        return s.equals("true") || s.equals("1") || s.equals("yes") || s.equals("y");
    }

    public static Integer parseIntOrNull(String v) {
        String t = clean(v);
        if (t == null) {
            return null;
        }
        try {
            return Integer.parseInt(t);
        } catch (NumberFormatException e) {
            throw bad("Not a whole number: " + t);
        }
    }

    /** Parse an enum leniently (case-insensitive; spaces/hyphens become underscores). */
    public static <E extends Enum<E>> E enumValue(Class<E> type, String raw, String field, boolean required) {
        String t = clean(raw);
        if (t == null) {
            if (required) {
                throw bad(field + " is required");
            }
            return null;
        }
        String norm = t.toUpperCase(Locale.ROOT).replaceAll("[\\s\\-]+", "_");
        for (E e : type.getEnumConstants()) {
            if (e.name().equals(norm)) {
                return e;
            }
        }
        throw bad(field + " must be one of " + java.util.Arrays.toString(type.getEnumConstants()));
    }

    /** Weekdays as ISO numbers 1 (Mon) .. 7 (Sun). Accepts "1,2,3", "MON,TUE" or blank/ALL/DAILY for every day. */
    public static Set<Integer> weekdays(String csv) {
        TreeSet<Integer> out = new TreeSet<>();
        String t = clean(csv);
        if (t == null || t.equalsIgnoreCase("all") || t.equalsIgnoreCase("daily")) {
            for (int i = 1; i <= 7; i++) {
                out.add(i);
            }
            return out;
        }
        for (String part : t.split("[,;\\s]+")) {
            if (part.isBlank()) {
                continue;
            }
            out.add(weekday(part));
        }
        if (out.isEmpty()) {
            throw bad("At least one weekday is required");
        }
        return out;
    }

    public static int weekday(String raw) {
        String p = raw.trim();
        if (p.matches("[1-7]")) {
            return Integer.parseInt(p);
        }
        String up = p.toUpperCase(Locale.ROOT);
        for (DayOfWeek d : DayOfWeek.values()) {
            if (up.length() >= 3 && d.name().startsWith(up.substring(0, 3))) {
                return d.getValue();
            }
        }
        throw bad("Unknown weekday: " + raw + " (use 1-7 or MON..SUN)");
    }

    public static String weekdaysCsv(Collection<Integer> days) {
        if (days == null || days.isEmpty()) {
            throw bad("At least one weekday is required");
        }
        for (Integer d : days) {
            if (d == null || d < 1 || d > 7) {
                throw bad("Weekdays must be numbers 1 (Mon) to 7 (Sun)");
            }
        }
        return new TreeSet<>(days).stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    public static LocalTime time(String raw, String field) {
        String t = clean(raw);
        if (t == null) {
            throw bad(field + " is required");
        }
        String[] patterns = {"H:mm", "H:mm:ss", "h:mm a", "h a", "ha", "h:mma"};
        for (String p : patterns) {
            try {
                return LocalTime.parse(t.toUpperCase(Locale.ROOT), DateTimeFormatter.ofPattern(p, Locale.ENGLISH));
            } catch (DateTimeParseException ignored) {
                // try next
            }
        }
        throw bad(field + " must be a time like 11:00 or 19:30");
    }

    public static LocalDate date(String raw, String field) {
        String t = clean(raw);
        if (t == null) {
            throw bad(field + " is required");
        }
        String[] patterns = {"yyyy-MM-dd", "d/M/yyyy", "d-M-yyyy"};
        for (String p : patterns) {
            try {
                return LocalDate.parse(t, DateTimeFormatter.ofPattern(p));
            } catch (DateTimeParseException ignored) {
                // try next
            }
        }
        throw bad(field + " must be a date like 2026-12-25");
    }

    /** Minimal HTML escaping for user-entered text placed in emails. */
    public static String html(String s) {
        if (s == null) {
            return "";
        }
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
