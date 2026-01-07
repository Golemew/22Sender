import type { Express } from "express";
import { createServer, type Server } from "node:http";
import * as path from "node:path";
import * as fs from "node:fs";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/templates/contacts-template.csv", (_req, res) => {
    const templatePath = path.resolve(
      process.cwd(),
      "server",
      "templates",
      "contacts-template.csv"
    );
    
    if (fs.existsSync(templatePath)) {
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=contacts-template.csv");
      res.sendFile(templatePath);
    } else {
      res.status(404).json({ error: "Template not found" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
