# English interface and Tuta update

- English remains the default for new installations; the existing language toggle is retained. The 20 game types have localized prompts, answers, numeric notation and feedback, and the English letter exercises use A–Z. All nine curriculum models (126 activities) have English translations. New lesson generation receives the selected language. Existing custom saved activities remain in their original language.
- Tuta's animation is opt-in on game screens; menus, the home page, library, saved list and sound settings use a static character. Each game gets a unique costume color, themed garment detail and accessory, using the original character artwork.
- Dinosaur game HTML supports English and Arabic instead of Spanish, with matching speech and error recognition.
- Local validation: TypeScript/TSX syntax parsed without errors; embedded JavaScript syntax checked; 10,000 generated English questions sampled across 20 games and five levels, with no Arabic characters in prompts/display text/answer labels and exactly one correct answer per question. Added regression tests. A complete Expo build/device test was not performed because the archive did not include installed dependencies.
- The legacy standalone preview HTML files are preserved as historical snapshots; the Expo application source and embedded dinosaur game are the updated entry points.

Run locally using the project's documented commands (`pnpm install`, then `pnpm check`, `pnpm test`, `pnpm dev:metro`).
