#!/usr/bin/env python3
"""The prompts for the pictures drawn for this app. Writes them into a folder, together with
jobs.txt: one line per picture, "<picture><TAB><command>". Run the commands one at a time with
pauses (docs/development-guidelines.md), look at every picture, and give the good ones to
prepare_pictures.py.

The animals keep their real bodies, with a sweet face. A picture that turns out badly gets
another seed or a clearer description; the style stays word for word, or it drifts.

Usage: python3 letter-zoo/scripts/picture_prompts.py <folder> [names of pictures]
Requires mflux with the Krea 2 Turbo model for the commands.
"""
import sys
from pathlib import Path

SEED = 21
OTHER_SEEDS = {}
STYLE = ("A cute Japanese picture-book illustration of a baby animal that keeps its true natural body: the right number of legs, the right shape, a natural animal pose, not standing like a person, no human arms or hands. "
 "Clean uniform medium-thin warm cocoa-brown outlines, bright soft pastel colors, simple smooth surfaces with one gentle shadow tone. Soft, rounded and chubby, the head clearly larger than in nature. "
 "Big round sparkling dark-brown eyes with a large white highlight at the upper left and a caramel-brown glow at the bottom, no eyelashes, soft peach-pink blush on both cheeks, a small sweet smile. No clothes. ")
# Told to have a sweet face, these got a second one on top of their own.
SMALL_ONES = {'ant', 'ladybug', 'beetle', 'firefly', 'cicada', 'shrimp', 'snail', 'spider'}
SMALL_STYLE = ("A cute Japanese picture-book illustration of a small creature that keeps its true natural body: the right number of legs, the right shape, a natural pose. "
 "Clean uniform medium-thin warm cocoa-brown outlines, bright soft colors, simple smooth surfaces with one gentle shadow tone. Soft and rounded, the head a little larger than in nature. "
 "It has only one head and only its own two eyes, in their natural place, drawn large, round and shiny dark brown with a white highlight. The head keeps its natural color: no white face, no human-like face, no second face, no nose. "
 "A tiny gentle smile and a faint pink blush. No clothes. ")
