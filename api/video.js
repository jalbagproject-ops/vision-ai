
export default async function handler(req, res) {
  const API_KEY = process.env.MAGIC_HOUR_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      error: "API key is missing in Vercel."
    });
  }

  if (req.method === "POST") {
    try {
      const { prompt, duration, ratio } = req.body || {};

      if (!prompt || typeof prompt !== "string" || prompt.length > 3000) {
        return res.status(400).json({
          error: "Enter a valid prompt (maximum 3000 characters)."
        });
      }

      const seconds = Number(duration);
      const allowedRatios = ["16:9", "9:16", "1:1"];

      if (![5, 10, 15].includes(seconds)) {
        return res.status(400).json({ error: "Invalid duration." });
      }

      if (!allowedRatios.includes(ratio)) {
        return res.status(400).json({ error: "Invalid aspect ratio." });
      }

      const response = await fetch(
        "https://api.magichour.ai/v1/text-to-video",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID()
          },
          body: JSON.stringify({
            end_seconds: seconds,
            aspect_ratio: ratio,
            model: "ltx-2.5",
            resolution: "480p",
            audio: false,
            name: "MotionAI Studio Video",
            style: { prompt }
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({
          error: data.message || "Video generation failed.",
          code: data.code
        });
      }

      return res.status(200).json(data);

    } catch (error) {
      return res.status(500).json({
        error: "Server error while creating video."
      });
    }
  }

  if (req.method === "GET") {
    try {
      const id = req.query.id;

      if (!id || typeof id !== "string" ||
          !/^[a-zA-Z0-9_-]+$/.test(id)) {
        return res.status(400).json({
          error: "Valid video ID required."
        });
      }

      const response = await fetch(
        `https://api.magichour.ai/v1/video-projects/${encodeURIComponent(id)}`,
        {
          headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Accept": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({
          error: data.message || "Could not check video status."
        });
      }

      return res.status(200).json(data);

    } catch (error) {
      return res.status(500).json({
        error: "Status check failed."
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: "Method not allowed." });
}

