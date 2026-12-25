#!/usr/bin/env python3
"""The prompts for the pictures of the friends and of what the animals like. Writes them into a folder, together with
jobs.txt: one line per picture, "<picture><TAB><command>". Run the commands one at a time with
pauses (docs/development-guidelines.md), look at every picture, and give the good ones to
prepare_friends.py.

The animals come in white with pale blue limbs and a pink belly, so that the game can colour them.
A picture that turns out badly gets another seed; everything else stays, or the style drifts.

Usage: python3 soup/scripts/friend_prompts.py <folder>
Requires mflux with the Krea 2 Turbo model for the commands.
"""
import sys
from pathlib import Path

SEED = 21
OTHER_SEEDS = {"chick": 34, "dragon": 34, "strawberry": 34, "bubble": 55, "penguin": 34}
STYLE = ("Drawn in a cute Japanese kawaii picture-book illustration style: clean uniform medium-thin warm cocoa-brown outlines, "
 "soft cel shading with one gentle shadow tone under the chin and on the limbs. Large human-like anime eyes with white sclera clearly visible on the outer side of each iris; "
 "each big round iris is dark brown at the top and lighter caramel brown at the bottom, one round white highlight at the upper left and a tiny caramel dot at the lower right, "
 "a thick curved brown upper eyelid line with two or three short eyelashes at the outer corner. ")
CHEEK = "Soft peach-pink blurred blush on the cheeks with three tiny diagonal strokes. "
END = "Centered with margin, flat solid pure green #00FF00 background, no green anywhere on the character, no shadow on the ground, no text."
ANIMAL = STYLE + "Tiny short curved eyebrows. Open happy smiling mouth with a pink tongue, outlined in brown. " + CHEEK + ("Chibi proportions, big round head, small chubby body, short legs, full body, standing, front view, arms slightly open. "
 "No clothes, no accessories, no collar. ") + END
PERSON = STYLE + "Open happy smiling D-shaped mouth with a pink tongue, tiny nose. " + CHEEK + ("Chibi proportions, very big round head, small body, short legs, full body, standing, front view, both arms happily open. "
 "Pastel colors, modest storybook costume. ") + END
W = "with plain white fur on the whole head and body"
L = "a plain pale pink oval belly."
animals = {
 "rabbit": f"A cute baby rabbit {W}, long upright pale sky-blue ears, pale sky-blue arms and feet, {L}",
 "penguin": f"A cute round baby penguin {W.replace('fur','feathers')}, plain wide white face of one single color, a pale sky-blue cap of feathers only on the very top and back of the head with one small point between the eyebrows, a tiny simple orange beak between the eyes, smooth plain white chin and chest, pale sky-blue flippers, small orange feet, {L}",
 "owl": f"A cute baby owl {W.replace('fur','feathers')}, completely plain smooth white face and forehead without any lines or markings, two small pale sky-blue pointed ear tufts, pale sky-blue wings held slightly open like arms, a very small closed orange beak, small orange feet, {L}",
 "squirrel": f"A cute baby squirrel {W}, plain face without patches, small pale sky-blue ears, pale sky-blue arms and feet, one big fluffy curled pale sky-blue tail behind the body, {L}",
 "lion": f"A cute baby lion cub {W}, plain face, a big round fluffy pale sky-blue mane all around the head, small round pale sky-blue ears, pale sky-blue arms and feet, a thin tail with a pale sky-blue tuft, {L}",
 "kitten": f"A cute kitten {W}, plain face without patches, small pointed pale sky-blue ears, pale sky-blue arms and feet and curled tail, tiny whiskers, {L}",
 "chick": f"A cute round baby chick {W.replace('fur','feathers')}, plain face of one single color, a tiny simple closed orange triangle beak between the eyes and a small smile, smooth plain white chin and chest, a small pale sky-blue feather tuft on top of the head, tiny pale sky-blue wings, small orange feet, {L}",
 "sheep": f"A cute baby lamb with a plain white face, big fluffy cloud-like curly white wool on top of the head and on the body, drooping pale sky-blue ears, pale sky-blue arms and feet, {L}",
 "dragon": f"A cute chubby baby dragon seen exactly from the front, perfectly symmetrical head, with plain smooth white skin on the whole head and body, smooth round cheeks, no wings, two small rounded pale sky-blue horns on top of the head and one small rounded pale sky-blue spike between them, pale sky-blue arms and feet, a short thick pale sky-blue tail at the side, {L}",
 "bear": f"A cute teddy bear cub {W}, plain face without eye patches, small round pale sky-blue ears, pale sky-blue arms and feet, a small brown nose, {L}",
 "unicorn": f"A cute baby unicorn standing on two legs {W}, a short golden spiral horn, small pale sky-blue ears, a fluffy pale sky-blue mane, pale sky-blue arms and feet, {L}",
 "puppy": f"A cute puppy {W}, plain face without patches, floppy hanging pale sky-blue ears, pale sky-blue arms and feet, a small wagging pale sky-blue tail, a small brown nose, {L}",
}
specials = {
 "strawberry": "A tiny strawberry fairy girl with white sclera in both eyes and warm caramel-brown irises, long light honey-blond hair in two low braids, a small white flower headband with two little red strawberries on it, a puffy dress shaped like a big red strawberry with small cream seeds and white frills, a white apron collar, small translucent pink fairy wings, white shoes.",
 "drop": "A little mermaid princess girl with long wavy aqua-blue hair, a small pearl tiara with a water drop gem, a frilly pale blue blouse with puffed sleeves, and one plump aqua-blue fish tail instead of legs.",
 "star": "A little star wizard girl with short lavender hair, a big soft yellow and navy-blue wizard hat covered in gold stars, a navy-blue star cape over a pale yellow dress, holding a gold star wand, little boots.",
 "flower": "A tiny flower fairy girl with peach-orange braided hair, a crown of pink and white flowers, a dress made of layered pink flower petals, small translucent pink fairy wings, pink ballet flats.",
 "crown": "A little princess girl with golden curly hair, a big golden crown with pink heart gems, a long puffy pink royal ball gown with white frills and a gold heart brooch, pink shoes.",
 "ribbon": "A little ballerina girl with pink hair in a round bun tied with a large pink ribbon, a pink ballet tutu with a big ribbon bow at the waist, pink ribbon ballet shoes.",
 "lemon": "A tiny sunshine fairy girl with bright lemon-yellow curly hair, a headband with smiling golden sun rays, a puffy lemon-yellow dress shaped like a lemon slice skirt, small translucent yellow fairy wings, yellow shoes.",
 "bubble": "A little bubble fairy girl with long wavy lavender hair, a headband with three round shiny soap bubbles, a frilly pale aqua-blue dress with puffy sleeves and big round soap bubbles on the skirt, small translucent pale blue fairy wings, aqua-blue shoes.",
 "wings": "A little angel girl with soft blond wavy hair, a floating golden halo, big fluffy white feather wings, a simple white dress with pale blue ribbons, white sandals.",
 "grape": "A little good witch girl with long purple hair, a big purple witch hat decorated with a bunch of round purple grapes, a purple and lilac puffy dress, holding a small wooden wand, purple boots.",
 "rainbow": "A little rainbow queen girl with long wavy hair in pastel pink, yellow and blue streaks, a tall golden crown with a small rainbow on it, a big ball gown with pastel rainbow stripes of pink, orange, yellow, blue and purple, a white cape.",
 "shoes": "A tiny shoemaker elf child with short brown hair and pointed ears, a tall pointed red cap, a cream shirt with a brown leather apron, red trousers, big shiny red shoes with golden buckles, holding one small red shoe.",
}
TREAT = ("One single object, large and centered with a small margin, chunky simple rounded shape that a small child knows at once. "
 "Cute Japanese kawaii picture-book sticker illustration: medium-thin outline in a darker shade of its own color, soft pastel colors, gentle soft shading, "
 "one glossy white highlight at the upper left. No face, no eyes, no hands, no text, no shadow on the ground, nothing else in the picture. ")
