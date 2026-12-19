/**
 * AI helpers. Uses Anthropic's Claude API when ANTHROPIC_API_KEY is set,
 * otherwise falls back to simple rule-based logic so the store always works.
 */

const API_URL = 'https://api.anthropic.com/v1/messages';

function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

async function askClaude(prompt, maxTokens = 500) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = await res.json();
  const text = (data.content || []).map((c) => c.text || '').join('').trim();
  // Pull the first JSON object out of the reply
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI reply was not JSON');
  return JSON.parse(match[0]);
}

/* ------------------------------------------------------------------ */
/* 1. Size helper                                                       */
/* ------------------------------------------------------------------ */

// How each brand tends to fit compared with "true to size" (in UK sizes).
// Positive = runs small (go up), negative = runs large (go down).
const BRAND_FIT = {
  nike: 0.5,
  jordan: 0.5,
  adidas: 0,
  puma: 0,
  'new balance': -0.5,
  asics: 0.5,
  reebok: 0,
  skechers: -0.5,
  converse: -0.5,
  vans: 0,
};

function toUK(size, system) {
  const s = Number(size);
  if (system === 'US') return s - 1; // men's US ≈ UK + 1
  if (system === 'EU') return Math.round((s - 33.5) / 1.27); // rough EU → UK
  return s;
}

function clampUK(n) {
  return Math.min(11, Math.max(6, Math.round(n)));
}

function fallbackSize({ product, otherBrand, otherSize, system }) {
  const uk = toUK(otherSize, system);
  const from = BRAND_FIT[String(otherBrand).toLowerCase()] ?? 0;
  const to = BRAND_FIT[product.brand.toLowerCase()] ?? 0;
  const raw = uk - from + to;
  const size = clampUK(raw);
  let reason;
  if (to > from) reason = `${product.brand} tends to run a little smaller than ${otherBrand}, so we suggest going up slightly.`;
  else if (to < from) reason = `${product.brand} tends to run a little roomier than ${otherBrand}, so we suggest going down slightly.`;
  else reason = `${product.brand} and ${otherBrand} fit about the same, so your usual size should work.`;
  if (raw !== size && (raw < 6 || raw > 11)) reason += ' (Footloop stocks UK 6 to UK 11.)';
  return { size, reason, source: 'rules' };
}

async function recommendSize(input) {
  if (!aiEnabled()) return fallbackSize(input);
  const { product, otherBrand, otherSize, system } = input;
  try {
    const out = await askClaude(
      `You are a shoe-fit expert for an Indian sneaker store. A shopper usually wears ${system} ${otherSize} in ${otherBrand}.
They are looking at "${product.name}" by ${product.brand} (category: ${product.category}).
Recommend ONE UK size between 6 and 11 (whole numbers only) for this shoe, and one short sentence (max 25 words) explaining why.
Reply ONLY with JSON: {"size": <number>, "reason": "<sentence>"}`,
      200
    );
    return { size: clampUK(out.size), reason: String(out.reason || '').slice(0, 200), source: 'ai' };
  } catch (err) {
    console.warn('AI size helper failed, using fallback:', err.message);
    return fallbackSize(input);
  }
}

/* ------------------------------------------------------------------ */
/* 2. Product description writer                                        */
/* ------------------------------------------------------------------ */

const CATEGORY_COPY = {
  running: {
    lines: 'Built for miles, it pairs a responsive cushioned midsole with a breathable engineered mesh upper that keeps your feet cool as the pace picks up. A durable rubber outsole grips both road and track, while the secure heel lock-down keeps every stride stable and confident.',
    features: ['Responsive cushioned midsole', 'Breathable engineered mesh upper', 'High-traction rubber outsole'],
  },
  casual: {
    lines: 'It blends clean, timeless styling with all-day comfort, thanks to a soft padded collar, a cushioned footbed and a flexible sole that moves naturally with you. Easy to pair with jeans, joggers or shorts, it takes you from college to café to weekend plans without missing a beat.',
    features: ['Soft cushioned footbed', 'Timeless everyday styling', 'Flexible, lightweight sole'],
  },
  basketball: {
    lines: 'Designed for quick cuts and explosive jumps, it delivers impact-absorbing cushioning, a supportive high-wrap collar for ankle stability and a herringbone traction pattern that bites into the court. A reinforced upper stands up to hard play, game after game.',
    features: ['Impact-absorbing cushioning', 'Supportive ankle collar', 'Herringbone court traction'],
  },
};

function fallbackDescription({ name, brand, category }) {
  const copy = CATEGORY_COPY[category] || CATEGORY_COPY.casual;
  return {
    description: `The ${brand} ${name} is made for people who want more from every step. ${copy.lines} Available at Footloop in UK 6 to UK 11.`,
    features: copy.features,
    source: 'rules',
  };
}

