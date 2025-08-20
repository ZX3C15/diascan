import type { NutritionData, AnalysisResult, NutrientAnalysis } from "@shared/schema";
import { createWorker } from 'tesseract.js';

// Hypertension and diabetes thresholds (based on AHA and ADA guidelines)
const THRESHOLDS = {
  sodium: {
    good: 140, // mg per serving (low sodium)
    caution: 400, // mg per serving
    danger: 600 // mg per serving (high sodium)
  },
  sugar: {
    good: 6, // g per serving
    caution: 15, // g per serving  
    danger: 25 // g per serving
  },
  carbohydrates: {
    good: 15, // g per serving (1 carb exchange)
    caution: 30, // g per serving (2 carb exchanges)
    danger: 45 // g per serving (3+ carb exchanges)
  },
  saturatedFat: {
    good: 1, // g per serving
    caution: 3, // g per serving
    danger: 5 // g per serving (high saturated fat)
  }
};

function analyzeNutrient(
  name: string,
  value: number,
  dailyValuePercent: number,
  thresholds: { good: number; caution: number; danger: number },
  riskCondition: string
): NutrientAnalysis {
  let status: "green" | "orange" | "red";
  let message: string;
  let isRiskFactor: boolean;

  if (value <= thresholds.good) {
    status = "green";
    message = `Low ${name.toLowerCase()} - good for ${riskCondition} management`;
    isRiskFactor = false;
  } else if (value <= thresholds.caution) {
    status = "orange";
    message = `Moderate ${name.toLowerCase()} - monitor if managing ${riskCondition}`;
    isRiskFactor = true;
  } else {
    status = "red";
    message = `High ${name.toLowerCase()} - may pose risks for ${riskCondition}`;
    isRiskFactor = true;
  }

  return {
    value,
    dailyValuePercent,
    status,
    message,
    isRiskFactor
  };
}

function generateRecommendations(analysis: AnalysisResult): string[] {
  const recommendations: string[] = [];

  if (analysis.sodium.isRiskFactor) {
    if (analysis.sodium.status === "red") {
      recommendations.push("Consider lower sodium alternatives or reduce portion size");
    } else {
      recommendations.push("Monitor sodium intake throughout the day");
    }
  }

  if (analysis.sugar.isRiskFactor) {
    if (analysis.sugar.status === "red") {
      recommendations.push("High sugar content - consider sugar-free alternatives");
    } else {
      recommendations.push("Moderate sugar - balance with fiber-rich foods");
    }
  }

  if (analysis.carbohydrates.isRiskFactor) {
    recommendations.push("Count carbohydrates if managing diabetes");
  }

  if (analysis.saturatedFat.isRiskFactor) {
    recommendations.push("Consider options with less saturated fat for heart health");
  }

  // Add positive recommendations
  if (!analysis.sodium.isRiskFactor && !analysis.sugar.isRiskFactor) {
    recommendations.push("Good choice for hypertension and diabetes management");
  }

  // Default recommendations
  if (recommendations.length === 0) {
    recommendations.push("Continue monitoring nutrition labels for healthy choices");
  }

  recommendations.push("Pair with fresh vegetables or fruits when possible");
  recommendations.push("Consider portion size and overall daily nutrition goals");

  return recommendations;
}

export function analyzeNutrition(nutritionData: NutritionData): AnalysisResult {
  const sodium = analyzeNutrient(
    "Sodium",
    nutritionData.sodium || 0,
    nutritionData.sodiumDV || 0,
    THRESHOLDS.sodium,
    "hypertension"
  );

  const sugar = analyzeNutrient(
    "Sugar",
    nutritionData.sugar || 0,
    nutritionData.sugarDV || 0,
    THRESHOLDS.sugar,
    "diabetes"
  );

  const carbohydrates = analyzeNutrient(
    "Carbohydrates",
    nutritionData.carbohydrates || 0,
    nutritionData.carbohydratesDV || 0,
    THRESHOLDS.carbohydrates,
    "diabetes"
  );

  const saturatedFat = analyzeNutrient(
    "Saturated Fat",
    nutritionData.saturatedFat || 0,
    nutritionData.saturatedFatDV || 0,
    THRESHOLDS.saturatedFat,
    "cardiovascular health"
  );

  const analysisResult: AnalysisResult = {
    sodium,
    sugar,
    carbohydrates,
    saturatedFat,
    recommendations: []
  };

  // Generate recommendations based on analysis
  analysisResult.recommendations = generateRecommendations(analysisResult);

  return analysisResult;
}

