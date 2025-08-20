import type { NutritionData, AnalysisResult } from '@shared/schema';

// Enhanced health analysis with user profile awareness
export interface UserHealthProfile {
  healthConditions: string[];
  dailyGoals: {
    maxSodium: number;
    maxSugar: number;
    maxCalories: number;
    maxCarbs: number;
  };
  age: number;
  activityLevel: string;
  dietaryRestrictions: string[];
}

export interface EnhancedAnalysisResult extends AnalysisResult {
  personalizedScore: number;
  riskFactors: RiskFactor[];
  personalizedRecommendations: PersonalizedRecommendation[];
  healthGoalImpact: HealthGoalImpact;
  alternativeProducts: ProductAlternative[];
  longTermHealthImpact: string;
}

export interface RiskFactor {
  factor: string;
  severity: 'low' | 'moderate' | 'high';
  description: string;
  relatedConditions: string[];
}

export interface PersonalizedRecommendation {
  category: 'dietary' | 'lifestyle' | 'medical' | 'product';
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
  reasoning: string;
  expectedBenefit: string;
}

export interface HealthGoalImpact {
  dailySodiumProgress: number;
  dailySugarProgress: number;
  dailyCalorieProgress: number;
  dailyCarbProgress: number;
  goalAlignment: 'excellent' | 'good' | 'poor';
}

export interface ProductAlternative {
  category: string;
  suggestion: string;
  healthBenefit: string;
}

class EnhancedNutritionAnalyzer {
  private getUserProfile(): UserHealthProfile | null {
    const saved = localStorage.getItem('userProfile');
    return saved ? JSON.parse(saved) : null;
  }

  private getScanHistory(): any[] {
    const saved = localStorage.getItem('nutritionHistory');
    return saved ? JSON.parse(saved) : [];
  }

  analyzeNutritionWithProfile(nutritionData: NutritionData): EnhancedAnalysisResult {
    const userProfile = this.getUserProfile();
    const scanHistory = this.getScanHistory();
    
    // Base analysis
    const baseAnalysis = this.performBaseAnalysis(nutritionData);
    
    // Enhanced analysis with user context
    const riskFactors = this.identifyRiskFactors(nutritionData, userProfile);
    const personalizedRecommendations = this.generatePersonalizedRecommendations(nutritionData, userProfile, scanHistory);
    const healthGoalImpact = this.calculateHealthGoalImpact(nutritionData, userProfile);
    const alternativeProducts = this.suggestAlternativeProducts(nutritionData, userProfile);
    const personalizedScore = this.calculatePersonalizedScore(nutritionData, userProfile, baseAnalysis);
    
    return {
      ...baseAnalysis,
      personalizedScore,
      riskFactors,
      personalizedRecommendations,
      healthGoalImpact,
      alternativeProducts,
      longTermHealthImpact: this.assessLongTermImpact(nutritionData, userProfile, scanHistory)
    };
  }

  private performBaseAnalysis(nutritionData: NutritionData): AnalysisResult {
    const sodium = this.analyzeSodium(nutritionData.sodium || 0, nutritionData.sodiumDV || 0);
    const sugar = this.analyzeSugar(nutritionData.sugar || 0, nutritionData.sugarDV || 0);
    const carbohydrates = this.analyzeCarbohydrates(nutritionData.carbohydrates || 0, nutritionData.carbohydratesDV || 0);
    const saturatedFat = this.analyzeSaturatedFat(nutritionData.saturatedFat || 0, nutritionData.saturatedFatDV || 0);

    const recommendations = this.generateRecommendations(sodium, sugar, carbohydrates, saturatedFat);

    return {
      sodium,
      sugar,
      carbohydrates,
      saturatedFat,
      recommendations
    };
  }

  private analyzeSodium(sodium: number, dailyValue: number) {
    let status: 'green' | 'orange' | 'red';
    let message: string;
    
    if (sodium <= 140) {
      status = 'green';
      message = 'Low sodium content - excellent for heart health and blood pressure management.';
    } else if (sodium <= 400) {
      status = 'orange';
      message = 'Moderate sodium content - monitor daily intake, especially if you have high blood pressure.';
    } else {
      status = 'red';
      message = 'High sodium content - may contribute to high blood pressure and cardiovascular issues.';
    }

    return {
      value: sodium,
      dailyValuePercent: dailyValue,
      status,
      message,
      isRiskFactor: sodium > 400
    };
  }

