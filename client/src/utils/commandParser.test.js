import test from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "./commandParser.js";

// ── Inventory queries ──
test("detects English excess stock", () => {
  const r = parseCommand("Find excess red Kanjivaram sarees in Hyderabad");
  assert.equal(r.success, true);
  assert.equal(r.intent, "FIND_EXCESS");
  assert.equal(r.branch.name, "Hyderabad");
  assert.equal(r.attributes.colour, "Red");
  assert.equal(r.attributes.fabric, "Kanjivaram Silk");
});

test("detects dead stock", () => {
  const r = parseCommand("Show dead stock in Chennai");
  assert.equal(r.success, true);
  assert.equal(r.intent, "DEAD_STOCK");
  assert.equal(r.branch.name, "Chennai");
});

test("detects low stock", () => {
  const r = parseCommand("Check low stock in Mumbai");
  assert.equal(r.success, true);
  assert.equal(r.intent, "LOW_STOCK");
  assert.equal(r.branch.name, "Mumbai");
});

test("detects Telugu excess stock", () => {
  const r = parseCommand("హైదరాబాద్‌లో అదనపు స్టాక్ చూపించు");
  assert.equal(r.success, true);
  assert.equal(r.intent, "FIND_EXCESS");
});

test("extracts SKU without leaking colour or branch", () => {
  const r = parseCommand("Find excess stock KAN-RED-001 in Hyderabad");
  assert.equal(r.sku, "KAN-RED-001");
  assert.equal(r.attributes.colour, undefined);
});

// ── Transfers (a product is required) ──
test("detects transfer from Hyderabad to Vijayawada", () => {
  const r = parseCommand("Transfer Red Kanjivaram stock from Hyderabad to Vijayawada");
  assert.equal(r.success, true);
  assert.equal(r.sourceBranch.name, "Hyderabad");
  assert.equal(r.destinationBranch.name, "Vijayawada");
});

test("detects reversed English transfer direction", () => {
  const r = parseCommand("Move Red Kanjivaram stock to Vijayawada from Hyderabad");
  assert.equal(r.success, true);
  assert.equal(r.sourceBranch.name, "Hyderabad");
  assert.equal(r.destinationBranch.name, "Vijayawada");
});

test("detects Hinglish transfer", () => {
  const r = parseCommand("Hyderabad se Vijayawada red kanjivaram stock bhejo");
  assert.equal(r.success, true);
  assert.equal(r.sourceBranch.name, "Hyderabad");
  assert.equal(r.destinationBranch.name, "Vijayawada");
});

test("detects Hindi (Devanagari) transfer", () => {
  const r = parseCommand("हैदराबाद से विजयवाड़ा को लाल कांजीवरम भेजो");
  assert.equal(r.success, true);
  assert.equal(r.sourceBranch.name, "Hyderabad");
  assert.equal(r.destinationBranch.name, "Vijayawada");
});

test("detects Telugu transfer", () => {
  const r = parseCommand("హైదరాబాద్ నుంచి విజయవాడకు ఎరుపు కాంజీవరం పంపించు");
  assert.equal(r.success, true);
  assert.equal(r.sourceBranch.name, "Hyderabad");
  assert.equal(r.destinationBranch.name, "Vijayawada");
});

test("transfer + excess is a filtered transfer, not ambiguous", () => {
  const r = parseCommand("Transfer excess stock from Hyderabad to Vijayawada");
  assert.equal(r.success, true);
  assert.equal(r.stockCondition, "FIND_EXCESS");
});

test("extracts quantity separately from productQuery", () => {
  const r = parseCommand("Move 10 red sarees from Hyderabad to Vijayawada");
  assert.equal(r.success, true);
  assert.equal(r.quantity, 10);
  assert.equal(r.productQuery, null);
});

// ── Generic transfers: direction is clear, product is missing ──
test("generic Hinglish transfer asks for a product", () => {
  const r = parseCommand("Hyderabad se Vijayawada stock bhejo");
  assert.equal(r.success, false);
  assert.equal(r.intent, "SUGGEST_TRANSFER");
  assert.match(r.message, /product or SKU/);
});

test("generic Telugu transfer asks for a product", () => {
  const r = parseCommand("హైదరాబాద్ నుంచి విజయవాడకు స్టాక్ పంపించు");
  assert.equal(r.success, false);
  assert.equal(r.intent, "SUGGEST_TRANSFER");
  assert.match(r.message, /product or SKU/);
});

// ── Rejections ──
test("rejects missing destination", () => {
  assert.equal(parseCommand("Transfer Red Kanjivaram stock from Hyderabad").success, false);
});

test("rejects same source and destination", () => {
  const r = parseCommand("Transfer Red Kanjivaram stock from Hyderabad to Hyderabad");
  assert.equal(r.success, false);
  assert.match(r.message, /different/);
});

test("rejects ambiguous branch order", () => {
  assert.equal(parseCommand("Transfer Red Kanjivaram stock Hyderabad Vijayawada").success, false);
});

test("rejects unsupported commands", () => {
  const r = parseCommand("Hello StockMitra");
  assert.equal(r.success, false);
  assert.equal(r.intent, null);
});

test("detects multiple product colours as ambiguous", () => {
  assert.equal(parseCommand("Find red and blue excess stock").success, false);
});

test("detects multiple requested actions", () => {
  assert.equal(parseCommand("Find dead stock and check low stock").success, false);
});