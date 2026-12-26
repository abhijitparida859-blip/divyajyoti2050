package in.divyajyoti.panchang;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;

/**
 * What the home screen widget says at one moment, read from the list the app sent
 * (src/core/widget/homeWidget.ts). Nothing is worked out here but which Tithi is running, which
 * Indian date it is, and when the next change comes. No Android class is used, so it can be checked
 * on a PC. An old day is never given as today: without an entry for today there is only `message`.
 */
final class WidgetMoment {
    static final int VERSION = 2;
    /** The Panchang's clock is Indian time everywhere in the app. */
    static final long IST_MS = 19_800_000L;
    private static final long DAY_MS = 86_400_000L;

    /** Set when no times can be shown: no place picked, or the days have run out. */
    String message;
    String title = "";
    String place = "";
    String head = "";
    /** The date with a short weekday, for the small sizes. */
    String headShort = "";
    String month = "";
    int tithiNo;
    String tithi = "";
    String until = "";
    String next = "";
    /** Tithi at sunrise, only when another one is running. */
    String udaya = "";
    String nakshatra = "";
    String sun = "";
    String rahuLabel = "";
    String rahu = "";
    /** The part of the day once, at the end. */
    String rahuShort = "";
    /** Only the two times, for the very smallest size. */
    String rahuBare = "";
    String fest = "";
    /** The next moment at which something above changes (ms); 0 = nothing to wait for. */
    long changeAt;

    static long istDay(long ms) {
        return Math.floorDiv(ms + IST_MS, DAY_MS);
    }

    static String istDate(long ms) {
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"), Locale.US);
        c.setTimeInMillis(ms + IST_MS);
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static String fill(String words, String mark, String value) {
        return value.isEmpty() ? "" : words.replace(mark, value);
    }

    /** Index of the span that runs at `now`; -1 when the list does not reach that far. */
    private static int running(JSONArray spans, long now) {
        for (int i = 0; spans != null && i < spans.length(); i++) {
            JSONObject s = spans.optJSONObject(i);
            if (s != null && s.optLong("end") > now) return i;
        }
        return -1;
    }

    private static String untilText(JSONObject words, JSONObject span, long now) {
        JSONArray u = words.optJSONArray("until");
        long days = istDay(span.optLong("end")) - istDay(now);
        String form = u == null ? "" : u.optString((int) Math.max(0, Math.min(2, days)));
        return fill(form, "{t}", span.optString("clock"));
    }

    /**
     * @param raw       the saved list, or null
     * @param now       the moment to show
     * @param phoneIst  true when the phone's own clock is on Indian time
     * @param openOnce  sentence in the phone's language for a list that is missing or of an old kind
     */
    static WidgetMoment at(String raw, long now, boolean phoneIst, String openOnce) {
        WidgetMoment m = new WidgetMoment();
        m.message = openOnce;
        if (raw == null) return m;
        try {
            JSONObject p = new JSONObject(raw);
            if (p.optInt("v") != VERSION) return m;
            m.title = p.optString("title");
            m.message = p.optString("need", p.optString("stale", openOnce));
            if (p.has("need")) return m;

            JSONObject day = null;
            JSONArray days = p.optJSONArray("days");
            String key = istDate(now);
            for (int i = 0; days != null && i < days.length(); i++) {
                JSONObject d = days.optJSONObject(i);
                if (d != null && key.equals(d.optString("date"))) {
                    day = d;
                    break;
                }
            }
            JSONArray tithis = p.optJSONArray("tithis");
            JSONArray naks = p.optJSONArray("naks");
            JSONObject words = p.optJSONObject("words");
            int ti = running(tithis, now);
            int ni = running(naks, now);
            if (day == null || words == null || ti < 0 || ni < 0) return m;

            m.message = null;
            JSONObject t = tithis.optJSONObject(ti);
            JSONObject after = tithis.optJSONObject(ti + 1);
            JSONObject n = naks.optJSONObject(ni);
            long midnight = istDay(now) * DAY_MS - IST_MS;
            long sunrise = midnight + day.optLong("rise") * 60_000L;

            m.place = p.optString("place") + (phoneIst ? "" : " · " + words.optString("ist"));
            m.head = day.optString("head");
            m.headShort = day.optString("headShort", m.head);
            m.month = day.optString("month");
            m.tithiNo = t.optInt("n");
            m.tithi = t.optString("name");
            m.until = untilText(words, t, now);
            if (after != null) m.next = fill(words.optString("next"), "{n}", after.optString("name"));
            boolean otherAtSunrise = day.optInt("t") != m.tithiNo;
            if (otherAtSunrise) m.udaya = fill(words.optString(now < sunrise ? "udayaSoon" : "udaya"), "{n}", day.optString("tName"));
            m.nakshatra = words.optString("nakshatra") + ": " + n.optString("name") + ", " + untilText(words, n, now);
            m.sun = day.optString("sun");
            m.rahuLabel = words.optString("rahu");
            m.rahu = day.optString("rahu");
            m.rahuShort = day.optString("rahuShort", m.rahu);
            m.rahuBare = day.optString("rahuBare", m.rahuShort);
            m.fest = day.optString("fest");

            long change = Math.min(midnight + DAY_MS, Math.min(t.optLong("end"), n.optLong("end")));
            if (otherAtSunrise && now < sunrise) change = Math.min(change, sunrise);
            m.changeAt = change;
            return m;
        } catch (Exception e) {
            WidgetMoment bad = new WidgetMoment();
            bad.message = openOnce;
            return bad;
        }
    }
}
