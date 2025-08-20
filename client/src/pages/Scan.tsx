import React, { useState, useRef } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Camera, Upload } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { extractNutritionFromImage, analyzeNutrition, calculateOverallScore } from '@/lib/nutrition-analyzer';
import { generateNutritionSummary } from '@/lib/openai';
import { saveNutritionScan } from '@/lib/firebase';
import type { NutritionData } from '@shared/schema';

const Scan: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const processSampleImage = async (productName: string) => {
    if (!user) return;

    setIsProcessing(true);
    toast({
      title: "Processing image...",
      description: "Extracting nutrition information from the label.",
    });

    try {
      // Mock nutrition data for different products
      const sampleData: Record<string, NutritionData & { productName: string }> = {
        cereal: {
          productName: 'Whole Grain Cereal',
          sodium: 180,
          sodiumDV: 8,
          sugar: 4,
          sugarDV: 8,
          carbohydrates: 22,
          carbohydratesDV: 8,
          saturatedFat: 1,
          saturatedFatDV: 5,
          calories: 110,
          servingSize: "3/4 cup (30g)"
        },
        'canned-soup': {
          productName: 'Canned Soup',
          sodium: 1200,
          sodiumDV: 52,
          sugar: 8,
          sugarDV: 16,
          carbohydrates: 15,
          carbohydratesDV: 5,
          saturatedFat: 2,
          saturatedFatDV: 10,
          calories: 80,
          servingSize: "1 cup (240ml)"
        },
        yogurt: {
          productName: 'Greek Yogurt',
          sodium: 60,
          sodiumDV: 3,
          sugar: 12,
          sugarDV: 24,
          carbohydrates: 18,
          carbohydratesDV: 6,
          saturatedFat: 0,
          saturatedFatDV: 0,
          calories: 100,
          servingSize: "1 container (150g)"
        },
        chips: {
          productName: 'Potato Chips',
          sodium: 170,
          sodiumDV: 7,
          sugar: 0,
          sugarDV: 0,
          carbohydrates: 15,
          carbohydratesDV: 5,
          saturatedFat: 1.5,
          saturatedFatDV: 8,
          calories: 150,
          servingSize: "about 12 chips (28g)"
        },
        bread: {
          productName: 'Whole Wheat Bread',
          sodium: 230,
          sodiumDV: 10,
          sugar: 2,
          sugarDV: 4,
          carbohydrates: 12,
          carbohydratesDV: 4,
          saturatedFat: 0.5,
          saturatedFatDV: 3,
          calories: 80,
          servingSize: "1 slice (28g)"
        },
        juice: {
          productName: 'Orange Juice',
          sodium: 0,
          sodiumDV: 0,
          sugar: 22,
          sugarDV: 44,
          carbohydrates: 26,
          carbohydratesDV: 9,
          saturatedFat: 0,
          saturatedFatDV: 0,
          calories: 110,
          servingSize: "8 fl oz (240ml)"
        }
      };

      const data = sampleData[productName] || sampleData['canned-soup'];
      const nutritionData = { ...data };
      delete (nutritionData as any).productName;

      // Analyze nutrition
      const analysisResult = analyzeNutrition(nutritionData);
      const overallScore = calculateOverallScore(analysisResult);
      
      // Generate AI summary
      const aiSummary = await generateNutritionSummary(data.productName, nutritionData, analysisResult);

      // Save to Firestore (or local storage if Firestore fails)
      await saveNutritionScan({
        userId: user.uid,
        productName: data.productName,
        nutritionData,
        analysisResult,
        aiSummary,
        overallScore,
        extractedText: `Mock OCR data for ${data.productName}`
      });

      // Store the latest scan in localStorage for immediate access
      localStorage.setItem('latestScan', JSON.stringify({
        id: 'temp-' + Date.now(),
        userId: user.uid,
        productName: data.productName,
        nutritionData,
        analysisResult,
        aiSummary,
        overallScore,
        createdAt: new Date().toISOString()
      }));

      toast({
        title: "Analysis complete!",
        description: "Nutrition data has been analyzed and saved to your history.",
      });

      // Navigate to results with the analysis data
      setLocation('/results');

    } catch (error) {
      console.error('Error processing image:', error);
      toast({
        variant: "destructive",
        title: "Processing failed",
        description: "Failed to analyze the nutrition label. Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!user) return;

    setIsProcessing(true);
    toast({
      title: "Processing image...",
      description: "Extracting nutrition information from the uploaded image.",
    });

    try {
      // Extract nutrition data using OCR (mocked for now)
      const nutritionData = await extractNutritionFromImage(file);
      const productName = file.name.replace(/\.[^/.]+$/, "") || "Scanned Product";

      // Analyze nutrition
      const analysisResult = analyzeNutrition(nutritionData);
      const overallScore = calculateOverallScore(analysisResult);
      
      // Generate AI summary
      const aiSummary = await generateNutritionSummary(productName, nutritionData, analysisResult);

      // Save to Firestore (or local storage if Firestore fails)
      await saveNutritionScan({
        userId: user.uid,
        productName,
        nutritionData,
        analysisResult,
        aiSummary,
        overallScore,
        extractedText: "OCR extracted text would go here"
      });

      // Store the latest scan in localStorage for immediate access
      localStorage.setItem('latestScan', JSON.stringify({
        id: 'temp-' + Date.now(),
        userId: user.uid,
        productName,
        nutritionData,
        analysisResult,
        aiSummary,
        overallScore,
        createdAt: new Date().toISOString()
      }));

      toast({
        title: "Analysis complete!",
        description: "Your uploaded image has been analyzed and saved to your history.",
      });

      setLocation('/results');

    } catch (error) {
      console.error('Error processing uploaded file:', error);
      toast({
        variant: "destructive",
        title: "Processing failed",
        description: "Failed to analyze the uploaded image. Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCameraCapture = () => {
    toast({
      title: "Camera feature",
      description: "Camera capture would be implemented here using device camera API.",
    });
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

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
          <h1 className="text-xl font-semibold text-gray-900 ml-2">Scan Nutrition Label</h1>
        </div>
      </div>

      {/* Scan Content */}
      <div className="flex-1 p-6 pb-24">
        {/* Upload Area */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 fade-in">
          <div className="text-center">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-primary transition-colors duration-200">
              <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center">
                <Camera className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Take Photo or Upload Image</h3>
              <p className="text-gray-600 mb-4">Capture a clear image of the nutrition facts label</p>
              
              <div className="space-y-3">
                <Button 
                  onClick={handleCameraCapture}
                  disabled={isProcessing}
                  className="w-full py-3 px-4 font-semibold"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  Take Photo
                </Button>
                <Button 
                  onClick={handleFileSelect}
                  disabled={isProcessing}
                  variant="outline"
                  className="w-full py-3 px-4 font-semibold border-2 border-primary text-primary hover:bg-primary hover:text-white"
                >
                  <Upload className="w-5 h-5 mr-2" />
                  Upload from Device
                </Button>
              </div>
              
              <input 
                ref={fileInputRef}
                type="file" 
                className="hidden" 
                accept="image/*"
                onChange={onFileChange}
              />
            </div>
          </div>
        </div>

        {/* Sample Images for Testing */}
        <div className="bg-white rounded-xl shadow-lg p-6 fade-in">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Try Sample Images</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              { key: 'cereal', name: 'Cereal', image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' },
              { key: 'canned-soup', name: 'Soup', image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' },
              { key: 'yogurt', name: 'Yogurt', image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' },
              { key: 'chips', name: 'Chips', image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' },
              { key: 'bread', name: 'Bread', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' },
              { key: 'juice', name: 'Juice', image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300' }
            ].map((item) => (
              <div 
                key={item.key}
                className="cursor-pointer hover:scale-105 transition-transform duration-200" 
                onClick={() => processSampleImage(item.key)}
              >
                <img 
                  src={item.image} 
                  alt={`${item.name} nutrition label`} 
                  className="w-full h-24 object-cover rounded-lg shadow-md"
                />
                <p className="text-xs text-center mt-2 text-gray-600">{item.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Processing indicator */}
        {isProcessing && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 mx-4 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Processing Image</h3>
              <p className="text-gray-600">Extracting nutrition information...</p>
            </div>
          </div>
        )}
      </div>
      
      <BottomNavigation />
    </div>
  );
};

export default Scan;
