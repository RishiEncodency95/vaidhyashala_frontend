/**
 * Marketing content for the product detail page that the admin product form does not hold yet
 * (tagline, benefit badges, rating, "About" copy). Matched by product title, case-insensitive.
 * Products without an entry fall back to wording that is true for every product.
 */

export type BenefitIcon = "digestion" | "bowel" | "detox" | "leaf" | "shield" | "doctor";

export interface ProductExtras {
  tagline?: string;
  benefits?: { label: string; icon: BenefitIcon }[];
  /** Rating shown under the title: only real review numbers (none are set, so the row stays hidden) */
  rating?: number;
  reviewCount?: number;
  happyCustomers?: string;
  about?: string;
  aboutImage?: string;
  /** Pill under the title of the usage guide, e.g. "Ayurvedic Herbal Juice" */
  guideSubtitle?: string;
  /** "How to Use" steps; each line is one row of text under the step's icon */
  howToSteps?: { lines: string[] }[];
  precautions?: string[];
  formulationType?: string;
  netQuantity?: string;
}

const TRIPHALA_EXTRAS: ProductExtras = {
  tagline: "Supports healthy digestion, natural detox and gut balance.",
  benefits: [
    { label: "Healthy Digestion", icon: "digestion" },
    { label: "Bowel Regularity", icon: "bowel" },
    { label: "Natural Detox", icon: "detox" },
  ],
  about:
    "A classical Ayurvedic blend of Amla, Haritaki and Bibhitaki that supports digestive health, natural cleansing and overall gut wellness.",
  aboutImage: "/product-v2/about-art.png",
  guideSubtitle: "Ayurvedic Herbal Juice",
  netQuantity: "750 ml",
  howToSteps: [
    { lines: ["Take 20–30 ml", "(2–3 tablespoons)"] },
    { lines: ["Mix with", "100–150 ml", "of water"] },
    { lines: ["Consume", "twice daily", "(morning & evening)"] },
  ],
  precautions: [
    "Consult a healthcare professional if you are under any medication or have a medical condition.",
    "Pregnant or breastfeeding women should take advice from a healthcare professional before use.",
    "Do not exceed the recommended daily serving.",
    "Store in a cool, dry place away from direct sunlight and keep the bottle tightly closed after use.",
  ],
  formulationType: "Classical Ayurvedic Formulation",
};

const EXTRAS: Record<string, ProductExtras> = {
  "triphala juice": TRIPHALA_EXTRAS,
};

const DEFAULT_BENEFITS: NonNullable<ProductExtras["benefits"]> = [
  { label: "Authentic Ayurveda", icon: "leaf" },
  { label: "Doctor Guided", icon: "doctor" },
  { label: "Safe & Natural", icon: "shield" },
];

export const DEFAULT_PRECAUTIONS = [
  "Consult a healthcare professional if you are under any medication or have a medical condition.",
  "Pregnant or breastfeeding women should take advice from a healthcare professional before use.",
  "Do not exceed the recommended daily serving.",
  "Store in a cool, dry place away from direct sunlight and keep the pack tightly closed after use.",
];

/** Pictures for well-known ingredients, matched by the start of the ingredient's name. */
const INGREDIENT_IMAGES: Record<string, string> = {
  amla: "/product-v2/ing-amla.png",
  haritaki: "/product-v2/ing-haritaki.png",
  bibhitaki: "/product-v2/ing-bibhitaki.png",
};

/** "Amla (Emblica officinalis)" -> name, botanical name and picture (if we have one). */
export function splitIngredient(line: string): { name: string; botanical: string; image?: string } {
  const m = line.match(/^(.*?)\s*\((.*)\)\s*$/);
  const name = (m?.[1] ?? line).trim();
  return { name, botanical: m?.[2]?.trim() ?? "", image: INGREDIENT_IMAGES[name.toLowerCase().split(/\s+/)[0]] };
}

/** "Vaidyashala Triphala Juice" and "Triphala Juice" are the same product */
const extrasKey = (title: string) => title.trim().toLowerCase().replace(/^vaidh?yashala\s+/, "");

export function productExtras(title: string): Required<Pick<ProductExtras, "benefits">> & ProductExtras {
  const found = EXTRAS[extrasKey(title)] ?? {};
  return { ...found, benefits: found.benefits ?? DEFAULT_BENEFITS };
}

/** Headings in the product's text whose bullet lines are its highlights */
const HIGHLIGHT_HEADING = /^(key benefits|product highlights|product characteristics|key features|label declarations|product attributes|wellness positioning)\b/i;

/**
 * Bullet lines under the highlight headings of the product's own text ("Label declarations:", "Product Highlights:", …),
 * each once, e.g. "No Added Sugar". Changes with the product (and with what the admin writes there).
 */
