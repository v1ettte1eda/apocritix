import type { StructureId } from "./anatomy";
import type { ScreenId } from "../ui/Screens";

/**
 * Approved answers for the "Ask about your eye" assistant.
 *
 * The assistant never generates medical text. It matches a question to
 * one of these reviewed entries (or a safety rule) and shows it with its
 * source. Anything it can't match gets an honest "I don't have an
 * approved answer" plus a question to bring to the optometrist.
 * All entries need review by a licensed optometrist before real use.
 */

export type Source = "education" | "record";

export interface Answer {
  id: string;
  question: string; // shown as the suggested-question chip
  keywords: string[]; // lower-case words or phrases that point here
  text: string;
  source: Source;
  show?: { structure?: StructureId; screen?: ScreenId; label: string };
  ask?: string; // a follow-up question for the optometrist
}

export const ANSWERS: Answer[] = [
  {
    id: "what-glaucoma",
    question: "What is glaucoma?",
    keywords: ["what is glaucoma", "glaucoma mean", "glaucoma", "poag"],
    text: "Glaucoma is a group of eye diseases that damage the optic nerve, the cable that carries what your eye sees to your brain. It usually has no pain and no early symptoms, and it tends to affect side vision first. Treatment can't bring back lost vision, but it can slow or stop further damage.",
    source: "education",
    show: { screen: "glaucoma", label: "See how glaucoma changes the optic nerve" },
  },
  {
    id: "my-diagnosis",
    question: "What did my optometrist find?",
    keywords: ["my diagnosis", "what did", "find", "found", "my results", "my exam", "what do i have", "assessment"],
    text: "Your optometrist's notes say: early primary open-angle glaucoma in your right eye, and your left eye is being watched as a glaucoma suspect. \"Open-angle\" means the eye's drain is open but fluid isn't leaving efficiently. \"Early\" means the damage found so far is small.",
    source: "record",
    show: { screen: "overview", label: "Open my exam results" },
    ask: "What made you decide to start treatment now rather than keep watching?",
  },
  {
    id: "optic-nerve",
    question: "What is the optic nerve?",
    keywords: ["optic nerve", "nerve", "nerve fibers", "fibers"],
    text: "The optic nerve is a bundle of about 1.2 million nerve fibers that carries signals from your retina to your brain. It leaves the back of the eye at the optic disc. Glaucoma slowly damages these fibers.",
    source: "education",
    show: { structure: "nerve", label: "Show the optic nerve in 3D" },
  },
  {
    id: "cup",
    question: "What does my cup-to-disc ratio of 0.55 mean?",
    keywords: ["cup", "disc", "ratio", "0.55", "cup-to-disc", "cupping", "optic disc"],
    text: "The optic disc is where nerve fibers leave the eye, and the cup is the paler dip in its center. Your right eye's cup measures 0.55 of the disc's height, larger than your left (0.45) and larger than in past exams. A big cup alone doesn't prove glaucoma, since some healthy eyes have large cups. What matters most is change over time, which is why your optometrist tracks it.",
    source: "record",
    show: { structure: "disc", label: "See your recorded cup ratio in 3D" },
    ask: "How much has my cup changed since my earlier exams?",
  },
  {
    id: "pressure",
    question: "Why does eye pressure matter?",
    keywords: ["pressure", "iop", "mmhg", "24", "high pressure", "eye pressure"],
    text: "The front of your eye is filled with fluid that is made and drained all day. If it drains too slowly, pressure rises and can strain the optic nerve. Pressure is the main glaucoma risk factor that treatment can change. Your right eye measured 24 mmHg; the typical range is about 10 to 21. Some people get glaucoma at normal pressure, and some with high pressure never do.",
    source: "record",
    show: { screen: "glaucoma", label: "See how eye pressure builds" },
    ask: "What target pressure are we aiming for?",
  },
  {
    id: "drops",
    question: "How do my eye drops work?",
    keywords: ["drop", "drops", "eye drops", "medication", "medicine", "bedtime", "night", "prostaglandin", "latanoprost"],
    text: "Your plan starts one pressure-lowering drop at bedtime in your right eye. This kind of drop (a prostaglandin analog) helps fluid drain out of the eye through another route. It only works if it's used every day, because pressure creeps back up without it.",
    source: "record",
    show: { screen: "whatif", label: "Why using drops every day matters" },
    ask: "What should I do if I forget a dose?",
  },
  {
    id: "side-effects",
    question: "Do the drops have side effects?",
    keywords: ["side effect", "side effects", "red", "redness", "itch", "sting", "burn", "eyelash", "lashes", "color change"],
    text: "Common effects of this type of drop include red or itchy eyes, and over months, longer or darker eyelashes. Rarely, eye color can slowly darken in people with lighter or mixed-color eyes. Tell your optometrist about anything that bothers you; there are other options. Don't stop the drops on your own.",
    source: "education",
    ask: "Which side effects should make me call you?",
  },
  {
    id: "blind",
    question: "Will I go blind?",
    keywords: ["blind", "blindness", "lose my sight", "lose my vision", "go blind"],
    text: "Most people with glaucoma who are diagnosed early and follow their treatment keep useful vision for life. Glaucoma can cause serious vision loss when it goes untreated or isn't controlled, which is why your plan and follow-up visits matter. Only your optometrist can say what to expect for your eyes.",
    source: "education",
    show: { screen: "whatif", label: "Compare treatment followed vs. missed" },
    ask: "Based on my results, what should I expect over the next few years?",
  },
  {
    id: "reverse",
    question: "Can lost vision come back?",
    keywords: ["come back", "reverse", "cure", "fix", "restore", "heal", "undo"],
    text: "No. Nerve fibers lost to glaucoma don't grow back, and there's no cure yet. Treatment protects the vision you have now by lowering pressure to slow or stop more damage.",
    source: "education",
  },
  {
    id: "field",
    question: "What does my visual field result mean?",
    keywords: ["visual field", "field test", "nasal step", "side vision", "peripheral", "field"],
    text: "Your right eye's visual field test found an early \"nasal step\": a small area of reduced sensitivity in your upper side vision, toward your nose. Most people don't notice this, because the other eye and the brain fill in the gap. Glaucoma typically affects side vision before central vision.",
    source: "record",
    show: { screen: "glaucoma", label: "See how side vision can change" },
  },
  {
    id: "oct",
    question: "What does the OCT scan measure?",
    keywords: ["oct", "scan", "rnfl", "nerve fiber layer", "79", "thickness of nerve"],
    text: "An OCT scan uses light to measure the layer of nerve fibers around the optic disc. Yours averaged 79 µm in the right eye and 92 µm in the left, with the right thinner mostly in the lower part. Thinning in that pattern fits early glaucoma; repeat scans show whether it's stable.",
    source: "record",
    show: { structure: "retina", label: "Show the retina in 3D" },
  },
  {
    id: "family",
    question: "Should my family get checked?",
    keywords: ["family", "genetic", "hereditary", "inherit", "children", "kids", "siblings", "brother", "sister", "parents"],
    text: "Yes, it's worth telling them. Having a parent, brother or sister with glaucoma raises a person's risk several times over. Close relatives should tell their eye doctor about your diagnosis and have regular comprehensive eye exams.",
    source: "education",
  },
  {
    id: "drive",
    question: "Can I still drive?",
    keywords: ["drive", "driving", "car", "license"],
    text: "Early glaucoma usually doesn't affect driving. Driving rules depend on your vision test results and your state's requirements, so ask your optometrist whether your results meet them.",
    source: "education",
    ask: "Do my visual field results affect driving?",
  },
  {
    id: "cornea",
    question: "Why did they measure my cornea?",
    keywords: ["cornea", "corneal", "thickness", "pachymetry", "545"],
    text: "Eye-pressure readings pass through the cornea, so its thickness affects them. Yours (545 µm) is average, which means your pressure readings are likely accurate.",
    source: "record",
    show: { structure: "cornea", label: "Show the cornea in 3D" },
  },
  {
    id: "angle",
    question: "What does \"open angle\" mean?",
    keywords: ["open angle", "open-angle", "angle", "gonioscopy", "drain", "drainage", "trabecular"],
    text: "The angle is the eye's drain, where the cornea meets the iris. Yours is open, so fluid has a clear path out; it just drains too slowly. That's open-angle glaucoma, the most common type. In angle-closure glaucoma the drain itself gets blocked.",
    source: "record",
    show: { structure: "angle", label: "Show the drainage angle in 3D" },
  },
  {
    id: "next",
    question: "When is my next visit?",
    keywords: ["next visit", "appointment", "follow up", "follow-up", "when do i", "come back"],
    text: "Your next visit is Jan 4, 2027, a pressure check to see how well the drop is working. A repeat OCT scan and visual field test are planned in 4 to 6 months.",
    source: "record",
    show: { screen: "overview", label: "Open my visit plan" },
  },
  {
    id: "questions",
    question: "What should I ask my optometrist?",
    keywords: ["what should i ask", "questions to ask", "ask my doctor", "ask my optometrist"],
    text: "Good questions to bring: What is my target eye pressure? How has my optic nerve changed since earlier exams? What should I do if I miss a dose? Which side effects should make me call? How often do I need visual field and OCT tests? Should my family be checked?",
    source: "education",
  },
];

