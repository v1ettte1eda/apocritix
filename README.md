# Apocritix

A software-only patient-education platform for eye care, built for the 2027 VSP Vision Innovation Challenge. An optometrist adds a visit's retinal photo and findings; the patient explores them on an interactive 3D eye, sees how glaucoma works, compares illustrative what-if scenarios, asks questions, and gets a personal take-home link.

**Educational demonstration only.** The patient (Maya Ortiz, 58) and all her data are fictional. Nothing in the app diagnoses, reads images, or predicts anyone's outcome.

See **DEPLOY.md** to put the site on your own domain.

## Run it

```bash
npm install
npm run dev        # local development at http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Stack: Vite, React 19, TypeScript, three.js, React Three Fiber, drei, postprocessing. All free and open source.

## Where every piece of content comes from

Every visual and number carries one of these labels:

| Label | Meaning |
| --- | --- |
| Uploaded image | A photo the optometrist chose. Shown as provided; never analyzed or turned into 3D. |
| Synthetic sample | An image the app draws for the demo, watermarked "not a real scan". |
| Clinician-entered | Values the optometrist typed. The app never infers or changes them. |
| Educational illustration | A general teaching model (the 3D eye, disc drawings, eye–body illustrations). |
| Hypothetical scenario | What-if comparisons for a typical person. Never a prediction. |

## Screens

- **Website** (home): hero, scroll-driven journey into the eye, problem stats with sources, before/after, features, practice value calculator (user's own estimates), team, guided demo.
- **Patient overview / optometrist workspace**: upload a retinal photo (drag-and-drop or file picker, resized in the browser, type and size checked) or load the synthetic sample; enter eye pressure, cup-to-disc ratio, OCT nerve fiber thickness and visual field. The results table, plain-language text, trends, disc illustration, 3D eye, assistant and take-home all update. The written assessment stays the optometrist's own.
- **Visit history**: five fictional visits on a timeline; compare any two with a before/after photo slider, a change table and notes; play through visits; upload a photo for any visit.
- **Explore the eye**: 13 structures, cutaway, collision-free labels, and the visit photo shown beside the model (never mapped onto it).
- **Glaucoma**: 3D optic nerve head by stage, cross-section, side-by-side vision, why loss starts at the edges, pressure-flow model (simplified Goldmann equation), treatment overview.
- **What-if**: treatment followed vs. missed, found early vs. late, and "Build your own" (pressure lowered, doses taken). A milestone card compares when each path reaches the moderate stage. Grounded in the Early Manifest Glaucoma Trial's population-level finding and labeled as a teaching simplification.
- **Eye & body**: diabetes, high blood pressure, raised pressure around the brain, and optic neuritis, each with an interactive body map, a retina illustration with a severity slider, what an eye exam can and can't do, urgent-care notes, and a source.
- **Ask about your eye**: see "Assistant" below.
- **Share with patient**: choose content, add a note, pick English or Spanish, create a link, copy or open it. The take-home page has an "In brief" summary, the visit photo, a read-aloud button and a language switch.

## Assistant: three labeled modes

1. **Live AI · Claude**: when hosted as a claude.ai artifact, answers come from Claude through the viewer's own claude.ai session (no API key in the page).
2. **Live AI · secure server**: deploy `api/assistant.ts` (for example on Vercel) and build with `VITE_ASSISTANT_URL=/api/assistant`. The Anthropic API key lives only in the server environment (`ANTHROPIC_API_KEY`); the server adds the assistant rules itself, answers safety questions with fixed text without calling the model, and limits request size. See `.env.example`.
3. **Demo mode · no live AI**: 17 reviewed answers matched to the question, with follow-up handling. Clearly labeled.

In every mode, questions about stopping or changing treatment, diagnosis, or emergency symptoms get fixed, reviewed replies and are never sent to a model.

## Share links

- **Personal links** (`#p-<id>`) save a fictional share record in the claude.ai artifact database and open a patient-only view with that note, language, findings and photo. They need the claude.ai-hosted version, and the person opening them must be signed in to claude.ai.
- **Demo link** (`#patient`) always works anywhere and opens the standard demo take-home.
- A production version would deliver links through a practice's patient portal or a HIPAA-compliant backend, with consent.

## Guided demo (about 2 minutes)

Nine steps, autoplay or manual: workspace → add sample photo → findings typed in live → personalized 3D eye with photo → visit history playback → build-your-own what-if → assistant question → create share link and open the patient's take-home → wrap-up. Start it from the home page or the "Guided demo" button.

## Needs real-world validation before use with patients

- All educational text and the eye–body content need review by a licensed optometrist.
- Spanish translations need a qualified medical translator.
- Status colors use simplified demo rules, not clinical criteria.
- What-if curves are illustrative, not fitted to data.
- Real patient data would need HIPAA-compliant hosting, authentication, consent and audit logging; the demo keeps images only in the browser tab.

## Project layout

```
api/assistant.ts          optional secure AI backend (serverless)
src/App.tsx               shell, routing, guided demo, shared-link handling
src/screens/              Home, Overview, ExamEntry, History, Glaucoma, WhatIf, Body, Ask, Share, Journey, ValueCalc
src/eye/                  3D eye, labels, hero and journey scenes, fundus and synthetic photo painters
src/glaucoma/, src/sim/   optic nerve head, pressure flow, vision simulation
src/data/                 fictional patient, live exam store, answers, AI modes and rules, sharing, translations
src/ui/                   controls, provenance labels, tour, panels
```

## Updating the live site

Every push to `main` on GitHub redeploys apocritix.com automatically through Vercel.
