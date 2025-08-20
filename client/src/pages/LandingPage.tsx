import React from 'react';
import { Link } from 'wouter';
import { Brain, Scan, Shield, TrendingUp, Activity, Heart, Zap, Camera, BarChart3, Target, Award } from 'lucide-react';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <header className="bg-gradient-to-br from-primary/5 via-background to-secondary/5">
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
              <Link href="/login" className="btn-ghost">
                Sign In
              </Link>
              <Link href="/register" className="btn-primary">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Content */}
      <section className="section-pro">
        <div className="container-pro text-center">
          <div className="max-w-4xl mx-auto animate-fade-up">
            <h2 className="text-display mb-8">
              Advanced Nutrition Intelligence for 
              <span className="text-gradient"> Hypertension & Diabetes</span> Management
            </h2>
            <p className="text-body-lg text-muted-foreground mb-12 max-w-3xl mx-auto">
              HyperDiaScan combines cutting-edge OCR technology with AI-powered health analysis to provide 
              professional-grade nutrition assessment for individuals managing hypertension and diabetes.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16">
              <Link href="/register" className="btn-primary text-lg px-8 py-4">
                <Scan className="w-6 h-6" />
                Launch Analysis Engine
              </Link>
              <Link href="/login" className="btn-secondary text-lg px-8 py-4">
                <TrendingUp className="w-6 h-6" />
                View Dashboard Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Capabilities Grid */}
      <section className="section-pro bg-muted/30">
        <div className="container-pro">
          <div className="text-center mb-16">
            <h3 className="text-display-sm mb-6">Professional-Grade Health Technology</h3>
            <p className="text-body-lg text-muted-foreground max-w-2xl mx-auto">
              Advanced nutrition analysis platform designed for medical professionals and health-conscious individuals.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-primary w-fit mb-4">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">Neural OCR Technology</h4>
              <p className="text-body text-muted-foreground">
                Advanced Tesseract.js integration with machine learning algorithms for precise nutrition label extraction with 98%+ accuracy.
              </p>
            </div>

            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-secondary w-fit mb-4">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">AI Health Analysis</h4>
              <p className="text-body text-muted-foreground">
                OpenAI-powered personalized health assessments based on medical guidelines for hypertension and diabetes management.
              </p>
            </div>

            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-accent w-fit mb-4">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">Advanced Analytics</h4>
              <p className="text-body text-muted-foreground">
                Real-time health dashboards with trend analysis, progress tracking, and personalized recommendations.
              </p>
            </div>

            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-primary w-fit mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">Medical-Grade Security</h4>
              <p className="text-body text-muted-foreground">
                HIPAA-compliant data handling with Firebase security rules and encrypted health information storage.
              </p>
            </div>

            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-secondary w-fit mb-4">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">Personalized Insights</h4>
              <p className="text-body text-muted-foreground">
                Custom health profiles with BMI integration, condition-specific analysis, and dietary restriction awareness.
              </p>
            </div>

            <div className="card-pro animate-fade-up">
              <div className="p-3 rounded-xl gradient-accent w-fit mb-4">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-headline mb-3">Professional Reports</h4>
              <p className="text-body text-muted-foreground">
                Comprehensive health reports with risk assessments, improvement recommendations, and progress tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Health Conditions Focus */}
      <section className="section-pro">
        <div className="container-pro">
          <div className="text-center mb-16">
            <h3 className="text-display-sm mb-6">Specialized Health Management</h3>
            <p className="text-body-lg text-muted-foreground max-w-2xl mx-auto">
              Targeted nutrition analysis for specific health conditions with evidence-based recommendations.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <Heart className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <h4 className="text-headline mb-2">Hypertension Management</h4>
                  <p className="text-body text-muted-foreground">
                    Advanced sodium analysis with DASH diet compliance checking and blood pressure impact assessment.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <Activity className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <h4 className="text-headline mb-2">Diabetes Control</h4>
                  <p className="text-body text-muted-foreground">
                    Comprehensive carbohydrate and sugar tracking with glycemic impact analysis and insulin considerations.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                  <Zap className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <h4 className="text-headline mb-2">Metabolic Health</h4>
                  <p className="text-body text-muted-foreground">
                    Complete nutritional profiling with metabolic syndrome risk assessment and lifestyle recommendations.
                  </p>
                </div>
              </div>
            </div>

            <div className="card-pro p-8 gradient-primary text-white text-center">
              <h4 className="text-headline mb-6">Ready to Transform Your Health?</h4>
              <p className="text-body mb-8 opacity-90">
                Join thousands of users who have improved their health outcomes with professional-grade nutrition analysis.
              </p>
              <Link href="/register" className="btn-white inline-flex items-center gap-3 text-lg px-8 py-4">
                <Scan className="w-6 h-6" />
                Start Free Analysis
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Specifications */}
      <section className="section-pro bg-muted/30">
        <div className="container-pro">
          <div className="text-center mb-16">
            <h3 className="text-display-sm mb-6">Enterprise-Grade Technology Stack</h3>
            <p className="text-body-lg text-muted-foreground max-w-2xl mx-auto">
              Built with cutting-edge technologies for reliability, accuracy, and performance.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="p-4 rounded-2xl gradient-primary w-fit mx-auto mb-4">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-headline mb-2">AI Processing</h4>
              <p className="text-body text-muted-foreground">OpenAI GPT-4o integration for natural language health analysis</p>
            </div>

            <div className="text-center">
              <div className="p-4 rounded-2xl gradient-secondary w-fit mx-auto mb-4">
                <Camera className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-headline mb-2">OCR Engine</h4>
              <p className="text-body text-muted-foreground">Tesseract.js neural networks for precision text extraction</p>
            </div>

            <div className="text-center">
              <div className="p-4 rounded-2xl gradient-accent w-fit mx-auto mb-4">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-headline mb-2">Security</h4>
              <p className="text-body text-muted-foreground">Firebase authentication with encrypted health data storage</p>
            </div>

            <div className="text-center">
              <div className="p-4 rounded-2xl gradient-primary w-fit mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-headline mb-2">Analytics</h4>
              <p className="text-body text-muted-foreground">Real-time health metrics with predictive modeling</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="section-pro border-t border-border">
        <div className="container-pro text-center">
          <h3 className="text-display-sm mb-6">Start Your Health Journey Today</h3>
          <p className="text-body-lg text-muted-foreground mb-12 max-w-2xl mx-auto">
            Experience the future of nutrition analysis with professional-grade health technology.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link href="/register" className="btn-primary text-lg px-8 py-4">
              <Scan className="w-6 h-6" />
              Create Professional Account
            </Link>
            <Link href="/login" className="btn-secondary text-lg px-8 py-4">
              <TrendingUp className="w-6 h-6" />
              Access Existing Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;