GREEN = "Flat solid pure green #00FF00 background, no green on the object."
treats = {
 "carrot": f"A short plump orange carrot with a small tuft of soft green leaves on top, standing slightly tilted. {TREAT.replace('sticker ', '')}No white border. Flat solid pure magenta #FF00FF background, no pink on the object.",
 "egg": f"A plain smooth cream-white hen's egg standing upright. {TREAT}{GREEN}",
 "honey": f"A round golden-yellow honey pot with a wide opening, thick golden honey dripping over its rim, and a wooden honey dipper standing in it. {TREAT}{GREEN}",
 "fish": f"A whole plump light-blue fish seen from the side, with a rounded tail and fins and a simple dot eye. {TREAT.replace('No face, no eyes, no hands', 'No hands')}{GREEN}",
 "bone": f"A classic thick cream-white dog bone with two round knobs at each end, lying diagonally. {TREAT}{GREEN}",
 "acorn": f"A plump shiny brown acorn with a darker brown textured cap and a short stem, standing upright. {TREAT}{GREEN}",
 "ice": f"A chunky translucent pale-blue ice cube with rounded corners seen slightly from above. {TREAT}{GREEN}",
 "yarn": f"A round ball of soft pink knitting yarn with clearly visible wound threads and one loose curly thread end. {TREAT}{GREEN}",
 "meat": f"A cartoon chunk of roasted reddish-brown meat on a bone, the thick white bone sticking out at both sides. {TREAT}{GREEN}",
 "moon": f"A plump golden-yellow crescent moon. {TREAT}{GREEN}",
 "candy": f"A round swirl lollipop with pastel pink, yellow, sky-blue and lavender rainbow stripes on a short white stick. {TREAT}{GREEN}",
 "flame": f"A round plump flame, orange-red outside and bright yellow inside, with three soft tips. {TREAT}{GREEN}",
}
here = Path(sys.argv[1]).resolve()
here.mkdir(parents=True, exist_ok=True)
jobs = []
for kind, group, tail, size in (("a", animals, ANIMAL, (576, 768)), ("s", specials, PERSON, (576, 768)), ("t", treats, "", (512, 512))):
    for name, text in group.items():
        p = here / f"{kind}-{name}.txt"; p.write_text(f"{text} {tail}".strip())
        o = here / f"{kind}-{name}.png"
        jobs.append(f"{o}\tHF_HUB_OFFLINE=1 mflux-generate-krea2 --model krea/Krea-2-Turbo -q 8 --prompt-file {p} --width {size[0]} --height {size[1]} --steps 8 --seed {OTHER_SEEDS.get(name, SEED)} --output {o} > {here}/{kind}-{name}.log 2>&1")
(here / "jobs.txt").write_text("\n".join(jobs) + "\n")
