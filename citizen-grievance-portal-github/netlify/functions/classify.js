/**
 * Netlify Serverless Function for Gemini API Civic Issue Vision Classification.
 * Set GEMINI_API_KEY in Netlify Site Settings -> Environment variables.
 */
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const parsed = JSON.parse(event.body || '{}');
    const imageBase64 = parsed.image;

    if (!imageBase64) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Image data required' }),
      };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim() !== '' && apiKey !== 'your_gemini_api_key_here') {
      const matches = imageBase64.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
      const mimeType = matches ? matches[1] : 'image/jpeg';
      const base64Data = matches ? matches[2] : imageBase64;

      const prompt = `You are an expert civic inspection AI for a Municipal Corporation.
Analyze this photo of an urban street or civic neighborhood issue.
Classify the issue into EXACTLY ONE of these 4 civic categories:
1. "garbage_overflow" (Piles of trash, uncollected garbage, overflowing bins, street litter)
2. "pothole" (Crater, broken asphalt, hole in road, damaged road surface)
3. "water_leakage" (Broken water pipeline, flooded street from water main burst, leaking potable supply pipe)
4. "manhole" (Open manhole, missing sewer cover, broken drain grating, dangerous street pit)

If the image does not clearly depict any of these 4 issues or is ambiguous/unclear/unrelated, assign a confidence score below 60.
Respond strictly in JSON format without markdown fences:
{
  "type": "garbage_overflow" | "pothole" | "water_leakage" | "manhole",
  "confidence": <integer 0-100>,
  "reason": "<brief 1-sentence observation>"
}`;

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

      const apiResponse = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            response_mime_type: 'application/json',
          },
        }),
      });

      if (apiResponse.ok) {
        const result = await apiResponse.json();
        const candidateText = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          const cleaned = candidateText.trim().replace(/^```json/, '').replace(/```$/, '').trim();
          const aiData = JSON.parse(cleaned);
          return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: aiData.type || 'pothole',
              confidence: typeof aiData.confidence === 'number' ? aiData.confidence : 85,
              reason: aiData.reason || 'Detected by Gemini Vision AI',
              source: 'gemini',
            }),
          };
        }
      }
    }

    // Graceful simulation fallback if GEMINI_API_KEY is not set in Netlify env
    const validTypes = ['pothole', 'garbage_overflow', 'water_leakage', 'manhole'];
    const hash = imageBase64.length % validTypes.length;
    const chosenType = validTypes[hash];
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: chosenType,
        confidence: 88,
        reason: `Simulated detection (${apiKey ? 'Gemini fallback' : 'set GEMINI_API_KEY in Netlify env for live Gemini'})`,
        source: 'simulation',
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Server error' }),
    };
  }
};
