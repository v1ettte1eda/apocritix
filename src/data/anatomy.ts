import type { Vec3 } from "../eye/geometry";

/**
 * Educational anatomy content.
 *
 * Plain-language, general-reference information about a typical adult
 * eye. Values are typical ranges, not patient measurements. All content
 * should be reviewed by an optometrist before use with real patients.
 */

export type StructureId =
  | "cornea"
  | "iris"
  | "angle"
  | "ciliary"
  | "lens"
  | "vitreous"
  | "sclera"
  | "choroid"
  | "retina"
  | "macula"
  | "disc"
  | "vessels"
  | "nerve";

export type Region = "front" | "middle" | "back";

export interface Structure {
  id: StructureId;
  name: string;
  region: Region;
  /** One line, shown in the list. */
  short: string;
  /** What it is and what it does. */
  body: string;
  facts: { label: string; value: string }[];
  /** How this part relates to glaucoma, if it does. */
  glaucoma?: string;
  ask?: string[];
  /** Internal structures open the cutaway automatically. */
  inside: boolean;
  view: { position: Vec3; target: Vec3 };
}

export const REGION_LABEL: Record<Region, string> = {
  front: "Front of the eye",
  middle: "Inside the eye",
  back: "Back of the eye",
};

export const STRUCTURES: Structure[] = [
  {
    id: "cornea",
    name: "Cornea",
    region: "front",
    short: "Clear front window that does most of the focusing",
    body:
      "The cornea is the clear dome over the colored part of your eye. It has no blood vessels, so it stays transparent, and it gets oxygen mostly from the air and the tear film. Its curve bends incoming light, doing roughly two-thirds of the eye's focusing.",
    facts: [
      { label: "Width", value: "about 11.5 mm" },
      { label: "Thickness at center", value: "about 0.5–0.6 mm" },
      { label: "Focusing power", value: "about 43 diopters" },
    ],
    glaucoma:
      "Eye-pressure readings pass through the cornea, so its thickness affects them. Many optometrists measure corneal thickness when assessing glaucoma risk.",
    ask: ["Has my corneal thickness been measured?"],
    inside: false,
    view: { position: [-1.5, 0.7, 4.0], target: [0, 0, 0.9] },
  },
  {
    id: "iris",
    name: "Iris & pupil",
    region: "front",
    short: "Colored muscle that sizes the pupil",
    body:
      "The iris is a ring of muscle and pigment that gives the eye its color. It widens or narrows the pupil, the dark opening at its center, to control how much light reaches the back of the eye.",
    facts: [
      { label: "Pupil size", value: "about 2–8 mm, depending on light" },
      { label: "Pupil in this model", value: "3.4 mm" },
    ],
    glaucoma:
      "In angle-closure glaucoma, the outer edge of the iris can crowd against the drainage angle and block fluid from leaving the eye.",
    inside: false,
    view: { position: [-1.0, 0.6, 3.5], target: [0, 0, 1.0] },
  },
  {
    id: "angle",
    name: "Drainage angle",
    region: "front",
    short: "Where fluid leaves the eye",
    body:
      "Where the cornea meets the iris is a narrow angle that holds the trabecular meshwork, a sponge-like filter. Clear fluid called aqueous humor drains through it into a small channel (Schlemm's canal) and back into the bloodstream.",
    facts: [
      { label: "Drains", value: "aqueous humor" },
      { label: "Key tissue", value: "trabecular meshwork" },
    ],
    glaucoma:
      "If fluid drains more slowly than it is made, eye pressure can rise. Many glaucoma treatments work by helping fluid leave through this area or another route.",
    ask: ["Is my drainage angle open or narrow?"],
    inside: true,
    view: { position: [-2.2, 1.1, 1.6], target: [0, 0.5, 1.0] },
  },
  {
    id: "ciliary",
    name: "Ciliary body",
    region: "middle",
    short: "Makes the eye's fluid and changes focus",
    body:
      "The ciliary body is a ring of tissue behind the iris. It produces aqueous humor, the fluid that nourishes the front of the eye. Its muscle pulls on tiny fibers (zonules) attached to the lens, changing the lens shape so you can focus up close.",
    facts: [
      { label: "Produces", value: "aqueous humor" },
      { label: "Connects to lens by", value: "zonules" },
    ],
    glaucoma:
      "Some glaucoma eye drops lower pressure by reducing how much fluid the ciliary body produces.",
    inside: true,
    view: { position: [-2.4, 1.5, 1.9], target: [0, 0.5, 0.85] },
  },
  {
    id: "lens",
    name: "Lens",
    region: "middle",
    short: "Flexible lens that fine-tunes focus",
    body:
      "Behind the pupil sits the lens. It changes shape to fine-tune focus between far and near. With age it stiffens, which is why reading glasses become common after about 40, and it can gradually cloud, which is called a cataract.",
    facts: [
      { label: "Width", value: "about 9–10 mm" },
      { label: "Thickness", value: "about 4 mm" },
      { label: "Focusing power", value: "about one-third of the eye's total" },
    ],
    inside: true,
    view: { position: [-2.6, 1.3, 2.4], target: [0, 0, 0.78] },
  },
  {
    id: "vitreous",
    name: "Vitreous",
    region: "middle",
    short: "Clear gel that fills the eye",
    body:
      "The vitreous is a clear gel, almost entirely water, that fills the space between the lens and the retina and helps the eye keep its shape. Small clumps in the gel cast shadows that people notice as floaters.",
    facts: [
      { label: "Share of eye volume", value: "about 80%" },
      { label: "Volume", value: "about 4 mL" },
    ],
    inside: true,
    view: { position: [-3.3, 2.2, 2.3], target: [0, 0, 0] },
  },
  {
    id: "sclera",
    name: "Sclera",
    region: "back",
    short: "Tough white outer wall",
    body:
      "The sclera is the white of the eye: a tough coat of collagen that protects the eye and anchors the muscles that move it. At the back, the optic nerve passes through a sieve-like part of the sclera called the lamina cribrosa.",
    facts: [
      { label: "Thickness", value: "about 0.3–1.0 mm" },
      { label: "Made of", value: "collagen fibers" },
    ],
    glaucoma:
      "Researchers think pressure-related stress where nerve fibers pass through the lamina cribrosa is one way glaucoma damage happens.",
    inside: false,
    view: { position: [3.7, 1.5, 3.3], target: [0, 0, 0] },
  },
  {
    id: "choroid",
    name: "Choroid",
    region: "back",
    short: "Blood-rich layer that feeds the retina",
    body:
      "Between the sclera and the retina is the choroid, a layer packed with blood vessels. It supplies oxygen and nutrients to the light-sensing cells in the outer retina.",
    facts: [{ label: "Role", value: "blood supply to the outer retina" }],
    inside: true,
    view: { position: [-3.0, 2.4, 1.4], target: [0, 0.15, -0.3] },
  },
  {
    id: "retina",
    name: "Retina",
    region: "back",
    short: "Light-sensing tissue lining the back",
    body:
      "The retina lines the inside back of the eye. Its rods and cones turn light into electrical signals. Layers of nerve cells process those signals, and the ganglion cells send them out through the optic nerve to the brain.",
    facts: [
      { label: "Rods", value: "about 120 million (dim light)" },
      { label: "Cones", value: "about 6 million (color, detail)" },
      { label: "Thickness", value: "mostly about 0.1–0.3 mm" },
    ],
    glaucoma:
      "Glaucoma damages retinal ganglion cells and their fibers. An OCT scan can measure the thickness of the nerve fiber layer they form.",
    ask: ["Has an OCT scan measured my nerve fiber layer?"],
    inside: true,
    view: { position: [-2.9, 2.3, 1.6], target: [0, 0.1, -0.4] },
  },
  {
    id: "macula",
    name: "Macula & fovea",
    region: "back",
    short: "Center of sharp, detailed vision",
    body:
      "The macula is a small area at the center of the retina responsible for sharp central vision, the vision you use to read and recognize faces. At its center, the fovea has the most tightly packed cones in the eye.",
    facts: [
      { label: "Macula width", value: "about 5.5 mm" },
      { label: "Fovea width", value: "about 1.5 mm" },
    ],
    glaucoma:
      "Glaucoma usually affects side vision first, so central vision can feel normal for a long time. Some OCT scans also measure ganglion cells around the macula.",
    inside: true,
    view: { position: [-1.35, 1.15, 0.85], target: [0.05, 0, -1.05] },
  },
  {
    id: "disc",
    name: "Optic disc & cup",
    region: "back",
    short: "Where nerve fibers leave the eye",
    body:
      "The optic disc is where about a million nerve fibers gather and exit the eye. It has no light-sensing cells, which creates a small blind spot that the brain fills in. In its center is a paler dip called the cup; the ring of tissue around it is the neuroretinal rim.",
    facts: [
      { label: "Disc width", value: "about 1.5–2 mm" },
      { label: "Cup-to-disc ratio", value: "often about 0.3, varies widely" },
      { label: "Cup ratio in this model", value: "0.3 (reference)" },
    ],
    glaucoma:
      "As glaucoma damages nerve fibers, the rim can thin and the cup can enlarge. Optometrists track the cup over time. A large cup alone does not mean someone has glaucoma; some healthy eyes naturally have large cups.",
    ask: ["What is my cup-to-disc ratio, and has it changed?"],
    inside: true,
    view: { position: [-1.3, 1.25, 0.75], target: [0.25, 0.03, -1.05] },
  },
  {
    id: "vessels",
    name: "Retinal blood vessels",
    region: "back",
    short: "Arteries and veins on the retina",
    body:
      "Retinal arteries (brighter, narrower) and veins (darker, wider) enter and leave through the optic disc and branch across the retina. The eye is the only place a clinician can look directly at blood vessels without surgery or a scan through skin.",
    facts: [
      { label: "Enter through", value: "the optic disc" },
      { label: "Artery-to-vein width", value: "about 2 : 3" },
    ],
    inside: true,
    view: { position: [-1.5, 1.4, 1.1], target: [0.05, 0.05, -0.95] },
  },
  {
    id: "nerve",
    name: "Optic nerve",
    region: "back",
    short: "Cable carrying vision to the brain",
    body:
      "The optic nerve is a bundle of about 1.2 million nerve fibers that carries visual signals from the retina to the brain. It leaves the back of the eye slightly toward the nose.",
    facts: [
      { label: "Nerve fibers", value: "about 1.2 million" },
      { label: "Diameter behind the eye", value: "about 3–4 mm" },
    ],
    glaucoma:
      "Glaucoma is a group of diseases that damage the optic nerve. Lost fibers do not grow back, but treatment can slow or help prevent further loss, which is why regular checkups and following a treatment plan matter.",
    ask: ["How often should my optic nerve be checked?"],
    inside: false,
    view: { position: [3.6, 1.5, -3.6], target: [0.4, 0, -1.4] },
  },
];

export const STRUCTURE_BY_ID = Object.fromEntries(STRUCTURES.map((s) => [s.id, s])) as Record<StructureId, Structure>;

export const DEFAULT_VIEW = { position: [-3.8, 1.9, 4.4] as Vec3, target: [0, 0, 0] as Vec3 };

export const REFERENCES = [
  { title: "National Eye Institute — 10 things you should know about glaucoma", url: "https://www.nei.nih.gov/about/news-and-events/news/10-things-you-should-know-about-glaucoma" },
  { title: "Glaucoma Research Foundation — Eye anatomy", url: "https://glaucoma.org/eye-anatomy/" },
];
