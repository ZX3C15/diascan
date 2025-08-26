import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, TrendingUp, TrendingDown, Activity, Calendar, Target, AlertCircle, Award, Zap } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import type { NutritionScan } from '@shared/schema';
import { format, subDays, isAfter } from 'date-fns';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';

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
}

const Dashboard: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [scans, setScans] = useState<NutritionScan[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalScans: 0,
    weeklyScans: 0,
    averageSodium: 0,
    averageSugar: 0,
    healthyChoices: 0,
    improvementAreas: [],
    streak: 0,
    weeklyTrend: { sodium: 0, sugar: 0, carbs: 0 }
  });
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('week');

  useEffect(() => {
    if (user) {
      loadDashboardData();
    } else {
      setScans([]);
      setStats({
        totalScans: 0,
        weeklyScans: 0,
        averageSodium: 0,
        averageSugar: 0,
        healthyChoices: 0,
        improvementAreas: [],
        streak: 0,
        weeklyTrend: { sodium: 0, sugar: 0, carbs: 0 }
      });
    }
    // eslint-disable-next-line
  }, [selectedPeriod, user]);

  const loadDashboardData = async () => {
    if (!user) return;
    // Only fetch from Firebase Firestore
    const scansRef = collection(db, "nutritionScans");
    const q = query(scansRef, where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);
    const fetchedScans: NutritionScan[] = [];
    querySnapshot.forEach((doc) => {
      fetchedScans.push({ ...doc.data(), id: doc.id } as NutritionScan);
    });
    setScans(fetchedScans);
    calculateStats(fetchedScans);
  };

  const calculateStats = (allScans: NutritionScan[]) => {
    const now = new Date();
    const weekAgo = subDays(now, 7);
    const monthAgo = subDays(now, 30);

    let periodScans = allScans;
    if (selectedPeriod === 'week') {
      periodScans = allScans.filter(scan =>
        scan.createdAt && isAfter(new Date(scan.createdAt), weekAgo)
      );
    } else if (selectedPeriod === 'month') {
      periodScans = allScans.filter(scan =>
        scan.createdAt && isAfter(new Date(scan.createdAt), monthAgo)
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

    // Calculate healthy choices (green ratings)
    const healthyChoices = periodScans.filter(scan => scan.overallScore === 'green').length;

    // Calculate improvement areas
    const improvementAreas: string[] = [];
    if (avgSodium > 600) improvementAreas.push('High sodium intake');
    if (avgSugar > 15) improvementAreas.push('High sugar consumption');
    if (avgCarbs > 60) improvementAreas.push('High carbohydrate intake');
    if (healthyChoices / (periodScans.length || 1) < 0.3) improvementAreas.push('More healthy choices needed');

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
      }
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

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '100ms' }}>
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

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.weeklyScans}</p>
                <p className="text-sm text-muted-foreground">This Week</p>
              </div>
            </div>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '300ms' }}>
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

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '400ms' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.streak}</p>
                <p className="text-sm text-muted-foreground">Day Streak</p>
              </div>
            </div>
          </div>
        </div>

        {/* Nutrition Trends */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '500ms' }}>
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

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '600ms' }}>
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

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '700ms' }}>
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

        {/* Recent Activity */}
        <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '900ms' }}>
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