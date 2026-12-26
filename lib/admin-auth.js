"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const AUTH_FILE = path.join(__dirname, "..", "data", "admin-auth.json");
const SESSION_TTL = 12 * 60 * 60 * 1000;
const sessions = new Map(); // token -> { expiresAt }

function ensureDir() {
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
}

function readStoredAuth() {
  try {
    const raw = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
    if (raw && raw.salt && raw.hash) return raw;
  } catch {}
  return null;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString("hex");
}

function safeEqualHex(a, b) {
  try {
    const ba = Buffer.from(String(a), "hex");
    const bb = Buffer.from(String(b), "hex");
    return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function safeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function isEnvConfigured() {
  return String(process.env.ADMIN_TOKEN || "").length >= 16;
}

function getStatus() {
  if (isEnvConfigured()) {
    return { configured: true, mode: "env" };
  }
  const stored = readStoredAuth();
  if (stored) {
    return { configured: true, mode: "local" };
  }
  return { configured: false, mode: "setup_required" };
}

function setupPassword(password) {
  if (isEnvConfigured()) {
    throw Object.assign(new Error("L’administration est déjà configurée via ADMIN_TOKEN."), { status: 409, expose: true });
  }
  if (readStoredAuth()) {
    throw Object.assign(new Error("Le mot de passe d’administration est déjà configuré."), { status: 409, expose: true });
  }
  const pw = String(password || "");
  if (pw.length < 10 || pw.length > 160) {
    throw Object.assign(new Error("Le mot de passe doit contenir au moins 10 caractères."), { status: 400, expose: true });
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(pw, salt);
  ensureDir();
  fs.writeFileSync(AUTH_FILE, JSON.stringify({
    salt,
    hash,
    createdAt: new Date().toISOString()
  }, null, 2), { mode: 0o600 });
  return issueSession();
}

function issueSession() {
  // Prune expired
  const now = Date.now();
  for (const [k, v] of sessions) {
    if (v.expiresAt < now) sessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString("base64url");
  sessions.set(token, { expiresAt: now + SESSION_TTL });
  return token;
}

function verifyCredentials(input) {
  const val = String(input || "").slice(0, 200);
  if (!val) return null;
  if (isEnvConfigured()) {
    if (safeEqualStr(val, process.env.ADMIN_TOKEN)) {
      return { token: val, session: issueSession(), mode: "env" };
    }
    return null;
  }
  const stored = readStoredAuth();
  if (!stored) return null;
  const candidate = hashPassword(val, stored.salt);
  if (safeEqualHex(candidate, stored.hash)) {
    return { token: val, session: issueSession(), mode: "local" };
  }
  return null;
}

function verifyToken(token) {
  const val = String(token || "").slice(0, 200);
  if (!val) return false;
  if (isEnvConfigured() && safeEqualStr(val, process.env.ADMIN_TOKEN)) return true;
  const s = sessions.get(val);
  if (s && s.expiresAt > Date.now()) return true;
  if (s) sessions.delete(val);
  return false;
}

function revokeSession(token) {
  if (token) sessions.delete(token);
}

function extractToken(req) {
  const auth = String(req.get("authorization") || "");
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim().slice(0, 200);
  return String(req.get("x-admin-token") || "").trim().slice(0, 200);
}

module.exports = {
  getStatus,
  setupPassword,
  verifyCredentials,
  verifyToken,
  revokeSession,
  extractToken,
  isEnvConfigured
};
