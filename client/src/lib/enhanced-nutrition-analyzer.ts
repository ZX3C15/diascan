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
      message = `EXCELLENT sodium level (${sodium}mg) - Supports optimal cardiovascular function, kidney health, and fluid balance. This meets FDA "Low Sodium" standards and aligns with heart-healthy eating patterns recommended by the American Heart Association.`;
    } else if (sodium <= 400) {
      status = 'orange';
      message = `MODERATE sodium level (${sodium}mg) - Within acceptable range but requires daily monitoring. Contributes ${dailyValue}% to daily limit. May cause mild fluid retention in sensitive individuals. Balance with potassium-rich foods (bananas, spinach) to counteract effects.`;
    } else {
      status = 'red';
      message = `HIGH sodium level (${sodium}mg) - Exceeds healthy limits and poses cardiovascular risk. Provides ${dailyValue}% of daily allowance in single serving. Can trigger immediate blood pressure elevation in hypertensive individuals and cause pronounced fluid retention within 2-4 hours.`;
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
      message = `EXCELLENT sugar level (${sugar}g) - Minimal glycemic impact supporting stable blood glucose, sustained energy levels, and optimal insulin sensitivity. Promotes healthy dental enamel and reduces inflammation markers. Safe for diabetic individuals and aligns with metabolic health goals.`;
    } else if (sugar <= 15) {
      status = 'orange';
      message = `MODERATE sugar level (${sugar}g) - Will cause mild blood glucose elevation lasting 1-2 hours. Represents ${Math.round((sugar/25)*100)}% of daily added sugar limit for women. May trigger mild cravings 2-3 hours post-consumption as blood sugar normalizes.`;
    } else {
      status = 'red';
      message = `HIGH sugar level (${sugar}g) - Will cause significant blood glucose spike within 15-30 minutes, followed by reactive hypoglycemia crash. Exceeds ${Math.round((sugar/25)*100)}% of daily sugar recommendation. Increases diabetes risk and promotes inflammatory pathways throughout body.`;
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
      message = `EXCELLENT carb level (${carbs}g) - Minimal glycemic load with stable blood sugar response. Represents 1 carb serving equivalent. Suitable for low-carb diets and diabetes management. Provides ${dailyValue}% of daily carb intake while maintaining metabolic flexibility.`;
    } else if (carbs <= 30) {
      status = 'orange';
      message = `MODERATE carb level (${carbs}g) - Equivalent to 2 carb servings, causing moderate blood glucose elevation for 2-3 hours. Best consumed pre-workout or with protein/fat to slow absorption rate. Contributes ${dailyValue}% to daily carbohydrate allowance.`;
    } else {
      status = 'red';
      message = `HIGH carb level (${carbs}g) - Substantial glycemic impact equivalent to ${Math.round(carbs/15)} carb servings. Will significantly elevate blood glucose for 3-4 hours. Provides ${dailyValue}% of daily carb limit and may interfere with fat burning metabolism for 4-6 hours post-consumption.`;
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
      message = `EXCELLENT saturated fat level (${satFat}g) - Supports optimal LDL cholesterol levels and cardiovascular health. Provides ${dailyValue}% of daily limit, leaving room for other nutritious sources. Promotes healthy inflammatory balance and arterial function.`;
    } else if (satFat <= 7) {
      status = 'orange';
      message = `MODERATE saturated fat level (${satFat}g) - Uses ${dailyValue}% of recommended daily limit (20g for 2000-cal diet). May slightly elevate LDL cholesterol if consumed regularly. Balance with omega-3 fatty acids and monounsaturated fats for optimal lipid profile.`;
    } else {
      status = 'red';
      message = `HIGH saturated fat level (${satFat}g) - Exceeds healthy limits and uses ${dailyValue}% of daily allowance. Can significantly increase LDL cholesterol within 2-4 weeks of regular intake. Promotes inflammatory pathways and atherosclerotic plaque formation, increasing cardiovascular disease risk by 17-23%.`;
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
    
    // Detailed Sodium Analysis
    if (sodium.status === 'red') {
      recommendations.push(
        `🧂 **HIGH SODIUM ALERT (${sodium.value}mg)**: This product contains excessive sodium levels. ` +
        `HIGH-SODIUM IMPACT: Can cause fluid retention, elevated blood pressure, and strain on kidneys. ` +
        `IMMEDIATE ACTION: Drink extra water, avoid additional salt today, and choose fresh fruits/vegetables for next meals. ` +
        `BETTER CHOICES: Look for "No Salt Added" or "Low Sodium" versions (under 140mg). Read labels carefully - even "reduced sodium" can be high. ` +
        `LONG-TERM: Regular high sodium intake significantly increases stroke risk by 23% and heart disease by 17% according to medical studies.`
      );
    } else if (sodium.status === 'orange') {
      recommendations.push(
        `🧂 **MODERATE SODIUM (${sodium.value}mg)**: This product has moderate sodium levels requiring attention. ` +
        `HEALTH IMPACT: May contribute to gradual blood pressure elevation and cardiovascular stress over time. ` +
        `BALANCE STRATEGY: Limit other sodium sources today - avoid processed foods, restaurant meals, and added table salt. ` +
        `ALTERNATIVES: Consider homemade versions with herbs/spices instead of salt, or brands specifically labeled "reduced sodium." ` +
        `MONITORING: Track your daily sodium intake - aim for under 2,300mg total (1 teaspoon of salt).`
      );
    }
    
    // Detailed Sugar Analysis
    if (sugar.status === 'red') {
      recommendations.push(
        `🍯 **HIGH SUGAR WARNING (${sugar.value}g)**: This product contains concerning sugar levels. ` +
        `BLOOD SUGAR IMPACT: Will cause rapid glucose spike, followed by crash, leading to hunger and cravings within 2-3 hours. ` +
        `IMMEDIATE ACTION: Have protein/fiber alongside to slow absorption. Take a 10-minute walk after eating to help glucose uptake. ` +
        `DIABETES RISK: Regular high sugar intake increases Type 2 diabetes risk by 26% and accelerates insulin resistance development. ` +
        `BETTER OPTIONS: Choose unsweetened versions, fresh fruits, or products with natural sweeteners like stevia or monk fruit.`
      );
    } else if (sugar.status === 'orange') {
      recommendations.push(
        `🍯 **MODERATE SUGAR (${sugar.value}g)**: This product has notable sugar content requiring mindful consumption. ` +
        `METABOLIC IMPACT: May contribute to blood sugar fluctuations and afternoon energy crashes. ` +
        `TIMING STRATEGY: Best consumed earlier in the day when metabolism is more active, or post-workout when muscles can utilize glucose efficiently. ` +
        `PORTION CONTROL: Consider eating half now, saving the rest for later, or sharing with someone to reduce sugar load. ` +
        `DAILY LIMIT: Women should limit added sugars to 25g/day, men to 37g/day - this product uses ${Math.round((sugar.value/25)*100)}% of daily limit.`
      );
    }
    
    // Detailed Carbohydrate Analysis
    if (carbs.status === 'red') {
      recommendations.push(
        `🌾 **HIGH CARBOHYDRATE CONTENT (${carbs.value}g)**: This product will significantly impact blood glucose levels. ` +
        `GLYCEMIC IMPACT: Equivalent to approximately ${Math.round(carbs.value/4)} teaspoons of sugar in terms of blood glucose effect. ` +
        `COMBINATION STRATEGY: MUST pair with protein (nuts, Greek yogurt, lean meat) and healthy fats (avocado, olive oil) to slow digestion and prevent glucose spikes. ` +
        `TIMING: Best consumed pre-exercise when muscles can immediately utilize glucose, or earlier in day when insulin sensitivity is highest. ` +
        `DIABETES CONSIDERATION: If pre-diabetic or diabetic, this product may require medication adjustment or should be avoided entirely - consult healthcare provider.`
      );
    } else if (carbs.status === 'orange') {
      recommendations.push(
        `🌾 **MODERATE CARBS (${carbs.value}g)**: This product will moderately affect blood sugar levels. ` +
        `SMART PAIRING: Combine with fiber-rich vegetables or protein to create balanced meal and prevent glucose spikes. ` +
        `ACTIVITY TIP: A 15-minute walk after eating can reduce blood glucose impact by 20-30%. ` +
        `MEAL TIMING: Consider as part of post-workout meal when carbs are better utilized for muscle recovery. ` +
        `PORTION AWARENESS: This represents ${Math.round((carbs.value/45)*100)}% of a standard carb serving - be mindful of other carbs in your meal.`
      );
    }
    
    // Detailed Saturated Fat Analysis
    if (satFat.status === 'red') {
      recommendations.push(
        `🧈 **HIGH SATURATED FAT (${satFat.value}g)**: This product contains concerning levels of saturated fat. ` +
        `CHOLESTEROL IMPACT: May raise LDL (bad) cholesterol levels within 2-4 weeks of regular consumption, increasing heart disease risk. ` +
        `INFLAMMATION EFFECT: High saturated fat triggers inflammatory responses that can worsen arthritis, cardiovascular disease, and metabolic disorders. ` +
        `BALANCE STRATEGY: Include omega-3 rich foods today (fatty fish, walnuts, flaxseeds) and antioxidant-rich berries to counteract inflammatory effects. ` +
        `HEALTHIER SWAPS: Choose products with unsaturated fats instead - nuts, seeds, olive oil, avocados provide beneficial fats your body needs.`
      );
    } else if (satFat.status === 'orange') {
      recommendations.push(
        `🧈 **MODERATE SATURATED FAT (${satFat.value}g)**: This product contains notable saturated fat requiring balance. ` +
        `DAILY CONTEXT: Represents ${Math.round((satFat.value/20)*100)}% of recommended daily limit (20g for 2000-calorie diet). ` +
        `BALANCE APPROACH: Compensate by choosing lean proteins and plant-based fats for remaining meals today. ` +
        `HEART HEALTH TIP: Include soluble fiber foods (oats, beans, apples) which can help lower cholesterol absorption. ` +
        `FREQUENCY: Occasional consumption is acceptable, but avoid making high saturated fat foods daily staples.`
      );
    }
    
    // Positive recommendations for healthy products
    if (recommendations.length === 0) {
      recommendations.push(
        `✅ **EXCELLENT NUTRITIONAL CHOICE**: This product aligns well with healthy dietary guidelines and supports your wellness goals. ` +
        `HEALTH BENEFITS: Low in concerning nutrients while providing essential nutrition - perfect for daily consumption. ` +
        `OPTIMIZATION TIPS: Consider timing with physical activity to maximize nutrient utilization, and pair with complementary foods for complete nutrition. ` +
        `LIFESTYLE INTEGRATION: Products like this should form the foundation of your daily diet - aim for 80% of food choices to have similar profiles. ` +
        `PORTION GUIDANCE: While nutritionally sound, practice mindful eating and honor hunger/fullness cues for optimal health outcomes.`
      );
    }
    
    // Add comprehensive lifestyle recommendations
    recommendations.push(
      `💡 **LIFESTYLE ENHANCEMENT TIPS**: ` +
      `HYDRATION: Drink 8oz water with this product to aid digestion and nutrient absorption. ` +
      `MOVEMENT: Take stairs instead of elevator today, or do 5-10 squats to help glucose metabolism. ` +
      `MINDFUL EATING: Eat slowly, chew thoroughly (20+ times per bite), and put utensils down between bites to improve satiety signals. ` +
      `SLEEP CONNECTION: Poor sleep (under 7 hours) makes your body handle sugars and fats worse - prioritize rest tonight.`
    );
    
    return recommendations;
  }
}

export const enhancedNutritionAnalyzer = new EnhancedNutritionAnalyzer();