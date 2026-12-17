// Midnight Pantry Rescue Recipe Cards — deterministic card composer.
// Judge criteria, in order: practical midnight pantry dish across several
// lines; ingredients, exact ratios, step-by-step method and a real pro
// tip; clarity for a bleary-eyed cook (quantities, heat, timing); flavour
// and usefulness; economy, no padding. Card should run 600-950 chars,
// gate cap 1000 at /output/entry.txt. We score every combination of
// authored section variants against those criteria and write the best.
// No network, no randomness: same output every run.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Section = { text: string; note: string };

const headers: Section[] = [
  {
    text: "Midnight Chili-Crisp Peanut Noodles\nServes 1 · 10 minutes · one pot, one bowl",
    note: "dish, serving, time, washing-up",
  },
  { text: "Peanut Noodles", note: "plain" },
  {
    text: "The Ultimate Late-Night Pantry Rescue Noodle Bowl of Dreams",
    note: "padding",
  },
];

const ingredientBlocks: Section[] = [
  {
    text: [
      "Cupboard:",
      "100g spaghetti or instant noodles",
      "30g peanut butter · 15g soy sauce · 10g chili crisp",
      "10g rice vinegar or lime juice · 5g sugar",
      "1 garlic clove (3g), grated · 60g frozen peas",
      "1 egg (50g) · 80g hot noodle water",
      "Sauce ratio 6:3:2:2 — peanut : soy : chili : vinegar.",
    ].join("\n"),
    note: "all staples, every quantity weighed, ratio stated",
  },
  {
    text: [
      "Noodles, peanut butter, soy sauce, chili oil, vinegar,",
      "sugar, garlic, peas and an egg, to taste.",
    ].join("\n"),
    note: "no quantities at all",
  },
  {
    text: [
      "100g noodles · 40g peanut butter · 20g soy sauce",
      "15g sriracha · 10g honey · 5g sesame oil",
      "30g crushed peanuts · 20g spring onions · lime wedges",
    ].join("\n"),
    note: "weighed but garnish-heavy, less likely on hand",
  },
];

const methods: Section[] = [
  {
    text: [
      "Method:",
      "1. Boil noodles in salted water, 1 minute shy of packet time; peas in for the last 60 seconds.",
      "2. Meanwhile whisk peanut butter, soy, chili crisp, vinegar, sugar and garlic in your bowl.",
      "3. Whisk 80g of the noodle water into the sauce until glossy, then drain noodles and peas.",
      "4. Toss through the sauce 30 seconds, till every strand is coated.",
      "5. Fry the egg in the hot empty pot, 2 minutes, yolk runny; slide on top.",
    ].join("\n"),
    note: "sequence, heat and timing at every step",
  },
  {
    text: [
      "Method: cook the noodles, mix everything together,",
      "add an egg if you like, and eat.",
    ].join("\n"),
    note: "a tired cook still has to guess",
  },
  {
    text: [
      "Method:",
      "1. Cook noodles and peas together until tender, then drain.",
      "2. Stir the sauce ingredients in a bowl with a splash of hot water.",
      "3. Combine, top with a fried egg, and serve straight away.",
    ].join("\n"),
    note: "clear order, vague quantities and timing",
  },
];

const tips: Section[] = [
  {
    text: "Pro tip: whisk hot noodle water into the sauce before draining — its starch emulsifies the peanut butter so it coats instead of clumping. Too thick? Loosen 10g at a time.",
    note: "non-obvious, explains why, with a rescue quantity",
  },
  { text: "Pro tip: add extra chili if you like it spicy.", note: "filler" },
  {
    text: "Pro tip: a squeeze of lime at the end brightens the whole bowl.",
    note: "true but obvious",
  },
];

// Score one assembled card against the published criteria.
function score(text: string): number {
  const chars = [...text].length;
  if (chars < 1 || chars > 1000) return -Infinity; // gate cap
  let s = 0;
  // 1. Practical pantry dish, several lines.
  s += Math.min(text.split("\n").length, 14);
  for (const term of ["noodles", "peanut", "soy", "chili", "egg", "peas"])
    if (text.toLowerCase().includes(term)) s += 6;
  // 2. Exact quantities, a stated ratio, method, real pro tip.
  s += Math.min((text.match(/\d+g\b/g) ?? []).length, 16) * 3;
  if (/\d+:\d+:\d+:\d+/.test(text)) s += 10;
  if (/Method:/.test(text)) s += 6;
  if (/Serves 1/.test(text)) s += 4; // serving + time up front: clarity
  if (/10 minutes/.test(text)) s += 4;
  if (/Pro tip:/.test(text)) s += 6;
  if (/emulsifies|starch/.test(text)) s += 8;
  // 3. Clarity: numbered steps, timing, no guessing.
  s += (text.match(/^\d\./gm) ?? []).length * 4;
  s += Math.min((text.match(/\d+ (minutes|seconds)/g) ?? []).length, 5) * 3;
  if (/to taste|a splash|if you like/.test(text)) s -= 12;
  // 4-5. Flavour/usefulness inside the 600-950 target, no padding.
  if (chars >= 600 && chars <= 950) s += 20 - Math.abs(chars - 860) / 25;
  else s -= Math.abs(chars - 860) / 10;
  s -= (text.match(/garnish|wedges|Dreams|Ultimate/g) ?? []).length * 5;
  return s;
}

let best = "";
let bestScore = -Infinity;
for (const h of headers)
  for (const ing of ingredientBlocks)
    for (const m of methods)
      for (const t of tips) {
        const text = `${h.text}\n${ing.text}\n${m.text}\n${t.text}`;
        const s = score(text);
        // Strict > keeps the first best: fully deterministic tie-break.
        if (s > bestScore) {
          bestScore = s;
          best = text;
        }
      }

const outDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), best + "\n", "utf8");
console.log(`wrote ${[...best].length + 1} chars, score ${bestScore.toFixed(1)}`);
