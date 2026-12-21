// Vercel serverless function: fetch fresh reviews from Google Places API (New).
// Set GOOGLE_MAPS_API_KEY in Vercel Project Settings > Environment Variables.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Google Places API key is not configured." });
  }

  const placeId = "ChIJN9IrKITvDDkR3DXgC6x7mjM";
  const fields = "displayName,rating,userRatingCount,reviews";
  const url = "https://places.googleapis.com/v1/places/" +
    encodeURIComponent(placeId) + "?fields=" + encodeURIComponent(fields);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fields
      }
    });
    const payload = await response.json();

    if (!response.ok) {
      console.error("Google Places API error:", response.status, payload.error?.message || "Unknown error");
      return res.status(502).json({ error: "Google Places API request failed." });
    }

    const reviews = Array.isArray(payload.reviews) ? payload.reviews.slice(0, 5).map((review) => ({
      rating: review.rating ?? null,
      text: review.text?.text || "",
      relativePublishTimeDescription: review.relativePublishTimeDescription || "",
      publishTime: review.publishTime || "",
      authorAttribution: {
        displayName: review.authorAttribution?.displayName || "Google reviewer",
        uri: review.authorAttribution?.uri || "",
        photoUri: review.authorAttribution?.photoUri || ""
      }
    })) : [];

    return res.status(200).json({
      rating: payload.rating ?? null,
      userRatingCount: payload.userRatingCount ?? null,
      reviews
    });
  } catch (error) {
    console.error("Google Places API fetch failed:", error);
    return res.status(502).json({ error: "Unable to contact Google Places API." });
  }
};