async function writeDescription(input) {
  if (!aiEnabled()) return fallbackDescription(input);
  const { name, brand, category } = input;
  try {
    const out = await askClaude(
      `Write product copy for an online sneaker store in India.
Shoe: "${name}" by ${brand}. Category: ${category}.
1) A description of 60 to 80 words: vivid, benefit-focused, no made-up technical specs or prices.
2) Exactly 3 short feature points (max 6 words each).
Reply ONLY with JSON: {"description": "...", "features": ["...", "...", "..."]}`,
      500
    );
    const features = Array.isArray(out.features) ? out.features.slice(0, 3).map(String) : [];
    if (!out.description || features.length < 3) throw new Error('Incomplete AI reply');
    return { description: String(out.description), features, source: 'ai' };
  } catch (err) {
    console.warn('AI description failed, using fallback:', err.message);
    return fallbackDescription(input);
  }
}

/* ------------------------------------------------------------------ */
/* 3. "Customers say" review summary                                    */
/* ------------------------------------------------------------------ */

const TOPICS = [
  { label: 'Comfort', pos: ['comfortable', 'comfy', 'cushion', 'soft', 'plush', 'all day'], neg: ['uncomfortable', 'hurts', 'pain', 'stiff', 'hard'] },
  { label: 'Sizing', pos: ['true to size', 'perfect fit', 'fits well', 'fits perfectly'], neg: ['runs small', 'tight', 'runs large', 'too big', 'narrow', 'loose'] },
  { label: 'Quality', pos: ['quality', 'durable', 'well made', 'sturdy', 'premium'], neg: ['cheap', 'tore', 'peeling', 'fell apart', 'poor quality'] },
  { label: 'Style', pos: ['looks', 'stylish', 'beautiful', 'compliments', 'colour', 'color', 'design'], neg: ['ugly', 'dull'] },
  { label: 'Value', pos: ['worth', 'value', 'price'], neg: ['overpriced', 'expensive', 'not worth'] },
  { label: 'Grip', pos: ['grip', 'traction'], neg: ['slippery', 'slips'] },
];

function fallbackSummary(reviews) {
  const text = reviews.map((r) => r.comment.toLowerCase()).join(' \n ');
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const tags = [];
  for (const t of TOPICS) {
    const pos = t.pos.filter((w) => text.includes(w)).length;
    const neg = t.neg.filter((w) => text.includes(w)).length;
    if (!pos && !neg) continue;
    if (t.label === 'Sizing' && neg) {
      tags.push(text.includes('runs large') || text.includes('too big') || text.includes('loose') ? 'Sizing: runs large' : 'Sizing: runs small');
    } else {
      tags.push(`${t.label}: ${pos >= neg ? 'liked' : 'mixed'}`);
    }
  }
  while (tags.length < 3) {
    const filler = ['Overall: ' + (avg >= 4 ? 'loved' : avg >= 3 ? 'liked' : 'mixed'), 'Value: liked', 'Style: liked'].find((f) => !tags.includes(f));
    if (!filler) break;
    tags.push(filler);
  }
  const mood = avg >= 4.2 ? 'Customers love this pair' : avg >= 3.5 ? 'Most customers are happy with this pair' : 'Customers have mixed feelings about this pair';
  const liked = tags.filter((t) => t.endsWith('liked') || t.endsWith('loved')).map((t) => t.split(':')[0].toLowerCase());
  const issues = tags.filter((t) => !(t.endsWith('liked') || t.endsWith('loved'))).map((t) => t.toLowerCase());
  let summary = `${mood}, giving it an average of ${avg.toFixed(1)} out of 5 across ${reviews.length} reviews.`;
  if (liked.length) summary += ` Buyers mostly praise its ${liked.slice(0, 3).join(', ')}.`;
  if (issues.length) summary += ` A few mention ${issues.slice(0, 2).join(' and ')}.`;
  return { text: summary, tags: tags.slice(0, 4) };
}

async function summariseReviews(product, reviews) {
  if (!aiEnabled()) return fallbackSummary(reviews);
  try {
    const list = reviews.slice(0, 40).map((r) => `- (${r.rating}/5) ${r.comment.replace(/\s+/g, ' ').slice(0, 300)}`).join('\n');
    const out = await askClaude(
      `Summarise these customer reviews of the "${product.name}" by ${product.brand}.
Reviews:
${list}

Write 2 to 3 sentences of what customers say overall, and 3 to 4 short tags in the format "Topic: verdict" (e.g. "Comfort: liked", "Sizing: runs small", "Durability: mixed").
Only use what the reviews say. Reply ONLY with JSON: {"summary": "...", "tags": ["...", "..."]}`,
      400
    );
    const tags = Array.isArray(out.tags) ? out.tags.slice(0, 4).map(String) : [];
    if (!out.summary || tags.length < 3) throw new Error('Incomplete AI reply');
    return { text: String(out.summary), tags };
  } catch (err) {
    console.warn('AI summary failed, using fallback:', err.message);
    return fallbackSummary(reviews);
  }
}

module.exports = { aiEnabled, recommendSize, writeDescription, summariseReviews };
