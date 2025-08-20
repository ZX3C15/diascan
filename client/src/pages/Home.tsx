import React, { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { LogOut, Camera, Brain, TrendingUp, Shield, Activity, Heart, Zap, History, Scan } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser, getUserScans, deleteScan } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { NutritionScan } from '@shared/schema';
import { format } from 'date-fns';

const Home: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recentScans, setRecentScans] = useState<NutritionScan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRecentScans = async () => {
      if (!user) return;
      
      try {
        // Try to get from Firestore
        const scans = await getUserScans(user.uid);
        
        // Also check localStorage for any recent scans
        const localScan = localStorage.getItem('latestScan');
        if (localScan) {
          const parsedScan = JSON.parse(localScan);
          // Add local scan if it's not already in the list
          const existingIds = scans.map(s => s.id);
          if (!existingIds.includes(parsedScan.id)) {
            scans.unshift(parsedScan);
          }
        }
        
        setRecentScans(scans.slice(0, 3)); // Show only last 3 scans
      } catch (error) {
        console.error('Error loading scans:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecentScans();
  }, [user]);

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

  const handleDeleteScan = async (scanId: string) => {
    try {
      await deleteScan(scanId);
      setRecentScans(prev => prev.filter(scan => scan.id !== scanId));
      toast({
        title: "Analysis Removed",
        description: "The nutrition analysis has been deleted from your records.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Deletion Failed",
        description: "Unable to remove analysis. Please try again.",
      });
    }
  };

  const getStatusStyle = (overallScore: number | string) => {
    const score = typeof overallScore === 'string' ? parseInt(overallScore) : overallScore;
    if (score >= 85) return 'status-excellent';
    if (score >= 70) return 'status-good';
    if (score >= 50) return 'status-warning';
    return 'status-danger';
  };

  const getStatusIcon = (overallScore: number | string) => {
    const score = typeof overallScore === 'string' ? parseInt(overallScore) : overallScore;
    if (score >= 85) return <Shield className="w-4 h-4" />;
    if (score >= 70) return <Activity className="w-4 h-4" />;
    if (score >= 50) return <Zap className="w-4 h-4" />;
    return <Heart className="w-4 h-4" />;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="border-b border-border bg-card backdrop-blur-pro sticky top-0 z-50">
        <div className="container-pro">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl gradient-primary">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-headline text-gradient">HyperDiaScan</h1>
                <p className="text-caption">Professional Health Analytics</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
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

      {/* Hero Section */}
      <section className="container-pro section-pro">
        <div className="text-center mb-16 animate-fade-up">
          <h2 className="text-display mb-6">
            Advanced Nutrition Intelligence
          </h2>
          <p className="text-body-lg text-muted-foreground max-w-3xl mx-auto mb-8">
            Enterprise-grade OCR technology combined with clinical AI for comprehensive dietary risk assessment and health optimization.
          </p>
          
          {/* Primary Action */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Link href="/scan" className="btn-primary text-lg px-8 py-4">
              <Scan className="w-6 h-6" />
              Launch Analysis Engine
            </Link>
            <Link href="/dashboard" className="btn-secondary text-lg px-8 py-4">
              <History className="w-6 h-6" />
              Analytics Dashboard  
            </Link>
          </div>
        </div>

        {/* Professional Capabilities Grid */}
        <div className="grid-pro mb-20 animate-fade-up" style={{animationDelay: '0.1s'}}>
          <div className="card-pro-hover p-8 text-center group">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-primary mb-6 group-hover:scale-110 transition-all duration-500">
              <Scan className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-title mb-4">Neural OCR Technology</h3>
            <p className="text-caption leading-relaxed">Advanced computer vision with 99.7% accuracy for instant nutrition data extraction from any label format or condition.</p>
          </div>
          
          <div className="card-pro-hover p-8 text-center group">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl gradient-accent mb-6 group-hover:scale-110 transition-all duration-500">
              <TrendingUp className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-title mb-4">Clinical Analytics Suite</h3>
            <p className="text-caption leading-relaxed">Evidence-based analysis following AHA, ADA, and WHO guidelines for comprehensive cardiovascular and metabolic assessment.</p>
          </div>
          
          <div className="card-pro-hover p-8 text-center group">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl gradient-surface mb-6 group-hover:scale-110 transition-all duration-500 border border-border/50">
              <Brain className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-title mb-4">Predictive AI Engine</h3>
            <p className="text-caption leading-relaxed">Machine learning algorithms delivering personalized recommendations with predictive health modeling and risk stratification.</p>
          </div>
        </div>

        {/* Professional Analytics Dashboard */}
        <div className="animate-fade-up" style={{animationDelay: '0.2s'}}>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-headline mb-2">Recent Analytics</h3>
              <p className="text-caption">Latest nutrition assessments and health insights</p>
            </div>
            <Link href="/dashboard" className="btn-ghost">
              <History className="w-5 h-5" />
              Full Dashboard
            </Link>
          </div>
          
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card-pro p-8">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="skeleton h-6 w-2/3 mb-3"></div>
                      <div className="skeleton h-4 w-1/3"></div>
                    </div>
                    <div className="skeleton h-12 w-20 rounded-xl"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : recentScans.length > 0 ? (
            <div className="space-y-6">
              {recentScans.map((scan, index) => (
                <div 
                  key={scan.id} 
                  className="card-interactive p-8 animate-slide-up"
                  style={{animationDelay: `${index * 0.1}s`}}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="text-title mb-2">{scan.productName}</h4>
                      <p className="text-caption mb-3">
                        Analyzed on {scan.createdAt ? format(new Date(scan.createdAt), 'EEEE, MMMM do, yyyy \'at\' h:mm a') : 'Recently'}
                      </p>
                      <div className="flex items-center gap-4">
                        <span className="text-caption">Health Score:</span>
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${getStatusStyle(scan.overallScore)}`}>
                          {getStatusIcon(scan.overallScore)}
                          <span className="font-bold text-lg">{scan.overallScore}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card-pro p-16 text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-muted/20 text-muted-foreground mb-8">
                <Camera className="w-12 h-12" />
              </div>
              <h4 className="text-title mb-4">Ready to Begin Professional Analysis</h4>
              <p className="text-caption mb-8 max-w-md mx-auto leading-relaxed">
                Initialize your health analytics journey with our enterprise-grade nutrition label scanning technology.
              </p>
              <Link href="/scan" className="btn-primary text-lg px-8 py-4">
                <Brain className="w-6 h-6" />
                Initialize Scanner
              </Link>
            </div>
          )}
        </div>
      </section>
      
      <BottomNavigation />
    </div>
  );
};

export default Home;