  private analyzeSugar(sugar: number, dailyValue: number) {
    let status: 'green' | 'orange' | 'red';
    let message: string;
    
    if (sugar <= 5) {
      status = 'green';
      message = 'Low sugar content - supports stable blood glucose levels and dental health.';
    } else if (sugar <= 15) {
      status = 'orange';
      message = 'Moderate sugar content - be mindful of total daily sugar intake from all sources.';
    } else {
      status = 'red';
      message = 'High sugar content - may cause blood sugar spikes and contribute to diabetes risk.';
    }

    return {
      value: sugar,
      dailyValuePercent: dailyValue,
      status,
      message,
      isRiskFactor: sugar > 15
    };
  }

  private analyzeCarbohydrates(carbs: number, dailyValue: number) {
    let status: 'green' | 'orange' | 'red';
    let message: string;
    
    if (carbs <= 15) {
      status = 'green';
      message = 'Low carbohydrate content - minimal impact on blood sugar levels.';
    } else if (carbs <= 30) {
      status = 'orange';
      message = 'Moderate carbohydrate content - consider pairing with protein to slow absorption.';
    } else {
      status = 'red';
      message = 'High carbohydrate content - may significantly impact blood glucose levels.';
    }

    return {
      value: carbs,
      dailyValuePercent: dailyValue,
      status,
      message,
      isRiskFactor: carbs > 30
    };
  }

  private analyzeSaturatedFat(satFat: number, dailyValue: number) {
    let status: 'green' | 'orange' | 'red';
    let message: string;
    
    if (satFat <= 3) {
      status = 'green';
      message = 'Low saturated fat content - supports healthy cholesterol levels.';
    } else if (satFat <= 7) {
      status = 'orange';
      message = 'Moderate saturated fat content - monitor total daily saturated fat intake.';
    } else {
      status = 'red';
      message = 'High saturated fat content - may contribute to elevated cholesterol and heart disease risk.';
    }

    return {
      value: satFat,
      dailyValuePercent: dailyValue,
      status,
      message,
      isRiskFactor: satFat > 7
    };
  }

  private identifyRiskFactors(nutritionData: NutritionData, profile: UserHealthProfile | null): RiskFactor[] {
    const riskFactors: RiskFactor[] = [];

    if (!profile) return riskFactors;

    // High sodium risk
    if ((nutritionData.sodium || 0) > 400) {
      const hasHypertension = profile.healthConditions.includes('Hypertension');
      const hasHeartDisease = profile.healthConditions.includes('Heart Disease');
      
      riskFactors.push({
        factor: 'High Sodium Intake',
        severity: hasHypertension || hasHeartDisease ? 'high' : 'moderate',
        description: 'This product contains high levels of sodium which may worsen existing conditions or increase cardiovascular risk.',
        relatedConditions: ['Hypertension', 'Heart Disease', 'Kidney Disease']
      });
    }

    // High sugar risk for diabetics
    if ((nutritionData.sugar || 0) > 15) {
      const hasDiabetes = profile.healthConditions.includes('Diabetes Type 2') || profile.healthConditions.includes('Pre-diabetes');
      
      riskFactors.push({
        factor: 'High Sugar Content',
        severity: hasDiabetes ? 'high' : 'moderate',
        description: 'High sugar content may cause blood glucose spikes and impact diabetes management.',
        relatedConditions: ['Diabetes Type 2', 'Pre-diabetes', 'Metabolic Syndrome']
      });
    }

    // Age-related risks
    if (profile.age > 50) {
      if ((nutritionData.sodium || 0) > 300) {
        riskFactors.push({
          factor: 'Age-Related Sodium Sensitivity',
          severity: 'moderate',
          description: 'Adults over 50 are more sensitive to sodium and should limit intake for cardiovascular health.',
          relatedConditions: ['Age-related Hypertension', 'Cardiovascular Disease']
        });
      }
    }

    return riskFactors;
  }

  private generatePersonalizedRecommendations(
    nutritionData: NutritionData, 
    profile: UserHealthProfile | null, 
    scanHistory: any[]
  ): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    if (!profile) return recommendations;

    // High sodium recommendations
    if ((nutritionData.sodium || 0) > profile.dailyGoals.maxSodium * 0.3) {
      recommendations.push({
        category: 'dietary',
        priority: 'high',
        recommendation: 'Choose low-sodium alternatives or rinse canned foods before consumption',
        reasoning: 'This product exceeds 30% of your daily sodium goal in a single serving',
        expectedBenefit: 'Reduced blood pressure and cardiovascular risk'
      });
    }

    // High sugar recommendations
    if ((nutritionData.sugar || 0) > profile.dailyGoals.maxSugar * 0.4) {
      recommendations.push({
        category: 'dietary',
        priority: 'high',
        recommendation: 'Limit portion size and pair with high-fiber foods to slow sugar absorption',
        reasoning: 'This product contains 40% of your daily sugar goal',
        expectedBenefit: 'Better blood sugar control and reduced diabetes risk'
      });
    }

