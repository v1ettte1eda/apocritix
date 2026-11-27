# Recording a real human voice

The site reads text aloud with the device's most natural built-in voice. To use a real person's voice:

1. Record each line below as an MP3 (phone voice memo is fine; quiet room, about 15 cm from the mic).
2. Name each file `<id>.mp3` and put it in `public/narration/`.
3. Add each id to `public/narration/manifest.json`, e.g. `["intro", "hero", "journey-0"]`.

Listed recordings play automatically instead of the computer voice. Anything not recorded keeps using the built-in voice.

| id | What to read |
|---|---|
| intro | Welcome to Apocritix. We help patients see beyond the diagnosis, and truly understand their eyes. Take a look around. |
| journey-0 | This is a human eye. About 24 millimeters across. Everything you see starts here. |
| journey-1 | Light enters through the cornea and lens. Together they focus it onto the back of the eye. |
| journey-2 | The retina turns light into signals. About 1.2 million nerve fibers carry those signals to the brain. |
| journey-3 | They all leave through one spot: the optic disc. This is where glaucoma does its damage, slowly and without pain. |
| journey-4 | Maya's cup-to-disc ratio: 0.55. A larger cup can mean lost nerve fibers. Apocritix shows every patient their own result, in 3D. |
| hero, sec-problem, sec-vs, sec-how, sec-product, sec-practices, sec-team | The visible text of that section on the home page, top to bottom. |