export function highlights(...texts: (string | undefined)[]): string[] {
  const out: string[] = [];
  for (const text of texts) {
    let inList = false;
    for (const raw of (text ?? "").split("\n")) {
      const line = raw.trim();
      if (HIGHLIGHT_HEADING.test(line)) {
        inList = true;
      } else if (inList && /^[•\-*]/.test(line)) {
        const item = line
          .replace(/^[•\-*]\s*/, "")
          .replace(/,?\s*as stated on the (product )?(label|artwork)\.?$/i, "")
          .replace(/\.$/, "")
          .trim();
        if (item && !out.some((o) => o.toLowerCase() === item.toLowerCase())) out.push(item);
      } else {
        inList = false;
      }
    }
  }
  return out;
}

const SMALL_WORDS = new Set(["and", "or", "of", "for", "the", "in", "&"]);
const titleCase = (t: string) =>
  t.split(" ").map((w, i) => (i > 0 && SMALL_WORDS.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
const highlightIcon = (t: string): BenefitIcon => (/^no\b|free\b|tested|antibiotic|pure\b/i.test(t) ? "shield" : "leaf");

/** Longest highlight used as a badge under the title: one line on most screens, two at most on the smallest phones */
export const BADGE_MAX_CHARS = 18;

/**
 * The product's benefit badges (three, under the title) and its Benefits tab list. A product with its own entry above
 * keeps it; otherwise both come from the product's highlights, and the badges are topped up with the general ones.
 */
export function productBenefits(title: string, productInfo?: string, description?: string) {
  const own = EXTRAS[extrasKey(title)]?.benefits;
  if (own) return { badges: own, list: own };
  const items = highlights(description, productInfo).map((label) => ({ label, icon: highlightIcon(label) }));
  const short = highlights(productInfo, description)
    .filter((t) => t.length <= BADGE_MAX_CHARS && !t.includes(","))
    .map((t) => ({ label: titleCase(t), icon: highlightIcon(t) }));
  const badges = [...short, ...DEFAULT_BENEFITS.filter((d) => !short.some((s) => s.label.toLowerCase() === d.label.toLowerCase()))].slice(0, 3);
  return { badges, list: items.length ? items : DEFAULT_BENEFITS };
}

/**
 * The benefits the admin wrote for the product (one per line), or null when there are none: all of them in the Benefits
 * tab, the first three as the badges under the title (topped up with the general ones when there are fewer).
 */
export function adminBenefits(text?: string) {
  const own = (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((label) => ({ label, icon: highlightIcon(label) }));
  if (!own.length) return null;
  const badges = [...own, ...DEFAULT_BENEFITS.filter((d) => !own.some((o) => o.label.toLowerCase() === d.label.toLowerCase()))].slice(0, 3);
  return { badges, list: own };
}

/** Extracts a key-value like "Shelf Life: 24 Months" from admin text */
export function extractFromInfo(text: string, field: string): string {
  if (!text) return "";
  const regex = new RegExp(`(?:^|\\n)\\s*${field}\\s*[:\\-–]\\s*([^\\n]+)`, "i");
  return text.match(regex)?.[1]?.trim() ?? "";
}

/** "Net Quantity: 750 ml" line from the admin's product information text. */
export function netQuantity(productInfo: string): string {
  return extractFromInfo(productInfo, "Net\\s*Quantity") || (productInfo.match(/Net\s*Quantity\s*[:\-–]\s*(.+)/i)?.[1]?.trim() ?? "");
}

/** Bullet lines under the "Ingredients" heading of the product information text. */
export function ingredients(productInfo: string): string[] {
  if (!productInfo) return [];
  const lines = productInfo.split("\n").map((l) => l.trim()).filter(Boolean);
  const start = lines.findIndex((l) => /^(ingredients|composition|active ingredients)/i.test(l));
  if (start < 0) return [];
  const out: string[] = [];
  for (const l of lines.slice(start + 1)) {
    if (/^([•\-*]|\d+\.)/.test(l)) {
      out.push(l.replace(/^([•\-*]|\d+\.)\s*/, ""));
    } else if (l.includes(":") && !l.toLowerCase().startsWith("each")) {
      break;
    } else if (out.length === 0 && !l.includes(":")) {
      const parts = l.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1) return parts;
      out.push(l);
    } else if (out.length > 0 && out.length < 6) {
      out.push(l);
    }
  }
  return out;
}

/** First sentence of a paragraph, for a tagline when the product has none. */
export function firstSentence(text: string): string {
  return text.split(/(?<=\.)\s*/)[0]?.trim() ?? "";
}
