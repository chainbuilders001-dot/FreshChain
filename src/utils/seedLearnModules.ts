import { db } from "../lib/firebase";
import { collection, doc, setDoc, getDocs } from "firebase/firestore";

export interface LearningModule {
  id: string;
  category: string;
  title: string;
  level: string;
  language: string;
  durationMinutes: number;
  summary: string;
  contentMarkdown: string;
}

export const SEED_MODULES: LearningModule[] = [
  {
    id: "soil-health-101",
    category: "Soil",
    title: "Soil Health Fundamentals",
    level: "Beginner",
    language: "English",
    durationMinutes: 15,
    summary: "Learn organic composting, soil aeration, and nutrient balance for better crop yield.",
    contentMarkdown: "### 1. Soil Testing & Assessment\nBefore planting, check pH levels using low-cost pH strips or soil probe sensors. Ideal pH for cassava and tomatoes ranges between 6.0 and 7.0.\n\n### 2. Composting & Organic Matter\nMix green nitrogen-rich organic waste (crop residues, foliage) with brown carbon-rich materials (dried cassava peels, straw) at a 1:3 ratio. Turn weekly for optimal microbial aeration.\n\n### 3. Mulching for Moisture Retaining\nApply a 5cm straw or organic mulch layer around crop root bases to decrease water evaporation by up to 40% in dry season periods."
  },
  {
    id: "pest-mgmt-201",
    category: "Pest Control",
    title: "Pest Management Without Chemicals",
    level: "Intermediate",
    language: "Yoruba",
    durationMinutes: 22,
    summary: "Biopesticides and natural crop protection strategies against armyworms and beetles.",
    contentMarkdown: "### 1. Neem Oil Extract Application\nMix pure neem seed extract (50ml) with mild liquid soap (10ml) per 10 liters of water. Spray during early morning hours to combat leaf-chewing armyworms and whiteflies without disturbing beneficial pollinators.\n\n### 2. Intercropping & Push-Pull Strategy\nPlant leguminous cover crops (Desmodium) alongside cereal or cassava rows to naturally repel stemborer moths while fixing soil nitrogen."
  },
  {
    id: "post-harvest-102",
    category: "Storage",
    title: "Post-Harvest Storage Techniques",
    level: "Beginner",
    language: "Hausa",
    durationMinutes: 18,
    summary: "Prevent mold, moisture damage, and temperature spoilage during local transit.",
    contentMarkdown: "### 1. Aerated Transit Crates\nAvoid stacking soft produce like ripe tomatoes in solid polyethylene sacks. Utilize stackable plastic vented crates to reduce crushing losses by up to 35% during rural transit.\n\n### 2. Zero-Energy Cool Chambers (ZECC)\nConstruct a double-walled brick chamber filled with wet sand in the cavity. Evaporative cooling drops internal ambient temperatures by 5°C to 10°C, extending tomato and leaf vegetable shelf-life up to 7 days."
  },
  {
    id: "market-prices-101",
    category: "Business",
    title: "Understanding Market Prices",
    level: "All Levels",
    language: "Pidgin English",
    durationMinutes: 12,
    summary: "How to track seasonal demand spikes and leverage dynamic pricing.",
    contentMarkdown: "### 1. Weekly Demand Cycles\nProduce price surges happen in major urban centers (Mile 12 Lagos, Bodija Ibadan) leading into Friday and Saturday market days. Dispatch produce on Thursday afternoon to secure peak wholesale offers.\n\n### 2. FreshChain Dynamic Pricing AI\nCheck real-time price alerts in your FreshChain dashboard before negotiating with off-takers to guarantee fair margins."
  },
  {
    id: "water-cons-201",
    category: "Irrigation",
    title: "Water Conservation for Small Farms",
    level: "Intermediate",
    language: "Igbo",
    durationMinutes: 25,
    summary: "Drip irrigation and rainwater harvesting techniques for dry season farming.",
    contentMarkdown: "### 1. Gravity-Fed Low-Pressure Drip Lines\nInstall elevated 200L water storage tanks feeding perforated drip lines directly to plant root bases. Eliminates water wastage compared to manual bucket flooding.\n\n### 2. Rainwater Catchment Basins\nDig contour trenches (swales) along farm slopes to capture seasonal rainfall runoff, allowing deep soil groundwater recharge."
  },
  {
    id: "financial-tools-101",
    category: "Finance",
    title: "FreshChain Financial Tools",
    level: "All Levels",
    language: "English",
    durationMinutes: 10,
    summary: "How to build your digital Financial Passport and access escrow micro-loans.",
    contentMarkdown: "### 1. Verified Dispatch History\nEvery verified farm dispatch recorded on FreshChain builds your credit risk score automatically.\n\n### 2. Escrow Protection & Micro-Loans\nPayments from buyers are locked in escrow upon dispatch and paid directly to your FreshChain digital wallet upon buyer QR scan or auto-confirmation."
  }
];

export async function seedLearningModules(): Promise<LearningModule[]> {
  try {
    const modulesRef = collection(db, "learning_modules");
    const snapshot = await getDocs(modulesRef);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as LearningModule[];
    }

    // Otherwise seed
    for (const module of SEED_MODULES) {
      await setDoc(doc(modulesRef, module.id), module, { merge: true });
    }
    return SEED_MODULES;
  } catch (err) {
    console.warn("Firestore learn modules read/seed fallback active:", err);
    return SEED_MODULES;
  }
}
