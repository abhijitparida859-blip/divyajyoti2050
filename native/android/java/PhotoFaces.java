package in.divyajyoti.panchang;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.PointF;
import android.media.FaceDetector;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;

/**
 * Finds the faces of a picked photo with the phone's own face finder (part of Android, works offline),
 * so that a printed calendar never cuts a face. Only the places come back; the photo is not kept or sent.
 */
final class PhotoFaces {
    private static final int MAX_FACES = 20;
    /** The finder misses faces that are very big or very small in the picture, so other sizes are tried. */
    private static final int[] SIDES = {640, 960, 320};

    /**
     * Tried on the phone with 35 temple pictures: what it wrongly took for a face was either less sure than this
     * or nearly as wide as the picture. A real face that close is still shown whole, as the picture's main part.
     */
    private static final float SURE = 0.505f;
    private static final float WIDEST = 0.22f;

    private PhotoFaces() {}

    /** Places as shares of the picture: [{x, y, w, h}], an empty list when there is no face. */
    static JSONArray find(String dataUrl) {
        JSONArray none = new JSONArray();
        try {
            byte[] raw = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inPreferredConfig = Bitmap.Config.RGB_565;
            Bitmap photo = BitmapFactory.decodeByteArray(raw, 0, raw.length, o);
            if (photo == null) return none;
            int longest = Math.max(photo.getWidth(), photo.getHeight());
            for (int side : SIDES) {
                float k = Math.min(1f, side / (float) longest);
                JSONArray found = findAt(photo, k);
                if (found.length() > 0) return found;
            }
        } catch (Exception | OutOfMemoryError e) {
            return none;
        }
        return none;
    }

    private static JSONArray findAt(Bitmap photo, float k) throws Exception {
        JSONArray list = new JSONArray();
        // The finder takes only 565 pictures of an even width
        int w = Math.max(2, Math.round(photo.getWidth() * k)) & ~1;
        int h = Math.max(2, Math.round(photo.getHeight() * k));
        Bitmap scaled = Bitmap.createScaledBitmap(photo, w, h, true);
        Bitmap small = scaled.getConfig() == Bitmap.Config.RGB_565 ? scaled : scaled.copy(Bitmap.Config.RGB_565, false);
        FaceDetector.Face[] faces = new FaceDetector.Face[MAX_FACES];
        int n = new FaceDetector(w, h, MAX_FACES).findFaces(small, faces);
        PointF mid = new PointF();
        for (int i = 0; i < n; i++) {
            FaceDetector.Face f = faces[i];
            if (f == null || f.confidence() < SURE) continue;
            f.getMidPoint(mid);
            float e = f.eyesDistance();
            if (e < w * 0.012f || e > w * WIDEST) continue;
            // From the eyes to the whole face: hair above, chin below
            JSONObject o = new JSONObject();
            o.put("x", share(mid.x - e * 1.25f, w));
            o.put("y", share(mid.y - e * 1.5f, h));
            o.put("w", share(e * 2.5f, w));
            o.put("h", share(e * 3.3f, h));
            list.put(o);
        }
        return list;
    }

    private static double share(float v, int of) {
        return Double.parseDouble(String.format(Locale.US, "%.4f", v / of));
    }
}
