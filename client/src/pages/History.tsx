import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Eye, Trash2 } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { getUserScans, deleteScan } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { NutritionScan } from '@shared/schema';
import { format } from 'date-fns';

const History: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [scans, setScans] = useState<NutritionScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'green' | 'orange' | 'red'>('all');

  useEffect(() => {
    const loadScans = async () => {
      if (!user) return;
      
      try {
        const userScans = await getUserScans(user.uid);
        setScans(userScans);
      } catch (error) {
        console.error('Error loading scans:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load scan history. Please try again.",
        });
      } finally {
        setLoading(false);
      }
    };

    loadScans();
  }, [user, toast]);

  const handleDeleteScan = async (scanId: string) => {
    try {
      await deleteScan(scanId);
      setScans(prev => prev.filter(scan => scan.id !== scanId));
      toast({
        title: "Scan deleted",
        description: "The scan has been removed from your history.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete scan. Please try again.",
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'green': return 'bg-success/10';
      case 'orange': return 'bg-warning/10';
      case 'red': return 'bg-danger/10';
      default: return 'bg-warning/10';
    }
  };

  const filteredScans = filter === 'all' ? scans : scans.filter(scan => scan.overallScore === filter);

  const filterButtons = [
    { key: 'all' as const, label: 'All', icon: '' },
    { key: 'green' as const, label: 'Recommended', icon: '✅' },
    { key: 'orange' as const, label: 'Caution', icon: '⚠️' },
    { key: 'red' as const, label: 'Not Recommended', icon: '❌' }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center">
          <button 
            onClick={() => setLocation('/home')}
            className="p-2 -ml-2 text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900 ml-2">Scan History</h1>
        </div>
      </div>

      {/* History Content */}
      <div className="flex-1 p-6 pb-24">
        {/* Filter Options */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6 fade-in">
          <div className="flex space-x-2 overflow-x-auto">
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                onClick={() => setFilter(btn.key)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  filter === btn.key
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {btn.icon} {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your scan history...</p>
          </div>
        )}

        {/* History List */}
        {!loading && filteredScans.length > 0 && (
          <div className="space-y-4">
            {filteredScans.map((scan) => (
              <div key={scan.id} className="bg-white rounded-xl shadow-lg p-6 fade-in">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getStatusColor(scan.overallScore)}`}>
                      <span className="text-xl">{getStatusIcon(scan.overallScore)}</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{scan.productName}</h3>
                      <p className="text-sm text-gray-500">
                        {scan.createdAt ? format(new Date(scan.createdAt), 'MMM d, yyyy \'at\' h:mm a') : 'Recently scanned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => {
                        // In a full implementation, you'd pass the scan ID to results page
                        setLocation('/results');
                      }}
                      className="p-2 text-gray-600 hover:text-primary transition-colors duration-200"
                      title="View details"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteScan(scan.id)}
                      className="p-2 text-gray-600 hover:text-red-500 transition-colors duration-200"
                      title="Delete scan"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                {/* Nutrition Summary */}
                {scan.nutritionData && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Sodium: {scan.nutritionData.sodium || 0}mg</span>
                    <span>Sugar: {scan.nutritionData.sugar || 0}g</span>
                    <span>Carbs: {scan.nutritionData.carbohydrates || 0}g</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Healthy Alternatives Section */}
        {!loading && filteredScans.length > 0 && (
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 fade-in mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">💡 Healthier Alternatives</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center">
                <img 
                  src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200" 
                  alt="Fresh vegetables and healthy salad" 
                  className="w-full h-20 object-cover rounded-lg shadow-md"
                />
                <p className="text-xs mt-2 text-gray-600">Fresh Salads</p>
              </div>
              <div className="text-center">
                <img 
                  src="https://images.unsplash.com/photo-1619566636858-adf3ef46400b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200" 
                  alt="Fresh mixed fruits" 
                  className="w-full h-20 object-cover rounded-lg shadow-md"
                />
                <p className="text-xs mt-2 text-gray-600">Fresh Fruits</p>
              </div>
              <div className="text-center">
                <img 
                  src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200" 
                  alt="Whole grain cereals and oats" 
                  className="w-full h-20 object-cover rounded-lg shadow-md"
                />
                <p className="text-xs mt-2 text-gray-600">Whole Grains</p>
              </div>
              <div className="text-center">
                <img 
                  src="https://images.unsplash.com/photo-1432139555190-58524dae6a55?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200" 
                  alt="Healthy lean proteins and fish" 
                  className="w-full h-20 object-cover rounded-lg shadow-md"
                />
                <p className="text-xs mt-2 text-gray-600">Lean Proteins</p>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredScans.length === 0 && (
          <div className="text-center py-12 fade-in">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {filter === 'all' ? 'No Scans Yet' : `No ${filterButtons.find(b => b.key === filter)?.label} Scans`}
            </h3>
            <p className="text-gray-600 mb-6">
              {filter === 'all' 
                ? 'Start scanning nutrition labels to build your health history'
                : 'No scans match the selected filter criteria'
              }
            </p>
            <Button onClick={() => setLocation('/scan')}>
              Start Scanning
            </Button>
          </div>
        )}
      </div>
      
      <BottomNavigation />
    </div>
  );
};

export default History;
