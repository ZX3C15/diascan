import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  Eye,
  Trash2,
  Filter,
  Calendar,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import BottomNavigation from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import { Modal, ModalHeader, ModalContent, ModalFooter } from "@/components/ui/modal";
import { useAuth } from "@/contexts/AuthContext";
import { getUserScans, deleteScan } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import type { NutritionScan } from "@shared/schema";
import { format } from "date-fns";

const History: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [scans, setScans] = useState<NutritionScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "green" | "orange" | "red">("all");
  const [selectedScan, setSelectedScan] = useState<NutritionScan | null>(null);
  const [deleteModalScan, setDeleteModalScan] = useState<NutritionScan | null>(null);

  useEffect(() => {
    const loadScans = async () => {
      if (!user) return;

      try {
        // Load localStorage data first for immediate display
        let localScans: NutritionScan[] = [];
        const localData = localStorage.getItem("nutritionHistory");
        if (localData) {
          try {
            const parsedScans = JSON.parse(localData);
            if (Array.isArray(parsedScans)) {
              localScans = parsedScans;
              setScans(localScans);
              setLoading(false);
            }
          } catch (parseError) {
            console.error("Error parsing localStorage data:", parseError);
          }
        }

        // Try to load from Firestore and merge with local data
        try {
          const firebaseScans = await getUserScans(user.uid);

          // Only update if Firebase has actual data, otherwise keep localStorage data
          if (firebaseScans && firebaseScans.length > 0) {
            setScans(firebaseScans);
            // Update localStorage with Firebase data
            localStorage.setItem("nutritionHistory", JSON.stringify(firebaseScans));
          } else if (localScans.length === 0) {
            // If no data in either source, ensure scans is empty array
            setScans([]);
          }
          // If Firebase is empty but localStorage has data, keep localStorage data
        } catch (firebaseError) {
          console.error("Firebase error:", firebaseError);
          // Keep localStorage data if Firebase fails
          if (localScans.length === 0) {
            setScans([]);
          }
        }
      } catch (error) {
        console.error("Error loading scans:", error);
        toast({
          variant: "destructive",
          title: "Error loading history",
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
      // Update local state and localStorage first for immediate feedback
      const updatedScans = scans.filter((scan) => scan.id !== scanId);
      setScans(updatedScans);
      localStorage.setItem("nutritionHistory", JSON.stringify(updatedScans));

      // Try to delete from Firebase as well
      try {
        await deleteScan(scanId);
      } catch (firebaseError) {
        console.log("Firebase delete failed, but local deletion successful");
      }

      toast({
        title: "Scan deleted successfully",
        description: "The scan has been removed from your history.",
      });
      setDeleteModalScan(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error deleting scan",
        description: "Failed to delete scan. Please try again.",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "green":
        return "✅";
      case "orange":
        return "⚠️";
      case "red":
        return "❌";
      default:
        return "⚠️";
    }
  };

  const getStatusGradient = (status: string) => {
    switch (status) {
      case "green":
        return "from-emerald-400/20 to-green-600/20";
      case "orange":
        return "from-amber-400/20 to-orange-600/20";
      case "red":
        return "from-red-400/20 to-rose-600/20";
      default:
        return "from-amber-400/20 to-orange-600/20";
    }
  };

  const getStatusBorder = (status: string) => {
    switch (status) {
      case "green":
        return "border-emerald-500/30";
      case "orange":
        return "border-amber-500/30";
      case "red":
        return "border-red-500/30";
      default:
        return "border-amber-500/30";
    }
  };

  const filteredScans = filter === "all" ? scans : scans.filter((scan) => scan.overallScore === filter);

  const filterOptions = [
    { key: "all" as const, label: "All Scans", icon: "📊", count: scans.length },
    { key: "green" as const, label: "Recommended", icon: "✅", count: scans.filter((s) => s.overallScore === "green").length },
    { key: "orange" as const, label: "Caution", icon: "⚠️", count: scans.filter((s) => s.overallScore === "orange").length },
    { key: "red" as const, label: "Avoid", icon: "❌", count: scans.filter((s) => s.overallScore === "red").length },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="border-b border-border bg-card backdrop-blur-pro sticky top-0 z-50">
        <div className="container-pro">
          <div className="flex items-center h-16">
            <button
              onClick={() => setLocation("/")}
              className="btn-ghost mr-4 p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Scan History</h1>
              <p className="text-sm text-muted-foreground">
                Track your nutrition analysis journey
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-pro py-8 pb-24">
        {/* Filter Section */}
        <div className="card-pro-glass mb-8 animate-fade-up">
          <div className="flex items-center gap-3 mb-4">
            <Filter className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Filter Results</h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {filterOptions.map((option) => (
              <button
                key={option.key}
                onClick={() => setFilter(option.key)}
                className={`p-4 rounded-xl border backdrop-blur-sm transition-all duration-300 group ${
                  filter === option.key
                    ? "bg-primary/10 border-primary/50 scale-105"
                    : "bg-muted/20 border-border hover:border-primary/30 hover:bg-primary/5"
                }`}
              >
                <div className="text-2xl mb-2 group-hover:scale-110 transition-transform">
                  {option.icon}
                </div>
                <div className="text-sm font-medium mb-1">{option.label}</div>
                <div className="text-xs text-muted-foreground">
                  {option.count} scans
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading your scan history...</p>
          </div>
        )}

        {/* Scan History Grid */}
        {!loading && filteredScans.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredScans.map((scan, index) => (
              <div
                key={scan.id}
                className={`card-pro-glass group cursor-pointer bg-gradient-to-br ${getStatusGradient(
                  scan.overallScore
                )} border ${getStatusBorder(scan.overallScore)} animate-fade-up hover:scale-105 transition-all duration-300`}
                style={{ animationDelay: `${index * 100}ms` }}
                onClick={() => setSelectedScan(scan)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getStatusGradient(
                        scan.overallScore
                      )} flex items-center justify-center text-2xl border ${getStatusBorder(
                        scan.overallScore
                      )}`}
                    >
                      {getStatusIcon(scan.overallScore)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {scan.productName || "Scanned Product"}
                      </h3>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {scan.createdAt
                          ? format(new Date(scan.createdAt), "MMM d, h:mm a")
                          : "Recent"}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteModalScan(scan);
                    }}
                    className="p-2 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Nutrition Summary */}
                {scan.nutritionData && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Sodium</span>
                      <span className="font-medium">
                        {scan.nutritionData.sodium || 0}mg
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Sugar</span>
                      <span className="font-medium">
                        {scan.nutritionData.sugar || 0}g
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Carbs</span>
                      <span className="font-medium">
                        {scan.nutritionData.carbohydrates || 0}g
                      </span>
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-border/50">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Eye className="w-3 h-3" />
                    <span>Click to view details</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredScans.length === 0 && (
          <div className="text-center py-16 animate-fade-up">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-muted to-muted/50 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-12 h-12 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">
              {filter === "all"
                ? "No scans yet"
                : `No ${filterOptions.find((f) => f.key === filter)?.label.toLowerCase()} scans`}
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {filter === "all"
                ? "Start scanning nutrition labels to build your health tracking history and get personalized insights."
                : "Try adjusting your filter or scan more products to build your history."}
            </p>
            <Button
              onClick={() => setLocation("/scan")}
              size="lg"
              className="animate-bounce-in"
            >
              Start Scanning
            </Button>
          </div>
        )}
      </main>

      {/* Scan Detail Modal */}
      <Modal isOpen={!!selectedScan} onClose={() => setSelectedScan(null)} size="lg">
        {selectedScan && (
          <>
            <ModalHeader>
              <div className="flex items-center gap-4">
                <div
                  className={`w-16 h-16 rounded-xl bg-gradient-to-br ${getStatusGradient(
                    selectedScan.overallScore
                  )} flex items-center justify-center text-3xl border ${getStatusBorder(
                    selectedScan.overallScore
                  )}`}
                >
                  {getStatusIcon(selectedScan.overallScore)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">
                    {selectedScan.productName || "Scanned Product"}
                  </h2>
                  <p className="text-muted-foreground">
                    Scanned{" "}
                    {selectedScan.createdAt
                      ? format(new Date(selectedScan.createdAt), "MMMM d, yyyy 'at' h:mm a")
                      : "recently"}
                  </p>
                </div>
              </div>
            </ModalHeader>

            <ModalContent>
              {/* AI Summary */}
              {selectedScan.aiSummary && (
                <div
                  className={`p-6 rounded-xl bg-gradient-to-br ${getStatusGradient(
                    selectedScan.overallScore
                  )} border ${getStatusBorder(selectedScan.overallScore)} mb-6`}
                >
                  <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                    🤖 AI Analysis
                  </h3>
                  <p className="text-foreground/90 leading-relaxed">
                    {selectedScan.aiSummary}
                  </p>
                </div>
              )}

              {/* Nutrition Data */}
              {selectedScan.nutritionData && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg mb-4">
                    Nutritional Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="text-sm text-muted-foreground">Calories</div>
                      <div className="text-2xl font-bold">
                        {selectedScan.nutritionData.calories || 0}
                      </div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="text-sm text-muted-foreground">Sodium</div>
                      <div className="text-2xl font-bold">
                        {selectedScan.nutritionData.sodium || 0}mg
                      </div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="text-sm text-muted-foreground">Sugar</div>
                      <div className="text-2xl font-bold">
                        {selectedScan.nutritionData.sugar || 0}g
                      </div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="text-sm text-muted-foreground">
                        Carbohydrates
                      </div>
                      <div className="text-2xl font-bold">
                        {selectedScan.nutritionData.carbohydrates || 0}g
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Health Recommendations */}
              {selectedScan.analysisResult?.recommendations && (
                <div className="mt-6">
                  <h3 className="font-semibold text-lg mb-4">
                    Health Recommendations
                  </h3>
                  <div className="space-y-2">
                    {selectedScan.analysisResult.recommendations.map((rec, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 p-3 bg-primary/5 border border-primary/20 rounded-lg"
                      >
                        <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-primary text-sm">✓</span>
                        </div>
                        <p className="text-sm text-foreground/90">{rec}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ModalContent>

            <ModalFooter>
              <div className="flex gap-3 w-full">
                <Button
                  variant="outline"
                  onClick={() => setSelectedScan(null)}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setSelectedScan(null);
                    setLocation("/scan");
                  }}
                  className="flex-1"
                >
                  Scan Another
                </Button>
              </div>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteModalScan}
        onClose={() => setDeleteModalScan(null)}
        size="sm"
      >
        {deleteModalScan && (
          <>
            <ModalHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-destructive/20 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Delete Scan</h2>
                  <p className="text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>
            </ModalHeader>

            <ModalContent>
              <p className="text-muted-foreground">
                Are you sure you want to delete the scan for "
                {deleteModalScan.productName || "Unknown Product"}"? This will
                permanently remove the scan from your history.
              </p>
            </ModalContent>

            <ModalFooter>
              <div className="flex gap-3 w-full">
                <Button
                  variant="outline"
                  onClick={() => setDeleteModalScan(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleDeleteScan(deleteModalScan.id)}
                  className="flex-1"
                >
                  Delete
                </Button>
              </div>
            </ModalFooter>
          </>
        )}
      </Modal>

      <BottomNavigation />
    </div>
  );
};

export default History;