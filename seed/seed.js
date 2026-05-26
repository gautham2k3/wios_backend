// Run with: `npm run seed` (from the backend/ directory)
//
// Reads every JSON file under ./data and inserts its contents into the
// matching Mongo collection — but ONLY if the collection is empty. Re-runs
// against a populated DB are no-ops, so it's safe to wire this into setup
// scripts.
//
// The reader understands both plain JSON and MongoDB Extended JSON v2
// (the format Compass and `mongoexport` produce). So you can drop a Mongo
// export straight into ./data with no editing — `{ "$oid": "..." }` and
// `{ "$date": "..." }` wrappers are unwrapped automatically.
//
// To re-seed: drop the collections (or the whole `wios` database) and run
// `npm run seed` again.

import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

import connectDB from "../src/db/index.js";
import User from "../src/models/user.model.js";
import Zone from "../src/models/zone.model.js";
import { Category } from "../src/models/category.model.js";
import { Product } from "../src/models/product.model.js";
import { Supplier } from "../src/models/supplier.model.js";
import { Ticket } from "../src/models/ticket.model.js";
import { Sales } from "../src/models/sales.model.js";
import { Activity } from "../src/models/activity.model.js";
import { Purchase } from "../src/models/purchase.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

/**
 * Recursively unwrap MongoDB Extended JSON v2 wrappers so Mongoose can cast
 * the values normally. Examples:
 *   { "$oid":  "65f..." }  →  "65f..."           (Mongoose casts to ObjectId)
 *   { "$date": "2026-..." } → "2026-..."         (Mongoose casts to Date)
 *   { "$numberInt": "5" }  →  5
 *   { "$numberLong": "5" } →  5
 *   { "$numberDouble": "1.5" } → 1.5
 */
function unwrapEJSON(value) {
  if (Array.isArray(value)) return value.map(unwrapEJSON);
  if (value === null || typeof value !== "object") return value;

  const keys = Object.keys(value);
  if (keys.length === 1) {
    const k = keys[0];
    if (k === "$oid")  return value.$oid;
    if (k === "$date") return value.$date;
    if (k === "$numberInt" || k === "$numberLong") return Number(value[k]);
    if (k === "$numberDouble") return Number(value[k]);
  }

  const out = {};
  for (const k of keys) out[k] = unwrapEJSON(value[k]);
  return out;
}

const readJson = (name) => {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "data", name), "utf8"));
  return unwrapEJSON(raw);
};

/**
 * Insert `docs` into `Model` only if the collection is currently empty.
 * `transform` lets a caller mutate each doc before insert (e.g., bcrypt-hash
 * passwords).
 */
async function seedIfEmpty(Model, label, docs, transform = (d) => d) {
  const count = await Model.countDocuments();
  if (count > 0) {
    console.log(`⏭️   ${label.padEnd(12)} ${count} doc(s) already exist — skipped`);
    return;
  }
  const transformed = await Promise.all(docs.map(transform));
  await Model.insertMany(transformed);
  console.log(`✅  ${label.padEnd(12)} inserted ${transformed.length}`);
}

async function main() {
  await connectDB();

  // Users — passwords are stored as plaintext in users.json for readability;
  // we bcrypt-hash them here before insert so /auth/login (which uses
  // bcrypt.compare) works out of the box.
  await seedIfEmpty(User, "users", readJson("users.json"), async (u) => ({
    ...u,
    password: await bcrypt.hash(u.password, 10),
  }));

  await seedIfEmpty(Zone,     "zones",      readJson("zones.json"));
  await seedIfEmpty(Category, "categories", readJson("categories.json"));
  await seedIfEmpty(Supplier, "suppliers",  readJson("suppliers.json"));
  await seedIfEmpty(Product,  "products",   readJson("products.json"));
  await seedIfEmpty(Sales,    "sales",      readJson("sales.json"));
  await seedIfEmpty(Ticket,   "tickets",    readJson("tickets.json"));
  await seedIfEmpty(Activity, "activities", readJson("activities.json"));
  await seedIfEmpty(Purchase, "purchases",  readJson("purchases.json"));

  await mongoose.disconnect();
  console.log("\n✨  Seed complete\n");
  console.log("    Login as admin: admin@warehouse.com / Admin@123");
  console.log("    Login as staff: staff@warehouse.com / Staff@123\n");
}

main().catch(async (err) => {
  console.error("\n❌  Seed failed:", err.message);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
