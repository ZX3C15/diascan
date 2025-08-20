import { type User, type InsertUser, type NutritionScan, type InsertNutritionScan } from "@shared/schema";
import { randomUUID } from "crypto";

// Interface for local storage operations (if needed for caching or offline support)
export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Nutrition scan operations (mainly for caching Firebase data)
  getNutritionScan(id: string): Promise<NutritionScan | undefined>;
  getUserScans(userId: string): Promise<NutritionScan[]>;
  createNutritionScan(scan: InsertNutritionScan): Promise<NutritionScan>;
  deleteNutritionScan(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private nutritionScans: Map<string, NutritionScan>;

  constructor() {
    this.users = new Map();
    this.nutritionScans = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async getNutritionScan(id: string): Promise<NutritionScan | undefined> {
    return this.nutritionScans.get(id);
  }

  async getUserScans(userId: string): Promise<NutritionScan[]> {
    return Array.from(this.nutritionScans.values())
      .filter(scan => scan.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createNutritionScan(insertScan: InsertNutritionScan): Promise<NutritionScan> {
    const id = randomUUID();
    const scan: NutritionScan = {
      id,
      userId: insertScan.userId,
      productName: insertScan.productName,
      imageUrl: insertScan.imageUrl || null,
      extractedText: insertScan.extractedText || null,
      nutritionData: insertScan.nutritionData || null,
      analysisResult: insertScan.analysisResult || null,
      aiSummary: insertScan.aiSummary || null,
      overallScore: insertScan.overallScore,
      createdAt: new Date()
    };
    this.nutritionScans.set(id, scan);
    return scan;
  }

  async deleteNutritionScan(id: string): Promise<void> {
    this.nutritionScans.delete(id);
  }
}

export const storage = new MemStorage();
