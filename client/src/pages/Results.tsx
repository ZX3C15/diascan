import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Save, Camera, Zap, Heart, Activity, TrendingUp, Share, Download } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { Modal, ModalHeader, ModalContent, ModalFooter } from '@/components/ui/modal';
import { Lightbox } from '@/components/ui/lightbox';
import { useAuth } from '@/contexts/AuthContext';
import { getUserScans } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { NutritionScan } from '@shared/schema';
import { format } from 'date-fns';

const Results: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [latestScan, setLatestScan] = useState<NutritionScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNutrientModal, setShowNutrientModal] = useState<string | null>(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const loadLatestScan = async () => {
      if (!user) return;
      
      try {
        // First try to get from localStorage (immediate access)
        const localScan = localStorage.getItem('latestScan');
        if (localScan) {
          const parsedScan = JSON.parse(localScan);
          setLatestScan(parsedScan);
          setLoading(false);
          return;
        }

        // Fallback to Firestore
        const scans = await getUserScans(user.uid);
        if (scans.length > 0) {
          setLatestScan(scans[0]);
        }
      } catch (error) {
        console.error('Error loading latest scan:', error);
      } finally {
        setLoading(false);
      }
    };

    loadLatestScan();
  }, [user]);

  const getOverallStatusIcon = (status: string) => {
    switch (status) {
      case 'green': return '✅';
      case 'orange': return '⚠️';
      case 'red': return '❌';
      default: return '⚠️';
    }
  };

  const getStatusGradient = (status: string) => {
    switch (status) {
      case 'green': return 'from-emerald-400/30 via-green-500/20 to-emerald-600/30';
      case 'orange': return 'from-amber-400/30 via-orange-500/20 to-amber-600/30';
      case 'red': return 'from-red-400/30 via-rose-500/20 to-red-600/30';
      default: return 'from-amber-400/30 via-orange-500/20 to-amber-600/30';
    }
  };

  const getStatusBorder = (status: string) => {
    switch (status) {
      case 'green': return 'border-emerald-500/50';
      case 'orange': return 'border-amber-500/50';
      case 'red': return 'border-red-500/50';
      default: return 'border-amber-500/50';
    }
  };

  const getNutrientIcon = (nutrient: string) => {
    switch (nutrient) {
      case 'sodium': return '🧂';
      case 'sugar': return '🍯';
      case 'carbohydrates': return '🌾';
      case 'saturatedFat': return '🧈';
      default: return '📊';
    }
  };

  const handleSaveToHistory = () => {
    if (!latestScan) return;
    
    // Add to localStorage history
    const existingHistory = JSON.parse(localStorage.getItem('nutritionHistory') || '[]');
    const updatedHistory = [latestScan, ...existingHistory.filter((scan: any) => scan.id !== latestScan.id)];
    localStorage.setItem('nutritionHistory', JSON.stringify(updatedHistory));
    
    toast({
      title: "Saved to history",
      description: "This scan has been added to your nutrition history.",
    });
    
    setLocation('/history');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your results...</p>
        </div>
      </div>
    );
  }

  if (!latestScan) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border bg-card backdrop-blur-pro">
          <div className="container-pro">
            <div className="flex items-center h-16">
              <button onClick={() => setLocation('/scan')} className="btn-ghost mr-4 p-2">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-bold">Analysis Results</h1>
            </div>
          </div>
        </header>
        
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center animate-fade-up">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-muted to-muted/50 rounded-2xl flex items-center justify-center">
              <Camera className="w-12 h-12 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-bold mb-4">No scan results found</h2>
            <p className="text-muted-foreground mb-8 max-w-md">Please scan a nutrition label first to see your personalized health analysis.</p>
            <Button onClick={() => setLocation('/scan')} size="lg" className="animate-bounce-in">
              <Camera className="w-5 h-5 mr-2" />
              Start Scanning
            </Button>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  const analysis = latestScan.analysisResult!;
  const nutrients = ['sodium', 'sugar', 'carbohydrates', 'saturatedFat'];

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="border-b border-border bg-card backdrop-blur-pro sticky top-0 z-40">
        <div className="container-pro">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button onClick={() => setLocation('/scan')} className="btn-ghost mr-4 p-2">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Analysis Results</h1>
                <p className="text-sm text-muted-foreground">Your nutrition insights</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <Share className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-pro py-8 pb-24">
        {/* Hero Section */}
        <div className={`card-pro-glass bg-gradient-to-br ${getStatusGradient(latestScan.overallScore)} border ${getStatusBorder(latestScan.overallScore)} mb-8 animate-fade-up`}>
          <div className="text-center">
            <div className={`w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${getStatusGradient(latestScan.overallScore)} border ${getStatusBorder(latestScan.overallScore)} flex items-center justify-center animate-bounce-in`}>
              <span className="text-4xl">{getOverallStatusIcon(latestScan.overallScore)}</span>
            </div>
            
            <h2 className="text-3xl font-bold mb-2">{latestScan.productName || 'Scanned Product'}</h2>
            <p className="text-muted-foreground mb-6">
              Analyzed {latestScan.createdAt ? format(new Date(latestScan.createdAt), 'MMMM d, yyyy \'at\' h:mm a') : 'just now'}
            </p>

            {/* Quick Stats */}
            {latestScan.nutritionData && (
              <div className="grid grid-cols-4 gap-4 mt-6">
                <div className="p-3 bg-background/30 backdrop-blur-sm rounded-xl border border-white/20">
                  <div className="text-2xl font-bold">{latestScan.nutritionData.calories || 0}</div>
                  <div className="text-xs text-muted-foreground">Calories</div>
                </div>
                <div className="p-3 bg-background/30 backdrop-blur-sm rounded-xl border border-white/20">
                  <div className="text-2xl font-bold">{latestScan.nutritionData.sodium || 0}</div>
                  <div className="text-xs text-muted-foreground">Sodium (mg)</div>
                </div>
                <div className="p-3 bg-background/30 backdrop-blur-sm rounded-xl border border-white/20">
                  <div className="text-2xl font-bold">{latestScan.nutritionData.sugar || 0}</div>
                  <div className="text-xs text-muted-foreground">Sugar (g)</div>
                </div>
                <div className="p-3 bg-background/30 backdrop-blur-sm rounded-xl border border-white/20">
                  <div className="text-2xl font-bold">{latestScan.nutritionData.carbohydrates || 0}</div>
                  <div className="text-xs text-muted-foreground">Carbs (g)</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* AI Analysis */}
        {latestScan.aiSummary && (
          <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <Zap className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-semibold">AI Health Analysis</h3>
            </div>
            <div className={`p-6 bg-gradient-to-br ${getStatusGradient(latestScan.overallScore)} border ${getStatusBorder(latestScan.overallScore)} rounded-xl`}>
              <p className="text-foreground/90 leading-relaxed text-lg">{latestScan.aiSummary}</p>
            </div>
          </div>
        )}

        {/* Detailed Nutrient Analysis */}
        <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <Activity className="w-6 h-6 text-primary" />
            <h3 className="text-xl font-semibold">Nutrient Breakdown</h3>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            {nutrients.map((nutrient, index) => {
              const nutrientData = analysis[nutrient as keyof typeof analysis] as any;
              if (!nutrientData) return null;

              return (
                <button
                  key={nutrient}
                  onClick={() => setShowNutrientModal(nutrient)}
                  className={`p-6 bg-gradient-to-br ${getStatusGradient(nutrientData.status)} border ${getStatusBorder(nutrientData.status)} rounded-xl text-left hover:scale-105 transition-all duration-300 group`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{getNutrientIcon(nutrient)}</span>
                      <div>
                        <h4 className="font-semibold text-lg capitalize">{nutrient === 'saturatedFat' ? 'Saturated Fat' : nutrient}</h4>
                        <p className="text-sm text-muted-foreground">{getOverallStatusIcon(nutrientData.status)} {nutrientData.status}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{nutrientData.value}{nutrient === 'sodium' ? 'mg' : 'g'}</p>
                      <p className="text-sm text-muted-foreground">{nutrientData.dailyValuePercent}% DV</p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-white/20 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full bg-gradient-to-r ${
                        nutrientData.status === 'green' ? 'from-emerald-400 to-green-600' :
                        nutrientData.status === 'orange' ? 'from-amber-400 to-orange-600' :
                        'from-red-400 to-rose-600'
                      } transition-all duration-1000 group-hover:shadow-lg`}
                      style={{ width: `${Math.min(nutrientData.dailyValuePercent, 100)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Health Recommendations */}
        {analysis.recommendations && (
          <div className="card-pro-glass mb-8 animate-fade-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-3 mb-6">
              <Heart className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-semibold">Health Recommendations</h3>
            </div>
            
            <div className="space-y-4">
              {analysis.recommendations.map((recommendation, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-4 p-4 bg-primary/5 border border-primary/20 rounded-xl hover:bg-primary/10 transition-colors group"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 group-hover:bg-primary/30 transition-colors">
                    <span className="text-primary font-bold text-sm">✓</span>
                  </div>
                  <p className="text-foreground/90 leading-relaxed">{recommendation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid gap-4 md:grid-cols-2 animate-fade-up" style={{ animationDelay: '400ms' }}>
          <Button onClick={handleSaveToHistory} size="lg" className="h-14">
            <Save className="w-5 h-5 mr-2" />
            Save to History
          </Button>
          <Button onClick={() => setLocation('/scan')} variant="outline" size="lg" className="h-14">
            <Camera className="w-5 h-5 mr-2" />
            Scan Another Item
          </Button>
        </div>
      </main>

      {/* Nutrient Detail Modal */}
      <Modal
        isOpen={!!showNutrientModal}
        onClose={() => setShowNutrientModal(null)}
        size="lg"
      >
        {showNutrientModal && analysis[showNutrientModal as keyof typeof analysis] && (
          <>
            <ModalHeader>
              <div className="flex items-center gap-4">
                <span className="text-4xl">{getNutrientIcon(showNutrientModal)}</span>
                <div>
                  <h2 className="text-2xl font-bold capitalize">
                    {showNutrientModal === 'saturatedFat' ? 'Saturated Fat' : showNutrientModal} Analysis
                  </h2>
                  <p className="text-muted-foreground">Detailed health impact assessment</p>
                </div>
              </div>
            </ModalHeader>

            <ModalContent>
              {(() => {
                const nutrientData = analysis[showNutrientModal as keyof typeof analysis] as any;
                return (
                  <div className="space-y-6">
                    {/* Status Overview */}
                    <div className={`p-6 bg-gradient-to-br ${getStatusGradient(nutrientData.status)} border ${getStatusBorder(nutrientData.status)} rounded-xl`}>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{getOverallStatusIcon(nutrientData.status)}</span>
                          <div>
                            <h3 className="font-semibold text-lg">Health Status: {nutrientData.status.toUpperCase()}</h3>
                            <p className="text-sm text-muted-foreground">Based on medical guidelines</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-3xl font-bold">{nutrientData.value}{showNutrientModal === 'sodium' ? 'mg' : 'g'}</p>
                          <p className="text-sm text-muted-foreground">{nutrientData.dailyValuePercent}% Daily Value</p>
                        </div>
                      </div>
                      
                      <div className="w-full bg-white/20 rounded-full h-4">
                        <div 
                          className={`h-4 rounded-full bg-gradient-to-r ${
                            nutrientData.status === 'green' ? 'from-emerald-400 to-green-600' :
                            nutrientData.status === 'orange' ? 'from-amber-400 to-orange-600' :
                            'from-red-400 to-rose-600'
                          }`}
                          style={{ width: `${Math.min(nutrientData.dailyValuePercent, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Health Message */}
                    <div className="p-6 bg-muted/30 rounded-xl">
                      <h4 className="font-semibold mb-3">Health Impact:</h4>
                      <p className="text-foreground/90 leading-relaxed">{nutrientData.message}</p>
                    </div>

                    {/* Tips */}
                    <div className="p-6 bg-primary/5 border border-primary/20 rounded-xl">
                      <h4 className="font-semibold mb-3 text-primary">💡 Pro Tips:</h4>
                      <ul className="space-y-2 text-sm">
                        {showNutrientModal === 'sodium' && (
                          <>
                            <li>• Limit sodium to 2,300mg per day (1,500mg if you have high blood pressure)</li>
                            <li>• Look for "low sodium" or "no salt added" alternatives</li>
                            <li>• Rinse canned foods to reduce sodium content by 40%</li>
                          </>
                        )}
                        {showNutrientModal === 'sugar' && (
                          <>
                            <li>• Keep added sugars under 25g (6 tsp) per day for women, 36g (9 tsp) for men</li>
                            <li>• Choose whole fruits over fruit juices</li>
                            <li>• Read labels carefully - sugar has many names</li>
                          </>
                        )}
                        {showNutrientModal === 'carbohydrates' && (
                          <>
                            <li>• Focus on complex carbohydrates from whole grains</li>
                            <li>• Pair carbs with protein to slow blood sugar spikes</li>
                            <li>• Choose high-fiber options when possible</li>
                          </>
                        )}
                        {showNutrientModal === 'saturatedFat' && (
                          <>
                            <li>• Limit saturated fat to less than 10% of daily calories</li>
                            <li>• Replace with unsaturated fats when possible</li>
                            <li>• Choose lean proteins and low-fat dairy</li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                );
              })()}
            </ModalContent>

            <ModalFooter>
              <Button onClick={() => setShowNutrientModal(null)} className="w-full">
                Got it, thanks!
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Lightbox for images (if we had product images) */}
      <Lightbox
        isOpen={showLightbox}
        onClose={() => setShowLightbox(false)}
        images={lightboxImages}
        currentIndex={currentImageIndex}
        onIndexChange={setCurrentImageIndex}
      />

      <BottomNavigation />
    </div>
  );
};

export default Results;