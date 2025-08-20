import type { NutritionData, AnalysisResult, NutrientAnalysis } from "@shared/schema";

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

// Mock OCR text extraction - in production, this would use Tesseract.js
export async function extractNutritionFromImage(imageFile: File): Promise<NutritionData> {
  // Simulate OCR processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Mock extracted data - in production, this would parse OCR text
  // This is just for demo purposes
  const mockData: Record<string, NutritionData> = {
    cereal: {
      sodium: 180,
      sodiumDV: 8,
      sugar: 4,
      sugarDV: 8,
      carbohydrates: 22,
      carbohydratesDV: 8,
      saturatedFat: 1,
      saturatedFatDV: 5,
      calories: 110,
      servingSize: "3/4 cup (30g)"
    },
    soup: {
      sodium: 1200,
      sodiumDV: 52,
      sugar: 8,
      sugarDV: 16,
      carbohydrates: 15,
      carbohydratesDV: 5,
      saturatedFat: 2,
      saturatedFatDV: 10,
      calories: 80,
      servingSize: "1 cup (240ml)"
    },
    chips: {
      sodium: 170,
      sodiumDV: 7,
      sugar: 0,
      sugarDV: 0,
      carbohydrates: 15,
      carbohydratesDV: 5,
      saturatedFat: 1.5,
      saturatedFatDV: 8,
      calories: 150,
      servingSize: "about 12 chips (28g)"
    }
  };

  // In production, implement actual OCR with Tesseract.js here
  return mockData.soup; // Default to soup for demo
}
