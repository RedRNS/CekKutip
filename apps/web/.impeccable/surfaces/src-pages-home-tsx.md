---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: []
---

# Home (and the whole site): redesign to the owner's illustrated direction

Scope and mode: Persuade for the home hero, Operate for the checking tool and results, Read for How it works, About, Privacy. One visual world across all of them.

Audience, job, action: students about to submit; they must see within seconds what CekKutip does, then paste references and press Check. Proof is the tool itself plus the four verdict definitions; no invented proof.

## Direction contract

THESIS: A friendly, hand-painted reference desk instead of a grey tool shell. The page refuses the generic shadcn-zinc SaaS arrangement (small left-aligned h1, mono eyebrow, hairline cards) and says "painted by people who study", while the tool stays plain and exact.

OWN-WORLD: White ground, navy ink (#19345A brand, #151F2E text), gouache accents lifted from the art: teal-blue book cloth, coral, mustard, check-green. Serif display (Newsreader) for headlines, Manrope for UI. Pill buttons, 16-24px soft panels, hairline warm-grey rules, no gradients, no glass. Brush-edged illustrations on transparent ground carry the personality; the verdict colours are semantic and pair with the matching illustration.

STORY: A student lands, reads one centred line, sees the painted band of books and checked papers, understands "check my references", scrolls a few hundred pixels to the input, pastes, presses Check, reads four plain verdicts, and knows what to verify by hand.

FIRST VIEWPORT: Header row: speech-bubble-check logo + CekKutip left, five links centred, EN/ID, theme toggle and an outlined pill "Get Extension" right. Below: centred Newsreader h1 "Check references with confidence" at about 60px over two lines, a two-line Manrope subhead, one solid navy pill "Check references". The full-bleed painted band (hero-band.webp) closes the hero with its torn paper edge; the input panel begins immediately under it so its title is visible at 1280x800.

FORM: Owner-pinned from the supplied mockup and assets (not rolled). seed: none (pinned) - "Tolong redesign seluruh websitenya dong. Aku sudah berikan contoh dan juga seluruh assetnya".

Signature interaction: the Check pill scrolls to the tool and moves focus into the textarea; verdict legend items pair each verdict label with its painted scene.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Build path: code-led (no image generation available); the owner's mockup is the critique reference.
- Raster provenance: the 13 illustrations are the owner's supplied paintings (apps/web/src/assets/illustrations), cut from white with a local script; not generated here.
