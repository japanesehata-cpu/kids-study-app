#!/usr/bin/env python3
"""The prompts for the pictures drawn for this app. Writes them into a folder, together with
jobs.txt: one line per picture, "<picture><TAB><command>". Run the commands one at a time with
pauses (docs/development-guidelines.md), look at every picture, and give the good ones to
prepare_pictures.py.

The style is that of soup/scripts/friend_prompts.py, word for word, so that these animals fit
in with the nine that come from there. A picture that turns out badly gets another seed;
everything else stays, or the style drifts.

Usage: python3 letter-zoo/scripts/picture_prompts.py <folder>
Requires mflux with the Krea 2 Turbo model for the commands.
"""
import sys
from pathlib import Path

SEED = 21
OTHER_SEEDS = {'crab': 34}
STYLE = ("Drawn in a cute Japanese kawaii picture-book illustration style: clean uniform medium-thin warm cocoa-brown outlines, "
 "soft cel shading with one gentle shadow tone under the chin and on the limbs. Large human-like anime eyes with white sclera clearly visible on the outer side of each iris; "
 "each big round iris is dark brown at the top and lighter caramel brown at the bottom, one round white highlight at the upper left and a tiny caramel dot at the lower right, "
 "a thick curved brown upper eyelid line with two or three short eyelashes at the outer corner. ")
CHEEK = "Soft peach-pink blurred blush on the cheeks with three tiny diagonal strokes. "
BODY = ("Tiny short curved eyebrows. Open happy smiling mouth with a pink tongue, outlined in brown. " + CHEEK +
 "Chibi proportions, big round head, small chubby body, short legs, full body, standing, front view, arms slightly open. No clothes, no accessories, no collar. ")
GREEN = "Centered with margin, flat solid pure green #00FF00 background, no green anywhere on the character, no shadow on the ground, no text."
MAGENTA = "Centered with margin, flat solid pure magenta #FF00FF background, no magenta anywhere on the character, no shadow on the ground, no text."
B = "a plain cream-white oval belly."
ANIMALS = {
 "pig": f"A cute baby pig with plain soft pastel pink skin on the whole head and body, a round slightly darker pink snout with two small nostrils, small folded triangular pink ears, small pink arms and hooves, a tiny curly tail at the side, {B}",
 "cow": "A cute baby cow with plain cream-white fur, one soft brown patch around one ear and one soft brown patch on the side of the body, two tiny round pale yellow horns, floppy ears at the sides of the head, a wide pale pink muzzle, small brown hooves, a thin tail with a brown tuft.",
 "fox": "A cute baby fox with soft orange fur, cream-white cheeks and muzzle, large pointed orange ears with dark brown tips, dark brown arms and feet, one big fluffy orange tail with a cream-white tip behind the body, a tiny black-brown nose, " + B,
 "bee": "A cute round baby honey bee standing on two legs, a plain soft yellow head, two short dark brown antennae with round tips, a chubby yellow body with two wide dark brown stripes, two small rounded translucent pale blue wings on the back, tiny yellow arms and feet, no nose.",
 "hen": "A cute round mother hen with plain cream-white feathers, a small soft red comb on top of the head, a tiny closed orange beak between the eyes with a small red wattle right below it, cream-white wings held slightly open like arms, small orange feet, a short tail.",
 "duck": "A cute round baby duck with plain soft white feathers, a wide flat rounded bright orange duck bill between the eyes, small white wings held slightly open like arms, orange webbed feet, a tiny curled feather tuft on top of the head, a short tail.",
 "deer": f"A cute baby fawn with soft caramel-brown fur, a few small round cream-white spots on the forehead and on the arms, two short rounded cream-colored antlers on top of the head, leaf-shaped ears pointing sideways, a small dark brown nose, dark brown hooves, {B}",
 "goat": "A cute baby goat with plain cream-white fur, two short curved pale brown horns on top of the head, long ears hanging sideways, a small tuft of beard under the chin, a small pink nose, light brown hooves, a tiny tail.",
 "seal": "A cute chubby baby harp seal sitting upright, seen from the front, plain pale blue-grey smooth fur, very round head without ears, a tiny dark brown nose with three short whiskers on each side, two short flippers held slightly open like arms, a small split tail flipper at the bottom instead of legs, a plain white oval belly.",
 "crab": "A cute round chubby baby crab character, one big round plain soft coral-red ball that is head and body in one, with a smooth bare top, exactly two eyes, both large and in the middle of the face, no eye stalks, no antennae, a pale peach lower face, two big rounded coral-red claws held up at the sides, three short little coral-red legs on each side at the bottom, no nose, no hair, no ears.",
 "panda": "A cute baby panda with plain white fur on the face and belly, soft dark brown round ears, soft dark brown rounded patches around both eyes with the white of the eyes clearly visible inside the patches, soft dark brown arms and legs, a tiny dark brown nose.",
 "koala": f"A cute baby koala with plain soft blue-grey fur, very large round fluffy grey ears with pale pink inside, a big oval dark brown nose in the middle of the face, {B}",
 "tiger": f"A cute baby tiger with soft orange-yellow fur, three short dark brown stripes on the forehead, two short dark brown stripes on each cheek side and on the arms, small round ears, cream-white muzzle, a small pink nose, a striped tail at the side, {B}",
 "zebra": "A cute baby zebra standing on two legs with plain white fur, a few wide soft dark brown stripes on the head sides, arms and body, a short upright dark brown mane, pointed ears, a pale grey muzzle, dark brown hooves, a thin tail with a dark brown tuft.",
}
# Green itself, so it stands in front of magenta.
FROG = "A cute round baby frog with plain soft pastel green smooth skin, the head round with the two big eyes set in two small round bumps on top, no eyebrows, no nose, short chubby green arms and legs, a plain pale cream oval belly."

