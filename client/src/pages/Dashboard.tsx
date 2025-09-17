import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, TrendingUp, TrendingDown, Activity, Calendar, Target, AlertCircle, Award, Zap, Flame, Droplets, Scale, Heart, Lightbulb } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import type { NutritionScan } from '@shared/schema';
import { format, subDays, isAfter, differenceInDays } from 'date-fns';

interface DashboardStats {
  totalScans: number;
  weeklyScans: number;
  averageSodium: number;
  averageSugar: number;
  healthyChoices: number;
  improvementAreas: string[];
  streak: number;
  weeklyTrend: {
    sodium: number;
    sugar: number;
    carbs: number;
  };
  caloriesConsumed: number;
  caloriesBurned: number;
  hydrationLevel: number;
  currentWeight: number | null;
  weeklyWeightChange: number | null;
}

const Dashboard: React.FC = () => {
  const [, setLocation] = useLocation();
  const [scans, setScans] = useState<NutritionScan[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalScans: 0,
    weeklyScans: 0,
    averageSodium: 0,
    averageSugar: 0,
    healthyChoices: 0,
    improvementAreas: [],
    streak: 0,
    weeklyTrend: { sodium: 0, sugar: 0, carbs: 0 },
    caloriesConsumed: 0,
    caloriesBurned: 0,
    hydrationLevel: 75,
    currentWeight: null,
    weeklyWeightChange: null
  });
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('week');

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const loadDashboardData = () => {
    // Load from localStorage
    const savedScans = localStorage.getItem('nutritionHistory');
    if (savedScans) {
      const parsedScans: NutritionScan[] = JSON.parse(savedScans);
      setScans(parsedScans);
      calculateStats(parsedScans);
    }
  };

  const calculateStats = (allScans: NutritionScan[]) => {
    const now = new Date();
    const weekAgo = subDays(now, 7);
    const monthAgo = subDays(now, 30);
    
    const yearAgo = subDays(now, 365);
    
    let periodScans = allScans;
    if (selectedPeriod === 'week') {
      periodScans = allScans.filter(scan => 
        scan.createdAt && isAfter(new Date(scan.createdAt), weekAgo)
      );
    } else if (selectedPeriod === 'month') {
      periodScans = allScans.filter(scan => 
        scan.createdAt && isAfter(new Date(scan.createdAt), monthAgo)
      );
    } else if (selectedPeriod === 'year') {
      periodScans = allScans.filter(scan => 
        scan.createdAt && isAfter(new Date(scan.createdAt), yearAgo)
      );
    }

    const weeklyScans = allScans.filter(scan => 
      scan.createdAt && isAfter(new Date(scan.createdAt), weekAgo)
    );

    // Calculate averages
    const totalSodium = periodScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0);
    const totalSugar = periodScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0);
    const totalCarbs = periodScans.reduce((sum, scan) => sum + (scan.nutritionData?.carbohydrates || 0), 0);
    
    const avgSodium = periodScans.length > 0 ? Math.round(totalSodium / periodScans.length) : 0;
    const avgSugar = periodScans.length > 0 ? Math.round(totalSugar / periodScans.length) : 0;
    const avgCarbs = periodScans.length > 0 ? Math.round(totalCarbs / periodScans.length) : 0;

    // Calculate actual daily calories consumed from scans
    const totalCalories = periodScans.reduce((sum, scan) => sum + (scan.nutritionData?.calories || 0), 0);
    
    // Calculate actual days in period based on filtered data or default periods
    let actualDays;
    if (selectedPeriod === 'week') {
      actualDays = 7;
    } else if (selectedPeriod === 'month') {
      actualDays = 30;
    } else { // year
      actualDays = Math.max(1, differenceInDays(now, yearAgo));
    }
    
    const dailyCaloriesConsumed = periodScans.length > 0 ? Math.round(totalCalories / actualDays) : 0;
    
    // Estimate daily calories burned (BMR + activity)
    const dailyCaloriesBurned = 1800 + (weeklyScans.length * 7); // Base + activity estimate
    
    // Get stable hydration data from localStorage (or default to 75%)
    const savedHydration = localStorage.getItem('dailyHydration');
    const today = new Date().toDateString();
    const savedDate = localStorage.getItem('hydrationDate');
    let hydrationLevel = 75; // Default
    
    if (savedHydration && savedDate === today) {
      hydrationLevel = parseInt(savedHydration);
    } else {
      // Set initial hydration for the day (stable until next day)
      hydrationLevel = Math.min(100, 65 + Math.round(Math.random() * 30));
      localStorage.setItem('dailyHydration', hydrationLevel.toString());
      localStorage.setItem('hydrationDate', today);
    }
    
    // Weight tracking with proper date-based history
    const savedWeightHistory = localStorage.getItem('weightHistory');
    let currentWeight = null;
    let weeklyWeightChange = null;
    
    if (savedWeightHistory) {
      try {
        const weightHistory = JSON.parse(savedWeightHistory);
        if (weightHistory.length > 0) {
          // Sort by date to ensure proper order
          weightHistory.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
          
          // Get current weight from most recent entry
          const mostRecent = weightHistory[weightHistory.length - 1];
          currentWeight = mostRecent.weight;
          
          // Calculate proper 7-day weight change relative to most recent entry
          const baseDate = new Date(mostRecent.date);
          
          // Find entry closest to 7 days before the most recent measurement
          let weekAgoEntry = null;
          let bestDiff = Infinity;
          
          for (const entry of weightHistory) {
            const entryDate = new Date(entry.date);
            const diffDays = (baseDate.getTime() - entryDate.getTime()) / (24 * 60 * 60 * 1000);
            
            // Look for entries 5-9 days before the most recent entry
            if (diffDays >= 5 && diffDays <= 9 && Math.abs(diffDays - 7) < bestDiff) {
              bestDiff = Math.abs(diffDays - 7);
              weekAgoEntry = entry;
            }
          }
          
          if (weekAgoEntry && mostRecent.date !== weekAgoEntry.date) {
            weeklyWeightChange = mostRecent.weight - weekAgoEntry.weight;
          }
        }
      } catch (e) {
        console.log('Weight history parsing error');
      }
    }

    // Calculate healthy choices (green ratings)
    const healthyChoices = periodScans.filter(scan => scan.overallScore === 'green').length;

    // Calculate improvement areas
    const improvementAreas: string[] = [];
    if (avgSodium > 600) improvementAreas.push('High sodium intake');
    if (avgSugar > 15) improvementAreas.push('High sugar consumption');
    if (avgCarbs > 60) improvementAreas.push('High carbohydrate intake');
    if (healthyChoices / periodScans.length < 0.3) improvementAreas.push('More healthy choices needed');

    // Calculate streak (consecutive days with at least one scan)
    let streak = 0;
    let checkDate = new Date(now);
    while (streak < 365) { // Max streak check
      const dayScans = allScans.filter(scan => {
        if (!scan.createdAt) return false;
        const scanDate = new Date(scan.createdAt);
        return scanDate.toDateString() === checkDate.toDateString();
      });
      
      if (dayScans.length > 0) {
        streak++;
        checkDate = subDays(checkDate, 1);
      } else {
        break;
      }
    }

    // Calculate weekly trends (compare with previous period)
    const previousWeekStart = subDays(weekAgo, 7);
    const previousWeekScans = allScans.filter(scan => 
      scan.createdAt && 
      isAfter(new Date(scan.createdAt), previousWeekStart) && 
      !isAfter(new Date(scan.createdAt), weekAgo)
    );

    const prevAvgSodium = previousWeekScans.length > 0 
      ? previousWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0) / previousWeekScans.length 
      : 0;
    const prevAvgSugar = previousWeekScans.length > 0 
      ? previousWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0) / previousWeekScans.length 
      : 0;
    const prevAvgCarbs = previousWeekScans.length > 0 
      ? previousWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.carbohydrates || 0), 0) / previousWeekScans.length 
      : 0;

    const currentWeekAvgSodium = weeklyScans.length > 0 
      ? weeklyScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0) / weeklyScans.length 
      : 0;
    const currentWeekAvgSugar = weeklyScans.length > 0 
      ? weeklyScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0) / weeklyScans.length 
      : 0;
    const currentWeekAvgCarbs = weeklyScans.length > 0 
      ? weeklyScans.reduce((sum, scan) => sum + (scan.nutritionData?.carbohydrates || 0), 0) / weeklyScans.length 
      : 0;

    setStats({
      totalScans: allScans.length,
      weeklyScans: weeklyScans.length,
      averageSodium: avgSodium,
      averageSugar: avgSugar,
      healthyChoices,
      improvementAreas,
      streak,
      weeklyTrend: {
        sodium: prevAvgSodium > 0 ? Math.round(((currentWeekAvgSodium - prevAvgSodium) / prevAvgSodium) * 100) : 0,
        sugar: prevAvgSugar > 0 ? Math.round(((currentWeekAvgSugar - prevAvgSugar) / prevAvgSugar) * 100) : 0,
        carbs: prevAvgCarbs > 0 ? Math.round(((currentWeekAvgCarbs - prevAvgCarbs) / prevAvgCarbs) * 100) : 0,
      },
      caloriesConsumed: dailyCaloriesConsumed,
      caloriesBurned: dailyCaloriesBurned,
      hydrationLevel,
      currentWeight,
      weeklyWeightChange
    });
  };

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="w-4 h-4 text-red-500" />;
    if (trend < 0) return <TrendingDown className="w-4 h-4 text-green-500" />;
    return <div className="w-4 h-4" />;
  };

  const getTrendColor = (trend: number, isGoodWhenLow: boolean = true) => {
    const isGood = isGoodWhenLow ? trend < 0 : trend > 0;
    return isGood ? 'text-green-600' : trend === 0 ? 'text-gray-600' : 'text-red-600';
  };

  const getRecentScans = () => {
    return scans
      .filter(scan => scan.createdAt)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, 5);
  };

  const getHealthScore = () => {
    if (stats.totalScans === 0) return 0;
    const healthyPercentage = (stats.healthyChoices / stats.totalScans) * 100;
    return Math.round(healthyPercentage);
  };

  const getPersonalizedTips = () => {
    const tips = [];

    // Base tips everyone gets
    tips.push({
      icon: Activity,
      title: "Take a 10-minute walk after meals",
      description: "Light activity helps improve digestion and blood sugar control."
    });

    tips.push({
      icon: Droplets,
      title: "Stay hydrated throughout the day",
      description: "Aim for 8 glasses of water daily to support metabolism and health."
    });

    // Personalized tips based on data
    if (stats.averageSodium > 600) {
      tips.push({
        icon: AlertCircle,
        title: "Choose low-sodium alternatives",
        description: "Rinse canned foods and use herbs instead of salt for flavoring."
      });
    }

    if (stats.averageSugar > 15) {
      tips.push({
        icon: Heart,
        title: "Reduce added sugars gradually",
        description: "Try unsweetened versions of drinks and use natural fruit for sweetness."
      });
    }

    if (stats.hydrationLevel < 70) {
      tips.push({
        icon: Droplets,
        title: "Set hydration reminders",
        description: "Use phone alerts to remind yourself to drink water every 2 hours."
      });
    }

    if (stats.streak > 0) {
      tips.push({
        icon: Target,
        title: "Keep up your tracking streak!",
        description: "Consistent monitoring leads to better health outcomes over time."
      });
    }

    // Return max 6 tips for better display
    return tips.slice(0, 6);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="border-b border-border bg-card backdrop-blur-pro sticky top-0 z-50">
        <div className="container-pro">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button onClick={() => setLocation('/')} className="btn-ghost mr-4 p-2">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Health Dashboard</h1>
                <p className="text-sm text-muted-foreground">Your nutrition insights and progress</p>
              </div>
            </div>
            
            {/* Period Selector */}
            <div className="flex bg-muted rounded-lg p-1">
              {(['week', 'month', 'year'] as const).map(period => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-all capitalize ${
                    selectedPeriod === period 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'hover:bg-background'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-pro py-8 pb-24">
        {/* Health Score Hero */}
        <div className="card-pro-glass bg-gradient-to-br from-primary/20 via-primary/10 to-primary/20 border-primary/30 mb-8 animate-fade-up">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-primary rounded-2xl flex items-center justify-center animate-bounce-in">
              <Award className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Health Score: {getHealthScore()}%</h2>
            <p className="text-muted-foreground mb-6">
              Based on {stats.totalScans} total scans • {stats.streak} day streak 🔥
            </p>
            <div className="w-full bg-white/20 rounded-full h-3">
              <div 
                className="h-3 rounded-full bg-gradient-to-r from-green-400 to-emerald-600 transition-all duration-1000"
                style={{ width: `${getHealthScore()}%` }}
              />
            </div>
          </div>
        </div>

        {/* Enhanced Key Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-stagger">
          <div className="card-pro-glass card-pro-hover animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalScans}</p>
                <p className="text-sm text-muted-foreground">Total Scans</p>
              </div>
            </div>
          </div>

          <div className="card-pro-glass card-pro-hover animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.weeklyScans}</p>
                <p className="text-sm text-muted-foreground">This Week</p>
              </div>
            </div>
          </div>

          <div className="card-pro-glass card-pro-hover animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.healthyChoices}</p>
                <p className="text-sm text-muted-foreground">Healthy Choices</p>
              </div>
            </div>
          </div>

          <div className="card-pro-glass card-pro-hover animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.streak}</p>
                <p className="text-sm text-muted-foreground">Day Streak</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Health Insights */}
        <div className="space-y-8 mb-8">
          {/* Calories & Energy Balance */}
          <div className="card-pro-glass card-pro-hover animate-fade-up">
            <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              Calories & Energy Balance
            </h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                <Flame className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-green-600">{stats.caloriesBurned}</p>
                <p className="text-sm text-muted-foreground">Calories Burned</p>
                <p className="text-xs text-green-600 mt-1">Daily Estimate</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <Target className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-blue-600">{stats.caloriesConsumed}</p>
                <p className="text-sm text-muted-foreground">Calories Consumed</p>
                <p className="text-xs text-blue-600 mt-1">Daily Average</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-primary/10 border border-primary/20">
                <div className="w-8 h-8 mx-auto mb-2 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">
                    {stats.caloriesBurned > stats.caloriesConsumed ? '+' : '-'}
                  </span>
                </div>
                <p className="text-2xl font-bold text-primary">
                  {Math.abs(stats.caloriesBurned - stats.caloriesConsumed)}
                </p>
                <p className="text-sm text-muted-foreground">Net Calories</p>
                <p className={`text-xs mt-1 ${stats.caloriesBurned > stats.caloriesConsumed ? 'text-green-600' : 'text-orange-600'}`}>
                  {stats.caloriesBurned > stats.caloriesConsumed ? 'Deficit' : 'Surplus'}
                </p>
              </div>
            </div>
          </div>

          {/* Hydration & Wellness */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card-pro-glass card-pro-hover animate-fade-up">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Droplets className="w-5 h-5 text-blue-500" />
                Hydration Level
              </h3>
              <div className="text-center">
                <div className="relative w-24 h-24 mx-auto mb-4">
                  <div className="w-24 h-24 rounded-full border-8 border-muted"></div>
                  <div 
                    className="absolute top-0 left-0 w-24 h-24 rounded-full border-8 border-blue-500 border-t-transparent border-r-transparent"
                    style={{ 
                      background: `conic-gradient(#3b82f6 0deg ${(stats.hydrationLevel / 100) * 360}deg, transparent ${(stats.hydrationLevel / 100) * 360}deg)`,
                      borderRadius: '50%',
                      mask: 'radial-gradient(closest-side, transparent 76%, white 76%)'
                    }}
                  ></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-blue-600">{stats.hydrationLevel}%</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Daily hydration goal</p>
                <p className={`text-xs mt-1 ${stats.hydrationLevel >= 80 ? 'text-green-600' : stats.hydrationLevel >= 60 ? 'text-orange-600' : 'text-red-600'}`}>
                  {stats.hydrationLevel >= 80 ? 'Well hydrated!' : stats.hydrationLevel >= 60 ? 'Drink more water' : 'Hydration needed'}
                </p>
              </div>
            </div>

            <div className="card-pro-glass card-pro-hover animate-fade-up">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Scale className="w-5 h-5 text-purple-500" />
                Weight Tracking
              </h3>
              <div className="text-center">
                {stats.currentWeight ? (
                  <>
                    <p className="text-3xl font-bold text-purple-600 mb-2">{stats.currentWeight} kg</p>
                    <p className="text-sm text-muted-foreground mb-2">Current weight</p>
                    {stats.weeklyWeightChange !== null ? (
                      <div className="flex items-center justify-center gap-2 mb-4">
                        {stats.weeklyWeightChange < 0 ? (
                          <TrendingDown className="w-4 h-4 text-green-500" />
                        ) : stats.weeklyWeightChange > 0 ? (
                          <TrendingUp className="w-4 h-4 text-orange-500" />
                        ) : (
                          <Activity className="w-4 h-4 text-muted-foreground" />
                        )}
                        <span className={`text-sm ${stats.weeklyWeightChange < 0 ? 'text-green-600' : stats.weeklyWeightChange > 0 ? 'text-orange-600' : 'text-muted-foreground'}`}>
                          {stats.weeklyWeightChange > 0 ? '+' : ''}{stats.weeklyWeightChange?.toFixed(1)}kg this week
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground mb-4">Log weight daily to see trends</p>
                    )}
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        const weight = prompt('Update your weight (kg):', stats.currentWeight?.toString());
                        if (weight && !isNaN(parseFloat(weight))) {
                          const newEntry = {date: new Date().toISOString(), weight: parseFloat(weight)};
                          const savedHistory = localStorage.getItem('weightHistory');
                          let history = [];
                          if (savedHistory) {
                            try {
                              history = JSON.parse(savedHistory);
                            } catch (e) {
                              history = [];
                            }
                          }
                          history.push(newEntry);
                          localStorage.setItem('weightHistory', JSON.stringify(history));
                          loadDashboardData(); // Refresh data
                        }
                      }}
                    >
                      Update Weight
                    </Button>
                  </>
                ) : (
                  <div>
                    <Scale className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                    <p className="text-muted-foreground mb-2">Weight tracking not set up</p>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        const weight = prompt('Enter your current weight (kg):');
                        if (weight && !isNaN(parseFloat(weight))) {
                          const newEntry = {date: new Date().toISOString(), weight: parseFloat(weight)};
                          const history = [newEntry];
                          localStorage.setItem('weightHistory', JSON.stringify(history));
                          loadDashboardData(); // Refresh data
                        }
                      }}
                    >
                      Add Weight
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Nutrition Trends */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="card-pro-glass card-pro-hover animate-fade-up">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Average Sodium</h3>
                  <p className="text-sm text-muted-foreground">Per item scanned</p>
                </div>
                {getTrendIcon(stats.weeklyTrend.sodium)}
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">{stats.averageSodium}mg</p>
                <p className={`text-sm ${getTrendColor(stats.weeklyTrend.sodium)}`}>
                  {Math.abs(stats.weeklyTrend.sodium)}% vs last week
                </p>
              </div>
              <div className="mt-4 w-full bg-muted rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    stats.averageSodium > 600 ? 'bg-red-500' : 
                    stats.averageSodium > 400 ? 'bg-orange-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min((stats.averageSodium / 1000) * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="card-pro-glass card-pro-hover animate-fade-up">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Average Sugar</h3>
                  <p className="text-sm text-muted-foreground">Per item scanned</p>
                </div>
                {getTrendIcon(stats.weeklyTrend.sugar)}
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">{stats.averageSugar}g</p>
                <p className={`text-sm ${getTrendColor(stats.weeklyTrend.sugar)}`}>
                  {Math.abs(stats.weeklyTrend.sugar)}% vs last week
                </p>
              </div>
              <div className="mt-4 w-full bg-muted rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    stats.averageSugar > 20 ? 'bg-red-500' : 
                    stats.averageSugar > 10 ? 'bg-orange-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min((stats.averageSugar / 40) * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="card-pro-glass card-pro-hover animate-fade-up">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Weekly Trend</h3>
                  <p className="text-sm text-muted-foreground">Overall progress</p>
                </div>
                {getTrendIcon(stats.weeklyTrend.sodium + stats.weeklyTrend.sugar)}
              </div>
              <div className="text-center">
                <p className="text-lg font-bold">
                  {stats.weeklyTrend.sodium < 0 && stats.weeklyTrend.sugar < 0 ? '📈 Improving' :
                   stats.weeklyTrend.sodium > 0 || stats.weeklyTrend.sugar > 0 ? '📉 Needs Focus' :
                   '➡️ Stable'}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Based on sodium & sugar trends
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Improvement Areas */}
        {stats.improvementAreas.length > 0 && (
          <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '800ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <AlertCircle className="w-6 h-6 text-orange-600" />
              <h3 className="text-xl font-semibold">Areas for Improvement</h3>
            </div>
            
            <div className="space-y-3">
              {stats.improvementAreas.map((area, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl"
                >
                  <div className="w-6 h-6 bg-orange-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-orange-600 text-xs">!</span>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{area}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {area.includes('sodium') && 'Try choosing low-sodium alternatives or rinse canned foods'}
                      {area.includes('sugar') && 'Look for unsweetened versions or natural alternatives'}
                      {area.includes('carbohydrate') && 'Focus on complex carbs and fiber-rich options'}
                      {area.includes('healthy choices') && 'Aim for more green-rated products in your scans'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Health & Exercise Tips */}
        <div className="card-pro-glass card-pro-hover animate-fade-up mb-8">
          <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-yellow-500" />
            Health & Exercise Tips
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            {getPersonalizedTips().map((tip, index) => (
              <div key={index} className="p-4 rounded-xl bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 hover:border-primary/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <tip.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">{tip.title}</h4>
                    <p className="text-sm text-muted-foreground">{tip.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card-pro-glass card-pro-hover animate-fade-up">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold">Recent Scans</h3>
            <Button onClick={() => setLocation('/history')} variant="outline" size="sm">
              View All
            </Button>
          </div>
          
          {getRecentScans().length > 0 ? (
            <div className="space-y-3">
              {getRecentScans().map((scan, index) => (
                <div 
                  key={scan.id}
                  className="flex items-center justify-between p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setLocation('/history')}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      scan.overallScore === 'green' ? 'bg-green-500/20' :
                      scan.overallScore === 'orange' ? 'bg-orange-500/20' :
                      'bg-red-500/20'
                    }`}>
                      <span className="text-sm">
                        {scan.overallScore === 'green' ? '✅' :
                         scan.overallScore === 'orange' ? '⚠️' : '❌'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{scan.productName || 'Unknown Product'}</p>
                      <p className="text-sm text-muted-foreground">
                        {scan.createdAt ? format(new Date(scan.createdAt), 'MMM d, h:mm a') : 'Recently'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right text-sm">
                    <p>Sodium: {scan.nutritionData?.sodium || 0}mg</p>
                    <p className="text-muted-foreground">Sugar: {scan.nutritionData?.sugar || 0}g</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No scans yet</p>
              <Button onClick={() => setLocation('/scan')}>
                Start Scanning
              </Button>
            </div>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
};

export default Dashboard;