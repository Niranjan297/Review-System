import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ReviewAnalysis {
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  toxicity: 'Yes' | 'No';
  summary: string;
}

export async function classifyReviews(reviews: string[]): Promise<ReviewAnalysis[]> {
  if (reviews.length === 0) return [];
  
  const prompt = `You are an AI module inside a professional Smart Review & Rating System.

Your job is to analyze multiple user reviews and return a STRICT JSON array of responses.

Instructions:
For EACH review in the provided list:
1. Analyze the sentiment of the review.
2. Detect if the review contains toxic, abusive, or offensive language.
3. Provide a short 1-line summary of the review.

Rules:
* Output ONLY a valid JSON array of objects
* Do NOT include explanations, markdown, or extra text
* Follow the exact JSON format for each object in the array

JSON Object Format:
{
  "sentiment": "Positive | Negative | Neutral",
  "toxicity": "Yes | No",
  "summary": "Short summary of the review in one sentence"
}

Guidelines:
* Sentiment must be based on overall tone
* Toxicity = "Yes" if any abusive, rude, or harmful language is present
* Summary must be concise (max 10 words)

Reviews to analyze:
${reviews.map((r, i) => `Review ${i + 1}: ${r}`).join('\n\n')}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sentiment: {
                type: Type.STRING,
                description: "Positive | Negative | Neutral",
              },
              toxicity: {
                type: Type.STRING,
                description: "Yes | No",
              },
              summary: {
                type: Type.STRING,
                description: "Short summary of the review in one sentence",
              },
            },
            required: ["sentiment", "toxicity", "summary"],
          },
        },
      },
    });
    
    const text = response.text?.trim() || "[]";
    const results = JSON.parse(text) as ReviewAnalysis[];
    
    // Normalize sentiments
    return results.map(res => ({
      ...res,
      sentiment: ['Positive', 'Negative', 'Neutral'].includes(res.sentiment) ? res.sentiment : 'Neutral'
    }));
  } catch (error) {
    console.error("Error classifying reviews:", error);
    throw error;
  }
}

export async function classifyReview(review: string): Promise<ReviewAnalysis> {
  const results = await classifyReviews([review]);
  return results[0] || { sentiment: 'Neutral', toxicity: 'No', summary: 'Failed to analyze' };
}
