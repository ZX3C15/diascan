import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, TrendingUp, Calendar, Target, BarChart3, PieChart, LineChart } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import type { NutritionScan } from '@shared/schema';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, isWithinInterval } from 'date-fns';

interface ProgressData {
  dailyAverages: {
    date: string;
    sodium: number;
    sugar: number;
    carbs: number;
    calories: number;
    scans: number;
  }[];
  weeklyTotals: {
    week: string;
    totalScans: number;
    healthyScans: number;
    avgSodium: number;
    avgSugar: number;
  }[];
  categoryBreakdown: {
    green: number;
    orange: number;
    red: number;
  };
  monthlyProgress: {
    month: string;
    improvement: number;
    totalScans: number;
  }[];
}

const Progress: React.FC = () => {
  const [, setLocation] = useLocation();
  const [scans, setScans] = useState<NutritionScan[]>([]);
  const [progressData, setProgressData] = useState<ProgressData>({
    dailyAverages: [],
    weeklyTotals: [],
    categoryBreakdown: { green: 0, orange: 0, red: 0 },
    monthlyProgress: []
  });
  const [selectedTimeframe, setSelectedTimeframe] = useState<'7d' | '30d' | '90d'>('30d');
  const [selectedChart, setSelectedChart] = useState<'sodium' | 'sugar' | 'carbs' | 'calories'>('sodium');

  useEffect(() => {
    loadProgressData();
  }, [selectedTimeframe]);

  const loadProgressData = () => {
    const savedScans = localStorage.getItem('nutritionHistory');
    if (savedScans) {
      const parsedScans: NutritionScan[] = JSON.parse(savedScans);
      setScans(parsedScans);
      calculateProgressData(parsedScans);
    }
  };

  const calculateProgressData = (allScans: NutritionScan[]) => {
    const now = new Date();
    const days = selectedTimeframe === '7d' ? 7 : selectedTimeframe === '30d' ? 30 : 90;
    const startDate = subDays(now, days);

    // Filter scans for the selected timeframe
    const timeframeScans = allScans.filter(scan => 
      scan.createdAt && new Date(scan.createdAt) >= startDate
    );

    // Calculate daily averages
    const dailyData = eachDayOfInterval({ start: startDate, end: now }).map(date => {
      const dayScans = timeframeScans.filter(scan => {
        if (!scan.createdAt) return false;
        const scanDate = new Date(scan.createdAt);
        return scanDate.toDateString() === date.toDateString();
      });

      const totalSodium = dayScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0);
      const totalSugar = dayScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0);
      const totalCarbs = dayScans.reduce((sum, scan) => sum + (scan.nutritionData?.carbohydrates || 0), 0);
      const totalCalories = dayScans.reduce((sum, scan) => sum + (scan.nutritionData?.calories || 0), 0);

      return {
        date: format(date, 'MMM d'),
        sodium: dayScans.length > 0 ? Math.round(totalSodium / dayScans.length) : 0,
        sugar: dayScans.length > 0 ? Math.round(totalSugar / dayScans.length) : 0,
        carbs: dayScans.length > 0 ? Math.round(totalCarbs / dayScans.length) : 0,
        calories: dayScans.length > 0 ? Math.round(totalCalories / dayScans.length) : 0,
        scans: dayScans.length
      };
    });

    // Calculate weekly totals
    const weeklyData = [];
    let currentWeekStart = startOfWeek(startDate);
    while (currentWeekStart <= now) {
      const weekEnd = endOfWeek(currentWeekStart);
      const weekScans = timeframeScans.filter(scan => 
        scan.createdAt && isWithinInterval(new Date(scan.createdAt), { start: currentWeekStart, end: weekEnd })
      );

      const healthyScans = weekScans.filter(scan => scan.overallScore === 'green').length;
      const totalSodium = weekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0);
      const totalSugar = weekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0);

      weeklyData.push({
        week: format(currentWeekStart, 'MMM d'),
        totalScans: weekScans.length,
        healthyScans,
        avgSodium: weekScans.length > 0 ? Math.round(totalSodium / weekScans.length) : 0,
        avgSugar: weekScans.length > 0 ? Math.round(totalSugar / weekScans.length) : 0,
      });

      currentWeekStart = new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    // Calculate category breakdown
    const categoryBreakdown = {
      green: timeframeScans.filter(scan => scan.overallScore === 'green').length,
      orange: timeframeScans.filter(scan => scan.overallScore === 'orange').length,
      red: timeframeScans.filter(scan => scan.overallScore === 'red').length,
    };

    setProgressData({
      dailyAverages: dailyData,
      weeklyTotals: weeklyData,
      categoryBreakdown,
      monthlyProgress: [] // We could implement this for longer-term tracking
    });
  };

  const getMaxValue = (key: 'sodium' | 'sugar' | 'carbs' | 'calories') => {
    const values = progressData.dailyAverages.map(d => d[key]).filter(v => v > 0);
    return values.length > 0 ? Math.max(...values) : 100;
  };

  const getChartColor = (chart: string) => {
    switch (chart) {
      case 'sodium': return 'bg-red-500';
      case 'sugar': return 'bg-orange-500';
      case 'carbs': return 'bg-blue-500';
      case 'calories': return 'bg-green-500';
      default: return 'bg-primary';
    }
  };

  const getHealthTrend = () => {
    if (progressData.weeklyTotals.length < 2) return { trend: 'stable', percentage: 0 };
    
    const recent = progressData.weeklyTotals[progressData.weeklyTotals.length - 1];
    const previous = progressData.weeklyTotals[progressData.weeklyTotals.length - 2];
    
    if (!recent || !previous) return { trend: 'stable', percentage: 0 };
    
    const recentHealthyRatio = recent.totalScans > 0 ? recent.healthyScans / recent.totalScans : 0;
    const previousHealthyRatio = previous.totalScans > 0 ? previous.healthyScans / previous.totalScans : 0;
    
    const change = recentHealthyRatio - previousHealthyRatio;
    const percentage = Math.abs(Math.round(change * 100));
    
    if (change > 0.1) return { trend: 'improving', percentage };
    if (change < -0.1) return { trend: 'declining', percentage };
    return { trend: 'stable', percentage: 0 };
  };

  const healthTrend = getHealthTrend();
  const totalScans = progressData.categoryBreakdown.green + progressData.categoryBreakdown.orange + progressData.categoryBreakdown.red;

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
                <h1 className="text-xl font-bold tracking-tight">Progress Tracking</h1>
                <p className="text-sm text-muted-foreground">Your nutrition journey over time</p>
              </div>
            </div>
            
            {/* Timeframe Selector */}
            <div className="flex bg-muted rounded-lg p-1">
              {(['7d', '30d', '90d'] as const).map(period => (
                <button
                  key={period}
                  onClick={() => setSelectedTimeframe(period)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-all ${
                    selectedTimeframe === period 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'hover:bg-background'
                  }`}
                >
                  {period === '7d' ? '7 Days' : period === '30d' ? '30 Days' : '90 Days'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-pro py-8 pb-24">
        {/* Progress Overview */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card-pro-glass animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Health Trend</h3>
                <p className="text-sm text-muted-foreground">Weekly progress</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold capitalize mb-1">
                {healthTrend.trend === 'improving' ? '📈 Improving' :
                 healthTrend.trend === 'declining' ? '📉 Needs Focus' :
                 '➡️ Stable'}
              </p>
              <p className="text-sm text-muted-foreground">
                {healthTrend.percentage > 0 && `${healthTrend.percentage}% change`}
              </p>
            </div>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold">Healthy Choices</h3>
                <p className="text-sm text-muted-foreground">Green-rated scans</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{progressData.categoryBreakdown.green}</p>
              <p className="text-sm text-muted-foreground">
                {totalScans > 0 ? Math.round((progressData.categoryBreakdown.green / totalScans) * 100) : 0}% of total
              </p>
            </div>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold">Total Scans</h3>
                <p className="text-sm text-muted-foreground">Past {selectedTimeframe}</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{totalScans}</p>
              <p className="text-sm text-muted-foreground">
                {Math.round(totalScans / (selectedTimeframe === '7d' ? 7 : selectedTimeframe === '30d' ? 30 : 90))} per day avg
              </p>
            </div>
          </div>
        </div>

        {/* Chart Selection */}
        <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <LineChart className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-semibold">Nutrition Trends</h3>
            </div>
            
            <div className="flex bg-muted rounded-lg p-1">
              {(['sodium', 'sugar', 'carbs', 'calories'] as const).map(chart => (
                <button
                  key={chart}
                  onClick={() => setSelectedChart(chart)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-all capitalize ${
                    selectedChart === chart 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'hover:bg-background'
                  }`}
                >
                  {chart === 'carbs' ? 'Carbs' : chart}
                </button>
              ))}
            </div>
          </div>

          {/* Simple Chart Implementation */}
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Daily Average {selectedChart.charAt(0).toUpperCase() + selectedChart.slice(1)}</span>
              <span>
                {selectedChart === 'calories' ? 'kcal' : selectedChart === 'sodium' ? 'mg' : 'g'}
              </span>
            </div>
            
            <div className="space-y-2">
              {progressData.dailyAverages.slice(-14).map((day, index) => {
                const value = day[selectedChart];
                const maxValue = getMaxValue(selectedChart);
                const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                
                return (
                  <div key={index} className="flex items-center gap-4">
                    <span className="text-sm w-12 text-muted-foreground">{day.date}</span>
                    <div className="flex-1 bg-muted rounded-full h-6 relative">
                      <div 
                        className={`h-6 rounded-full ${getChartColor(selectedChart)} transition-all duration-1000`}
                        style={{ width: `${percentage}%` }}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-white">
                        {value > 0 ? value : ''}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground w-8">
                      {day.scans > 0 ? `${day.scans}x` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Health Score Breakdown */}
        <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <PieChart className="w-6 h-6 text-primary" />
            <h3 className="text-xl font-semibold">Health Score Breakdown</h3>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-green-500/20 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">✅</span>
              </div>
              <p className="text-2xl font-bold text-green-600">{progressData.categoryBreakdown.green}</p>
              <p className="text-sm text-muted-foreground">Recommended</p>
              <div className="mt-2 w-full bg-muted rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-green-500"
                  style={{ width: `${totalScans > 0 ? (progressData.categoryBreakdown.green / totalScans) * 100 : 0}%` }}
                />
              </div>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-orange-500/20 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">⚠️</span>
              </div>
              <p className="text-2xl font-bold text-orange-600">{progressData.categoryBreakdown.orange}</p>
              <p className="text-sm text-muted-foreground">Caution</p>
              <div className="mt-2 w-full bg-muted rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-orange-500"
                  style={{ width: `${totalScans > 0 ? (progressData.categoryBreakdown.orange / totalScans) * 100 : 0}%` }}
                />
              </div>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-red-500/20 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">❌</span>
              </div>
              <p className="text-2xl font-bold text-red-600">{progressData.categoryBreakdown.red}</p>
              <p className="text-sm text-muted-foreground">Avoid</p>
              <div className="mt-2 w-full bg-muted rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-red-500"
                  style={{ width: `${totalScans > 0 ? (progressData.categoryBreakdown.red / totalScans) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Summary */}
        {progressData.weeklyTotals.length > 0 && (
          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '500ms' }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-primary" />
                <h3 className="text-xl font-semibold">Weekly Summary</h3>
              </div>
              <Button onClick={() => setLocation('/history')} variant="outline" size="sm">
                View Details
              </Button>
            </div>
            
            <div className="space-y-4">
              {progressData.weeklyTotals.slice(-4).map((week, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
                  <div>
                    <p className="font-medium">Week of {week.week}</p>
                    <p className="text-sm text-muted-foreground">
                      {week.totalScans} scans • {week.healthyScans} healthy choices
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p>Avg Sodium: {week.avgSodium}mg</p>
                    <p className="text-muted-foreground">Avg Sugar: {week.avgSugar}g</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {totalScans === 0 && (
          <div className="text-center py-16 animate-fade-up">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-muted to-muted/50 rounded-2xl flex items-center justify-center">
              <BarChart3 className="w-12 h-12 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Start Building Your Progress</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Scan nutrition labels to begin tracking your health journey and see detailed progress analytics.
            </p>
            <Button onClick={() => setLocation('/scan')} size="lg" className="animate-bounce-in">
              Start Scanning
            </Button>
          </div>
        )}
      </main>

      <BottomNavigation />
    </div>
  );
};

export default Progress;