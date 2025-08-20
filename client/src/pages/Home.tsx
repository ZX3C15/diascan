import React, { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { LogOut, Camera, Trash2 } from 'lucide-react';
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
        title: "Signed out",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to sign out. Please try again.",
      });
    }
  };

  const handleDeleteScan = async (scanId: string) => {
    try {
      await deleteScan(scanId);
      setRecentScans(prev => prev.filter(scan => scan.id !== scanId));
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
      case 'green': return 'bg-success';
      case 'orange': return 'bg-warning';
      case 'red': return 'bg-danger';
      default: return 'bg-warning';
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="hero-gradient text-white p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome! {user?.displayName || user?.email?.split('@')[0] || 'User'}
            </h1>
            <p className="text-white/90 text-sm">Ready to scan your nutrition?</p>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors duration-200"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 pb-24">
        {/* Quick Scan Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 text-center fade-in">
          <div className="w-24 h-24 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center scan-pulse">
            <Camera className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Scan Nutrition Label</h2>
          <p className="text-gray-600 mb-4">Take a photo of any nutrition label for instant health analysis</p>
          <Link href="/scan">
            <a className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-600 transition-all duration-200 shadow-md inline-block">
              Start Scanning
            </a>
          </Link>
        </div>

        {/* Recent Scans */}
        <div className="bg-white rounded-xl shadow-lg p-6 fade-in">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Scans</h3>
            <Link href="/history">
              <a className="text-primary font-medium text-sm hover:text-green-600 transition-colors duration-200">
                View All
              </a>
            </Link>
          </div>
          
          {loading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : recentScans.length > 0 ? (
            <div className="space-y-3">
              {recentScans.map((scan) => (
                <div key={scan.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(scan.overallScore)}`}></div>
                    <div>
                      <p className="font-medium text-gray-900">{scan.productName}</p>
                      <p className="text-sm text-gray-500">
                        {scan.createdAt ? format(new Date(scan.createdAt), 'MMM d, p') : 'Recently'}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteScan(scan.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors duration-200"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500">No scans yet. Start by scanning your first nutrition label!</p>
            </div>
          )}
        </div>
      </div>
      
      <BottomNavigation />
    </div>
  );
};

export default Home;
