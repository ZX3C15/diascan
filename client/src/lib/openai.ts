import OpenAI from "openai";
import type { AnalysisResult, NutritionData } from "@shared/schema";

// Note: This should be called from a server-side function in production
// For demo purposes, we'll simulate the AI analysis
const openai = import.meta.env.VITE_OPENAI_API_KEY ? new OpenAI({ 
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true // Only for demo - use server-side in production
}) : null;

export async function generateNutritionSummary(
  productName: string,
  nutritionData: NutritionData,
  analysisResult: AnalysisResult
): Promise<string> {
  // Check if OpenAI API key is available
  if (!openai) {
    return "Nutritional analysis completed. The detailed breakdown shows the sodium, sugar, carbohydrate, and fat content relative to daily recommended values for managing hypertension and diabetes.";
  }
  
  try {
    const prompt = `
    Analyze this nutritional information for "${productName}" and provide a clear, informative summary focusing on hypertension and diabetes management:

    Nutrition Facts:
    - Sodium: ${nutritionData.sodium || 0}mg (${nutritionData.sodiumDV || 0}% DV)
    - Sugar: ${nutritionData.sugar || 0}g (${nutritionData.sugarDV || 0}% DV)
    - Carbohydrates: ${nutritionData.carbohydrates || 0}g (${nutritionData.carbohydratesDV || 0}% DV)
    - Saturated Fat: ${nutritionData.saturatedFat || 0}g (${nutritionData.saturatedFatDV || 0}% DV)

    Analysis Results:
    - Sodium: ${analysisResult.sodium.status} (${analysisResult.sodium.message})
    - Sugar: ${analysisResult.sugar.status} (${analysisResult.sugar.message})
    - Carbohydrates: ${analysisResult.carbohydrates.status} (${analysisResult.carbohydrates.message})
    - Saturated Fat: ${analysisResult.saturatedFat.status} (${analysisResult.saturatedFat.message})

    Provide a natural language explanation (2-3 sentences) that explains the health implications, especially for people managing hypertension and diabetes. Be informative but not overly technical.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are a nutrition expert specializing in hypertension and diabetes management. Provide clear, helpful analysis of food products."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.7
    });

    return response.choices[0]?.message?.content || "Analysis completed. Please consult with a healthcare provider for personalized dietary advice.";
  } catch (error) {
    console.error("Error generating AI summary:", error);
    return "Nutritional analysis completed. The detailed breakdown shows the sodium, sugar, carbohydrate, and fat content relative to daily recommended values for managing hypertension and diabetes.";
  }
}
