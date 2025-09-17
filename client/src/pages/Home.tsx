import React, { useState, useEffect } from 'react';
import { Link } from 'wouter';
import { LogOut, TrendingUp, TrendingDown, Activity, Calendar, Target, AlertCircle, Award, Zap, Brain, Scan, BarChart3, Users, Heart, Shield, Camera } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser, getUserScans } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { NutritionScan } from '@shared/schema';
import { format, subDays, isAfter } from 'date-fns';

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

const Home: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recentScans, setRecentScans] = useState<NutritionScan[]>([]);
  const [loading, setLoading] = useState(true);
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
    loadDashboardData();
  }, [user, selectedPeriod]);

  const loadDashboardData = async () => {
    if (!user) return;
    
    try {
      // Load from localStorage first
      const savedScans = localStorage.getItem('nutritionHistory');
      let allScans: NutritionScan[] = [];
      
      if (savedScans) {
        allScans = JSON.parse(savedScans) || [];
      }
      
      // Also try to load from Firebase and merge
      try {
        const firebaseScans = await getUserScans(user.uid);
        if (firebaseScans && firebaseScans.length > 0) {
          // Merge and deduplicate
          const mergedScans = [...firebaseScans];
          allScans.forEach(localScan => {
            if (!mergedScans.find(s => s.id === localScan.id)) {
              mergedScans.push(localScan);
            }
          });
          allScans = mergedScans;
        }
      } catch (firebaseError) {
        console.log('Firebase load failed, using localStorage data');
      }
      
      // Also check for latest scan
      const latestScan = localStorage.getItem('latestScan');
      if (latestScan) {
        const parsedScan = JSON.parse(latestScan);
        if (!allScans.find(s => s.id === parsedScan.id)) {
          allScans.unshift(parsedScan);
        }
      }
      
      setRecentScans(allScans.slice(0, 3));
      calculateStats(allScans);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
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

    // Calculate healthy choices
    const healthyChoices = periodScans.filter(scan => scan.overallScore === 'green').length;

    // Calculate improvement areas
    const improvementAreas: string[] = [];
    if (avgSodium > 600) improvementAreas.push('Reduce sodium intake');
    if (avgSugar > 15) improvementAreas.push('Monitor sugar consumption');
    if (avgCarbs > 60) improvementAreas.push('Balance carbohydrate intake');
    if (periodScans.length > 0 && healthyChoices / periodScans.length < 0.3) improvementAreas.push('Increase healthy food choices');

    // Calculate streak
    let streak = 0;
    let checkDate = new Date(now);
    while (streak < 365) {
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

    // Calculate weekly trends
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

    const currentWeekScans = allScans.filter(scan => 
      scan.createdAt && isAfter(new Date(scan.createdAt), weekAgo)
    );
    const currentAvgSodium = currentWeekScans.length > 0 
      ? currentWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sodium || 0), 0) / currentWeekScans.length 
      : 0;
    const currentAvgSugar = currentWeekScans.length > 0 
      ? currentWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.sugar || 0), 0) / currentWeekScans.length 
      : 0;
    const currentAvgCarbs = currentWeekScans.length > 0 
      ? currentWeekScans.reduce((sum, scan) => sum + (scan.nutritionData?.carbohydrates || 0), 0) / currentWeekScans.length 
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
        sodium: prevAvgSodium > 0 ? Math.round(((currentAvgSodium - prevAvgSodium) / prevAvgSodium) * 100) : 0,
        sugar: prevAvgSugar > 0 ? Math.round(((currentAvgSugar - prevAvgSugar) / prevAvgSugar) * 100) : 0,
        carbs: prevAvgCarbs > 0 ? Math.round(((currentAvgCarbs - prevAvgCarbs) / prevAvgCarbs) * 100) : 0
      }
    });
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      toast({
        title: "Session Ended",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Failed to sign out. Please try again.",
      });
    }
  };


  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'green': return '✅';
      case 'orange': return '⚠️';
      case 'red': return '❌';
      default: return '⚠️';
    }
  };

  const getStatusGradient = (status: string) => {
    switch (status) {
      case 'green': return 'from-emerald-400/20 to-green-600/20';
      case 'orange': return 'from-amber-400/20 to-orange-600/20';
      case 'red': return 'from-red-400/20 to-rose-600/20';
      default: return 'from-amber-400/20 to-orange-600/20';
    }
  };

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="w-4 h-4 text-red-500" />;
    if (trend < 0) return <TrendingDown className="w-4 h-4 text-green-500" />;
    return <Activity className="w-4 h-4 text-muted-foreground" />;
  };

  const getTrendColor = (trend: number) => {
    if (trend > 0) return 'text-red-500';
    if (trend < 0) return 'text-green-500';
    return 'text-muted-foreground';
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="border-b border-border bg-card backdrop-blur-pro sticky top-0 z-50">
        <div className="container-pro">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl gradient-primary">
                <BarChart3 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-headline text-gradient">Health Dashboard</h1>
                <p className="text-caption">Advanced Analytics & Insights</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {/* Period Selector */}
              <div className="hidden sm:flex items-center gap-2">
                <Button
                  variant={selectedPeriod === 'week' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('week')}
                >
                  Week
                </Button>
                <Button
                  variant={selectedPeriod === 'month' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('month')}
                >
                  Month
                </Button>
                <Button
                  variant={selectedPeriod === 'year' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('year')}
                >
                  Year
                </Button>
              </div>
              <div className="hidden sm:flex flex-col items-end">
                <p className="text-body font-medium">
                  {user?.displayName || user?.email?.split('@')[0] || 'Professional User'}
                </p>
                <p className="text-caption">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="btn-ghost p-3"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="container-pro section-pro pb-24">
        {loading ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="card-pro p-6 animate-pulse">
                  <div className="h-4 bg-muted rounded w-3/4 mb-4"></div>
                  <div className="h-8 bg-muted rounded mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Key Metrics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-stagger">
              {/* Total Scans */}
              <div className="card-pro-glass card-pro-hover bg-gradient-to-r from-blue-500/5 to-cyan-500/5 border-blue-500/20 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-blue-500/10">
                    <BarChart3 className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-600">{stats.totalScans}</p>
                    <p className="text-sm text-muted-foreground">Total Scans</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {stats.weeklyScans} scans this week
                </p>
              </div>

              {/* Health Score */}
              <div className="card-pro-glass card-pro-hover bg-gradient-to-r from-green-500/5 to-emerald-500/5 border-green-500/20 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-green-500/10">
                    <Award className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-600">{stats.healthyChoices}</p>
                    <p className="text-sm text-muted-foreground">Healthy Choices</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {stats.totalScans > 0 ? Math.round((stats.healthyChoices / stats.totalScans) * 100) : 0}% success rate
                </p>
              </div>

              {/* Current Streak */}
              <div className="card-pro-glass card-pro-hover bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Target className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{stats.streak}</p>
                    <p className="text-sm text-muted-foreground">Day Streak</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Keep tracking daily
                </p>
              </div>

              {/* Average Sodium */}
              <div className="card-pro-glass card-pro-hover bg-gradient-to-r from-orange-500/5 to-amber-500/5 border-orange-500/20 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-orange-500/10">
                    <AlertCircle className="w-6 h-6 text-orange-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-orange-600">{stats.averageSodium}mg</p>
                    <p className="text-sm text-muted-foreground">Avg Sodium</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sm">
                  {getTrendIcon(stats.weeklyTrend.sodium)}
                  <span className={getTrendColor(stats.weeklyTrend.sodium)}>
                    {Math.abs(stats.weeklyTrend.sodium)}% vs last week
                  </span>
                </div>
              </div>
            </div>

            {/* Health Trends Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Weekly Trends */}
              <div className="card-pro-glass card-pro-hover animate-fade-up">
                <h3 className="text-headline mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  Weekly Health Trends
                </h3>
                <div className="space-pro">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-red-500/10 to-orange-500/10 border border-red-500/20 hover:border-red-500/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-red-500/20">
                        <span className="text-red-600 font-medium">Na</span>
                      </div>
                      <div>
                        <p className="font-medium">Sodium Intake</p>
                        <p className="text-sm text-muted-foreground">{stats.averageSodium}mg avg</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getTrendIcon(stats.weeklyTrend.sodium)}
                      <span className={`font-bold ${getTrendColor(stats.weeklyTrend.sodium)}`}>
                        {stats.weeklyTrend.sodium > 0 ? '+' : ''}{stats.weeklyTrend.sodium}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border border-amber-500/20 hover:border-amber-500/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-500/20">
                        <span className="text-amber-600 font-medium">Su</span>
                      </div>
                      <div>
                        <p className="font-medium">Sugar Intake</p>
                        <p className="text-sm text-muted-foreground">{stats.averageSugar}g avg</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getTrendIcon(stats.weeklyTrend.sugar)}
                      <span className={`font-bold ${getTrendColor(stats.weeklyTrend.sugar)}`}>
                        {stats.weeklyTrend.sugar > 0 ? '+' : ''}{stats.weeklyTrend.sugar}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 hover:border-blue-500/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/20">
                        <span className="text-blue-600 font-medium">Ca</span>
                      </div>
                      <div>
                        <p className="font-medium">Carbohydrates</p>
                        <p className="text-sm text-muted-foreground">Weekly tracking</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getTrendIcon(stats.weeklyTrend.carbs)}
                      <span className={`font-bold ${getTrendColor(stats.weeklyTrend.carbs)}`}>
                        {stats.weeklyTrend.carbs > 0 ? '+' : ''}{stats.weeklyTrend.carbs}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Improvement Recommendations */}
              <div className="card-pro-glass card-pro-hover animate-fade-up">
                <h3 className="text-headline mb-6 flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Health Recommendations
                </h3>
                {stats.improvementAreas.length > 0 ? (
                  <div className="space-pro">
                    {stats.improvementAreas.map((area, index) => (
                      <div key={index} className="flex items-start gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/20 hover:border-orange-500/30 transition-colors">
                        <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5" />
                        <div>
                          <p className="font-medium text-orange-900">{area}</p>
                          <p className="text-sm text-orange-700 mt-1">
                            Focus on this area to improve your health score
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="p-4 rounded-2xl gradient-primary w-fit mx-auto mb-4">
                      <Award className="w-8 h-8 text-white" />
                    </div>
                    <h4 className="font-medium text-primary mb-2">Excellent Health Management!</h4>
                    <p className="text-sm text-muted-foreground">
                      Your nutrition choices are well-balanced. Keep up the great work!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Scans */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-headline flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Recent Analysis
                </h3>
                <Link href="/history" className="btn-ghost">
                  <Calendar className="w-4 h-4" />
                  View All History
                </Link>
              </div>
              
              {recentScans.length === 0 ? (
                <div className="card-pro p-12 text-center">
                  <div className="p-4 rounded-2xl gradient-primary w-fit mx-auto mb-6">
                    <Scan className="w-12 h-12 text-white" />
                  </div>
                  <h4 className="text-headline mb-4">Start Your Health Journey</h4>
                  <p className="text-body text-muted-foreground mb-6 max-w-md mx-auto">
                    Begin analyzing your nutrition intake with our advanced OCR technology and AI-powered health insights.
                  </p>
                  <Link href="/scan" className="btn-primary">
                    <Camera className="w-5 h-5" />
                    Scan First Product
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4">
                  {recentScans.map((scan) => (
                    <div key={scan.id} className={`card-pro p-6 border-l-4 bg-gradient-to-r ${getStatusGradient(scan.overallScore || 'orange')}`}>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{getStatusIcon(scan.overallScore || 'orange')}</span>
                          <div>
                            <h4 className="font-semibold">{scan.productName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {scan.createdAt ? format(new Date(scan.createdAt), 'MMM dd, yyyy • h:mm a') : 'Recently analyzed'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{scan.nutritionData?.calories || 0} cal</p>
                          <p className="text-sm text-muted-foreground">per serving</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground mb-1">Sodium</p>
                          <p className="font-bold">{scan.nutritionData?.sodium || 0}mg</p>
                          <p className="text-xs text-muted-foreground">{scan.nutritionData?.sodiumDV || 0}% DV</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground mb-1">Sugar</p>
                          <p className="font-bold">{scan.nutritionData?.sugar || 0}g</p>
                          <p className="text-xs text-muted-foreground">{scan.nutritionData?.sugarDV || 0}% DV</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground mb-1">Carbs</p>
                          <p className="font-bold">{scan.nutritionData?.carbohydrates || 0}g</p>
                          <p className="text-xs text-muted-foreground">{scan.nutritionData?.carbohydratesDV || 0}% DV</p>
                        </div>
                      </div>
                      
                      {scan.aiSummary && (
                        <div className="p-3 rounded-lg bg-background/50 border">
                          <p className="text-sm text-muted-foreground">
                            {scan.aiSummary.length > 120 ? scan.aiSummary.substring(0, 120) + '...' : scan.aiSummary}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="card-pro p-6">
              <h3 className="text-headline mb-6 flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Quick Actions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/scan" className="btn-primary justify-center">
                  <Scan className="w-5 h-5" />
                  New Scan
                </Link>
                <Link href="/profile" className="btn-secondary justify-center">
                  <Users className="w-5 h-5" />
                  Update Profile
                </Link>
                <Link href="/history" className="btn-accent justify-center">
                  <BarChart3 className="w-5 h-5" />
                  View Reports
                </Link>
              </div>
            </div>
          </>
        )}
      </main>
      
      <BottomNavigation />
    </div>
  );
};

export default Home;