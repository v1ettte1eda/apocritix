import { useEffect, useRef } from "react";
import { renderVision, SCENE_H, SCENE_W } from "./vision";

interface Props {
  stage: number;
  overlay?: boolean;
  label: string;
  sublabel?: string;
  tone?: "neutral" | "sim";
}

/** One panel of the side-by-side vision comparison. */
export default function VisionSim({ stage, overlay = false, label, sublabel, tone = "sim" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (ref.current) renderVision(ref.current, stage, overlay);
    });
    return () => cancelAnimationFrame(frame.current);
  }, [stage, overlay]);

  return (
    <figure className="vision">
      <canvas ref={ref} width={SCENE_W} height={SCENE_H} className="vision__canvas" role="img" aria-label={`${label}. ${sublabel ?? ""}`} />
      <figcaption className="vision__cap">
        <span className={`vision__label${tone === "sim" ? " vision__label--sim" : ""}`}>{label}</span>
        {sublabel && <span className="vision__sub">{sublabel}</span>}
      </figcaption>
    </figure>
  );
}
