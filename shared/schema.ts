import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const nutritionScans = pgTable("nutrition_scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  productName: text("product_name").notNull(),
  imageUrl: text("image_url"),
  extractedText: text("extracted_text"),
  nutritionData: json("nutrition_data").$type<NutritionData>(),
  analysisResult: json("analysis_result").$type<AnalysisResult>(),
  aiSummary: text("ai_summary"),
  overallScore: varchar("overall_score", { enum: ["green", "orange", "red"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
  fullName: true,
});

export const insertNutritionScanSchema = createInsertSchema(nutritionScans).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertNutritionScan = z.infer<typeof insertNutritionScanSchema>;
export type NutritionScan = typeof nutritionScans.$inferSelect;

export interface NutritionData {
  sodium?: number; // mg
  sodiumDV?: number; // % daily value
  sugar?: number; // g
  sugarDV?: number; // % daily value
  carbohydrates?: number; // g
  carbohydratesDV?: number; // % daily value
  saturatedFat?: number; // g
  saturatedFatDV?: number; // % daily value
  calories?: number;
  servingSize?: string;
  fiber?: number; // g
  protein?: number; // g
  totalFat?: number; // g
}

export interface NutrientAnalysis {
  value: number;
  dailyValuePercent: number;
  status: "green" | "orange" | "red";
  message: string;
  isRiskFactor: boolean;
}

export interface AnalysisResult {
  sodium: NutrientAnalysis;
  sugar: NutrientAnalysis;
  carbohydrates: NutrientAnalysis;
  saturatedFat: NutrientAnalysis;
  recommendations: string[];
}
