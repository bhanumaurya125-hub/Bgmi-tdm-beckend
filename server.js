const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "change-this-admin-key";

// Render/GitHub deployments may not contain the data folder.
// Create it and the JSON database automatically if missing.
const dataDir = path.join(__dirname, "data");
const db = path.join(dataDir, "requests.json");

fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(db)) {
  fs.writeFileSync(db, "[]", "utf8");
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function read() {
  try {
    const raw = fs.readFileSync(db, "utf8");
    return JSON.parse(raw || "[]");
  } catch (err) {
    console.error("Database read error:", err);
    return [];
  }
}

function write(data) {
  fs.writeFileSync(db, JSON.stringify(data, null, 2), "utf8");
}

function admin(req, res, next) {
  if (req.headers["x-admin-key"] === ADMIN_KEY) return next();
  return res.status(401).json({ error: "Unauthorized" });
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/requests", admin, (req, res) => {
  res.json(read());
});

app.post("/api/requests", (req, res) => {
  const { player, uid, whatsapp, mode, amount, prize, utr } = req.body || {};

  if (!player || !uid || !whatsapp || !mode || !amount || !utr) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const data = read();
  const cleanUtr = String(utr).trim();

  if (data.some(x => x.utr === cleanUtr)) {
    return res.status(409).json({ error: "UTR already submitted" });
  }

  const request = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    player: String(player).trim(),
    uid: String(uid).trim(),
    whatsapp: String(whatsapp).trim(),
    mode: String(mode),
    amount: Number(amount),
    prize: Number(prize || 0),
    utr: cleanUtr,
    status: "pending",
    createdAt: new Date().toISOString()
  };

  data.push(request);
  write(data);
  res.status(201).json(request);
});

app.post("/api/requests/:id/status", admin, (req, res) => {
  const data = read();
  const item = data.find(x => x.id === req.params.id);

  if (!item) return res.status(404).json({ error: "Not found" });

  if (!["approved", "rejected"].includes(req.body?.status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  item.status = req.body.status;
  item.verifiedAt = new Date().toISOString();
  write(data);
  res.json(item);
});

app.listen(PORT, () => {
  console.log(`BGMI backend running on port ${PORT}`);
});
