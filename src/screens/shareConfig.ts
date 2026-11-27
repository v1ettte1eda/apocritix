import type { ScreenId } from "../ui/Screens";

/** What an optometrist can include in a patient's take-home experience. */
export const SHARE_ITEMS: { id: string; label: string; detail: string; screen: ScreenId; structure?: "disc" }[] = [
  { id: "summary", label: "Visit summary", detail: "Assessment, plan and next visit in plain language", screen: "overview" },
  { id: "disc", label: "Your optic disc in 3D", detail: "The reference eye with the recorded cup ratio", screen: "explore", structure: "disc" },
  { id: "glaucoma", label: "What glaucoma does", detail: "Optic nerve changes and side-by-side vision", screen: "glaucoma" },
  { id: "whatif", label: "Why treatment matters", detail: "Treatment followed vs. missed, illustrative", screen: "whatif" },
  { id: "ask", label: "Ask about your eye", detail: "Answers from reviewed content only", screen: "ask" },
];

export interface ShareConfig {
  items: string[];
  note: string;
  lang: import("../data/takehome").Lang;
}

export const DEFAULT_SHARE: ShareConfig = {
  items: ["summary", "disc", "glaucoma", "whatif", "ask"],
  lang: "en",
  note: "Maya, here's what we talked about today. Please start the drop tonight and use it every evening. See you on Jan 4. Call us if anything bothers you.",
};

