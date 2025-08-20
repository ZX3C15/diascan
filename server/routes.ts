import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "HyperDiaScan API is running" });
  });

  // Note: Most functionality is handled client-side with Firebase
  // This backend is primarily for any additional processing if needed
  // The main data storage and authentication is handled by Firebase services

  const httpServer = createServer(app);

  return httpServer;
}