    // Activity level based recommendations
    if (profile.activityLevel === 'sedentary' && (nutritionData.calories || 0) > 200) {
      recommendations.push({
        category: 'lifestyle',
        priority: 'medium',
        recommendation: 'Consider increasing physical activity or reducing portion size',
        reasoning: 'Your sedentary lifestyle requires careful calorie management',
        expectedBenefit: 'Better weight management and metabolic health'
      });
    }

    // Health condition specific recommendations
    if (profile.healthConditions.includes('Hypertension')) {
      recommendations.push({
        category: 'medical',
        priority: 'high',
        recommendation: 'Monitor blood pressure more frequently when consuming high-sodium products',
        reasoning: 'Your hypertension requires strict sodium monitoring',
        expectedBenefit: 'Better blood pressure control and reduced cardiovascular events'
      });
    }

    // Pattern-based recommendations from scan history
    const recentHighSodiumScans = scanHistory.filter(scan => 
      scan.nutritionData?.sodium > 400 && 
      new Date(scan.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length;

    if (recentHighSodiumScans >= 3) {
      recommendations.push({
        category: 'dietary',
        priority: 'high',
        recommendation: 'You\'ve scanned several high-sodium products this week. Consider meal planning to reduce sodium intake',
        reasoning: 'Pattern analysis shows repeated high-sodium food choices',
        expectedBenefit: 'Long-term cardiovascular health improvement'
      });
    }

    return recommendations;
  }

  private calculateHealthGoalImpact(nutritionData: NutritionData, profile: UserHealthProfile | null): HealthGoalImpact {
    if (!profile) {
      return {
        dailySodiumProgress: 0,
        dailySugarProgress: 0,
        dailyCalorieProgress: 0,
        dailyCarbProgress: 0,
        goalAlignment: 'poor'
      };
    }

    const sodiumProgress = Math.round(((nutritionData.sodium || 0) / profile.dailyGoals.maxSodium) * 100);
    const sugarProgress = Math.round(((nutritionData.sugar || 0) / profile.dailyGoals.maxSugar) * 100);
    const calorieProgress = Math.round(((nutritionData.calories || 0) / profile.dailyGoals.maxCalories) * 100);
    const carbProgress = Math.round(((nutritionData.carbohydrates || 0) / profile.dailyGoals.maxCarbs) * 100);

    const avgProgress = (sodiumProgress + sugarProgress + calorieProgress + carbProgress) / 4;
    let goalAlignment: 'excellent' | 'good' | 'poor';

    if (avgProgress <= 15) goalAlignment = 'excellent';
    else if (avgProgress <= 30) goalAlignment = 'good';
    else goalAlignment = 'poor';

    return {
      dailySodiumProgress: sodiumProgress,
      dailySugarProgress: sugarProgress,
      dailyCalorieProgress: calorieProgress,
      dailyCarbProgress: carbProgress,
      goalAlignment
    };
  }

  private suggestAlternativeProducts(nutritionData: NutritionData, profile: UserHealthProfile | null): ProductAlternative[] {
    const alternatives: ProductAlternative[] = [];

    // High sodium alternatives
    if ((nutritionData.sodium || 0) > 400) {
      alternatives.push({
        category: 'Low-Sodium Options',
        suggestion: 'Look for products labeled "No Salt Added" or "Low Sodium" (less than 140mg per serving)',
        healthBenefit: 'Reduces blood pressure and cardiovascular risk'
      });
    }

    // High sugar alternatives
    if ((nutritionData.sugar || 0) > 15) {
      alternatives.push({
        category: 'Sugar-Free Alternatives',
        suggestion: 'Choose unsweetened versions or products with natural sweeteners like stevia',
        healthBenefit: 'Better blood sugar control and reduced diabetes risk'
      });
    }

    // High calorie alternatives
    if ((nutritionData.calories || 0) > 300) {
      alternatives.push({
        category: 'Lower-Calorie Options',
        suggestion: 'Consider portion-controlled versions or products with higher fiber content',
        healthBenefit: 'Better weight management and satiety'
      });
    }

    // Dietary restriction alternatives
    if (profile?.dietaryRestrictions.includes('Low-Carb') && (nutritionData.carbohydrates || 0) > 20) {
      alternatives.push({
        category: 'Low-Carb Alternatives',
        suggestion: 'Look for keto-friendly or low-carb certified products',
        healthBenefit: 'Maintains ketosis and supports low-carb lifestyle'
      });
    }

    return alternatives;
  }

  private calculatePersonalizedScore(
    nutritionData: NutritionData, 
    profile: UserHealthProfile | null, 
    baseAnalysis: AnalysisResult
  ): number {
    let baseScore = this.convertOverallScoreToNumber(this.calculateOverallScore(baseAnalysis.sodium, baseAnalysis.sugar, baseAnalysis.carbohydrates, baseAnalysis.saturatedFat));
    
    if (!profile) return baseScore;

    // Adjust score based on personal health conditions
    if (profile.healthConditions.includes('Hypertension') && (nutritionData.sodium || 0) > 300) {
      baseScore -= 20;
    }
    
    if (profile.healthConditions.includes('Diabetes Type 2') && (nutritionData.sugar || 0) > 10) {
      baseScore -= 15;
    }

    if (profile.age > 65) {
      if ((nutritionData.sodium || 0) > 200) baseScore -= 10;
      if ((nutritionData.sugar || 0) > 8) baseScore -= 5;
    }

    // Positive adjustments for good choices
    if ((nutritionData.sodium || 0) < profile.dailyGoals.maxSodium * 0.1) {
      baseScore += 10;
    }

    return Math.max(0, Math.min(100, baseScore));
  }

  private assessLongTermImpact(
    nutritionData: NutritionData, 
    profile: UserHealthProfile | null, 
    scanHistory: any[]
  ): string {
    if (!profile) {
      return 'Set up your health profile for personalized long-term health impact analysis.';
    }

    const impacts: string[] = [];

    // Cardiovascular impact
    if ((nutritionData.sodium || 0) > 400 || (nutritionData.saturatedFat || 0) > 5) {
      if (profile.healthConditions.includes('Hypertension') || profile.healthConditions.includes('Heart Disease')) {
        impacts.push('May significantly worsen cardiovascular health over time');
      } else {
        impacts.push('Regular consumption may increase cardiovascular disease risk');
      }
    }

    // Diabetes impact
    if ((nutritionData.sugar || 0) > 15 || (nutritionData.carbohydrates || 0) > 30) {
      if (profile.healthConditions.includes('Diabetes Type 2') || profile.healthConditions.includes('Pre-diabetes')) {
        impacts.push('Could significantly impact blood sugar control and diabetes progression');
      } else {
        impacts.push('May contribute to insulin resistance and diabetes risk over time');
      }
    }

    // Pattern analysis
    const recentScans = scanHistory.filter(scan => 
      new Date(scan.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );

    if (recentScans.length >= 5) {
      const avgSodium = recentScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0) / recentScans.length;
      if (avgSodium > 500) {
        impacts.push('Your monthly sodium intake pattern suggests elevated long-term cardiovascular risk');
      }
    }

    if (impacts.length === 0) {
      return 'This product aligns well with your health goals and should have minimal negative long-term health impact.';
    }

    return impacts.join('. ') + '. Consider consulting with a healthcare professional for personalized advice.';
  }

  private convertOverallScoreToNumber(score: string): number {
    switch (score) {
      case 'green': return 85;
      case 'orange': return 60;
      case 'red': return 30;
      default: return 50;
    }
  }

  private calculateOverallScore(sodium: any, sugar: any, carbs: any, satFat: any): string {
    const scores = [sodium.status, sugar.status, carbs.status, satFat.status];
    
    const redCount = scores.filter(s => s === 'red').length;
    const orangeCount = scores.filter(s => s === 'orange').length;
    
    if (redCount >= 2) return 'red';
    if (redCount >= 1 || orangeCount >= 3) return 'orange';
    return 'green';
  }

  private generateRecommendations(sodium: any, sugar: any, carbs: any, satFat: any): string[] {
    const recommendations: string[] = [];
    
    if (sodium.status === 'red' || sodium.status === 'orange') {
      recommendations.push('Choose lower sodium alternatives when possible (less than 140mg per serving is ideal)');
    }
    
    if (sugar.status === 'red' || sugar.status === 'orange') {
      recommendations.push('Look for unsweetened versions or limit portion size to reduce sugar intake');
    }
    
    if (carbs.status === 'red' || carbs.status === 'orange') {
      recommendations.push('Pair with protein and healthy fats to slow carbohydrate absorption');
    }
    
    if (satFat.status === 'red' || satFat.status === 'orange') {
      recommendations.push('Balance with foods high in unsaturated fats like nuts, seeds, and avocado');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('This product aligns well with healthy dietary guidelines');
      recommendations.push('Consider portion control as part of a balanced diet');
    }
    
    return recommendations;
  }
}

export const enhancedNutritionAnalyzer = new EnhancedNutritionAnalyzer();