const functions = require('firebase-functions');
const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Serverless Cloud Function for Gemini API Civic Issue Vision Classification
 * The GEMINI_API_KEY remains safely on the server side in Firebase environment configuration.
 */
exports.classifyIssue = functions.https.onRequest(async (req, res) => {
  // Enable CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { image } = req.body || {};
    if (!image) {
      res.status(400).json({ error: 'Image data required' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY || functions.config().gemini?.key;
    if (!apiKey) {
      res.status(500).json({ error: 'Gemini API key not configured on server' });
      return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

    // Extract base64
    const matches = image.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
    const mimeType = matches ? matches[1] : 'image/jpeg';
    const base64Data = matches ? matches[2] : image;

    const prompt = `You are an expert municipal civic inspection AI for an Indian Municipal Corporation.
Analyze this street or neighborhood issue photo and classify it into EXACTLY ONE category:
1. "garbage_overflow" (Piles of trash, uncollected garbage, overflowing bins, street litter)
2. "pothole" (Crater, broken asphalt, hole in road, damaged road surface)
3. "water_leakage" (Broken water pipeline, flooded street from water main burst, leaking potable supply pipe)
4. "manhole" (Open manhole, missing sewer cover, broken drain grating, dangerous street pit)

If ambiguous, unclear, or not civic hazard, set confidence below 60.
Return JSON:
{
  "type": "garbage_overflow" | "pothole" | "water_leakage" | "manhole",
  "confidence": <integer 0-100>,
  "reason": "<short 1-line reason>"
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType,
        },
      },
    ]);

    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);

    res.json({
      type: parsed.type || 'pothole',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 80,
      reason: parsed.reason || 'Classified by Gemini Vision AI',
      source: 'gemini',
    });
  } catch (error) {
    console.error('Error classifying image:', error);
    res.status(500).json({ error: error.message || 'Classification failed' });
  }
});
