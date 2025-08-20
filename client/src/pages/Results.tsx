import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Save, Camera } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { getUserScans } from '@/lib/firebase';
import type { NutritionScan } from '@shared/schema';

const Results: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [latestScan, setLatestScan] = useState<NutritionScan | null>(null);
  const [loading, setLoading] = useState(true);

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
          setLatestScan(scans[0]); // Get the most recent scan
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'green': return 'bg-success/10 border-success/20';
      case 'orange': return 'bg-warning/10 border-warning/20';
      case 'red': return 'bg-danger/10 border-danger/20';
      default: return 'bg-warning/10 border-warning/20';
    }
  };

  const getNutrientStatusColor = (status: string) => {
    switch (status) {
      case 'green': return 'border-green-200 bg-green-50';
      case 'orange': return 'border-orange-200 bg-orange-50';
      case 'red': return 'border-red-200 bg-red-50';
      default: return 'border-orange-200 bg-orange-50';
    }
  };

  const getProgressColor = (status: string) => {
    switch (status) {
      case 'green': return 'bg-success';
      case 'orange': return 'bg-warning';
      case 'red': return 'bg-danger';
      default: return 'bg-warning';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!latestScan) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center">
            <button 
              onClick={() => setLocation('/scan')}
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900 transition-colors duration-200"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-semibold text-gray-900 ml-2">Analysis Results</h1>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">No scan results found</h2>
            <p className="text-gray-600 mb-6">Please scan a nutrition label first to see analysis results.</p>
            <Button onClick={() => setLocation('/scan')}>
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

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center">
          <button 
            onClick={() => setLocation('/scan')}
            className="p-2 -ml-2 text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900 ml-2">Analysis Results</h1>
        </div>
      </div>

      {/* Results Content */}
      <div className="flex-1 p-6 pb-24">
        {/* Overall Score Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 fade-in">
          <div className="text-center mb-6">
            <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${getStatusColor(latestScan.overallScore)}`}>
              <span className="text-3xl">{getOverallStatusIcon(latestScan.overallScore)}</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{latestScan.productName}</h2>
            <p className="text-gray-600">
              Scanned {latestScan.createdAt ? new Date(latestScan.createdAt).toLocaleDateString() : 'recently'}
            </p>
          </div>

          {/* AI Generated Summary */}
          {latestScan.aiSummary && (
            <div className={`border rounded-lg p-4 mb-6 ${getNutrientStatusColor(latestScan.overallScore)}`}>
              <h3 className="font-semibold text-gray-900 mb-2">🤖 AI Analysis</h3>
              <p className="text-gray-700 leading-relaxed">{latestScan.aiSummary}</p>
            </div>
          )}
        </div>

        {/* Detailed Analysis */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 fade-in">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nutritional Breakdown</h3>
          
          <div className="space-y-4">
            {/* Sodium Analysis */}
            <div className={`p-4 border rounded-lg ${getNutrientStatusColor(analysis.sodium.status)}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getOverallStatusIcon(analysis.sodium.status)}</span>
                  <div>
                    <h4 className="font-semibold text-gray-900">Sodium</h4>
                    <p className="text-sm text-gray-600">Hypertension Risk Factor</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg text-gray-900">{analysis.sodium.value}mg</p>
                  <p className="text-sm text-gray-600">{analysis.sodium.dailyValuePercent}% DV</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className={`h-2 rounded-full ${getProgressColor(analysis.sodium.status)}`} 
                  style={{ width: `${Math.min(analysis.sodium.dailyValuePercent, 100)}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-700">{analysis.sodium.message}</p>
            </div>
            
            {/* Sugar Analysis */}
            <div className={`p-4 border rounded-lg ${getNutrientStatusColor(analysis.sugar.status)}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getOverallStatusIcon(analysis.sugar.status)}</span>
                  <div>
                    <h4 className="font-semibold text-gray-900">Sugar</h4>
                    <p className="text-sm text-gray-600">Diabetes Risk Factor</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg text-gray-900">{analysis.sugar.value}g</p>
                  <p className="text-sm text-gray-600">{analysis.sugar.dailyValuePercent}% DV</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className={`h-2 rounded-full ${getProgressColor(analysis.sugar.status)}`} 
                  style={{ width: `${Math.min(analysis.sugar.dailyValuePercent, 100)}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-700">{analysis.sugar.message}</p>
            </div>
            
            {/* Carbohydrates */}
            <div className={`p-4 border rounded-lg ${getNutrientStatusColor(analysis.carbohydrates.status)}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getOverallStatusIcon(analysis.carbohydrates.status)}</span>
                  <div>
                    <h4 className="font-semibold text-gray-900">Carbohydrates</h4>
                    <p className="text-sm text-gray-600">Blood Sugar Impact</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg text-gray-900">{analysis.carbohydrates.value}g</p>
                  <p className="text-sm text-gray-600">{analysis.carbohydrates.dailyValuePercent}% DV</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className={`h-2 rounded-full ${getProgressColor(analysis.carbohydrates.status)}`} 
                  style={{ width: `${Math.min(analysis.carbohydrates.dailyValuePercent, 100)}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-700">{analysis.carbohydrates.message}</p>
            </div>
            
            {/* Saturated Fat */}
            <div className={`p-4 border rounded-lg ${getNutrientStatusColor(analysis.saturatedFat.status)}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getOverallStatusIcon(analysis.saturatedFat.status)}</span>
                  <div>
                    <h4 className="font-semibold text-gray-900">Saturated Fat</h4>
                    <p className="text-sm text-gray-600">Heart Health Factor</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg text-gray-900">{analysis.saturatedFat.value}g</p>
                  <p className="text-sm text-gray-600">{analysis.saturatedFat.dailyValuePercent}% DV</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className={`h-2 rounded-full ${getProgressColor(analysis.saturatedFat.status)}`} 
                  style={{ width: `${Math.min(analysis.saturatedFat.dailyValuePercent, 100)}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-700">{analysis.saturatedFat.message}</p>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-xl shadow-lg p-6 fade-in">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Recommendations</h3>
          
          <div className="space-y-3">
            {analysis.recommendations.map((recommendation, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <p className="text-sm text-gray-700">{recommendation}</p>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="mt-6 space-y-3">
            <Button 
              className="w-full py-3 px-4 font-semibold" 
              onClick={() => setLocation('/history')}
            >
              <Save className="w-5 h-5 mr-2" />
              View in History
            </Button>
            <Button 
              onClick={() => setLocation('/scan')}
              variant="outline"
              className="w-full border-2 border-primary text-primary py-3 px-4 font-semibold hover:bg-primary hover:text-white"
            >
              <Camera className="w-5 h-5 mr-2" />
              Scan Another Item
            </Button>
          </div>
        </div>
      </div>
      
      <BottomNavigation />
    </div>
  );
};

export default Results;
