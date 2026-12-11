import { getGenerativeModel, Schema } from 'firebase/ai';
import { ai, isFirebaseConfigured } from './firebase';
import {
  WasteCategory,
  EstimatedVolume,
  SeverityLevel,
  SWM_WASTE_CATEGORIES,
} from '../types';

export interface WasteAnalysisResult {
  is_valid_waste_image: boolean;
  rejection_reason: string | null;
  primary_category: WasteCategory;
  secondary_categories: WasteCategory[];
  confidence: number; // 0 to 1
  severity: SeverityLevel;
  estimated_volume: EstimatedVolume;
  items_detected: string[];
  description: string;
  aiUnavailable?: boolean;
  source: 'firebase-ai' | 'manual-fallback';
}

export const WASTE_CLASSIFICATION_PROMPT =
  'You are an assistant for a municipal waste-complaint system in India. Analyse this photo. First decide if it actually shows waste or garbage. If the photo is blurry, too dark, a selfie, or shows no waste, set is_valid_waste_image to false and give the reason. Otherwise classify the waste using only the allowed categories, list visible items, and estimate severity based on quantity, spread, and risk to health (high if hazardous, blocking a road, near water, or very large). Respond only with JSON matching the schema.';

const wasteClassificationSchema = Schema.object({
  properties: {
    is_valid_waste_image: Schema.boolean(),
    rejection_reason: Schema.string({ nullable: true }),
    primary_category: Schema.enumString({ enum: [...SWM_WASTE_CATEGORIES] }),
    secondary_categories: Schema.array({
      items: Schema.enumString({ enum: [...SWM_WASTE_CATEGORIES] }),
    }),
    confidence: Schema.number(),
    severity: Schema.enumString({ enum: ['low', 'medium', 'high'] }),
    estimated_volume: Schema.enumString({
      enum: ['small (bag)', 'medium (pile)', 'large (dump / overflowing bin)'],
    }),
    items_detected: Schema.array({ items: Schema.string() }),
    description: Schema.string(),
  },
});

function clampConfidence(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return 0.7;
  // Normalize in case model outputs percentage 0-100 instead of 0-1
  const normalized = num > 1 ? num / 100 : num;
  return Math.max(0, Math.min(1, Number(normalized.toFixed(2))));
}

function normalizeCategory(raw: unknown): WasteCategory {
  if (typeof raw === 'string') {
    const exact = SWM_WASTE_CATEGORIES.find(
      (cat) => cat.toLowerCase() === raw.trim().toLowerCase()
    );
    if (exact) return exact;
  }
  return 'Mixed / Unsegregated';
}

function normalizeVolume(raw: unknown): EstimatedVolume {
  if (raw === 'small (bag)' || raw === 'medium (pile)' || raw === 'large (dump / overflowing bin)') {
    return raw;
  }
  return 'medium (pile)';
}

function normalizeSeverity(raw: unknown): SeverityLevel {
  if (raw === 'low' || raw === 'medium' || raw === 'high') {
    return raw;
  }
  return 'medium';
}

/**
 * Analyze waste photo using Gemini via Firebase AI Logic (Gemini Developer API, no API key in frontend code).
 * Gracefully falls back to manual selection when offline or AI is unavailable.
 */
export async function analyzeWasteImage(imageDataUrl: string): Promise<WasteAnalysisResult> {
  const matches = imageDataUrl.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
  const mimeType = matches ? matches[1] : 'image/jpeg';
  const base64Data = matches ? matches[2] : imageDataUrl;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return buildFallbackResult('You are offline. Please select the waste category manually.');
  }

  if (isFirebaseConfigured && ai) {
    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash'];

    for (const modelName of modelsToTry) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: wasteClassificationSchema,
            temperature: 0.2,
          },
        });

        const response = await model.generateContent([
          WASTE_CLASSIFICATION_PROMPT,
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
        ]);

        const text = response.response.text();
        const parsed = JSON.parse(text);

        const primaryCategory = normalizeCategory(parsed.primary_category);
        const secondaryCategories = Array.isArray(parsed.secondary_categories)
          ? parsed.secondary_categories
              .map((c: unknown) => normalizeCategory(c))
              .filter((c: WasteCategory) => c !== primaryCategory)
          : [];

        return {
          is_valid_waste_image: Boolean(parsed.is_valid_waste_image),
          rejection_reason:
            parsed.is_valid_waste_image === false
              ? String(
                  parsed.rejection_reason ||
                    'This photo does not clearly show municipal waste or garbage.'
                )
              : null,
          primary_category: primaryCategory,
          secondary_categories: secondaryCategories,
          confidence: clampConfidence(parsed.confidence),
          severity: normalizeSeverity(parsed.severity),
          estimated_volume: normalizeVolume(parsed.estimated_volume),
          items_detected: Array.isArray(parsed.items_detected)
            ? parsed.items_detected.map((item: unknown) => String(item).trim()).filter(Boolean)
            : [],
          description:
            typeof parsed.description === 'string' && parsed.description.trim()
              ? parsed.description.trim()
              : 'Municipal waste issue detected in photo.',
          source: 'firebase-ai',
        };
      } catch (err) {
        console.warn(`Firebase AI Logic (${modelName}) error:`, err);
      }
    }
  }

  // Fallback when Firebase AI Logic is not yet configured in .env or request fails
  return buildFallbackResult(
    'AI waste scanner unavailable right now — please choose the category manually.'
  );
}

function buildFallbackResult(reason: string): WasteAnalysisResult {
  return {
    is_valid_waste_image: true,
    rejection_reason: null,
    primary_category: 'Mixed / Unsegregated',
    secondary_categories: [],
    confidence: 0,
    severity: 'medium',
    estimated_volume: 'medium (pile)',
    items_detected: [],
    description: reason,
    aiUnavailable: true,
    source: 'manual-fallback',
  };
}
