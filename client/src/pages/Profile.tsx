import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, User, Heart, Target, Settings, Save, Camera, Edit } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { Modal, ModalHeader, ModalContent, ModalFooter } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { saveUserProfile, getUserProfile, type UserHealthProfile } from '@/lib/firebase';

interface LocalUserProfile extends UserHealthProfile {
  weight: number;
  height: number;
}

const Profile: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<LocalUserProfile>({
    fullName: user?.displayName || user?.email || 'User',
    email: user?.email || '',
    age: 30,
    weight: 70,
    height: 170,
    healthConditions: [],
    dailyGoals: {
      maxSodium: 2300,
      maxSugar: 25,
      maxCalories: 2000,
      maxCarbs: 300
    },
    activityLevel: 'moderate',
    dietaryRestrictions: []
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [showConditionsModal, setShowConditionsModal] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      
      try {
        const savedProfile = await getUserProfile(user.uid);
        if (savedProfile) {
          setProfile({
            ...profile,
            ...savedProfile,
            weight: profile.weight, // Keep local UI fields
            height: profile.height
          });
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };

    loadProfile();
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    
    try {
      const profileToSave: UserHealthProfile = {
        fullName: profile.fullName,
        email: profile.email,
        age: profile.age,
        healthConditions: profile.healthConditions,
        dailyGoals: profile.dailyGoals,
        activityLevel: profile.activityLevel,
        dietaryRestrictions: profile.dietaryRestrictions
      };
      
      await saveUserProfile(user.uid, profileToSave);
      toast({
        title: "Profile saved",
        description: "Your health profile has been updated successfully.",
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        variant: "destructive",
        title: "Error saving profile",
        description: "Failed to save your profile. Please try again.",
      });
    }
  };

  const calculateBMI = () => {
    const heightInM = profile.height / 100;
    return (profile.weight / (heightInM * heightInM)).toFixed(1);
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { category: 'Underweight', color: 'text-blue-600' };
    if (bmi < 25) return { category: 'Normal', color: 'text-green-600' };
    if (bmi < 30) return { category: 'Overweight', color: 'text-orange-600' };
    return { category: 'Obese', color: 'text-red-600' };
  };

  const healthConditionOptions = [
    'Hypertension', 'Diabetes Type 2', 'Pre-diabetes', 'Heart Disease',
    'High Cholesterol', 'Kidney Disease', 'Obesity', 'Metabolic Syndrome'
  ];

  const dietaryRestrictionOptions = [
    'Vegetarian', 'Vegan', 'Gluten-Free', 'Low-Sodium', 'Low-Sugar',
    'Keto', 'Mediterranean', 'DASH Diet', 'Low-Carb', 'Dairy-Free'
  ];

  const bmi = parseFloat(calculateBMI());
  const bmiInfo = getBMICategory(bmi);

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
                <h1 className="text-xl font-bold tracking-tight">Health Profile</h1>
                <p className="text-sm text-muted-foreground">Personalize your nutrition analysis</p>
              </div>
            </div>
            
            <Button
              onClick={() => setIsEditing(!isEditing)}
              variant={isEditing ? "default" : "ghost"}
              size="sm"
            >
              {isEditing ? <Save className="w-4 h-4 mr-2" /> : <Edit className="w-4 h-4 mr-2" />}
              {isEditing ? 'Save' : 'Edit'}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-pro py-8 pb-24">
        {/* Profile Header Card */}
        <div className="card-pro-glass mb-8 animate-fade-up">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-gradient-primary rounded-2xl flex items-center justify-center text-white">
              <User className="w-12 h-12" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-2">{profile.fullName}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Age</span>
                  <p className="font-semibold">{profile.age} years</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Weight</span>
                  <p className="font-semibold">{profile.weight} kg</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Height</span>
                  <p className="font-semibold">{profile.height} cm</p>
                </div>
                <div>
                  <span className="text-muted-foreground">BMI</span>
                  <p className={`font-semibold ${bmiInfo.color}`}>{calculateBMI()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Health Overview */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Heart className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold">BMI Status</h3>
                <p className="text-sm text-muted-foreground">Health indicator</p>
              </div>
            </div>
            <div className="text-center">
              <p className={`text-3xl font-bold ${bmiInfo.color}`}>{calculateBMI()}</p>
              <p className="text-sm text-muted-foreground">{bmiInfo.category}</p>
            </div>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold">Daily Goals</h3>
                <p className="text-sm text-muted-foreground">Nutrition targets</p>
              </div>
            </div>
            <Button
              onClick={() => setShowGoalsModal(true)}
              variant="outline"
              className="w-full"
            >
              View & Edit Goals
            </Button>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold">Health Conditions</h3>
                <p className="text-sm text-muted-foreground">{profile.healthConditions.length} conditions</p>
              </div>
            </div>
            <Button
              onClick={() => setShowConditionsModal(true)}
              variant="outline"
              className="w-full"
            >
              Manage Conditions
            </Button>
          </div>
        </div>

        {/* Editable Profile Form */}
        {isEditing && (
          <div className="card-pro-glass mb-8 animate-scale-in">
            <h3 className="text-xl font-semibold mb-6">Edit Profile Information</h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  className="input-pro"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Age</label>
                <input
                  type="number"
                  value={profile.age}
                  onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || 0 })}
                  className="input-pro"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Weight (kg)</label>
                <input
                  type="number"
                  value={profile.weight}
                  onChange={(e) => setProfile({ ...profile, weight: parseFloat(e.target.value) || 0 })}
                  className="input-pro"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Height (cm)</label>
                <input
                  type="number"
                  value={profile.height}
                  onChange={(e) => setProfile({ ...profile, height: parseFloat(e.target.value) || 0 })}
                  className="input-pro"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Activity Level</label>
                <select
                  value={profile.activityLevel}
                  onChange={(e) => setProfile({ ...profile, activityLevel: e.target.value as any })}
                  className="input-pro"
                >
                  <option value="sedentary">Sedentary (little/no exercise)</option>
                  <option value="light">Light (1-3 days/week)</option>
                  <option value="moderate">Moderate (3-5 days/week)</option>
                  <option value="active">Active (6-7 days/week)</option>
                  <option value="very-active">Very Active (2x/day, intense)</option>
                </select>
              </div>
            </div>
            
            <div className="mt-6 flex gap-3">
              <Button onClick={saveProfile} className="flex-1">
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
              <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Health Conditions & Restrictions */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '400ms' }}>
            <h3 className="text-lg font-semibold mb-4">Health Conditions</h3>
            {profile.healthConditions.length > 0 ? (
              <div className="space-y-2">
                {profile.healthConditions.map((condition, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <span className="text-sm font-medium">{condition}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No health conditions specified</p>
            )}
            <Button
              onClick={() => setShowConditionsModal(true)}
              variant="outline"
              className="w-full mt-4"
            >
              Manage Conditions
            </Button>
          </div>

          <div className="card-pro-glass animate-fade-up" style={{ animationDelay: '500ms' }}>
            <h3 className="text-lg font-semibold mb-4">Dietary Preferences</h3>
            {profile.dietaryRestrictions.length > 0 ? (
              <div className="space-y-2">
                {profile.dietaryRestrictions.map((restriction, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <span className="text-sm font-medium">{restriction}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No dietary restrictions specified</p>
            )}
          </div>
        </div>
      </main>

      {/* Daily Goals Modal */}
      <Modal isOpen={showGoalsModal} onClose={() => setShowGoalsModal(false)} size="lg">
        <ModalHeader>
          <div className="flex items-center gap-3">
            <Target className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-xl font-bold">Daily Nutrition Goals</h2>
              <p className="text-sm text-muted-foreground">Set your target limits for optimal health</p>
            </div>
          </div>
        </ModalHeader>
        
        <ModalContent>
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Max Sodium (mg/day)</label>
                <input
                  type="number"
                  value={profile.dailyGoals.maxSodium}
                  onChange={(e) => setProfile({
                    ...profile,
                    dailyGoals: { ...profile.dailyGoals, maxSodium: parseInt(e.target.value) || 0 }
                  })}
                  className="input-pro"
                />
                <p className="text-xs text-muted-foreground mt-1">Recommended: 2300mg (1500mg for hypertension)</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Max Sugar (g/day)</label>
                <input
                  type="number"
                  value={profile.dailyGoals.maxSugar}
                  onChange={(e) => setProfile({
                    ...profile,
                    dailyGoals: { ...profile.dailyGoals, maxSugar: parseInt(e.target.value) || 0 }
                  })}
                  className="input-pro"
                />
                <p className="text-xs text-muted-foreground mt-1">Recommended: 25g women, 36g men</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Max Calories (per day)</label>
                <input
                  type="number"
                  value={profile.dailyGoals.maxCalories}
                  onChange={(e) => setProfile({
                    ...profile,
                    dailyGoals: { ...profile.dailyGoals, maxCalories: parseInt(e.target.value) || 0 }
                  })}
                  className="input-pro"
                />
                <p className="text-xs text-muted-foreground mt-1">Based on age, gender, activity level</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Max Carbs (g/day)</label>
                <input
                  type="number"
                  value={profile.dailyGoals.maxCarbs}
                  onChange={(e) => setProfile({
                    ...profile,
                    dailyGoals: { ...profile.dailyGoals, maxCarbs: parseInt(e.target.value) || 0 }
                  })}
                  className="input-pro"
                />
                <p className="text-xs text-muted-foreground mt-1">45-65% of total calories</p>
              </div>
            </div>
          </div>
        </ModalContent>
        
        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button onClick={() => setShowGoalsModal(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button onClick={() => { saveProfile(); setShowGoalsModal(false); }} className="flex-1">
              Save Goals
            </Button>
          </div>
        </ModalFooter>
      </Modal>

      {/* Health Conditions Modal */}
      <Modal isOpen={showConditionsModal} onClose={() => setShowConditionsModal(false)} size="lg">
        <ModalHeader>
          <div className="flex items-center gap-3">
            <Heart className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-xl font-bold">Health Conditions & Dietary Preferences</h2>
              <p className="text-sm text-muted-foreground">Help us personalize your nutrition analysis</p>
            </div>
          </div>
        </ModalHeader>
        
        <ModalContent>
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-3">Health Conditions</h3>
              <div className="grid grid-cols-2 gap-2">
                {healthConditionOptions.map(condition => (
                  <label key={condition} className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.healthConditions.includes(condition)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setProfile({
                            ...profile,
                            healthConditions: [...profile.healthConditions, condition]
                          });
                        } else {
                          setProfile({
                            ...profile,
                            healthConditions: profile.healthConditions.filter(c => c !== condition)
                          });
                        }
                      }}
                      className="rounded"
                    />
                    <span className="text-sm">{condition}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-3">Dietary Preferences</h3>
              <div className="grid grid-cols-2 gap-2">
                {dietaryRestrictionOptions.map(restriction => (
                  <label key={restriction} className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.dietaryRestrictions.includes(restriction)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setProfile({
                            ...profile,
                            dietaryRestrictions: [...profile.dietaryRestrictions, restriction]
                          });
                        } else {
                          setProfile({
                            ...profile,
                            dietaryRestrictions: profile.dietaryRestrictions.filter(r => r !== restriction)
                          });
                        }
                      }}
                      className="rounded"
                    />
                    <span className="text-sm">{restriction}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </ModalContent>
        
        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button onClick={() => setShowConditionsModal(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button onClick={() => { saveProfile(); setShowConditionsModal(false); }} className="flex-1">
              Save Preferences
            </Button>
          </div>
        </ModalFooter>
      </Modal>

      <BottomNavigation />
    </div>
  );
};

export default Profile;