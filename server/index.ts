import express from "express";
import { prisma } from "./lib/prisma";

const app = express();
app.use(express.json());

const PORT = 3001;

app.get("/api/matchups", async (_req, res) => {
  try {
    const matchups = await prisma.savedMatchup.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(matchups);
  } catch (error) {
    console.error("Could not retrieve saved matchups:", error);
    res.status(500).json({ error: "Could not retrieve saved matchups." });
  }
});

app.post("/api/matchups", async (req, res) => {
  const {
    title,
    teamAAbbreviation,
    teamAName,
    teamBAbbreviation,
    teamBName,
  } = req.body;

  const requiredFields = [
    title,
    teamAAbbreviation,
    teamAName,
    teamBAbbreviation,
    teamBName,
  ];
  if (requiredFields.some((value) => typeof value !== "string" || !value.trim())) {
    res.status(400).json({ error: "A title and two teams are required." });
    return;
  }

  if (teamAAbbreviation.trim() === teamBAbbreviation.trim()) {
    res.status(400).json({ error: "Choose two different teams." });
    return;
  }

  try {
    const matchup = await prisma.savedMatchup.create({
      data: {
        title: title.trim(),
        teamAAbbreviation: teamAAbbreviation.trim(),
        teamAName: teamAName.trim(),
        teamBAbbreviation: teamBAbbreviation.trim(),
        teamBName: teamBName.trim(),
      },
    });
    res.status(201).json(matchup);
  } catch (error) {
    console.error("Could not save matchup:", error);
    res.status(500).json({ error: "Could not save matchup." });
  }
});

app.patch("/api/matchups/:id", async (req, res) => {
  const id = Number(req.params.id);
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "A valid matchup ID is required." });
    return;
  }

  if (!title) {
    res.status(400).json({ error: "A title is required." });
    return;
  }

  try {
    const existingMatchup = await prisma.savedMatchup.findUnique({ where: { id } });
    if (!existingMatchup) {
      res.status(404).json({ error: "Saved matchup not found." });
      return;
    }

    const matchup = await prisma.savedMatchup.update({
      where: { id },
      data: { title },
    });
    res.json(matchup);
  } catch (error) {
    console.error("Could not update matchup:", error);
    res.status(500).json({ error: "Could not update matchup." });
  }
});

app.delete("/api/matchups/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "A valid matchup ID is required." });
    return;
  }

  try {
    const existingMatchup = await prisma.savedMatchup.findUnique({ where: { id } });
    if (!existingMatchup) {
      res.status(404).json({ error: "Saved matchup not found." });
      return;
    }

    await prisma.savedMatchup.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    console.error("Could not delete matchup:", error);
    res.status(500).json({ error: "Could not delete matchup." });
  }
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
