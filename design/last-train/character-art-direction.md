# The Last Train — character art direction (proposal, not approved)

Status: for approval. Nothing below is downloaded, integrated or published.

## 1. Where the current characters stand

Reviewed the seven passengers in-game at 23:05, 2:20, 3:36 and 3:41, from the overview and follow cameras plus close-ups.

| Problem | Why it happens (root cause, not a missing detail) |
|---|---|
| Mask-like faces | The head is a sphere pushed into shape by formulas, with features painted on. There is no sculpted face, so no forms flow into each other (brow → eye → cheek → mouth). |
| Odd head shapes | Every head comes from one deformation recipe with a few sliders. Changing a slider makes it look different, not designed. |
| Stiff bodies | Each body is rigid parts (thigh, shin, upper arm…) stacked at joints. There is no skinning, so shoulders, elbows, knees and hips never bend as flesh and cloth. That is the mannequin look. |
| Hands and silhouettes | The hands are a scaled sphere plus capsules. Clothes are painted onto the body shell, so a jacket has no thickness, lapels or folds. |
| Expressions | There are no facial bones or blend shapes, only a blink. |

**Verdict:** the procedural approach has hit its ceiling. More geometry won't fix the issues above, because they come from how the characters are built: rigid parts, a deformed sphere instead of a sculpt, and painted-on clothes. The goal needs properly modelled, skinned characters.

## 2. Options compared

| Option | Look | License | Fits our 7? | Verdict |
|---|---|---|---|---|
| **A. Current procedural** | Mannequin / mask | ours | yes | Ceiling reached |
| **B. MPFB (MakeHuman for Blender)**, then stylised in Blender | Clean human base; we push it stylised | Official position: exported characters and system assets are CC0. Plugin code is GPL, which doesn't apply to exports. | **Yes**. Ages 21–68, heavier or slimmer builds, Egyptian skin tones. CC0 suits, shirts and shoes. Glasses, brows, lashes. A game rig. | **Recommended base** |
| C. Quaternius Universal Base Characters | Attractive stylised (Fortnite-like) | CC0 | Partly. The free part is only 2 "superhero" bodies. The "regular" bodies are in the paid Source. All young, no clothes. | Good style, poor fit |
| D. Quaternius Universal Animation Library | Animations only | CC0 | Walk, idle, **sit**, plus 120 more on a universal humanoid rig | **Recommended for motion** |
| E. Mixamo | Semi-real | Free for games, but models must not be easily extractable. A web game serves its GLB files openly, so that's a risk. | partly | Avoid (license risk on the web) |
| F. Synty POLYGON / low-poly packs | Cheap low-poly | Paid EULA | partly | Avoid (the look you ruled out) |
| G. Commissioned artist | Best | Bespoke | yes | Best result, but costs money and time. Worth considering if the pilot falls short. |

## 3. Recommended direction: "stylised narrative realism"

References for feel only, not to copy: the warm painterly light and simplified, readable faces of modern narrative mystery games. Bodies keep natural human proportions, and faces are simplified rather than detailed.

**Faces**
- Sculpted, not formula-made. Slightly larger eyes, a simplified nose and lips, clean jaw lines, no pores.
- A hand-painted texture: soft colour zones (warm cheeks and nose, cooler jaw and eye sockets), with no noise.
- Eyes are the anchor: a clear iris, a catchlight, and lids that wrap the eye.
- A few facial blend shapes (blink, slight frown, small smile, mouth open for sleeping) to give clear expressions.

**Proportions and silhouettes (each character readable from the follow camera)**
- **Fouad:** around 55, heavy, broad chest and belly, short neck. Grey thinning hair, gold-rimmed glasses, moustache.
- **Rushdi:** around 55, the **same look** (grey hair, glasses, moustache) but slimmer, longer-necked and slightly stooped, with dark frames. The likeness between them stays a plot point, but the silhouettes differ.
- **Hossam:** 28, lean, longer legs, slicked black hair, stubble, camera on a strap.
- **Salwa:** 45, upright and composed, bob haircut, burgundy suit and skirt, doctor's bag.
- **Laila:** 21, slight build, teal hijab, cardigan and long skirt, book.
- **Fawkia:** 68, short and rounded, white tarha, black galabeya, basket, old watch.
- **Sabry:** 57, solid and upright, navy uniform with brass buttons, conductor's cap, moustache.

**Clothes (late-1990s Egypt, modelled with thickness and folds)**
- Real lapels, collars, cuffs and tie knots. Coats with hems that hang.
- A skirt that drapes over the knees when seated.
- Hijab and tarha modelled as cloth around the face and shoulders, not a shell.

**Materials**
- Skin: a stylised subsurface look (warm wrap lighting), roughness around 0.6.
- Fabric: wool and cotton with a soft sheen, a fine weave normal map and painted fold shading.
- Hair: card-based with a soft alpha.
- Every colour stays in the current palette, so the scene keeps its look.

**Animation**
- One continuous skinned body per character on a shared humanoid rig.
- Motion clips: idle breathing, walk, sit-down and seated idle (CC0 library), and a side-lying sleep pose. Blinks and small head turns layered on top.
- The game keeps its current positions and timing. Only the figure that moves changes.

## 4. Technical requirements

- **Tools:** Blender (free, GPL) plus the MPFB add-on (GPL code, CC0 assets). Clothes and fixes are done in Blender with scripts. Export is glTF (.glb) with meshopt compression.
- **Budget per character:** about 15–25k triangles, 1 skinned mesh plus hair and accessories, 1–2 textures at 1024 px. All seven come to about 3–5 MB compressed, loaded once.
- **Ghosts:** reuse the same models (cloned skeletons) with the current translucent witness-colour material.
- **Code:**
  - `people.ts` becomes a loader and animator. It keeps the same interface `scene.ts` uses today: `buildPerson`, poses, `setJacket` for the coat swaps at 2:42 and 3:00, `glow` for selection, and the props.
  - The story, puzzles, camera, train and positions stay untouched.
- **Licences:**
  - Record each asset's source and licence in `scenarios/last-train/client/art/LICENSES.md`.
  - All candidates are CC0 (MakeHuman system assets, Quaternius animations).

## 5. Proposed process (after approval)

1. **Pilot, one character: Rushdi.**
   - Build him fully (face, suit, glasses, sit, walk, sleep), in the game's own lighting and camera.
   - You compare the pilot with the current version side by side and approve or redirect before anything else.
2. Fouad next to Rushdi, to tune the likeness and the difference.
3. The other five.
4. QC every scene and time, check performance on a phone, then publish (only when you say so).
