# Stash — Idea Box

A lightweight parking lot for raw feature ideas, UX experiments, and playful VFX concepts before they graduate into a milestone or `BLUEPRINT.md`.

---

## Workbench & Cards

- ~~**Card Notes & Standalone Note Cards**~~ *(Shipped in `v1.29.0` — dedicated `cardNote` Markdown popovers on link cards + hover-expanding standalone `kind: 'note'` cards with interactive checklists, DnD, Details view, and Side Panel support.)*

---

## VFX, Audio & Themes

- **Dinosaur Claws Drop Animation (Arcade VFX Pack)**
  - On card drop (mouse click release), tiny dinosaur hands / claws emerge from underneath the target card slot, grab the card edges, and pull it firmly down into place.
  - Natural fit as an opt-in modular pack under `src/lib/vfx/packs/` using the existing `'floor'` / `'air'` `VfxCanvas` passes and `[data-vfx-occluder="true"]` card clipping.

---

## Quick Wins

*(Drop small polish or quality-of-life ideas here.)*

---

## Parked / Later

- **Opt-in External Handoffs / ADOS Bridge** — Additive outbound webhook / local endpoint connector (tracked in [BLUEPRINT.md](./BLUEPRINT.md#6-future-integration-seam-ados--external-handoffs)).