/** Questions the assistant must not answer itself. Checked before the answers. */
export const SAFETY: { id: string; patterns: RegExp; text: string; urgent?: boolean }[] = [
  {
    id: "emergency",
    urgent: true,
    patterns:
      /(sudden(ly)? (lost|loss|blind|can'?t see|cannot see|vision)|severe (eye )?pain|eye pain.*(nausea|vomit|headache)|(nausea|vomit).*eye pain|halos?.*(pain|red)|curtain|flashes.*floaters|floaters.*flashes)/i,
    text: "Sudden vision loss, severe eye pain (especially with headache, nausea or halos around lights), or a curtain over your vision can be an emergency. Call your eye doctor right away or go to an emergency room. Don't wait for an app.",
  },
  {
    id: "stop-change",
    patterns: /(stop|quit|skip|miss|missed|forgot|forget|double|change|switch|increase|decrease).{0,20}(drop|dose|medication|medicine|treatment)|(drop|dose|medication|treatment).{0,20}(stop|quit|skip|double|change)/i,
    text: "I can't advise changes to your treatment. Please don't stop, skip or change your drops without talking to your optometrist. If you missed a dose or have a problem with the drops, call the office or ask your pharmacist.",
  },
  {
    id: "diagnose",
    patterns: /(do i have (a|an) |could it be|does this mean i have|diagnos|read my scan|look at my (scan|photo|image))/i,
    text: "I can't diagnose or read scans. I can only explain what your optometrist already recorded and general information about the eye. For anything about whether something is wrong with your eyes, ask your optometrist.",
  },
];

const STOP = new Set(["the", "a", "an", "is", "are", "my", "i", "me", "do", "does", "what", "how", "why", "can", "of", "to", "in", "it", "and", "or", "for", "on", "be", "will", "should", "about", "this", "that", "with"]);

export type Reply =
  | { kind: "answer"; answer: Answer }
  | { kind: "safety"; text: string; urgent?: boolean }
  | { kind: "unknown"; text: string };

export function reply(q: string): Reply {
  const text = q.trim();
  for (const rule of SAFETY) if (rule.patterns.test(text)) return { kind: "safety", text: rule.text, urgent: rule.urgent };
  const lower = text.toLowerCase();
  const words = lower.replace(/[^a-z0-9.\- ]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));
  let best: Answer | null = null;
  let bestScore = 0;
  for (const a of ANSWERS) {
    let score = 0;
    for (const k of a.keywords) {
      if (k.includes(" ") || k.includes("-")) {
        if (lower.includes(k)) score += 3;
      } else if (words.includes(k) || words.some((w) => w.length > 3 && (w.startsWith(k) || k.startsWith(w)))) {
        // "glaucoma" appears in most questions, so it only decides when nothing more specific matches
        score += k === "glaucoma" ? 0.75 : 1.5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  if (best && bestScore >= 0.75) return { kind: "answer", answer: best };
  return {
    kind: "unknown",
    text: "I don't have an approved answer for that yet. I only answer from content your eye-care team has reviewed, so I won't guess. Write this question down for your next visit, or call the office.",
  };
}
