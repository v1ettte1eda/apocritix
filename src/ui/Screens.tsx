export type ScreenId = "home" | "overview" | "history" | "explore" | "glaucoma" | "conditions" | "whatif" | "body" | "ask" | "share" | "practice";

export const SCREENS: { id: ScreenId; label: string; phase: string; ready: boolean; plan: string; guardrail: string }[] = [
  { id: "overview", label: "Patient overview", phase: "Phase 4", ready: true, plan: "", guardrail: "" },
  { id: "history", label: "Visit history", phase: "Phase 4", ready: true, plan: "", guardrail: "" },
  { id: "explore", label: "Explore the eye", phase: "Phase 1", ready: true, plan: "", guardrail: "" },
  { id: "glaucoma", label: "Glaucoma", phase: "Phase 2", ready: true, plan: "", guardrail: "" },
  { id: "conditions", label: "More conditions", phase: "Phase 5", ready: true, plan: "", guardrail: "" },
  { id: "whatif", label: "What-if scenarios", phase: "Phase 2", ready: true, plan: "", guardrail: "" },
  { id: "body", label: "Eye & body", phase: "Phase 4", ready: true, plan: "", guardrail: "" },
  { id: "ask", label: "Ask about your eye", phase: "Phase 3", ready: true, plan: "", guardrail: "" },
  { id: "share", label: "Share with patient", phase: "Phase 4", ready: true, plan: "", guardrail: "" },
  { id: "practice", label: "Practice dashboard", phase: "Phase 5", ready: true, plan: "", guardrail: "" },
];

export default function ComingSoon({ screen, onExplore }: { screen: ScreenId; onExplore: () => void }) {
  const s = SCREENS.find((x) => x.id === screen)!;
  return (
    <section className="soon">
      <p className="eyebrow">{s.phase} · In development</p>
      <h1 className="soon__title">{s.label}</h1>
      <p className="soon__plan">{s.plan}</p>
      <div className="soon__guard">
        <h2>Safeguard</h2>
        <p>{s.guardrail}</p>
      </div>
      <button id="soon-explore" type="button" className="btn" onClick={onExplore}>
        Open the 3D eye
      </button>
    </section>
  );
}
