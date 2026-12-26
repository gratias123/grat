"use strict";
const { createClient } = require("@supabase/supabase-js");
const { createLocalClient } = require("./local-catalog");

const BUCKET = "ga-assets";
let client = null;
let localClient = null;

function baseUrl() {
  return (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
}

const hasServiceKey = () => Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
const isConfigured = () => Boolean(baseUrl() && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY));

function sb() {
  if (isConfigured()) {
    if (!client) {
      const url = baseUrl();
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
      client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    }
    return client;
  }
  if (!localClient) {
    console.warn("[gratlab-assets] SUPABASE_URL/SUPABASE_ANON_KEY non configurées — catalogue local intégré actif (248 ressources).");
    localClient = createLocalClient();
  }
  return localClient;
}

function bucket() {
  if (!hasServiceKey() || !baseUrl()) {
    const e = new Error("Ajout désactivé : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY non configurées");
    e.status = 503;
    e.expose = true;
    throw e;
  }
  return sb().storage.from(BUCKET);
}

const publicUrl = (p) => (p.startsWith("/") ? p : `${baseUrl()}/storage/v1/object/public/${BUCKET}/${p}`);

module.exports = { sb, bucket, publicUrl, baseUrl, hasServiceKey, isConfigured, BUCKET };