SCENE = ("Drawn in a cute Japanese kawaii picture-book illustration style with soft pastel colors and low contrast, clean thin warm brown outlines, gentle flat shading. "
 "Portrait background for a phone game, without any animals, without any people, without any text or signs. ")
FLOOR = " The lower 60 percent of the picture is {ground}, wide, flat, open and completely empty, seen slightly from above."
PLACES = {
 "garden": SCENE + "A sunny flower garden: pale blue sky with two small round clouds, a low white picket fence and round bushes with pink and white flowers in the distance." + FLOOR.format(ground="a pale mint-green lawn"),
 "farm": SCENE + "A sunny little farm: pale blue sky with two small round clouds, a small pink-red barn with a white door far away, a low wooden fence and soft rolling hills in the distance." + FLOOR.format(ground="a pale yellow-green pasture"),
 "forest": SCENE + "A friendly forest clearing: round fluffy pastel green trees with a few pink ones, soft light between them, small white mushrooms at the foot of the trees in the distance." + FLOOR.format(ground="a pale green mossy clearing"),
 "water": SCENE + "A bright waterside: pale blue sky, a calm light aqua-blue lake with small ripples, round grey stones and a few reeds in the distance." + FLOOR.format(ground="a pale cream-colored sandy beach"),
 "savanna": SCENE + "A warm wide savanna: pale peach and light blue sky, two flat round-topped acacia trees and low round rocks far away." + FLOOR.format(ground="a pale golden-yellow grassland"),
}

here = Path(sys.argv[1]).resolve()
here.mkdir(parents=True, exist_ok=True)
pictures = {f"a-{name}": (f"{STYLE}{text} {BODY}{GREEN}", (576, 768)) for name, text in ANIMALS.items()}
pictures["a-frog"] = (f"{STYLE}{FROG} {BODY.replace('Tiny short curved eyebrows. ', '')}{MAGENTA}", (576, 768))
pictures |= {f"p-{name}": (text, (576, 1024)) for name, text in PLACES.items()}
jobs = []
for name, (text, (width, height)) in pictures.items():
    prompt, picture = here / f"{name}.txt", here / f"{name}.png"
    prompt.write_text(text)
    jobs.append(f"{picture}\tHF_HUB_OFFLINE=1 mflux-generate-krea2 --model krea/Krea-2-Turbo -q 8 --prompt-file {prompt} --width {width} --height {height} "
                f"--steps 8 --seed {OTHER_SEEDS.get(name[2:], SEED)} --output {picture} > {here}/{name}.log 2>&1")
(here / "jobs.txt").write_text("\n".join(jobs) + "\n")