GROUNDS = {'green': '#00FF00', 'magenta': '#FF00FF'}
GROUND = (" The whole animal is visible, centered with margin, on a flat solid pure {0} {1} background, no {0} on the animal, no ground, no plants, no shadow on the ground, no text.")
# Green themselves, so they stand in front of magenta.
GREEN_ONES = {'frog', 'mantis', 'chameleon', 'crocodile', 'turtle', 'lizard', 'snake'}
# The snail came with eyes on its face as well: in art/ they are moved to the tips of the stalks.
ANIMALS = {
 "cat": "an orange tabby cat sitting on its haunches, seen from the front at a slight angle, front paws together on the floor, the long tail curled around the side, pointed ears, whiskers, cream-white chest.",
 "dog": "a brown and white puppy sitting on its haunches, seen from the front at a slight angle, floppy brown ears, a dark brown nose, cream-white muzzle and chest, front paws together on the floor, a short tail visible at the side.",
 "rabbit": "a light brown rabbit crouching on all fours, seen from the side at a slight angle, very long upright ears with pink inside, a tiny pink nose, big hind legs tucked under the round body, a fluffy white round tail.",
 "chick": "a fluffy round bright yellow baby chick standing on two thin orange bird legs with three toes, seen from the side at a slight angle, a tiny orange pointed beak, one tiny wing folded at its side.",
 "bee": "a honey bee seen from the side at a slight angle, flying, a fuzzy golden thorax, a pointed abdomen with black and golden stripes, two pairs of clear pale-blue wings, six thin black legs, two bent antennae, large dark oval eyes.",
 "ant": "a glossy dark chocolate-brown, almost black ant seen from the side, walking. Its body has three clearly separate parts: a round head with a simple smooth face, a small thorax, and a big oval shiny abdomen. Exactly six thin jointed legs, all attached to the thorax, three on each side. Two bent antennae. The whole body is very dark brown.",
 "ladybug": "a ladybug crawling, seen from the side: a big smooth shiny domed bright red shell with round black spots and one line down its middle, a round smooth black head in front with a simple sweet face of two big round eyes with white rims, two short antennae, exactly six short thin black legs, three on each side.",
 "mouse": "a small light grey mouse on all four paws, seen from the side at a slight angle, big round thin pink ears, a pointed snout with a pink nose and whiskers, a very long thin bare pink tail.",
 "sparrow": "a small round tree sparrow standing on two thin legs, seen from the side, a chestnut-brown cap, white cheeks with one black spot, a short thick dark beak, brown wings with black streaks, a pale cream belly, a short tail.",
 "swallow": "a barn swallow flying, seen from the side at a slight angle, glossy dark blue back and long pointed wings spread out, a rust-red throat and forehead, a cream-white belly, a long deeply forked tail.",
 "pig": "a pink piglet standing on all four short legs, seen from the side at a slight angle, a round flat snout with two nostrils, pointed ears flopping forward, small split hooves, a curly tail.",
 "cow": "a black and white dairy cow calf standing on all four legs, seen from the side at a slight angle, a wide pink muzzle, ears at the sides of the head, two tiny horns, split hooves, a thin tail with a tuft.",
 "goat": "a white goat standing on all four legs, seen from the side at a slight angle, two backward curved horns, a little beard under the chin, long ears sticking out sideways, split hooves, a short upright tail.",
 "sheep": "a sheep standing on all four thin legs, seen from the side at a slight angle, a big round body of fluffy curly cream-white wool, a smooth pale beige face, ears sticking out sideways, small dark hooves.",
 "hen": "a white hen standing on two yellow bird legs, seen from the side, a red comb on the head, a red wattle under the short yellow beak, folded wings, a plump round body, an upright fan-shaped tail.",
 "horse": "a chestnut-brown foal standing on all four long legs, seen from the side at a slight angle, a long face with a white stripe, a dark brown flowing mane and tail, upright ears, round dark hooves.",
 "donkey": "a grey donkey standing on all four legs, seen from the side at a slight angle, very long upright ears, a pale cream muzzle and belly, a short dark upright mane, a thin tail with a dark tuft.",
 "alpaca": "a cream-white alpaca standing on all four legs, seen from the side at a slight angle, a long upright fluffy neck, a big fluffy tuft of wool on the head, short spear-shaped ears, a very woolly body.",
 "mole": "a dark grey-brown mole crawling on all four legs, seen from the side at a slight angle, a cylinder-shaped velvety body, a long pointed bare pink snout, very small eyes, no visible ears, two huge broad pink digging front paws with long claws, a short tail.",
 "crow": "a glossy black crow standing on two black legs, seen from the side, a big strong black beak, folded black wings with a soft blue shine, a straight black tail.",
 "bear": "a brown bear cub standing on all four strong legs, seen from the side at a slight angle, small round ears, a lighter muzzle with a black nose, thick shaggy brown fur, big paws with short claws, a tiny tail.",
 "deer": "a young spotted deer standing on all four slender legs, seen from the side at a slight angle, two branched antlers, reddish-brown fur with white spots on the back, large leaf-shaped ears, a white belly, a short white tail.",
 "fox": "a red fox sitting on its haunches, seen from the side at a slight angle, a narrow pointed muzzle, large pointed ears with black backs, white cheeks and chest, black-brown lower legs, a very big bushy tail with a white tip.",
 "owl": "a brown owl perched upright, seen from the front, a round head with a pale heart-shaped face disc and two ear tufts, a small hooked beak, folded speckled brown wings, a cream breast with brown streaks, feathered feet with claws.",
 "panda": "a giant panda sitting on its bottom, seen from the front at a slight angle, black round ears, black patches around the eyes with a small ring of white around each eye, black arms, shoulders and legs, a white head and belly.",
 "squirrel": "a reddish-brown squirrel sitting on its hind legs, seen from the side, holding one acorn with its two front paws at its mouth, tufted ears, a cream-white belly, a huge bushy tail curling up over its back.",
 "raccoon": "a grey raccoon on all four legs, seen from the side at a slight angle, a black mask across the eyes with white fur above and below it, a pointed muzzle, small round ears with white edges, a thick bushy tail with black and pale grey rings.",
 "wolf": "a grey wolf standing on all four long legs, seen from the side at a slight angle, a long muzzle, upright pointed ears, thick grey fur with a pale cream face, chest and legs, a bushy hanging tail.",
 "boar": "a dark brown wild boar standing on all four short legs, seen from the side, a long snout with a flat round nose, two small white tusks curving up, a bristly dark mane along the back, small pointed ears, split hooves.",
 "bat": "a brown bat flying, seen from the front, both large thin dark-brown skin wings spread wide with visible finger bones and scalloped lower edges, big pointed ears, a small furry body, tiny feet.",
 "duck": "a white duck standing on two orange legs with webbed feet, seen from the side, a flat broad orange bill, a long curved neck, folded white wings, a small curled tail feather.",
 "frog": "a bright green tree frog sitting in a crouch, seen from the front at a slight angle, two big bulging eyes on top of the head, a wide mouth, folded strong hind legs, front feet with round toe pads, a pale cream belly.",
 "crab": "a red shore crab seen from the front and slightly from above, a wide flat oval shell much wider than it is high, two small black eyes on short stalks at the front edge of the shell, two big strong pincers held in front, and exactly four thin jointed pointed walking legs on each side spread out sideways.",
 "turtle": "a pond turtle walking on all four legs, seen from the side at a slight angle, a domed olive-brown shell with a clear pattern of plates, a green stretched-out neck and head, short scaly green legs with claws, a small pointed tail.",
 "otter": "a brown river otter standing on all four short legs, seen from the side at a slight angle, a long sleek body, a broad flat head with tiny round ears, whiskers, a cream throat and chest, webbed paws, a long thick tapering tail.",
 "crane": "a red-crowned crane standing on two very long thin dark legs, seen from the side, white body feathers, a very long black and white neck, a red spot on top of the head, a long thin pointed beak, black tail feathers.",
 "flamingo": "a pink flamingo standing on one very long thin pink leg with the other leg folded, seen from the side, a very long S-curved neck, a thick bent-down beak with a black tip, a pink feathered body.",
 "pelican": "a white pelican standing on two short orange webbed feet, seen from the side, a very long straight beak with a huge hanging yellow-orange throat pouch, a curved neck, folded white wings with black tips.",
 "carp": "a koi carp swimming, seen from the side: a long slender torpedo-shaped fish body, white with orange-red patches, neat scales, two pairs of short whiskers at the small mouth, one long low fin along the back, small side fins, a short forked tail fin, no legs.",
 "platypus": "a brown platypus crawling on all four short legs, seen from the side at a slight angle, a wide flat grey-blue duck-like bill, dense brown fur, webbed front feet, a broad flat beaver-like tail, no visible ears.",
 "beetle": "a Japanese rhinoceros beetle seen exactly from the side, walking to the left: a glossy dark chestnut-brown oval domed body with smooth wing covers, a small dark brown head low at the front with one round eye visible, one long horn growing from the head and curving upward, split into two at its tip, a shorter horn on the back above it, exactly three strong jointed dark legs visible on this side.",
 "mantis": "a bright green praying mantis seen from the side, a triangular head with two large eyes on the sides, a long thin upright neck-like thorax, two folded spiny sickle-shaped front legs, four thin walking legs, a long green abdomen with folded wings.",
 "cricket": "a dark brown field cricket seen from the side, a round shiny head with two very long thin antennae, folded brown wings on the back, two big strong bent jumping hind legs, four smaller legs, two thin tail feelers.",
 "dragonfly": "a red dragonfly flying, seen from above at a slight angle, a long very thin straight red tail-like abdomen, two pairs of long clear wings with fine veins spread out sideways, a round head with two huge eyes, six short legs.",
 "firefly": "a firefly beetle seen exactly from the side, sitting: a long slender flat oval body with plain black wing covers, a rounded salmon-red collar shield, a small black head at the front with one round eye visible, two black antennae, the tip of the abdomen at the back glowing bright warm yellow, exactly three thin black legs visible on this side.",
 "spider": "a brown garden spider seen from above at a slight angle: a small rounded front part with two round shiny eyes at its front edge, a big round abdomen behind it with a simple pale pattern, exactly eight long thin jointed legs spread out in a circle, four on the left side and four on the right side.",
 "cicada": "a brown cicada seen exactly from the side, sitting: a stout olive-brown body, a broad blunt olive-brown head with one big round eye visible at its corner, two tiny bristle-like antennae, long clear wings with brown veins folded like a roof over the back and reaching beyond the body, exactly three short legs visible on this side.",
 "snail": "a garden snail crawling, seen exactly from the side: a big round brown spiral shell on its back, a soft long pale beige body flat along the floor, a slim head end without any eyes on it, two long thin upper stalks with one small round dark eye at the very tip of each stalk, two very short lower feelers, a tiny smile.",
 "lizard": "a small green and brown lizard on all four legs, seen from the side at a slight angle, a slender long scaly body, a pointed head, thin toes spread out, a very long thin tapering tail.",
 "snake": "a light green snake lying in loose coils, seen from the front at a slight angle, one long smooth scaly body without any legs, the head raised, a tiny red forked tongue, a thin pointed tail tip.",
 "dolphin": "a grey-blue bottlenose dolphin seen from the side, leaping in a gentle curve, a long smooth streamlined body, a short beak, a curved dorsal fin, one side flipper visible, a horizontal tail fluke, a pale belly.",
 "whale": "a big blue whale swimming, seen from the side, a huge long rounded blue body, a very large mouth, a pale belly with long parallel grooves, one side flipper, a wide horizontal tail fluke raised up.",
 "shark": "a grey-blue shark swimming, seen from the side, a streamlined body, a pointed snout, a tall triangular fin on the back, five gill slits, side fins, an upright crescent-shaped tail fin, a white belly, a few small white teeth in a friendly smile.",
 "octopus": "a red-orange octopus seen from the front, a big round soft head-like body, two eyes, exactly eight long curling arms spread out around it with rows of pale round suckers on their undersides.",
 "squid": "a pale pinkish-white squid swimming upright, seen from the front, a long pointed tube-shaped body with two triangular fins at the top end, two big eyes near the bottom of the body, eight short arms and two longer tentacles hanging down.",
 "starfish": "an orange starfish seen from above, exactly five thick rounded arms in a star shape, a bumpy surface with small pale dots, two small friendly eyes and a smile in the middle.",
 "jellyfish": "a translucent pale blue and lilac moon jellyfish floating, seen from the side, a round umbrella-shaped bell with a faint clover pattern, many thin long tentacles and four frilly ribbons hanging down.",
 "shrimp": "a red and white striped shrimp seen exactly from the side: a curved body with clear overlapping segments, a pointed spike at the front of the head, one round black eye on a short stalk visible, two very long thin red antennae curving backward, five thin walking legs and small paddles under the body, a fan-shaped tail.",
 "tuna": "a bluefin tuna swimming, seen from the side, a big plump torpedo-shaped fish body, dark blue back and silver belly, a row of tiny yellow finlets near the tail, a thin sickle-shaped tail fin, pointed fins, no legs.",
 "eel": "a long eel swimming in a wavy S-curve, seen from the side, a very long thin smooth dark grey-brown snake-like fish body with a pale yellow belly, one low continuous fin along the back to the pointed tail, a small side fin behind the head.",
 "lion": "a male lion sitting on its haunches, seen from the front at a slight angle, a big thick reddish-brown mane around the golden face, round ears, a broad nose, golden fur, large paws together on the floor, a long tail with a dark tuft.",
 "zebra": "a zebra standing on all four legs, seen from the side at a slight angle, white fur with clear black stripes over the whole body, neck and legs, a short upright striped mane, a dark muzzle, round hooves, a thin tail with a tuft.",
 "elephant": "a grey baby elephant standing on all four thick pillar legs, seen from the side at a slight angle, a long trunk curling up at the tip, very large fan-shaped ears, two short white tusks, toenails, a thin tail with a tuft.",
 "giraffe": "a giraffe standing on all four long thin legs, seen from the side, a very long upright neck, pale yellow fur with large brown patches, two short horns with dark knobs on the head, leaf-shaped ears, a short brown mane, a thin tail with a tuft.",
 "hippo": "a purple-grey hippopotamus standing on all four short thick legs, seen from the side at a slight angle, a huge barrel-shaped body, a very wide big muzzle with large nostrils, tiny round ears, smooth bare skin, a tiny tail.",
 "rhino": "a grey rhinoceros standing on all four thick legs, seen from the side, one large pointed horn on the nose and one smaller horn behind it, thick folded skin like armor plates, tube-shaped ears, a thin short tail.",
 "camel": "a sandy-brown camel with two humps standing on all four long legs, seen from the side, a long curved neck, a long face with thick lips, shaggy fur on the humps and the throat, broad feet, a thin tail.",
 "hyena": "a spotted hyena standing on all four legs, seen from the side, front legs longer than hind legs so that the back slopes down, sandy fur with dark brown spots, large round ears, a dark muzzle, a short bristly mane, a short dark tail.",
 "gazelle": "a slender gazelle standing on all four very thin legs, seen from the side, two long ringed slightly curved horns, light tan fur, one dark stripe along its side above a white belly, white stripes on the face, a short dark tail.",
 "armadillo": "an armadillo walking on all four short legs, seen from the side, a domed body covered with a hard sandy-grey armor shell with clear bands around the middle, an armored forehead, a long pointed snout, tall ears, a long ringed tail.",
 "tiger": "a tiger walking on all four strong legs, seen from the side at a slight angle, orange fur with clear black stripes, white cheeks, chest and belly, small round ears, large paws, a long striped tail.",
 "koala": "a grey koala sitting on its bottom, seen from the front at a slight angle, thick grey fur, large round fluffy ears with white tufts, a big flat black oval nose, white chest, strong arms with dark claws resting on its belly.",
 "monkey": "a brown Japanese macaque monkey sitting on the floor, seen from the front at a slight angle, thick beige-brown fur, a bare pink-red face, small ears at the sides, long arms with its hands resting on its knees, a short tail.",
 "gorilla": "a black gorilla walking on all fours on its knuckles, seen from the side at a slight angle, a huge chest and very long strong arms, short hind legs, a bare dark grey face with a heavy brow and wide nostrils, a high crown, black fur.",
 "crocodile": "a green crocodile lying low on four short legs, seen from the side at a slight angle, a very long flat snout with small white teeth showing, eyes on top of the head, rows of bumpy scales along the back, a very long thick ridged tail.",
 "parrot": "a scarlet macaw parrot perched upright, seen from the side, bright red feathers, yellow and blue wings, a bare white cheek patch, a big strongly hooked pale beak, a very long pointed red and blue tail, claws.",
 "toucan": "a toucan perched upright, seen from the side, a black body, a white throat and chest, an enormous bright orange-yellow beak with a black tip, a ring of blue skin around the eye, a short black tail, blue feet.",
 "sloth": "a sandy-brown sloth hanging upside down from one short plain brown horizontal branch by its four long arms and legs with long curved claws, seen from the side, a round pale face with dark stripes at the eyes, long shaggy fur.",
 "chameleon": "a green chameleon walking on four legs with pincer-like feet, seen from the side, a tall flat body, a pointed crest on the head, one cone-shaped turret eye with a small pupil, a tail rolled up in a tight spiral, yellow stripes.",
 "tapir": "a Malayan tapir standing on all four short legs, seen from the side, the front half and the legs black, the back half of the body like a white saddle, a short flexible hanging trunk-like nose, round ears with white tips.",
 "eagle": "a brown golden eagle perched upright, seen from the side at a slight angle, a strong sharply hooked yellow and grey beak, a golden-brown neck, large folded dark brown wings, feathered legs, big yellow feet with long black claws.",
 "hawk": "a hawk flying, seen exactly from the side, a sharp eagle-like profile with a small flat head, a strong hooked yellow and grey beak and one round eye visible, a slate-brown back, a white breast with fine brown bars, two long broad pointed wings with banded feathers raised up behind the body, a long banded tail stretched out behind, yellow feet with claws tucked under the body. Not an owl, no round face disc.",
 "pigeon": "a grey pigeon standing on two pink legs, seen from the side, a small round head, a shiny green and purple neck, a short thin dark beak with a white bump, folded light grey wings with two dark bars, a plump chest.",
 "quail": "a small very round brown quail standing on two short legs, seen from the side, speckled brown and cream streaked feathers, a cream stripe above the eye, a tiny beak, almost no tail.",
 "badger": "a stocky brown-grey badger standing on all four short legs, seen from the side at a slight angle, a long narrow head with a white face and one dark stripe through each eye, small round ears, long digging claws, a short bushy tail.",
 "weasel": "a slim orange-brown weasel standing on all four very short legs, seen from the side, a very long thin body and long neck, a small flat head with a dark mask and white chin, small round ears, a long furry tail.",
 "skunk": "a black skunk standing on all four short legs, seen from the side, one broad white stripe from the head splitting in two along the back, a thin white stripe on the face, a small pointed head, a huge fluffy black and white tail raised up.",
 "porcupine": "a porcupine walking on all four short legs, seen from the side, a dark brown body, its back and tail covered with many long sharp black and white banded quills pointing backwards, a blunt furry nose, tiny ears.",
 "llama": "a brown and white llama standing on all four long legs, seen from the side, a long upright neck, long banana-shaped ears curving inward, a long narrow face with short hair, shaggy wool on the body, a short raised tail.",
 "chinchilla": "a round fluffy silver-grey chinchilla sitting on its hind legs, seen from the side at a slight angle, very large round thin ears, long whiskers, tiny front paws at its chest, a white belly, a curled bushy tail.",
 "penguin": "an Adelie penguin standing upright on two short pink feet, seen from the front at a slight angle, a black head, back and flippers, a white belly, a white ring around each eye, a short beak, flippers slightly away from the body.",
 "seal": "a pale grey spotted seal lying on its belly, seen from the side at a slight angle, a smooth plump body tapering to two hind flippers, a round head without ears, a dark nose with long whiskers, one short front flipper on the floor.",
 "walrus": "a brown walrus lying on its belly with its chest raised on its front flippers, seen from the front at a slight angle, two long white tusks pointing down, a broad muzzle with thick whiskers, wrinkled brown skin, a huge heavy body, hind flippers.",
 "reindeer": "a reindeer standing on all four legs, seen from the side, two very large branched antlers with many points, grey-brown fur, a thick white shaggy neck ruff, a furry muzzle, broad dark hooves, a short white tail.",
 "moose": "a big dark brown moose standing on all four long pale legs, seen from the side, two huge flat palm-shaped antlers spread out wide, a long drooping rounded nose, a flap of skin hanging under the throat, a hump at the shoulders.",
 "yak": "a dark brown yak standing on all four short legs, seen from the side at a slight angle, very long shaggy hair hanging down almost to the floor like a skirt, two long upward curved horns, a high shoulder hump, a bushy horse-like tail.",
 "seagull": "a seagull standing on two yellow webbed feet, seen from the side, a white head and body, folded light grey wings with black tips, a yellow beak with a red spot, a short white tail.",
 "bison": "an American bison standing on all four legs, seen from the side, a massive high shoulder hump, a huge low-hanging head with dark shaggy hair and a beard, two short curved horns, dark woolly front half and shorter light brown hair behind, a thin tail with a tuft.",
 "lynx": "a lynx sitting on its haunches, seen from the front at a slight angle, pointed ears with long black hair tufts at the tips, a big ruff of fur around the cheeks, pale grey-tan fur with dark spots, very large furry paws, a very short tail with a black tip.",
 "beluga": "a pure white beluga whale swimming, seen from the side, a big round bulging forehead, a short smiling mouth, a smooth plump white body with soft pale blue-grey shading, no fin on the back, a rounded side flipper, a horizontal tail fluke.",
}

