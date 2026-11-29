// ─────────────────────────────────────────────────────────────
// Inventory command parser (English / Hinglish / Hindi / Telugu)
// ─────────────────────────────────────────────────────────────

const MAX_INPUT_LENGTH = 500;

// ── Text helpers ─────────────────────────────────────────────

function normalizeText(value) {
  return String(value)
    .normalize("NFC")
    .toLowerCase() // not toLocaleLowerCase: locale-dependent (Turkish dotless i etc.)
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "") // zero-width chars
    .replace(/\u093C/g, "") // Devanagari nukta (ड़ → ड, ज़ → ज)
    .replace(/[\u0966-\u096F\u0C66-\u0C6F]/g, (d) => String(d.codePointAt(0) - (d <= "\u096F" ? 0x966 : 0xc66))) // Indic digits -> 0-9
    .replace(/\u0901/g, "\u0902") // chandrabindu → anusvara (पहुँचाओ = पहुंचाओ)
    .replace(/['’]s\b/g, "") // possessive: "hyderabad's"
    .replace(/->|=>|→|⇒/g, " to ") // arrows mean direction
    .replace(/[.,!?;:()[\]{}"'“”‘’`/\\|&।॥…–—]/g, " ")
    .replace(/(^|\s)-+(?=\s|$)/g, " ") // lone hyphens (keeps SKUs intact)
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const isLatin = (s) => /^[a-z0-9 ]+$/.test(s);

/** All occurrences of `alias` in `text` as {start,end}. Latin aliases need word boundaries. */
function findAliasSpans(text, alias) {
  const spans = [];
  const re = isLatin(alias)
    ? new RegExp(`(^|[^a-z0-9])(${escapeRegex(alias)})(?=$|[^a-z0-9])`, "g")
    : new RegExp(`()(${escapeRegex(alias)})`, "g");

  let m;
  while ((m = re.exec(text)) !== null) {
    const start = m.index + m[1].length;
    spans.push({ start, end: start + m[2].length });
  }
  return spans;
}

/** Replace spans with spaces of equal length so all other indices stay valid. */
function blank(text, spans) {
  let out = "";
  let cursor = 0;
  for (const { start, end } of [...spans].sort((a, b) => a.start - b.start)) {
    if (start < cursor) continue;
    out += text.slice(cursor, start) + " ".repeat(end - start);
    cursor = end;
  }
  return out + text.slice(cursor);
}

// ── Data ─────────────────────────────────────────────────────

const RAW_BRANCHES = [
  { id: 1, name: "Hyderabad", aliases: ["hyderabad", "hyd", "హైదరాబాద్", "హైదరాబాదు", "हैदराबाद"] },
  { id: 2, name: "Vijayawada", aliases: ["vijayawada", "vja", "విజయవాడ", "विजयवाड़ा"] },
  { id: 3, name: "Chennai", aliases: ["chennai", "చెన్నై", "चेन्नई"] },
  {
    id: 4,
    name: "Bengaluru",
    aliases: ["bengaluru", "bangalore", "బెంగళూరు", "బెంగుళూరు", "बेंगलुरु", "बैंगलोर"],
  },
  { id: 5, name: "Mumbai", aliases: ["mumbai", "bombay", "ముంబై", "मुंबई"] },
];

// Aliases are normalised with the same function as user input (fixes nukta / NFC mismatch).
const BRANCHES = RAW_BRANCHES.map((b) => ({
  ...b,
  aliases: [...new Set(b.aliases.map(normalizeText))],
}));

const RAW_ATTRIBUTES = {
  colour: {
    Red: ["red", "लाल", "ఎరుపు", "ఎర్ర"],
    Green: ["green", "हरा", "हरे", "ఆకుపచ్చ"],
    Blue: ["blue", "नीला", "नीले", "నీలం"],
    Yellow: ["yellow", "पीला", "पीले", "పసుపు"],
    Pink: ["pink", "गुलाबी", "గులాబీ"],
    Gold: ["gold", "golden", "सुनहरा", "బంగారు"],
    White: ["white", "सफेद", "తెలుపు"],
    Purple: ["purple", "बैंगनी", "ఊదా"],
    Black: ["black", "काला", "काले", "నలుపు"],
    Orange: ["orange", "नारंगी", "నారింజ"],
  },
  fabric: {
    "Kanjivaram Silk": [
      "kanjivaram", "kanjeevaram", "kanchivaram", "kancheevaram", "kanchipuram", "kancheepuram",
      "kanjipuram", "kanjivaram silk", "conjeevaram", "कांजीवरम", "कांचीवरम", "కాంజీవరం", "కంచి"],
    "Banarasi Silk": ["banarasi", "banarsi", "banaras", "benarasi", "benarasi", "banarsee", "बनारसी", "బనారసి"],
    "Pochampally Ikat": ["pochampally", "pochampalli", "pochampalle", "pochampalli", "ikat", "ikkat", "पोचमपल्ली", "పోచంపల్లి", "ఇక్కత్"],
    Chanderi: ["chanderi", "chanderee", "chandheri", "चंदेरी", "చందేరి"],
  },
};

const ATTRIBUTE_MAP = Object.fromEntries(
  Object.entries(RAW_ATTRIBUTES).map(([field, values]) => [
    field,
    Object.fromEntries(
      Object.entries(values).map(([canonical, aliases]) => [
        canonical,
        [...new Set(aliases.map(normalizeText))],
      ])
    ),
  ])
);

// Intent patterns run on normalised text.
const INTENT_PATTERNS = {
  SUGGEST_TRANSFER: [
    /\btransfers?\b/i,
    /\b(?:move|moved|send|sent|ship|dispatch|shift|rebalance)\b/i,
    /\bbhej(?:o|na|do|iye|ein|en)?\b/i,
    /\bpamp(?:u|inchu|andi|inchandi|ali)\b/i,
    /ट्रांसफर|स्थानांतरण|भेजो|भेजें|भेजना|भेजिए|भेज\s*दो/,
    /पहुंचाओ|भिजवाओ|भिजवा/,
    /పంపించు|పంపండి|పంపాలి|పంపు|తరలించు|తరలించండి|బదిలీ|ట్రాన్స్ఫర్/,
  ],
  DEAD_STOCK: [
    /\bdead[\s-]*stock\b/i,
    /\b(?:non|slow)[-\s]?moving(?:\s+stock)?\b/i,
    /\bunsold\s+stock\b/i,
    /\bnot\s+selling\b/i,
    /डेड\s*स्टॉक|नहीं\s+बिक|नहीं\s+बिकता/,
    /చలనం\s+లేని|అమ్ముడుపోని|అమ్ముడుకాని|డెడ్\s*స్టాక్/,
  ],
  LOW_STOCK: [
    /\blow[\s-]+stock\b/i,
    /\bstock\s+shortage\b/i,
    /\bshortage\b/i,
    /\bshortfall\b/i,
    /\brunning\s+(?:out|low)\b/i,
    /\bout\s+of\s+stock\b|\bstock[-\s]?out\b|\bunder[-\s]?stock(?:ed)?\b/i,
    /\bkam\s+stock\b|\bstock\s+kam\b/i,
    /कम\s*स्टॉक/,
    /(?<![\p{L}\p{M}])कमी(?![\p{L}\p{M}])/u, // not inside कमीज़ (shirt)
    /తక్కువ\s*స్టాక్|స్టాక్\s*కొరత|కొరత/,
  ],
  FIND_EXCESS: [
    /\bexcess(?:\s+stock)?\b/i,
    /\bextra\s+stock\b/i,
    /\boverstock(?:ed)?\b/i,
    /\bsurplus(?:\s+stock)?\b/i,
    /\b(?:adhik|zyada|jyada)\s+stock\b/i,
    /अतिरिक्त|ज्यादा|फालतू/,
    /అదనపు\s*(?:స్టాక్|ఇన్వెంటరీ)|మిగులు\s*(?:స్టాక్)?|ఎక్కువ\s+స్టాక్/,
  ],
};

// Global copies for .replace() (the originals stay non-global so .test() is stateless).
const GLOBAL_INTENT_PATTERNS = Object.values(INTENT_PATTERNS)
  .flat()
  .map((p) => new RegExp(p.source, [...new Set(p.flags + "g")].join("")));

const SKU_PATTERN = /\b[a-z]{3}-[a-z]{3}-\d{3}\b/g;

// Direction markers. Prefix = word BEFORE the branch; postfix = word AFTER it.
const PREFIX_SOURCE = new Set(["from", "frm"]);
const PREFIX_DEST = new Set(["to", "into", "towards"]);
const POSTFIX_SOURCE = new Set(["se", "nunchi", "nundi", "से", "నుంచి", "నుండి"]);
const POSTFIX_DEST = new Set(["ko", "ki", "ku", "tak", "को", "तक", "కు", "కి"]);
const BRANCH_FILLERS = new Set([
  "the", "branch", "store", "shop", "godown", "warehouse", "showroom", "outlet",
  "बैंच", "ब्रांच", "शाखा", "स्टोर", "బ్రాంచ్", "బ్రాంచి",
]);

const COMMAND_WORDS = new Set([
  "pcs", "pc", "piece", "pieces", "unit", "units", "no", "nos",
  "branch", "store", "shop", "godown", "warehouse", "showroom", "outlet",
  "చీర", "చీరలు", "साड़ी", "साड़ियां", "साड़ियाँ", "साडी", "ब्रांच", "शाखा", "బ్రాంచ్",
  "find", "show", "check", "identify", "list", "get", "give", "tell", "please", "pls",
  "stock", "stocks", "inventory", "saree", "sarees", "sari", "saris",
  "item", "items", "product", "products", "all", "any", "which", "what", "that", "can", "be",
  "from", "to", "in", "at", "for", "of", "with", "the", "a", "an", "and", "or", "is", "are",
  "whether", "needs", "need", "i", "want", "me", "my", "our",
  "move", "send", "transfer", "shift", "rebalance", "ship", "dispatch",
  "excess", "extra", "surplus", "overstock", "dead", "low", "shortage", "shortfall",
  "bhejo", "bhejna", "bhej", "karo", "do", "dikhao", "batao", "kya", "hai", "ka", "ke", "mein",
  "se", "me", "ko", "tak", "nunchi", "nundi", "ki", "ku",
  "చూపించు", "చూపించండి", "చూడండి", "పంపించు", "పంపండి", "పంపాలి", "తరలించు",
  "స్టాక్", "ఇన్వెంటరీ", "నుంచి", "నుండి", "కు", "కి", "లో", "అదనపు", "మిగులు", "తక్కువ", "కొరత",
  "डेड", "स्टॉक", "अतिरिक्त", "ज्यादा", "कमी", "भेजो", "भेजें", "स्थानांतरण", "ट्रांसफर",
  "से", "को", "में", "का", "की", "के", "है", "हैं", "करो", "दिखाओ", "बताओ", "चेक", "तक",
].map(normalizeText));

// ── Extractors ───────────────────────────────────────────────

/** Returns every intent whose patterns match. */
function findIntents(text) {
  return Object.entries(INTENT_PATTERNS)
    .filter(([, patterns]) => patterns.some((p) => p.test(text)))
    .map(([intent]) => intent);
}

/**
 * "transfer excess stock from A to B" legitimately matches two intents:
 * transfer is the action, the other one is a filter. Anything else with
 * several intents is genuinely ambiguous.
 */
function resolveIntent(text) {
  const matches = findIntents(text);
  if (matches.length === 0) return { intent: null, ambiguous: false };
  if (matches.length === 1) return { intent: matches[0], stockCondition: null, ambiguous: false };

  const others = matches.filter((m) => m !== "SUGGEST_TRANSFER");
  if (matches.includes("SUGGEST_TRANSFER") && others.length === 1) {
    return { intent: "SUGGEST_TRANSFER", stockCondition: others[0], ambiguous: false };
  }
  return { intent: null, ambiguous: true };
}

function maskSkus(text) {
  const found = text.match(SKU_PATTERN) || [];
  return {
    masked: text.replace(SKU_PATTERN, (m) => " ".repeat(m.length)),
    skus: [...new Set(found.map((s) => s.toUpperCase()))],
  };
}

/**
 * Standalone integers (optionally followed by pcs/pieces/units/nos) are quantities.
 * SKUs are already masked, so their digits never reach here.
 */
const QUANTITY_PATTERN =
  /(?<![\p{L}\p{N}-])(\d{1,6})(?:\s*(?:pcs?|pieces?|units?|nos?))?(?![\p{L}\p{N}-])/gu;

function extractQuantity(text) {
  const spans = [];
  const values = [];
  for (const m of text.matchAll(QUANTITY_PATTERN)) {
    spans.push({ start: m.index, end: m.index + m[0].length });
    values.push(Number(m[1]));
  }
  const distinct = [...new Set(values)];
  return {
    quantity: distinct.length === 1 ? distinct[0] : null,
    ambiguous: distinct.length > 1,
    spans,
  };
}

function findBranches(text) {
  const all = [];
  for (const branch of BRANCHES) {
    for (const alias of branch.aliases) {
      for (const span of findAliasSpans(text, alias)) {
        all.push({ id: branch.id, name: branch.name, ...span });
      }
    }
  }

  // Longest match wins where aliases overlap; then restore reading order.
  all.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const kept = [];
  for (const m of all) {
    if (!kept.some((k) => m.start < k.end && m.end > k.start)) kept.push(m);
  }
  return kept.sort((a, b) => a.start - b.start);
}

function uniqueBranches(mentions) {
  const seen = new Map();
  for (const m of mentions) if (!seen.has(m.id)) seen.set(m.id, { id: m.id, name: m.name });
  return [...seen.values()];
}


/** Levenshtein distance, bailing out once it exceeds `max`. */
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Typo tolerance for long Latin attribute words ("kanchivaram", "banarsee").
 * Only words of 6+ letters are considered, with 1 edit allowed up to 7 letters
 * and 2 beyond that. If two different attributes tie, nothing is matched.
 */
function fuzzyAttributeMatch(token) {
  if (token.length < 6) return null;
  const max = token.length <= 7 ? 1 : 2;
  let best = { dist: max + 1, hits: new Set() };
  for (const [field, values] of Object.entries(ATTRIBUTE_MAP)) {
    for (const [canonical, aliases] of Object.entries(values)) {
      for (const alias of aliases) {
        if (!isLatin(alias) || alias.length < 6) continue;
        const d = editDistance(token, alias, max);
        if (d < best.dist) best = { dist: d, hits: new Set([`${field}|${canonical}`]) };
        else if (d === best.dist) best.hits.add(`${field}|${canonical}`);
      }
    }
  }
  if (best.dist > max || best.hits.size !== 1) return null;
  const [field, canonical] = [...best.hits][0].split("|");
  return { field, canonical };
}

function extractAttributes(text, blockedSpans = []) {
  const attributes = {};
  const spans = [];
  const fuzzy = {}; // field -> Set of canonical values found by typo-tolerant match

  // Typo-tolerant pass over Latin words not already covered by a branch or exact match.
  const exactSpans = [];
  for (const values of Object.values(ATTRIBUTE_MAP)) {
    for (const aliases of Object.values(values)) {
      for (const a of aliases) exactSpans.push(...findAliasSpans(text, a));
    }
  }
  for (const m of text.matchAll(/[a-z]{6,}/g)) {
    const span = { start: m.index, end: m.index + m[0].length };
    const covered = [...blockedSpans, ...exactSpans].some((b) => span.start < b.end && span.end > b.start);
    if (covered || COMMAND_WORDS.has(m[0])) continue;
    const hit = fuzzyAttributeMatch(m[0]);
    if (!hit) continue;
    (fuzzy[hit.field] ??= new Set()).add(hit.canonical);
    spans.push(span);
  }

  for (const [field, values] of Object.entries(ATTRIBUTE_MAP)) {
    const matched = [...(fuzzy[field] || [])];
    for (const [canonical, aliases] of Object.entries(values)) {
      const found = aliases.flatMap((a) => findAliasSpans(text, a));
      if (found.length) {
        matched.push(canonical);
        spans.push(...found);
      }
    }
    if (matched.length === 1) attributes[field] = matched[0];
    else if (matched.length > 1) attributes[`${field}Ambiguous`] = matched;
  }
  return { attributes, spans };
}

/** Direction role of one branch mention from the words immediately around it. */
function roleOf(text, mention) {
  const before = text.slice(0, mention.start).trimEnd().split(/\s+/);
  while (before.length && BRANCH_FILLERS.has(before[before.length - 1])) before.pop();
  const prev = before[before.length - 1] || "";
  if (PREFIX_SOURCE.has(prev)) return "source";
  if (PREFIX_DEST.has(prev)) return "destination";

  const after = text.slice(mention.end).trimStart().split(/\s+/);
  while (after.length && BRANCH_FILLERS.has(after[0])) after.shift();
  const next = after[0] || "";
  if (POSTFIX_SOURCE.has(next)) return "source";
  if (POSTFIX_DEST.has(next)) return "destination";

  return null;
}

function getTransferDirection(text, mentions) {
  const ids = [...new Set(mentions.map((m) => m.id))];
  if (ids.length > 2) return { success: false, tooMany: true };

  const sources = new Set();
  const destinations = new Set();
  for (const m of mentions) {
    const role = roleOf(text, m);
    if (role === "source") sources.add(m.id);
    if (role === "destination") destinations.add(m.id);
  }

  if (sources.size > 1 || destinations.size > 1) return { success: false };

  let source = [...sources][0];
  let destination = [...destinations][0];

  if (source !== undefined && destination !== undefined) {
    if (source === destination) return { success: false, sameBranch: true };
  } else if (source !== undefined || destination !== undefined) {
    // One side marked, the other is simply the remaining branch.
    const known = source ?? destination;
    const other = ids.find((id) => id !== known);
    if (other === undefined) return { success: false };
    if (source === undefined) source = other;
    else destination = other;
  } else {
    return { success: false }; // no markers: order alone is not evidence
  }

  const byId = (id) => mentions.find((m) => m.id === id);
  const s = byId(source);
  const d = byId(destination);
  return {
    success: true,
    source: { id: s.id, name: s.name },
    destination: { id: d.id, name: d.name },
  };
}

function extractProductQuery(maskedText, spansToBlank) {
  let result = blank(maskedText, spansToBlank);

  for (const pattern of GLOBAL_INTENT_PATTERNS) result = result.replace(pattern, " ");

  result = result
    .split(/\s+/)
    .filter((w) => w && !COMMAND_WORDS.has(w))
    .join(" ")
    .trim();

  return result || null;
}

function makeFailure(intent, message, extra = {}) {
  return { success: false, intent, message, ...extra };
}

// ── Public API ───────────────────────────────────────────────

export function parseCommand(input) {
  if (typeof input !== "string" || !input.trim()) {
    return makeFailure(null, "Please enter a command.");
  }
  if (input.length > MAX_INPUT_LENGTH) {
    return makeFailure(null, `Command is too long (max ${MAX_INPUT_LENGTH} characters).`);
  }

  const text = normalizeText(input);
  if (!text) return makeFailure(null, "Please enter a command.");

  const resolved = resolveIntent(text);

  if (resolved.ambiguous) {
    return makeFailure(
      null,
      "Your command contains multiple actions. Please submit one inventory request at a time."
    );
  }
  if (!resolved.intent) {
    return makeFailure(
      null,
      "I couldn't identify the requested action. Try asking about excess stock, dead stock, low stock, or a stock transfer."
    );
  }

  const { intent, stockCondition } = resolved;

  // SKUs are masked first so "SAR-RED-001" can't yield a colour or branch ("HYD-...").
  const { masked, skus } = maskSkus(text);
  if (skus.length > 1) {
    return makeFailure(intent, "I found multiple product SKUs. Please provide one SKU per request.");
  }
  const sku = skus[0] || null;

  const mentions = findBranches(masked);
  const { attributes, spans: attributeSpans } = extractAttributes(masked, mentions);

  if (attributes.colourAmbiguous || attributes.fabricAmbiguous) {
    return makeFailure(
      intent,
      "I found multiple possible product attributes. Please clarify the colour or fabric."
    );
  }

  const qty = extractQuantity(masked);
  if (qty.ambiguous) {
    return makeFailure(intent, "I found multiple quantities. Please provide one quantity per request.");
  }
  if (qty.quantity === 0) {
    return makeFailure(intent, "Quantity must be greater than zero.");
  }
  const quantity = qty.quantity;

  // Branch, attribute and quantity words are removed so productQuery holds only leftover descriptors.
  const productQuery = extractProductQuery(masked, [...mentions, ...attributeSpans, ...qty.spans]);

  if (intent === "SUGGEST_TRANSFER") {
    const direction = getTransferDirection(masked, mentions);

    if (direction.sameBranch) {
      return makeFailure(intent, "Source and destination branches must be different.");
    }
    if (direction.tooMany) {
      return makeFailure(intent, "A transfer involves exactly two branches. Please mention only the source and destination.");
    }
    if (!direction.success) {
      return makeFailure(
        intent,
        "Please specify the source and destination clearly. Example: transfer stock from Hyderabad to Vijayawada."
      );
    }
    if (!sku && !productQuery && !attributes.colour && !attributes.fabric && !stockCondition) {
      return makeFailure(intent, "Please specify which product or SKU you want to transfer.");
    }

    return {
      success: true,
      intent,
      stockCondition, // "FIND_EXCESS" | "DEAD_STOCK" | "LOW_STOCK" | null
      sku,
      quantity,
      attributes,
      productQuery,
      sourceBranch: direction.source,
      destinationBranch: direction.destination,
      message: "Stock transfer request identified.",
    };
  }

  const branches = uniqueBranches(mentions);

  return {
    success: true,
    intent,
    sku,
    quantity,
    attributes,
    productQuery,
    branches,
    branch: branches.length === 1 ? branches[0] : null,
    message: "Inventory request identified.",
  };
}