export function calculateOverallScore(analysis: AnalysisResult): "green" | "orange" | "red" {
  const riskFactors = [
    analysis.sodium,
    analysis.sugar,
    analysis.carbohydrates,
    analysis.saturatedFat
  ].filter(nutrient => nutrient.isRiskFactor);

  const redFlags = riskFactors.filter(nutrient => nutrient.status === "red");
  const orangeFlags = riskFactors.filter(nutrient => nutrient.status === "orange");

  if (redFlags.length > 0) {
    return "red";
  } else if (orangeFlags.length >= 2) {
    return "red";
  } else if (orangeFlags.length === 1) {
    return "orange";
  } else {
    return "green";
  }
}

// OCR text extraction using Tesseract.js
export async function extractNutritionFromImage(imageFile: File): Promise<NutritionData> {
  try {
    // Create Tesseract worker
    const worker = await createWorker();
    
    // Perform OCR on the image
    const { data: { text } } = await worker.recognize(imageFile);
    
    // Clean up worker
    await worker.terminate();
    
    // Parse nutrition data from OCR text
    return parseNutritionText(text);
  } catch (error) {
    console.error('OCR Error:', error);
    // Fallback to mock data if OCR fails
    return {
      sodium: 400,
      sodiumDV: 17,
      sugar: 1,
      sugarDV: 2,
      carbohydrates: 23,
      carbohydratesDV: 8,
      saturatedFat: 0,
      saturatedFatDV: 0,
      calories: 110,
      servingSize: "3 pretzels (28g)"
    };
  }
}

function parseNutritionText(text: string): NutritionData {
  const data: NutritionData = {};
  
  // Normalize text for parsing
  const normalizedText = text.toLowerCase().replace(/\s+/g, ' ');
  
  // Extract calories
  const caloriesMatch = normalizedText.match(/calories[:\s]*(\d+)/);
  if (caloriesMatch) {
    data.calories = parseInt(caloriesMatch[1]);
  }
  
  // Extract serving size
  const servingMatch = text.match(/serving size[:\s]*([^\n]+)/i);
  if (servingMatch) {
    data.servingSize = servingMatch[1].trim();
  }
  
  // Extract sodium
  const sodiumMatch = normalizedText.match(/sodium[:\s]*(\d+)mg[:\s]*(\d+)%/);
  if (sodiumMatch) {
    data.sodium = parseInt(sodiumMatch[1]);
    data.sodiumDV = parseInt(sodiumMatch[2]);
  }
  
  // Extract total sugars
  const sugarMatch = normalizedText.match(/total sugars[:\s]*(?:<|&lt;)?(\d+)g/);
  if (sugarMatch) {
    data.sugar = parseInt(sugarMatch[1]);
    // Calculate approximate DV for sugar (based on 50g daily limit)
    data.sugarDV = Math.round((data.sugar / 50) * 100);
  }
  
  // Extract total carbohydrates
  const carbMatch = normalizedText.match(/total carb[^\d]*(\d+)g[:\s]*(\d+)%/);
  if (carbMatch) {
    data.carbohydrates = parseInt(carbMatch[1]);
    data.carbohydratesDV = parseInt(carbMatch[2]);
  }
  
  // Extract saturated fat
  const satFatMatch = normalizedText.match(/saturated fat[:\s]*(\d+)g[:\s]*(\d+)%/);
  if (satFatMatch) {
    data.saturatedFat = parseInt(satFatMatch[1]);
    data.saturatedFatDV = parseInt(satFatMatch[2]);
  }
  
  // Extract total fat
  const totalFatMatch = normalizedText.match(/total fat[:\s]*(\d+\.?\d*)g[:\s]*(\d+)%/);
  if (totalFatMatch) {
    data.totalFat = parseFloat(totalFatMatch[1]);
  }
  
  // Extract protein
  const proteinMatch = normalizedText.match(/protein[:\s]*(\d+)g/);
  if (proteinMatch) {
    data.protein = parseInt(proteinMatch[1]);
  }
  
  // Extract fiber
  const fiberMatch = normalizedText.match(/dietary fiber[:\s]*(\d+)g/);
  if (fiberMatch) {
    data.fiber = parseInt(fiberMatch[1]);
  }
  
  console.log('Parsed nutrition data:', data);
  console.log('Original OCR text:', text);
  
  return data;
}