SCENE = ("Drawn in a cute Japanese kawaii picture-book illustration style with soft pastel colors and low contrast, clean thin warm brown outlines, gentle flat shading. "
 "Portrait background for a phone game, without any animals, without any people, without any text or signs. ")
FLOOR = " The lower 60 percent of the picture is {ground}, wide, flat, open and completely empty, seen slightly from above."
PLACES = {
 "garden": SCENE + "A sunny flower garden: pale blue sky with two small round clouds, a low white picket fence and round bushes with pink and white flowers in the distance." + FLOOR.format(ground="a pale mint-green lawn"),
 "farm": SCENE + "A sunny little farm: pale blue sky with two small round clouds, a small pink-red barn with a white door far away, a low wooden fence and soft rolling hills in the distance." + FLOOR.format(ground="a pale yellow-green pasture"),
 "forest": SCENE + "A friendly forest clearing: round fluffy pastel green trees with a few pink ones, soft light between them, small white mushrooms at the foot of the trees in the distance." + FLOOR.format(ground="a pale green mossy clearing"),
 "water": SCENE + "A bright waterside: pale blue sky, a calm light aqua-blue lake with small ripples, round grey stones and a few reeds in the distance." + FLOOR.format(ground="a pale cream-colored sandy beach"),
 "savanna": SCENE + "A warm wide savanna: pale peach and light blue sky, two flat round-topped acacia trees and low round rocks far away." + FLOOR.format(ground="a pale golden-yellow grassland"),
 "bugs": SCENE + "A sunny wild meadow at the eye level of a small insect: pale blue sky, tall soft grass blades, clover and a few white and yellow wild flowers at both sides in the distance." + FLOOR.format(ground="a pale fresh-green grassy ground"),
 "sea": SCENE + "Under the sea: clear light aqua-blue water with soft rays of light from above and a few round bubbles, pink and orange corals and gentle seaweed at both sides in the distance." + FLOOR.format(ground="a pale cream sandy sea floor under pale blue water"),
 "jungle": SCENE + "A bright friendly jungle: big round tropical leaves, a few hanging vines and one pink hibiscus at both sides, soft light between the trees in the distance." + FLOOR.format(ground="a pale green jungle clearing"),
 "mountain": SCENE + "High in the mountains: pale blue sky with two small round clouds, soft blue-grey rounded peaks with a little snow on top, a few small fir trees far away." + FLOOR.format(ground="a pale green alpine meadow with a few small flat stones"),
 "ice": SCENE + "A snowy land of ice: pale blue sky with a soft pastel glow, rounded white and light blue icebergs and a calm light blue sea in the distance." + FLOOR.format(ground="smooth white and very pale blue snow"),
}

here = Path(sys.argv[1]).resolve()
here.mkdir(parents=True, exist_ok=True)
pictures = {}
for name, text in ANIMALS.items():
    ground = 'magenta' if name in GREEN_ONES else 'green'
    pictures[f"a-{name}"] = (f"{SMALL_STYLE if name in SMALL_ONES else STYLE}The animal: {text}{GROUND.format(ground, GROUNDS[ground])}", (672, 672))
pictures |= {f"p-{name}": (text, (576, 1024)) for name, text in PLACES.items()}
only = sys.argv[2:]
jobs = []
for name, (text, (width, height)) in pictures.items():
    if only and name not in only:
        continue
    prompt, picture = here / f"{name}.txt", here / f"{name}.png"
    prompt.write_text(text)
    jobs.append(f"{picture}\tHF_HUB_OFFLINE=1 mflux-generate-krea2 --model krea/Krea-2-Turbo -q 8 --prompt-file {prompt} --width {width} --height {height} "
                f"--steps 8 --seed {OTHER_SEEDS.get(name[2:], SEED)} --output {picture} > {here}/{name}.log 2>&1")
(here / "jobs.txt").write_text("\n".join(jobs) + "\n")
