<img src="app/logo.png" width="96" alt="Tower Tantrum logo">

# Tower Tantrum

**Build Towers. Lead an Army. Destroy the Enemy**

An all-inclusive, epic tower defense by Mark Yanko and Noah Blake. Free, no download, no ads.

## ▶ [PLAY NOW](https://app.towertantrum.com/)

## 📲 [INSTALL THE GAME](https://app.towertantrum.com/install)

## [COMMENT: WHAT SHOULD WE DO BETTER?](https://towertantrum.com/#comments)

> Make an account to keep your progress on every device.

---

## What is it?

Build up your castle, defend it with towers and mages, and battle your friends online. Earn XP, level up, and unlock new stuff as you play.

- 🛡️ Build walls, barracks, archer towers, cannons and mages
- ⚔️ Online PvP with friends
- 🔥 God and Devil mages, fire and water breath, elemental blasts
- 👹 Famous monsters to fight
- ⭐ XP and levels to unlock new buildings

## Controls

| Action | Keys |
|---|---|
| Move | **WASD** or **Arrow keys** |
| Attack | **F**, **J** or **Enter** |
| Build wall | **5** |
| Build barracks | **6** |
| Build archer tower | **7** |
| Build cannon | **8** |
| Build mage | **9** |
| Target an enemy | **Tab** (hold: let go) |
| Buy the horse, ride it, or get off | **`** |

## Current version

**v14.51: fits every phone, tablet and monitor**

- Small phones: the battle buttons shrink to fit, so nothing covers the level panel, Defenses or Powers any more.
- Phones on their side: the map and the level sit next to each other, the joystick has its own corner, and Attack now is always on the screen.
- iPads and open folding phones: weapons, Ride, Target and Free aim no longer lie on top of each other, and the button names in the title menu are not cut off.
- Very small screens: the menus fit without sliding sideways. Very large monitors: menus and buttons grow.
- If a device can't show 3D, or runs out of memory, the game says so and has a button to load again.

For whoever changes it: it all lives in `<style id="fitall">` and the small script after it, at the end of `index.html`. The script sets the classes `ph`, `php` (upright phone), `phl` (phone on its side), `phs` (small) and `big` (large monitor) on `<html>`, and the sizes `--fk` (shrink) and `--fz` (grow). Tablet rules now start at 641 px wide.

**v14.41: the Inferno chest is worth it**

- 9 out of 10 Inferno chests have a top mage you don't have yet: Cosmos, Soul, Void, Radiant, Inferno or Chaos & Order. Sometimes you get two.
- Half of them also have the Dragon pet, until you own it.
- The Fire Staff, the Staff of the Void and the Stormbolt Wand are gone from the crafting table. The Mage hero keeps the Elemental Staff.

For whoever changes it: look for `W9` in `rollChest`. The numbers say how likely each mage is.

**v14.40: chests cost 5 times less**

- Rare 50 XP, Legendary 150, Exotic 250, Ancient 1,250 and Inferno 250,000.
- The XP prizes inside are 5 times smaller too, so nobody can get endless XP. Gold, potions, skins and your chances for mages stay the same.

For whoever changes it: the price is `c.x`, and `c.w` decides how much XP is inside. Keep `c.w` at 4 times `c.x` or less.

**v14.38: cheaper chests**

- All chests cost half as much as before: Rare 250 XP, Legendary 750, Exotic 1,250, Ancient 6,250 and Inferno 1,250,000.
- Your chances stay the same. There is twice as much XP inside as yesterday, because the last price change cut it by mistake.

For whoever changes it: the price is `c.x`. `c.w` is the first price, and it decides how much XP is inside.

**v14.37: control your towers and your army from the map, and a builder shield**

- Open the map (M, or tap the little map). Tap one of your towers to upgrade it or take it down. Tap your castle to upgrade it.
- Tap the ground on the map and press Send the army here. Your army marches to the blue flag and holds it. Army: Guard it sends them to a tower or your castle. Follow me and Charge work from the map too.
- Builder shield: while you build, or use the crafting table or the Defenses menu in an online game, nobody can hurt you and enemies leave you alone. It lasts 10 seconds. Then it needs a rest before it works again: 3 times as long as you used it, and at least 10 seconds. You see the time under your health bar.
- The builder shield also works against other players now. If you hit an enemy, the shield is gone.

For whoever changes it: look for `v14.37` near the end of index.html. `TTMAPC` is the map panel (`#mctl`), and `TTBSH` is the builder shield. `SAFE` is how long it lasts and `back()` is how long it needs to come back.

**v14.27: horses that fly**

- The horse has a new neck and head. The neck leaned backwards before.
- New in the Armory, under Creatures and Horse: Horse Wings (2000 XP). Your horse flies for 10 seconds. Great Horse Wings (3500 XP) make it 20 seconds.
- Press Jump twice while you ride to take off, and Jump again to land. On a phone, tap FLY and DIVE. The wings fill up again on the ground.
- From the air you throw spears, or shoot with your own bow or staff.
- Flying is a bit faster now, on a horse and for the Falcon Knight.
- In online games you see each other's wings.

For whoever changes it: `TTSKY` is the flying code for the Falcon Knight and the horse. `ZS` and `ZH` are their wing power. The horse is in `TTRIDE`, and `wings()` moves its feathers. Online, `rd` is 1 for a horse, 2 with wings, 3 with great wings.

**v14.17: the Armory is one tap away**

- The Solo and Multiplayer menus have an Armory button in the top bar. You don't have to go back to the first screen anymore.
- It works while you wait in an online room too. You stay in the room.

For whoever changes it: the button is `#hbarm` in `.hubbar`.

**v14.16: back buttons stay in place, and a calm home cloud**

- The Back button in Solo and Multiplayer no longer jumps down when you point at it or press it.
- The Armory, Spellbook, Quest Log, Wardrobe and crafting table keep the same size when you change tabs, so Done and Close stay in the same place.
- Bouncy Clouds: the cloud your own castle stands on doesn't bounce anymore. All the other clouds still do.
- The crafting table is simpler: no more nine squares, just the item and the materials you need. Going to the table also turns off building, so the squares on the ground are gone.

For whoever changes it: look for `v14.16` near the end of index.html. `stay16` has the styles, and `calmCloud(u)` says who stands on a cloud that doesn't bounce (in PvP both castles have one).

**v14.15: everything in the wardrobe looks better**

- All hats, capes, back items, faces, shirts and trails have new looks. They are rounder and have many more details, like a pirate captain's hat with a skull, a night sky cape, or a backpack with a pan and a lantern.
- The Black helm is now the Demon helm, with a skull face and long horns.
- There are seven moustaches: Curly, Ginger, Walrus, Twirly, Rider, Captain's and Golden.
- The Fire beard is gone. If you wore it, you get the Ginger moustache. You still win that one on Lava Falls.
- Trails do more: an ice path, a rainbow band, a whirlwind of petals, shadow copies of yourself, and comets that circle around you.
- Everything you had is still yours.

For whoever changes it: the looks are in `TTM`, in the block that starts with `const COL`. `Q` is the pen that draws blocks. Keep the order of the items, because it is sent to other players as a number, and add new ones at the end. A trail has `go(time, add, count)`.

**v14.05: the hungry plants really eat you**

- The plants on the Giant Flower map have new heads with eyes, teeth, a tongue and petals, and a stem that bends.
- They look at you when you come close. Then they rear back, lunge and snap. Be quick and you can dodge the bite!
- If a plant catches you, it lifts you up, shakes you and spits you out. It leaves you alone for a few seconds after that.
- Weak enemies get swallowed. You see the lump go down the stem, the plant burps and falls asleep.

For whoever changes it: look for `PLT`. `PLT.pose` is the animation, `PLT.step` the bite. All stems and leaves are one instanced mesh.

**v14.04: challenges, and a horse that runs by itself**

- New Challenges on the home screen: No Towers, No Soldiers, Glass Hero, Fast Enemies, Paper Castle, and Half Cash. Each one gives you 50% more castle XP for every level you win. You can turn on more than one.
- Harder levels give more XP. At level 40 you get half as much again, and it keeps growing until level 120.
- The horse has its own stamina: the blue bar under its health. Yours fills up while you ride.
- On a computer you can ride and get off with U now. The button next to the horse shows it.
- Nobody can hurt you while you build.
- Potions add up. Drink the same one again and its time goes on top, up to 360 seconds.
- You can't run through the caravan anymore.
- Chests cost half as much, with the same prizes.
- Bram, Nib and Captain Wren have much more detail, in the game and in their pictures.
- On iPads the buttons are smaller, so you see more of the battle.
- Online games with bots have 4 players now.
- Fixed: other players no longer show up in your solo game.
- The next level is saved at once when you win. If you lose on level 10, you start level 10 again.
- Isaac Lin is in the credits as co-founder.

For whoever changes it: look for `v14.04` near the end of index.html. `TTADV.CH` has the challenges, `PS.chl` which ones are on (Half Cash is still `PS.hc`), and `TTADV.on(k)` asks for one. With No Towers and No Soldiers your saved towers and soldiers rest in `kept` and come back when you turn it off. `TTFOLK` has the story people. `dist()` measures to the nearest part of the caravan. `B` in `playerUpdate` is the one who runs out of breath: you or the horse (`TTRIDE.stam`).

**v13.95: online games end, and then you go home**

- Co-op maps have an end now. Beat all levels of the map (7 to 10) and everybody gets a victory screen and bonus XP. Before, the game went on forever.
- After every online game (won or lost, co-op or PvP) you go to the home screen after 12 seconds. Press Home to go right away, or the host can press Play Again.
- When the host goes home first, the other players go home too.

For whoever changes it: look for `TTHOME2`. `NET.over=2` tells the guests that the map is finished.

**v13.94: special skills for your soldiers, and the Tower Breaker**

- Every soldier and siege machine learns a special skill at level 3 and another one at level 5. Archers shoot 2 arrows at once, and then 3. Swordsmen block hits, Champions get up again, and Catapults throw 3 rocks. The Armory shows them all (Your Army, then Troops).
- A new enemy from level 15 on: the Tower Breaker. It walks past your soldiers and smashes your towers with a giant hammer. A tower loses a level, and a level 1 tower falls down. Stop it on the way!
- Enemies dress for their map. They wear ice armor in the ice, black rock and embers at the lava, coral at sea, leaves in the trees, and more.
- You get twice as much XP from battles.
- While you build, your hero does not hit anybody. You can still chop and mine.
- Comments open inside the game now. You can read them and write your own.
- Nothing has more than 5 upgrades. The fast boots of the miners are part of the Mine carts now. If you had bought them in a saved game, you get the gold back.

For whoever changes it: look for `v13.94` near the end of index.html. `TTPERK` has the skills: `FX` says what each one does and `PK` which two a soldier gets. `TTBRK` is the Tower Breaker; a tower counts its blows in `t.ck`. `TTARMR` has the clothes (`WEAR` says which map uses which), and `make` in the model code puts them on. `TWICE` has the XP that counts double. `TTCMT` is the Comments window; it uses `/api/comments`, so on other websites it only says where to go.

**v13.84: the wardrobe, real pirates, and easy maps first**

- New Wardrobe on the home screen: 40 new colors, 34 hats, 18 capes, 21 things for your back, 16 faces, 18 clothes and 12 trails. Some are free, some cost XP, and some you win by beating a map. Your friends see your outfit online.
- Treasure Island is full of pirates now. Two big ships lie in the bays, and every 15 seconds a boat brings more. There are four kinds: Pirate, Pirate Archer, Pirate Bruiser and Pirate Captain.
- Treasure Island is an easy map now: weaker enemies, a weaker enemy castle and more soldiers for you. It is the first of the New Maps.
- The easy maps come first. We tested all 27 maps with the same army. Giant Flower, Spider Web, Frozen Isles and Fireball Gauntlet moved forward. Poison Swamp, Endless Ocean and Giant Treehouse moved back. You keep your level, your trophies and your story.
- New players stay in the adventure until they beat Level 5. Then the home screen, multiplayer, new maps and the level editor open. If you have an account, you can sign in right away.
- The snakes are gone. Wolves run with the goblins now, and a stone crocodile swims in the Aztec Ruins.

For whoever changes it: look for `v13.84`. `CAMP` is the order of the maps and `CAMP_V1` the one before; `migOrd` changes old saves, also in `TTACC.merge`. `TTDRESS` has all items (blocks on the hero's joints), `TTWARD` the window, `PS.look` what you wear. Online the look is sent as numbers (`TTDRESS.pack`), so new items go at the end of their list. `TTL5.on()` is true while a new player has to finish Level 5 (`PS.l5`). The boats of Treasure Island follow the clock, so every player sees the same ones.

**v13.74: bots to play with online**

- Nobody else online? Bots join your game. They have normal names, like Bob, Alice, Beck and Burton.
- They work in Co-op, Hero Mode co-op, PvP and the Sandbox Arena, on every map.
- A bot is a real teammate or enemy: it chops trees, builds towers, hires soldiers, upgrades the castle, attacks, and runs home when it is hurt.
- In Quick Play they fill the empty places after a few seconds. You can turn that off next to the Quick Play button. When you host a game, you can add or remove bots yourself.
- A real player always gets the place of a bot.
- A PvP match against a bot gives half the XP and does not count for the online quests.

For whoever changes it: look for `v13.74` near the end of index.html. `TTBOT` has the bots, and `NAMES` has their names. A bot is a player in `NET.peers` with `G.bot`, and it lives only in the host's game. It buys things with `hostAct`, like a guest. Guests get the names in `h.bt`. A bot counts as half a player when the game decides how many enemies come.

**v13.64: no more freezes, and smoother online games**

- The game no longer freezes for a moment when a wall breaks, a gate falls or you build something. Finding the way for the enemies is about 20 times faster now.
- In online games, other players, soldiers and enemies glide evenly instead of stuttering.
- Arrows and cannonballs in online games fly straight. They no longer jump from one place to another.
- If your internet drops for a moment, or the game gets an update, you are back in the same game in about a second, as the same player.
- The server does less work for every message, so it has more room for big games.
- If something goes wrong in one frame, the picture keeps moving.

For whoever changes it: `computeFlow` keeps exact distances in `FG`. Compare with those, not with the rounded ones in `F`, or it searches everything again and again. `glide` moves everything that comes from another computer. `wsRoom` shows the server its `key` to come back as the same player, and `keyFor` and `idFrom` in cloudflare/worker.js make and check it. What players share is saved at most every 2 seconds (`saveSoon`).

**v13.54: new pets that evolve**

- All seven pets have new looks. They are round and furry now, not a few big blocks.
- Every pet starts small and cute. At level 5 it evolves: Fox to Red Fox, Wolf to Grey Wolf, Boar to Wild Boar, Bear to Grizzly, Eagle to Bald Eagle, Lion to Lion King, Dragon to Great Dragon.
- An evolved pet is bigger and has 50% more power. Your pet changes right away when you buy the level.
- The Baby Dragon is called Dragon now.
- The Armory shows a picture of every pet, and what it will evolve into.
- In two-player games you see each other's evolved pets, and your friend's pet levels count.

For whoever changes it: the pet models are in `models/pets.js` (in index.html inside `TTM`, before `DEF`). `pet_bear` is stage 1 and `pet_bear2` is stage 2. `evAt()` says at which level something evolves, `EVO` has the names, `TTPET.evolve()` swaps the model, and `PICP` has the pictures.

**v13.44: stronger soldiers, rowing boats, and Chinese**

- Every soldier, worker and siege machine has 5 levels now. Buy them with XP in the Armory (Your Army, then Troops). Each level gives 12% more health and damage.
- Tower levels 3, 4 and 5 are unlocked with XP in the Armory (Your Army, then Towers). Level 2 is free. In a battle an upgrade still costs gold and materials.
- Lumberjacks and miners have six new upgrades in the Barracks: bigger baskets, faster boots, trees that grow back sooner, mine carts and lucky crystals.
- On the sea everybody sits in a real rowing boat and rows with two oars. Your boats are blue, and the enemies have red ones.
- You have a limited number of boats. One soldier sits in each, and the others wait on the beach until one is back. Buy up to 10.
- The big waves in Whirlpool Bay throw you back when you run into them.
- The horse is on every map. It swims through the sea, it is faster, and your hits do 30% more damage while you ride.
- The saws in Sawblade Fields only hurt you and your army. Enemies still go around them, but they don't get cut.
- The Ranger takes an arrow out of his quiver before every shot.
- The pictures of all characters show the whole body. Nothing is cut off anymore.
- The game speaks Chinese (中文). The story is still in English, like in Spanish and French.
- Fixed: on phones, the buttons for Troops, Towers and Powers in the Armory were hidden.

For whoever changes it: look for `v13.44` near the end of index.html. `TTLVL` has the levels. They are normal Armory entries (`tl_<soldier>_<1-5>` and `tu_<tower>_<3-5>`), and guests send their soldier levels as `tl` in an online game. Levels made by players and the Sandbox allow all tower levels. `TTBOATS` counts the boats, `_seat` says who sits in one, and `mkBoat` draws them. The horse in the water is `TTRIDE.wet`. A new line of text needs an entry in `L10N.es`, `L10N.fr` and `L10N.zh`.

**v13.34: enemies cannot walk through things anymore**

- Saw blades are solid. Whoever runs into one gets cut, pushed away, and has to go around it. The long spinning blade in the middle of the Sawblade Fields sweeps everybody in its way.
- Enemies walk around houses, rocks, lamps, big mushrooms and machines on every map, and around your towers. Bosses do too.
- Enemies do not stand inside each other, your soldiers or you. Big ones push small ones aside.
- The same rules count for your hero and your soldiers.

For whoever changes it: `TTSOL` does this. `scan()` makes a fine grid of everything solid from the real models when a map starts (a little in every step). `movers()` turns the moving machines of a map into boxes. `saws()`, `tows()` and `crowd()` handle saws, towers and bodies. `cost()` makes the enemy path go around solid things. An enemy that is stuck for about 4 seconds may slip through (`u.gho`), so that no battle can hang.

**v13.24: new moves for everybody**

- Every hero jumps in his own way: the Knight leaps with his sword high, the Paladin lands on one knee, the Ranger does a front flip, the Mage is pushed up by a spell, and the Falcon Knight dives head first.
- Heroes also run, roll, fly, swim, climb on vines, drink potions, celebrate and get knocked out with new moves. Stand still for a while and your hero sits down and nods off.
- Soldiers march in step, leap into the fight, cheer with both arms up, stumble when they get hit, and fall over stiff like a board.
- Dragons, griffins, phoenixes, bats, gargoyles, Thunderbirds and Pegasus fly in new ways.
- Goblins, Giant Spiders, Lava Golems, dragons and most mythical creatures fight with new attacks. The Ogre sometimes swings his club and sometimes sits on you.
- Cloaks bend like cloth and legs no longer poke through them. Heroes really bend their knees and elbows now.
- Flying Knights, Sky Rangers and Valkyries have new wings with real feathers.
- The Leviathan is gone. If you owned it, you get your 2000 XP back.

For whoever changes it: the moves are in `MOV` inside `TTM` (one function per move, `E` has the helpers). `MK` says which creature uses which move and when the hit lands; `alt` is how often the old attack is used. `moves()` picks the move for creatures and troops. `heroMove()` picks it for heroes and `heroPose()` puts it on the hero's own joints. `capeOut()` keeps the cloak away from the legs. A hero's forearms, shins, head and cloak now really hang on their joints: `soak()` used to skip them.

**v13.14: shiny new buttons, and a much cooler attack button**

- Every button has rounded corners, a shiny top and a gold, bronze or silver rim.
- The Hit button has light rays behind your weapon, a moving gold rim and a flash when you swing. It glows when your finishing blow is ready.
- Attack Now has crossed swords, a light that runs across it and a red glow.
- Messages in a battle are plain text again. They looked like buttons.

For whoever changes it: all of it is the style `#uibtn` just before the game starts at the end of index.html. `--c` is the colour of a button, `--k` its dark edge and `--r` its rim.

**v13.05: menus scroll on phones, and no more scroll bars**

- You can scroll every menu by swiping anywhere, also when your finger starts on a button. Before, buttons blocked the swipe.
- The rows of tabs scroll sideways the same way.
- All scroll bars in the game are gone. A small blue arrow shows when there is more below, and it goes away when you scroll.
- On a touch screen, weapons and potions are picked when you lift your finger, so swiping along the bar can't drink a potion by accident.

For whoever changes it: look for `MENU` near the end of index.html. Buttons outside of a menu keep `touch-action:none` for the battle controls. A new menu that isn't an `.ov` must be added to `MENU`.

**v13.04: all the story maps are rebuilt**

- 18 story maps have a new look and a new surprise, and the Giant Treehouse has better colors, flowers and lanterns.
- Green Meadow has a village now. After every battle you get gold for each house that is safe.
- Look out for crocodiles in the Lazy River, a giant kraken in the Endless Ocean, and a stone snake in the Aztec Ruins.
- The volcano in Lava Falls explodes every two minutes. Run into a stone shelter!
- Sawblade Fields has gears that carry you around, and Fireball Gauntlet has four free catapults.
- Frozen Isles is a Viking village. Warm up at a fire, or you get slow.
- Rainbows and glowing spider threads throw you up into the air.
- In the Upside-Down City, blue stairs take you to another side. In the Solar System you can ride flying rocks.
- The blue walls of the Labyrinth sink and come back up.
- Drink from the witch pots in the Poison Swamp, and feed barrels to the sea monster in Whirlpool Bay.

For whoever changes it: look for `XU`. It has one entry for each story map, next to `XM` for the new maps: `t` (colors and text), `zone` (extra islands), `lay`, `draw` and `step`. Online, moving dangers use `clk()`, the clock of the host. Editor levels with their own ground and Hero Mode don't use `XU`.

**v12.94: your account works on every device**

- Sign in on any phone, tablet or computer and your levels, XP, unlocks, quests and trophies are there.
- Accounts you already have connect by themselves. Open the game once on the device where you made yours.
- Did you play on two devices? Your progress is put together, and you keep the best level on every map.
- A new device shows "I Have an Account" at the start of the story, so you can sign in right away.
- Your friends and your place on the leaderboard go with your account too.
- No internet? Keep playing. Your progress goes to your account when you are back online.
- Fixed: the Sign In window showed boxes that only belong to making a new account.

For whoever changes it: the server part is `cloudflare/accounts.js` (D1 tables `accounts`, `signins` and `tries`, which it makes by itself) and the game part is `TTACC` in index.html. Passwords are never saved. Names are first come, first served, and there is no way to reset a password. `merge()` decides what happens when two devices both changed something: a new number in `PS` that may only go up belongs in `UP`, and one that is earned and spent belongs in `ADD`.

**v12.84: 80 side quests, and a trophy for every map**

- There are 80 side quests now (there were 13). They are in groups: Fighting, Castle and Towers, Your Army, Work and Craft, Magic and Treasure, Map Adventures, and Trophies and Game Modes.
- Every new map has its own quest, like bursting pumpkins, digging up treasure or stealing gold from the dragon.
- Quests you finished are at the top, and CLAIM ALL takes every reward at once.
- Every map you beat gives you its own trophy made of blocks: 19 for the story maps and 8 for the New Maps. On the New Maps, Easy gives bronze, Medium gives silver and Hard gives gold.
- Look at them with the new Trophies button on the home screen, or in the Quest Log. Maps you beat before count too.
- The Sandbox and level tests don't count for quests anymore.

For whoever changes it: look for `TTTRO`. `Q(group, counter, [[id, name, text, goal, XP]])` adds quests, `qAdd(counter)` counts, and `TOP` has the blocks on top of each trophy. A new map needs an entry in `TOP`, or it gets the Green Meadow one. Translations are on the v12.84 line in `L10N`.

**v12.74: Easy, Medium and Hard, and Half Cash**

- Play the adventure on Easy, Medium or Hard. Easy has weaker enemies and gives 25% less XP. Hard has stronger enemies and gives 50% more XP.
- You pick it on the home screen, and you can change it before every game. Your levels stay the same.
- Half Cash: the first enemy of every kind pays full gold and XP. Every one of the same kind after it pays half. Turn it on next to Hard, and see how far you get.
- Kingdom Conquest is gone.

For whoever changes it: `TTADV` just before the game starts at the end of index.html has both. `f` makes the enemies, the guards and their castle stronger or weaker (`dFac`), `xp` is the XP. They only work in the solo adventure. `realm.mjs` is deleted, and the server ignores old games that still ask for Kingdom Conquest. What players had saved there is still in the server's storage, but nothing reads it.

**v12.64: eight new maps**

- Press Solo, then New Maps. Every map is one big battle, and every map has its own danger.
- Candy Kingdom: the chocolate river makes everyone slow. Use the bridges.
- Mushroom Woods: small flat mushrooms throw you high into the air.
- Old Gold Mine: carts full of gold race over the rails and hit everyone in the way.
- Harvest Farm: hit a pumpkin and it bursts next to your enemies.
- Treasure Island: dig up treasure at the red X, and watch out for pirates in boats.
- Giant's Chess Board: giant chess pieces slide over the board and crush everyone.
- Red Canyon: rocks fall from the cliffs. Look at the shadows.
- Dragon's Gold: stand on the gold to grab it, but take too much and the dragon wakes up.
- Win on Easy, Medium and Hard to fill the three squares under each map. The first win gives the most XP.
- You can also play the new maps online, in the Sandbox and in your own levels.
- The small map now has the colors of the map you are on.

For whoever changes it: everything is in one block, look for `TTXM`. `XM` has one entry for each map: the theme, the enemies, `lay` (the ground), `draw` (the blocks) and `step` (the danger). `TTMAPL` is the list of all maps for the online, Sandbox and editor menus, and `CAMP` is still only the 19 story maps. Online, the host sends its clock in every snapshot (`ct`), so carts and chess pieces are at the same place for everybody.

**v12.54: the Baby Dragon has two wings**

- The Baby Dragon pet is a small version of the big dragon now. It has two wings, and they flap.

**v12.53: a Sandbox to test your defenses, and better online games**

- New mode under Solo: the Sandbox. Everything is free and your castle can't fall. Pick any enemy, how many, how strong and where they start, and see which tower does the most damage. You earn no XP there.
- Online you can play on every map. The host picks it before the game starts.
- When the host leaves a co-op game, the game goes on. The player who joined first is the new host, and everybody keeps their gold, towers and soldiers.
- If your connection drops for a moment while you host, you join your own game again.

For whoever changes it: the Sandbox is `TTSBX` just before the game starts at the end of index.html. It runs as a custom level without waves (`TTCUST.d.sbx`). The map for online games is `oMap`. A new host is made in `takeover` and `becomeHost` next to `guestRead`: guests keep the host's list of players (`h.ac`, in the order they joined), `hn` counts the hosts of a game, and `h.ow` says whose soldiers are whose. A PvP match still ends when the host leaves.

**v12.43: the weapons you picked**

- 36 weapons have a new look with more detail. Many have moving parts: the flail swings on its chain, the Fire Staff has a real fire in its cage, and the Sunfire Sword burns.
- Every weapon leaves a band of color when you swing it, and has its own sparks when it hits.
- You hold two Twin Daggers now, one in each hand. Javelins, throwing axes and pots fly in their own shape.
- The Viking Axe, the Viking Bow and the Pitchfork are gone.
- Damage, reach and prices are the same as before.

For whoever changes it: the looks are `WL` in the v12.43 block just before the game starts, and they win over `shape` from v12.33. `deck` puts glowing and moving parts on a weapon, `trail` is the band of color and `chips` are the sparks. `TTWPN` is the way in from outside.

**v12.33: new weapons, a better horse, and you choose who you hit**

- Every weapon has a new look, and the small pictures show the real weapons and towers. The Lumberjack has his new picture too.
- The horse costs 120 gold, once per game. It has a health bar and takes half of every hit while you ride. When it is hurt it goes home to rest for 30 seconds.
- The horse walks around towers now. It can't go through them any more, with or without you on it.
- New button above Target: Free aim, Closest or Strongest. Your hero then hits the enemy you face, the closest one, or the strongest one. It is also in the settings.
- The Armory is in the pause menu. Upgrades and weapons you buy during a battle work right away.
- The Falcon Knight has a falcon helmet, feathered armor and bigger wings. The caravan is a real covered wagon with a driver, treasure and two horses.

For whoever changes it: the weapons are `shape` and the pictures are `towerPic` and `wpPic` in the v12.33 block before the game starts (`TTSHOT` takes a picture of any model). The horse is in `TTRIDE` (`way` finds its path), the aim is `TTAIM.auto` and `SET.aimm`, and `TTARMN` puts new purchases to work in a running game. The Falcon Knight is `H('sky')` in the model code and in `models/chars2.js`.

**v12.23: the Falcon Knight works on phones and tablets**

- The Jump button is now a FLY button for the Falcon Knight on touch screens. One tap takes off, the next tap dives. Before, you had to tap twice very fast.
- A bar on the button shows how much wing power is left. With tired wings the button is a normal jump.
- On a keyboard it is the same as before: press Jump twice.

**v12.22: new looks for towers and traps**

- Whirling Blades: four giant saw blades spin on the walls.
- The War Drum is now the War Horn: a guard blows a giant horn. It still makes your army and towers hit harder.
- Oil Cauldron: two guards tip a big pot over the rail.
- Beehive Tower: a living tree with three beehives.
- Dragon Perch: a rocky cliff with a cave and a green dragon.
- Rolling Logs are now Rolling Barrels, with iron spikes. The Trapdoor is now the Hidden Pit, a hole under leaves.
- Costs and strength are the same as before.

For whoever changes it: `LK` (towers) and `LT` (traps) hold looks A and B, `NPICK` and `TPICK` say which one is in the game. The kinds are still called `drum`, `logs` and `pit` in the code, so old saves work.

**v12.12: five new traps**

- Bear Trap: iron jaws bite one enemy and hold it for 3 seconds. From level 4.
- Spring Plate: throws enemies high up and back the way they came. From level 5.
- Stink Mushrooms: a poison cloud that also slows enemies. From level 6.
- Rolling Logs: three logs roll down the road and knock enemies over. From level 7.
- Trapdoor: small enemies fall in and are gone. Big ones only get hurt. From level 8.
- You can upgrade each trap to level 5. It hits harder and is ready again sooner.

For whoever changes it: `LT` holds the looks (A and B) of each trap, `TPICK` says which look is in the game, and the numbers are in `SV`, all in the towers block near the end of index.html. A new trap also goes into `TRAPS`, `BLD`, `BICO`, `UPB`, `UPC`, `UNL`, `COL` and at the end of `BTK`.

**v12.02: every round starts at your own castle**

- When you win a round, you and your army go back to your own castle. You can no longer wait at the enemy gate for the next round.
- If you walk back to their castle while you prepare, you are sent home when the battle starts.
- It works in solo and in Co-op, for every player.

For whoever changes it: `TTHOME` just before the game starts at the end of index.html. It hooks into `visuals`, because a guest in Co-op never runs `step`.

**v11.92: six new towers**

- Whirling Blades cut everyone who comes close. The War Drum makes your soldiers, your hero and your towers nearby hit harder.
- The Oil Cauldron pours burning, sticky oil on the road. The Harpoon Tower hooks an enemy, drags it in and pulls flyers down.
- Bees from the Beehive Tower chase enemies and sting them. A young dragon lives on the Dragon Perch and breathes fire.
- Hiring soldiers works again.
- Online, your friends now see towers, walls and soldiers in the right places on the whole map.

For whoever changes the towers: `TTNT` near the end of index.html has the size, stats and actions of these six, and the moving parts are in `t.nx`. A tower type must also be in `BLD`, `BICO`, `UPB`, `UPC`, `UNL`, `TT`, `DCAT`, `BTK` (only add at the end) and in `D`, `COL` and `topY` of the upgrade parts. Online positions use `POSK`. The enemy war camps are `TTWCAMP`, because `TTCAMP` is the army's meeting place.

**v11.82: war camps on the sides of the map**

- From Level 3 on, enemies don't only come out of their castle. War camps on the left and right edges of the map send part of every wave straight at your castle.
- Level 3 to 5 has one camp, Level 6 to 11 has two (one on each side), and from Level 12 there are three. About a third to a half of each wave comes from the camps.
- The camps are there while you build, and they show on the map as red squares, so you can see where the attack will come from. Spread your towers and soldiers out: waiting at the enemy castle door doesn't stop them any more.

For whoever changes it: `TTWCAMP` near the end of index.html. Camps are placed on free, reachable ground on the enemy half of the map, only in solo games (not online, Hero Mode, archery or custom levels) and never on island maps. Kings and giant bosses still come from the castle.

**v11.72: the Phantom, a ghost you can't see**

- A new enemy, the Phantom, can come from Level 25 on. Nobody can see it: not you, not your towers or soldiers, and not the map.
- It floats through walls and over traps, straight to your castle, and shows itself with a shriek when it reaches your gate. Then it attacks the gate.
- A cold wind and a message warn you when one is coming. Keep soldiers by your gate to meet it. Splash damage or a lucky swing can hurt it on the way.

For whoever changes it: `TTPH` near the end of index.html. A hidden Phantom keeps `moonT` high (the same flag that hides moonshadows from every target search and from guests online) and drops it at the gate. Its model is `phantom` in the model code and in `models/chars2.js`.

**v11.62: new heroes, new mythical creatures and the Mammoth**

- The Knight, Paladin, Ranger and Mage have a new look. The Knight has a helmet with a plume.
- All mythical creatures have a new look and their own special move. The Seepers, Grapplers, War Elephant and Trojan Horse are new too.
- New troop: the Mammoth. It costs more than the War Elephant, hits almost twice as hard and throws enemies back.
- Seepers, Grapplers and Siege Towers now work from the edge of the moat. Before, they got stuck at a closed gate.
- Creatures that evolve at level 10 are not invisible any more.

For whoever changes the models: `TTM.hero` puts the picked hero look on the hero's old joints, so weapons, riding and dodging keep working; `PICK` in `models/game.js` says which look (A or B) is used. The sources in `models/` and the `TTM` block in index.html must stay the same. The Falcon Knight, legends, pets and bosses still have their old models.

**v11.52: trees, stone and ore on every map**

- Every map now has trees, stone, iron, gold and crystal. Bouncy Clouds, Giant Treehouse, Upside-Down City, Spider Web, Solar System and Cosmic Star had none.
- From the second map on, some of everything grows near your own castle, so you don't have to walk to the edge of the map.
- Endless Ocean and Whirlpool Bay have palm trees and rocks on land. You can still dive for coral.

For whoever changes the maps: `topNodes` (next to `layNodes`) fills up what the side strips could not place. The amounts are in `NMIN`. It uses the map seed, so online players see the same spots, and in PvP both castles get the same amount nearby.

**v11.42: day and night, and a horse to ride**

- The sun goes down and comes up again while you play. At night there are stars and a moon, and lanterns light up the towers, streets and castle gates.
- A horse waits next to you in most realms. Walk up to it and press Ride the horse (on a computer, the key left of 1). It is much faster, and you can fight from the saddle. It follows you when you get off.
- Hero Mode: a closed gate stops your shots. Climb the wall to shoot, or walk outside.

For whoever works on this next: `TTDAY` (one day is 240 seconds; online it follows the clock, so everybody sees the same), `TTRIDE` and `TTGATE` near the end of index.html. Islands you sail or fly between have no horse, and space has no day.

**v11.32: knockback**

- Your hits throw enemies back. Slow, heavy weapons throw them farther, and big monsters are harder to move.
- Enemies throw you back too. Ogres and other big monsters hit hardest and can even knock you off your feet.
- Knock an enemy into a wall, tower or rock to slam it: extra damage and a short stun. Knock one into its friends to bowl them over.
- New XP upgrades (Armory > Upgrades): Heavy Blows I to V (+25% knockback each), Steady Feet I to V (15% less knockback from enemies each) and Wall Crusher (double slam damage, longer stun).
- New potions at the crafting table: Ram (key .) throws enemies twice as far, Ironfoot (key ;) stops anything pushing you, and Shockwave (key ') blasts everyone around you back.

For whoever changes it: the code is the `v11.32: knockback` block just before the game starts at the end of index.html (`TTKB2`). It wraps `hurt` (the pushes), `phys` (slams and bowling) and `ragdoll` (knocked-out enemies fly as far as the hit), and adds `TTPOTS.ram`, `iron` and `shock`.

**v11.22: the Bolt Thrower is gone**

- The rapid-fire tower that used to be the Swivel gun has been removed.
- If you had one in a saved game, you get its gold and iron back.

**v11.21: new characters, with new animations**

- Workers, soldiers, monsters, siege machines and flying units have a new look. You can tell them apart by their shape.
- They move better: knees and elbows bend, capes swing, shields go up, and wings flap, glide and roll.
- The Battering Ram has a blue and white roof, and the bat looks like a real bat.

For whoever changes the models: `TTM` near the end of index.html (`attach`, `step`, `limp`) draws each unit as one mesh moved by its joints. The sources are in `models/`; change both. Heroes, pets, bosses and mythical animals still have their old models.

**v11.11: the game and the website keep themselves up to date**

- An open or installed game notices a new version. On the home screen it loads it by itself. In a battle it waits until you go back to the home screen.
- The website always shows the newest version and what's new in it.

For whoever writes the next version: the website reads these notes (`cloudflare/news.mjs` turns the newest four into `version.json`). Write the bold first line and the bullets so that players can read them.

**v11.10**: **The cube is bigger.** Every side of Upside-Down City is 48 blocks wide (it was 32), so the map has more than twice the ground, with more buildings to match. Saved runs move along with your castle, and custom levels with their own ground keep their size.

**v11.09: tower upgrades worth seeing, a hero who flies, and no more guns**

- **Tower upgrades:** every level builds something new. Level 2: timber and torches. Level 3: four corner turrets. Level 4: royal banners and a crown. Level 5: glowing runes and a ring of floating stones. Each kind of tower also gets its own parts, such as dragon heads on the flame tower. Archers stand on the archer tower. The parts fly in, drop and lock into place (`TTUP`).
- **Falcon Knight:** a new hero with wings (1,000 XP). Press Jump twice to fly for up to 7 seconds, throw spears from the air, press Jump again to dive. The wings rest on the ground (`TTSKY`).
- **Archers** carry a quiver, nock an arrow and pull the string back before they shoot, and so do the Ranger, enemy archers and the bows in the arena (`TTBOW`). Shooting speed is the same.
- **No more guns:** the Musket, Long Rifle, Blunderbuss, Organ Gun, Hand Mortar, Fire Arrow Launcher and Void Launcher are gone. The Swivel gun tower is now the Bolt Thrower, and jetpacks are feather wings.
- The crafting table shows its recipe grid again.

**v10.99**: **Follow, Charge and Hold are back**, inside the Lines panel. An order stays until you give another one or the battle ends. Charge hits 40% harder for 6 seconds, then the army is tired for 8. On Follow the army still braces by itself when you stand still near danger. **Level 10 is a fair first boss fight:** one king with half the health and 2 ogres, instead of three kings and 10 ogres.

**v10.89**: **You are always your hero.** Turning into one of your own soldiers is gone: the button next to a soldier, the ` key, "Play as this" in the Lines panel, and the side quest One of Us. Your skins, weapons and hero class matter again.

**v10.88: the medieval look, and an army that thinks for itself**

- Every menu now has a stone frame around parchment, wooden boards behind the buttons, and vines in the corners and on the big buttons.
- Buttons have colors, light and shade: gold for the main button, red for attack, blue for Army and Lines, green for Defenses, purple for Powers.
- The Follow, Charge and Hold orders are gone, and so are the group orders. The army follows you by itself. When danger is close and you stand still, it braces and takes half the damage.
- Flank is now one button in the Lines panel (key 0). It also pops up by itself in front of a line of pikes.
- The war lessons teach the new way. The lesson about groups is gone.

**v10.78**: From player feedback on an iPad. **How to win:** new players see one card before the first battle with the goal in three pictures (protect the blue castle, build towers and lead an army, break the red castle) and how to move and hit; also in the pause menu (`TTGOAL`). **Tablet buttons** are smaller and sorted into groups: Dash, Run and Jump around Hit, Lines above Follow, Auto beside the pause button. Jump no longer covers Powers in small windows like the itch.io page. **No more getting stuck zoomed in:** two-finger and double-tap zoom are off in the menus too, and every menu uses the real window height (`--vh`). **Full Screen** is on the goal card and near the top of the pause menu on touch screens. Also in Spanish and French.

**v10.68**: **The red soldiers are back.** They stand in the enemy formations side by side with the goblins, orcs or skeletons (`RDK`), and move, fight and get hurt like them. **The Lines button** is a big button of its own again on computers, with its picture, next to the army orders. It also shows on levels 2 and 3 now, and no longer waits for level 4.

**v10.67**: **The red guards are gone.** Goblins, orcs or skeletons (each map its own look: `gride`, `gbow`, `gshield`, `gthug`, `gbrute`, `gpike`) defend the enemy gate in a real formation. They drill, step up to you, turn to face you, close ranks and fight. Everybody can hurt them now: half damage from the front, a little more than normal from the side or behind. The right lines still break them quickly, and so does beating half of them; the wrong lines mean a hard fight instead of a wall (`drill`, `guardAI`). **Best Lines:** one yellow button sets the rows and the shape for whoever stands there (`TTGL.best`), HOLD! against a charge and FLANK! against pikes. **Groups:** Swords, Spears and Archers can each have their own order (`TTGRP`). **FLANK** against pikes: half holds in front, the other half runs around the side by itself. The flank lesson is shorter, level 9 has a new lesson about groups, and the guards are softer in the first tutorial. Also in Spanish and French.

**v10.57**: Seven more things from the goals list. **Trojan Horse** (Army > Siege, 280 gold): the enemy takes it for a gift, leaves it alone and pulls it through the gate, then 6 mercenaries jump out and open the gate; it waits outside while a guard line stands (`TTHORSE`). **Targeting key:** Tab, or the TARGET button when enemies are near, picks an enemy; again for the next one, hold to let go. Hits, shots, auto fight and the camera stay on it, and its health shows with the other bars (`TTAIM`). **Hits from behind** flash with a star made of blocks (`TTBACK`). **Stamina:** the bar turns grey only when it is used up completely. Until then you can stop and run or dash again with what is left; a grey bar has to fill all the way first. **FLANK:** both halves get the same mix of troops, each kind in its own row; soldiers who join later go to the smaller half (`assign`, `evenOut`). **Nobody walks into walls:** passing heroes, enemies and soldiers go around trees, rocks, towers and walls (`TTNAV`), and the passing dragon really flies. **Flyers** attack in one piece, arms, wings and legs included, and so does your hero when flying or dashing. On sideways phones a full hotbar scrolls instead of covering the Hit button.

**v10.47**: One look for every menu. Gold is the main button of a screen, red is attacking or danger, blue is what is picked, and everything else is cream; small buttons have rounded corners. **Home:** your name and Sign In at the top, Continue starts your saved level right away, and the other buttons are sorted into Your Hero and Community. **Settings:** a gear button with graphics, music, sounds, language, keys, full screen and credits. **Barracks, Defenses and Powers:** tabs, small cards, and a details panel with the Hire, Build or Cast button. Tap a card to see it, then use the button. **Battle:** Hit is the biggest button. On a computer the army orders are always open at the bottom left. The code is the last module in index.html (`ui47` styles, `TTDOCK`, `TTSETT`, `TTSHOPEL`).

**v10.37**: The low, normal and high bow shots and the aim dots are gone again. Arrows still fly in a real curve.

**v10.36**: Everything left on the goals list. **Your progress is kept:** before every battle the game saves your gold, materials, gear, towers, walls and army. If your castle falls you try the same level again with all of it, and the solo screen has Continue and Start Over (`TTSV` near the end of index.html, saved in `PS.sv`). Hero Mode still starts over. **Real arcs:** arrows and spears fly in a true curve (`shoot`, `balStep`), cannonballs too, and dots show the path of your own shot. Press your bow's number again, or tap it, to shoot low, normal or high; high shots clear walls and soldiers. **Building grid:** on maps without fixed spots a grid shows while you build, with a see-through tower on the square you picked; click, tap or press F to place it (`TTGRID`). **Tower upgrades cost materials** as well as gold, from solo level 6 on (`UPB`). **New character icons:** the Barracks, the Armory, the Army Lines and the hero cards show pictures of the real characters, made by the game when it loads. The Multiplayer title is centered. The GitHub wiki is written from the `wiki/` folder.

**v10.26**: No more folding menus. Pause, home, solo and multiplayer show everything at once under headings; the pause menu is wider, with two columns on big screens. Your name and account are always at the top of the title screens, and the pause menu says who you are. The hotbar shrinks (or takes two rows) so that it never runs under the buttons on the right.

**v10.25**: A yellow **Talk to the Druid** button (or Monk, Barbarian, Bard, Warlock, Oathbreaker, Dragon) shows up whenever one of them passes by, from anywhere on the map. It opens a window with their portrait, what they have to say (TALK shows the next line, often a tip), what they cost, and HIRE. T opens it when they are close. They stop and turn to you when you walk up to them, and U no longer buys them by accident. Also in Spanish and French.

**v10.24**: The Army tab says when your army is full (16 of 16), and also when siege machines or workers are full. Full troops are dimmed and say Full. A message also appears once when the last place is taken. Players who joined an online game see their own count, and no longer get told a soldier was hired when there was no room.

**v10.23**: The respawn time no longer grows. You are always back 4 seconds after a knockout, no matter how often it happens in a level.

**v10.22**: The opening story names Tantrum when he appears, instead of "something hollow", which was left over from his old name.

**v10.21**: Real battle tactics, and lessons that teach them. **Orders** (tap the flag, or 0): FOLLOW; CHARGE hits 40% harder for 6 seconds and then tires; HOLD is a defensive position, soldiers who stand still take about half the damage; FLANK is new, half the army holds here and the other half follows you. Hits from behind do 50% more (25% more against you, except in the BOX shape). **The enemy uses tactics too:** great charges from level 8 on (stop them with HOLD and Spearmen in front, or with 8 tower hits), and a new guard, Pikes, that can't be broken from the front: pin them with FLANK and hit their side. **Towers:** two kinds of towers on the same enemy do 30% more (crossfire), and towers do 50% more to enemies that stepped in a trap (kill zone). **War lessons:** four guided levels after the first tutorial, one per level from level 5 on, also for players who finished the tutorial long ago: defend, shapes, flank, kill zone. Each can be skipped. `TTWAR` (lessons), `TTCH` (charges) and `TTORD` (orders) are near the end of index.html; `PS.wl` remembers finished lessons. Also in Spanish and French.

**v10.11**: Simpler menus and fairer multiplayer. **Menus:** the home screen has three centered choices and four small buttons, the rest is under More; the solo, multiplayer and pause screens fold their lists away. The row with Armory, Quests and Friends can be clicked again (it was dead since v9.33). **Multiplayer:** everybody has their own gold. More players mean 80% more enemies each (90% in Hero Mode), who are 12% stronger. You can join a co-op game late: you get some gold to start, and 40% of the XP, rising to all of it after 3 levels. Sandbox Arena opens at solo level 5, PvP at 10 and Hero Mode co-op at 15. **Army camp:** new soldiers and workers start in a fenced camp next to the castle with a 5 second shield. Workers run back there from enemies. **Building:** fixed building spots are only on the Green Meadow; on other maps you build anywhere, with a tower limit that grows with your castle. **Hero Mode:** jump off the wall to crush the monsters below. **Stamina:** five Endurance upgrades in the Armory. **Seven new potions:** Stamina, Swiftness, Stoneskin, Battle Brew, Frost, Life Drain and Golden Touch.

**v10.02**: Goals that ask you to build now tell you how to make room when your building spots are full (take a tower down, or upgrade your castle).

**v10.01**: A proper **Unban** button on the control board. Kicked and banned players now have their own list right under Players online, and a big green Unban button there, in Players online and in All players, with a red tag showing how long is left. Unbanning now really lets the player back in: a kicked player's game is told right away, and a banned player's game checks once a minute, so nobody has to reload or wait out the clock. The ban warning no longer opens again over a solo game each time the game checks.

**v10.00**: A fairer fight. Enemy waves stop getting bigger after the fourth one in a level, and after every fourth wave the enemy regroups for a bit so you can push ("Push now!"). Green Meadow levels 5 to 10 start with smaller waves instead of jumping straight from 3 enemies to 17. Fixed: crows that stole gold got stuck at the edge of the map forever.

**v9.99**: Army Lines decide battles. **Guard lines:** from level 4 an enemy line stands in front of the red gate (Riders, Archers, Shield Wall, Ambushers or Brutes, changing every level; two lines from level 8 on). Heroes, towers and arrows can't hurt it, and the gate and castle can't be damaged while it stands. Only an army marching in with the right front row, and from level 6 the right shape, breaks it; the wrong lines get thrown back with a message saying what was missing. The Army Lines panel shows the enemy and a checklist, the LINES button lights up while something is missing, and new soldiers hired at the front join you there. Not in levels with a king, Hero Mode, player against player, custom levels, or sea and sky maps before your troops can cross (`TTGL` near the end of index.html: `PL` the enemies, `check` the rules). **Recommended army and towers:** every level says how many soldiers and towers it needs, on the Army and Defenses buttons and in both menus, with a RECOMMENDED tag on what to get next (`REC`). The tutorial levels ask for more of both, and level 4 teaches the first guard line. Also in Spanish and French.

**v9.89**: The biggest boss is now called **Tantrum** (he was the Hollow King), and the land is the **Nineteen Realms**. The army turns in good order: small turns are a wheel the soldiers can keep up with, big turns no longer end in a crowd, and when you stop, an army that was facing you turns around to look where you look.

**v9.88**: A new tower, the **Arcane Obelisk**: a tall carved stone with a mage on top who hurls arcane bolts at up to 3 enemies at once (4 from tower level 4). It opens at Level 4 on Green Meadow. The Tesla coil is now the **Lightning Brazier**.

**v9.87**: Jetpacks are jetpacks again, and the Tesla coil got a new name.

**v9.86**: Firm boundaries for soldiers. **No more glitching through things:** soldiers and enemies on foot can't end up inside walls, moats or cliffs, or be pushed through them; anyone put down inside a wall moves to the nearest free block (`BND` near the end of index.html). **Around walls:** when a wall is in the way of a soldier's place in the lines he walks around it through the gate, or stands behind the hero if that is too far. **No crowding:** soldiers of one army don't stand in each other and don't shake when a place is taken. They also bump into enemy towers. **ATTACK! is writing now:** in the first lessons it has no box, and the army charges by itself after a count of 3 (Enter starts it at once). The lesson hints lost their boxes too.

**v9.76**: A medieval armory and a faster start. Nothing in the weapon and tower lists is newer than the 1700s now. The Laser Sword is the golden **Sunfire Sword**, the Plasma Gun is the **Stormbolt Wand**, the Minigun is the **Organ Gun**, the Bazooka is the **Hand Mortar**, the Rocket Launcher is the **Fire Arrow Launcher**, Gas Grenades are **Stink Pots**, Molotovs are **Fire Pots**, the Shotgun is the **Blunderbuss**, the Rifle is the **Long Rifle**, the Tesla coil is the **Lightning Brazier**, the Sentry gun is the **Swivel gun**, the Land mine is the **Buried powder keg**, and the Kamikaze is the **Powder Runner**. Jetpacks stay jetpacks. They work the same, and you keep everything you own. **Green Meadow unlocks faster:** something new to build on every level, and everything is open at Level 7 (it used to be Level 10).

**v9.66**: Everything runs on Cloudflare now. The old Render server and its code are gone, and the game's messages point to app.towertantrum.com.

**v9.65**: Dodge. E hops to the right of the screen and Q hops to the left. Hits miss you during the hop, and a dodge that makes a hit miss gives its stamina back. It costs 25 stamina and is ready again after 1.2 seconds. Dash moved from E to tapping forward (W) twice, and needs a full stamina bar like before. Army orders are on 0 (Q did that too until now). All of them can be changed under CONTROLS, and keys you saved before move over by themselves. In online games the host knows about your dodge and dash, so its enemies miss too.

**v9.63**: You command the army. **In front of you:** on Follow the army marches ahead of the hero, turns with you and hurries to keep up (it used to walk behind). The camera looks a little further ahead so you see the front row. **Army Lines:** the LINES button (or -) opens a panel with four rows from the enemy side to you. Drag a troop type to another row, or tap it and then tap a row: spearmen in front, swordsmen at the back, anything you like. It also has the four shapes (line, column, wedge, box), the three orders (follow, charge, hold) and "Play as this" for the troop you tapped. Colored squares on the grass show each row, the game keeps running, and in a solo battle time slows down while the panel is open. Rows are saved with your progress (`PS.rows`). **Rows matter:** the front row goes for the enemy first and the rows behind join in one after another; spearmen in the front row hold their ground; medics keep their place in the lines. Every player in co-op and PvP has their own lines. **Gates:** every soldier near a gate hits it now, and archers shoot at it, instead of only the first two or three. The fourth lesson teaches the panel. The code is `TTFORM` and `TTLINES`.

**v9.53**: Castle walls you can fight from, and bodies that bend. **Hero Mode's wall** is three blocks thick now, with a wide walkway, low rails so you don't fall off, big stone teeth to hide behind, and six wide stone staircases instead of steep ladders. **Fight from the top:** up there HIT becomes POUR. Tip boiling water on a crowd (burns and slows), burning oil (sets the ground on fire) or rocks (hit hard and stun). Tap the bucket button (or Tab) to switch, or to use your own weapon. A marker shows where it will land. **Your soldiers do it too:** half of them guard the wall by themselves, run to where the enemies are, pour water, drop rocks and shoot arrows, and come down if enemies get inside. The WALL GUARD button (or -) picks half, all or off, and soldiers who follow you come up when you do. It all works in co-op and with auto fight. **Animation:** heroes, soldiers and enemies have knees, elbows and necks. They run, wind up, strike and land with bent arms and legs, look at who they are fighting, and capes swing behind them. Your army cheers after a win, some enemies drop to their knees and fall over, beasts lunge when they attack, new soldiers pop in, and towers rise out of the ground. Fixed: a cream-colored box that could cover the screen during a kill streak, and pools on the ground are blocky now.

**v9.43**: No more easy wins. **Attack power:** attacks use a blue bar on the attack button and under your health. It refills in about a second when you pause. Fresh hits are 75% stronger; with an empty bar melee hits are weak and slow, and bows and magic stop until it refills. Chopping and mining are free, and the first lessons use half. **Blocking:** from level 3, enemies that take a few quick hits raise a shield for a second, take 25% damage and hit back. **Their castle:** in Hero Mode archers shoot anyone who camps near it, and enemies are shielded when they walk out. In the campaign, archers answer long-range shots, ranged heroes hit the gate while it stands, and the castle behind a closed gate takes almost no damage. **Fair rewards:** the end-of-game XP counts only levels won in that run (restarting from a late checkpoint used to give thousands of XP), being knocked out gives no XP, goal XP is full only the first time per level, and leaving a PvP match in the first 90 seconds gives nothing. Potions have a short wait, each knockout in the same level takes longer to come back from, bosses can't be frozen over and over, and Auto fight does 75% damage. The code is the v9.43 block near the end of the game script (`TTPOW`).

**v9.33**: A big fighting and castle update. **Hero:** real armor, a cape, a shield and a pixel face that changes (calm, angry, hurt, happy, blinking). **Fighting:** every weapon type has its own three-hit combo (the third hit is stronger and knocks enemies back), blocky swing trails, a shield that comes up when enemies are near and softens hits from the front, and new walking, running, jumping and landing moves for heroes and soldiers. **Buttons:** HIT is a big square button that shows your weapon, its cooldown, the combo, and what it will do (HIT, CHOP, MINE, SHOOT). AUTO (or =) makes the hero fight by himself; moving takes over; it is off in PvP. **Camera:** turns and zooms by itself, looks down inside castles, tilts to show the enemy castle, and sees through walls in front of you (Settings: Camera moves by itself). **Castles:** open yards inside; yours grows at castle levels 3 and 5. The enemy castle cracks, burns and falls apart as it loses health, with a bar of ten blocks over the gate. **Building:** only on fixed spots (4 at first, castle upgrades open up to 12) and road spots for traps and walls. Look at one and press G. You can take a tower down for part of its cost. **Cannons** have a new model, turn to face enemies and kick back. **Army:** marches in formation: line, column, wedge or box (the FORMATION button or -). **Goals:** three per level with gold for each and a treasure for all three. **Physics:** weight when you run and stop, bodies tumble and knock into others, rubble bounces. Tutorial notes no longer look like buttons. The code is in the two v9.33 blocks near the end of the game script (`TTAUTO`, `TTSPOT`, `TTFORM`, `TTGOAL`). Island maps (river, ocean, sky and similar) keep the old castle size.

**v9.23**: Tab no longer opens the Quest Log, which was easy to press by accident and covered the screen. The Quest Log is on ] now (it can be changed in Controls), and is still in the pause menu. Tab still closes it. The Quest Log, Spellbook and Armory keys do nothing in the level editor and Kingdom Conquest, where those windows used to open behind or on top of the screen. Saved keys that used Tab move over once.

**v9.22**: The big arrow shrinks when you stand next to what it points at, so it doesn't cover your hero in a fight.

**v9.21**: The story comes first. New players see the opening the moment the page loads, then go straight into the first fight (SKIP is always there). The five opening scenes are painted again at four times the pixels, with dithered skies, light and movement: the kingdom, the breaking crown, Tantrum and his army, the last castle at night, and the morning at the gate. Story text sits in a gold-framed box with much bigger letters, bigger portraits and bigger buttons. The arrow that shows new players where to go is a bold golden arrow with a dark edge, bigger than before, and it always faces you. iPads and other tablets get their own sizes: the stick, HIT, RUN, DASH, JUMP, army orders, Army, Defenses, Powers, the hotbar, the map and the health bars are all about 1.6 times bigger.

**v9.12**: Your army fights for you. On Follow, soldiers used to stand next to you and never touched the enemy gate or castle. Now they break the gate and attack the castle as soon as you get close to it, they go after enemies from further away, and if you fall they keep fighting instead of walking home. Hold and Charge work as before. The red castles of the first four levels have a bit more health, because the army helps now.

**v9.11**: New players start playing right away. The page opens in the game instead of on the title screen, with only a way to walk, a HIT button and your health on screen. One short line at a time says what to do, with a big arrow: beat three goblins, press ATTACK, break the red castle. The first win takes well under a minute. After that a new button shows up with each level: Army, running and wood on level 2, Defenses and the map on level 3, upgrades and army orders on level 4, and everything else on level 5. Early battles have small waves and a small red castle, you march straight to their gate, and when your army runs low the game tells you to call more soldiers, who arrive next to you. The story opens on level 4, once you know how to play. The title screen is one big PLAY button until then, with "More ways to play" under it, and "Skip the tips" turns all of this off. Players who already beat a level see no change.

**v9.01**: The solo campaign is a story now, told like a classic role-playing game. It opens with pixel-art scenes about the broken crown, then you wake up outside the last castle, say your name and meet Bram the gatekeeper. Nib the goblin and Captain Wren join you later; they stand by the castle and you can walk up and talk to them (T, or the button), and they comment between waves. Each of the 19 maps is a chapter with its own opening, a scene halfway through and a ruler who gets a few words when beaten: let them go (+7 crystals) or finish them (gold). The game remembers. There is a twist at the end and three endings; if you let 12 or more rulers go and take the last choice kindly, you get the best one, and rulers you spared fight beside you at level 150. The Quest Log has a Story tab. Scenes can always be skipped, and they pause the game. There is no story in multiplayer, Hero Mode or player-made levels. The ages are completely gone: no age recipes, icons, labels or locks. The story's buttons are in Spanish and French; its conversations are in English for now. The code is in the two story blocks (`TALE` is the script, `TTSTORY` runs it).

**v8.91**: A sunset icon. The app icon, browser tab icon and title screen logo now have a blocky purple and orange sunset sky with light rays behind the monster, matching the cover art (they were green before).

**v8.90**: New sharing pictures in the style of the cover art: the battle scene with a big cream TOWER TANTRUM title. `app/social.jpg` (1200 × 630) is what shows up when someone shares the game's link on Discord, YouTube, in messages and so on; the game page, install page and leaderboard all use it. `app/screen-wide.jpg` (1280 × 720), the wide picture in the install window, now matches it. The language buttons show the word Language instead of an emoji.

**v8.89**: The game speaks Spanish and French. Pick English, Español or Français with the Language buttons on the title screen or under Language in the pause menu's Settings; the choice is saved. Players whose browser is set to Spanish or French start in that language. The title screen, menus, buttons, the top bar, the button tour, the tutorial, the editor, win and lose screens, and in-game messages are translated. Names and descriptions of weapons, troops, towers, creatures and legends stay in English for now. How it works: the English text is swapped as it appears on screen, using the Spanish and French lines in `window.L10N` (the script just before the game script). To translate new text, add a line there; `#` stands for a number and `*` for any text. Chat stays exactly as players typed it.

**v8.80**: Running and dashing are fair now. Tapping Shift on an empty stamina bar no longer lets you run forever. You can only start a run or a dash when the stamina bar is full. A run lasts about 4 seconds, until you stop or the bar is empty, and then the bar has to fill all the way up again. The bar turns grey while it refills, and the RUN and DASH buttons fade until you can use them. You can still dash in the middle of a run, and the speed potion still lets you run without using stamina.

**v8.79**: The GitHub repo is now called Tower-Tantrum (it was BlockRealm), and the comments feature uses the new name. Nothing changes in the game.

**v8.78**: Kingdom Conquest's world is nine times bigger. There are now 9 huge lands (each as big as the whole old world) with 81 named realms, 324 castles, 972 checkpoints and a great keep in the middle of every land. Up to 48 players and more than 20 computer kings share it. Armies ride 60% faster when nobody is fighting, new players start near other kingdoms so there is always someone to fight, and the map has two views: the whole world, or a closer look around you.

**v8.68**: Kingdom Conquest is now a whole world. The map has 9 realms (from The Frostlands to the Ember Wastes) with 144 provinces, 36 castles and 108 checkpoints. Everyone starts with one real castle and a small army that marches behind them. Hire Swordsmen, Archers, Spearmen, Knights and Giants, beat the guards at a checkpoint and hold it to take the land around it, leave guards behind, upgrade your castle through 5 levels, fight other kingdoms army against army, and charge at castles to raid them for gold. Own all 12 checkpoints of a realm to rule it, or take on Tantrum's Keep in the middle. Castles can never be taken, kingdoms can't attack anyone less than half their size, a player you just beat is safe from you for a minute, and waiting outside a castle sends you home. Your castle, gold, troops and some land are saved for next time.

**v8.58**: Fairer PvP and potions online. No more spawn camping: when you respawn in PvP you pick the safest of three spots in front of your castle (the one farthest from the enemy player) and get a 5-second shield, and an enemy player who stands in your spawn gets shot by your castle guards (about a fifth of their health every second) until they leave or fall. The enemy player is always shown, with a red marker over their head that shows through walls. Online games (PvP, co-op and the arena) start with 6 bones, rocks and ore often give bones and trees sometimes do, and beating enemy troops or the enemy player gives bones, so potions can be made.

**v8.48**: The music gets quieter while anyone is talking on voice chat (you or a teammate), down to about a fifth of its volume, and comes back smoothly about a second after the talking stops.

**v8.38**: Kingdom Conquest, a new online mode you unlock by beating the last level. The whole kingdom opens up as one big map, and everyone who finished the game fights over it: walk out of your land, draw a loop and come back to claim everything inside, and cross a rival's trail to send them home. Your castle and villages grow with your land, and your kingdom is saved for next time. You can never lose your keep, a 3 by 3 square. Big kingdoms can't touch anyone less than half their size (small ones can fight back), nobody can hit the same player twice within 30 seconds, camping near a keep sends you home, and huge kingdoms crumble at the edges. Computer kings fill the map when few players are on.

**v8.28**: Every map has its own signature event. Green Meadow is now 10 levels (lessons and unlocks fit in those 10, everything is unlocked by Level 10), and the other 18 maps have 7 or 8 levels each, still 150 in all. New events during battles: Lazy River (loot crates and enemy rafts float down the river), Toxic Swamp (gas bubbles burst into poison, toxic fog), Endless Ocean (sharks bite swimmers, storms), Lava Falls (eruptions rain lava rocks), Chained Sky (wind gusts push everyone sideways), Sawblade Fields (the saws speed up, a lever stops them), Fireball Gauntlet (capture a fire cannon to shoot the enemy), Frozen Isles (blizzards), Bouncy Clouds (lightning storms, golden launch pads), Aztec Ruins (grab the golden idol, its guardians wake up), Giant Treehouse (squirrels steal wood, branches fall), Upside-Down City (gravity flips), Spider Web (webs trap your troops, the Spider Queen), Giant Flower (healing nectar blooms), The Labyrinth (the maze shifts and opens new passages), Whirlpool Bay (low tide calms the whirlpools and lets troops wade), Solar System (solar flares scorch a strip of the map) and Cosmic Star (the black hole grows, meteor showers). Falling dangers show a red square first. Each map shows an intro card the first time you reach it. Each map's own themed enemies (bats, sharks, wraiths and so on) show up again: their level numbers were left over from the 600-level campaign.

**v8.18**: Three clear ways to play. The title screen now opens on three big choices: Solo Tower Defense (the campaign and Hero Mode), Multiplayer (Co-op, PvP and the Sandbox Arena, with the server browser), and Create & Play Levels (the level editor and player-made levels). Each solo and multiplayer screen only shows what that mode needs, with a Back to Modes button. Armory, quests, spellbook, leaderboard, friends, music and the rest sit in one row under the three choices.

**v8.08**: A roomier editor and flying soldiers. The level editor now shows the whole map as big as the screen allows on the left, with one control panel on the right and six categories: Towers, Ground, Nature, Waves, Rules, and Map & Info. Towers need 3 empty tiles between them, so a level can't be spammed with towers. When you become a Sky Ranger, Flying Knight or other flying soldier, you can now fly (Space or JUMP switches between high and low), and a Sky Ranger keeps shooting arrows while flying.

**v7.98**: Build your own map in the level editor. A new "Build the map" mode paints the ground: land, sky gaps (only flyers, chain bridges and you can cross them), chain bridges, lava (burns anything walking on it), roads, and trees, rocks and bushes, with a brush (small, medium, big), rectangles, island stamps you drop with one click, and straight lines for bridges. You can start from an island chain, two islands, all land or the map's own layout, and any of the 19 maps gives the look (sky, poison swamp, forest and so on) while your layout stays. The editor checks that enemies can reach your castle and won't publish a map where they can't. Custom maps are stored compactly with the level, and towers can only go on solid land.

**v7.88**: Control every enemy wave in the level editor. Each wave now has its own settings: when it starts (when the battle starts, a timer after the last wave, or once the last wave is beaten), how long to wait, its route (mixed, main road, left side, right side or both sides; the side routes are drawn on the editor map), how it spawns (one at a time, normal or all at once), its speed (slow to very fast) and its health (x0.25 to x6). Waves can be moved up and down and copied. The game announces each wave and where it's coming from. Older levels keep working with their old timing.

**v7.78**: Tools swap in by themselves. When you hit a rock or ore, your character pulls out the Stone Pickaxe (if you have one), and when you hit a tree they pull out an axe (Battle Axe, Great Axe or Viking Axe), then switch back to your weapon. You get the tool's bonus (double stone or double wood) whichever weapon is selected, and you can even mine and chop while holding a bow or staff, as long as no enemy is close.

**v7.68**: The level editor and online levels. A new LEVELS button on the title screen opens player-made levels: search by name, maker or level code, sort by newest, most played or most liked, and see each level's plays, clear rate and likes. CREATE A LEVEL opens the editor: pick any of the 19 maps (and a new layout for it), place your own towers and enemy towers on a top-down map, build up to 15 waves from any enemies (bosses too), choose how to win (destroy the castle or survive every wave), a twist, starting gold and materials, preparation time, enemy castle strength, a starting army, and which towers and troops players may use. TEST plays it right away, SAVE keeps it on your device (My Levels), and PUBLISH puts it online with a 6-letter code (publishing again updates it). After playing someone's level you can LIKE it, and the first clear of each player level gives XP. Levels are kept by the online server (social.mjs): names are checked by the chat filter, a player can share up to 40 levels. The campaign is now 150 levels: Green Meadow keeps its 20, the other 18 maps have 5 to 9 each, so the campaign, the levels and multiplayer each make up about a third of the game.

**v7.58**: Twists, surprises, a journey you can see, and difficulty that fits you. From Level 4, every level (except king levels) has a twist that needs a different plan: Armored Foes (arrows and swords do half damage), Swift Raiders, Giants, The Swarm, Flank Attack, Gold Rush (double gold, 15 seconds to prepare) and Stubborn Castle (the enemy castle heals if nobody hits it, so camping doesn't work). Seven levels in a row never repeat a twist. A big LEVEL banner shows each new level and its twist. Difficulty rises a little more on later maps, and it adapts: winning with your castle healthy makes the next levels a bit tougher, losing makes them a bit easier. Surprises: supply crates float down from the sky (walk into one for gold, potions, materials or free troops), and a golden goblin sometimes runs past with treasure (catch it). The first win each day gives double XP. The title screen and pause menu show your journey: how many levels you've beaten, how many maps you've conquered, a bar for all 19 maps, and what's next. Every win throws block confetti, flies coins into your purse and fills your journey bar. Menus pop in, buttons press down. RESTART in the pause menu now restarts from your checkpoint.

**v7.48**: A button tour, a forest sign, a chat panel and a reward after every win. The first time you play, Level 1 starts with a tour: speech bubbles with arrows point at the castle bars, map, goal, Attack Now, Army, Defenses, Powers, hotbar, army orders, the forest sign and the pause button, then show the keyboard shortcuts (on computers) and tell you that the standard troops, towers and powers unlock over the next 20 levels. It can be skipped and replayed from the pause menu (BUTTON TOUR). A wooden sign in front of your castle points to the nearest forest on every map. Q now switches your army between Follow, Charge and Hold (0 still works). On computers the joystick is gone, and online games get a team chat panel in the bottom-left corner with a Voice button; it can be hidden and Enter brings it back. Phones get voice only, no typed chat. Every win now shows a reward card: gold, XP, a random bonus reward (potions, materials, iron, crystals or gold) and a win streak that adds up to 50% more gold. Buttons no longer keep keyboard focus, so Enter can't press Attack Now by accident.

**v7.38**: A shorter, less frustrating campaign. The 19 maps now have 300 levels instead of 600: Green Meadow has 20 levels and the other maps have 12 to 19 each. The hardest levels at the end were the ones that took longest, so the whole campaign takes well under half as long. Each map starts at a lower level, so its enemies, castles and waves are easier than before, and starting supplies match. Your current map stays the same.

**v7.28**: Green Meadow teaches the game step by step, plus quick retries and working voice chat. On Green Meadow (levels 1 to 30 at the time) you start with walls, archer towers, swordsmen and archers, and new things unlock as you go (barricades and lumberjacks at Level 2, cannons and miners at 3, mage towers and Healing Rain at 6, traps at 7, siege at 8, and everything by Level 15). Each new level shows what just unlocked with a tip, and the first 12 levels each have a goal (gather wood, build a cannon, upgrade a tower, craft, use a power and so on) that pays gold and XP. Locked things say which level unlocks them. Every 5 levels is a checkpoint: when your castle falls you see how close you got, a tip, and one tap (or Enter) to try again from the checkpoint, with more supplies after each loss in a row. Voice chat now goes through the game server when players can't connect directly (school and phone networks often block that), tapping Voice turns it on in one step (open mic on phones, push to talk on computers), teammates get a heads-up when someone turns voice on, and there are Leave and mic-mode buttons. Chat on phones opens the keyboard right away, has a Send button and quick messages, and sits at the top of the screen.

**v7.18**: Friends are live. What your friends are doing now updates right away instead of every few seconds, and so does the leaderboard while it is open. You get a message when a friend comes online, and when you are in an online game you can press **Invite** next to a friend to ask them to join with one tap.

**v7.08**: Friendlier for beginners and phones. Level 1 is now a practice level: three towers are already built, four soldiers are already hired, you start with 1,500 gold, materials, a pickaxe and two healing potions, the timer waits until you press Attack Now, your castle can't fall, and the enemy castle is weak. On phones the Army, Defenses and Powers buttons are much bigger with labels, the pause and Attack Now buttons and the hotbar are bigger, menu buttons are easier to tap, and tab rows scroll sideways instead of taking up the screen.

**v6.98**: Friendlier chat. Mean messages aimed at other players (like "you're trash" or "shut up") and swears hidden with symbols are now blocked too, along with bad words. Nobody else sees a blocked message, and the player who typed it gets a gentle reminder: "Let's keep the chat friendly!" The server checks every chat message as well, so a changed game can't get around it, and the control board lists blocked messages.

**v6.88**: The Ent, Yeti and Iron Minotaur have real bodies of their own now (a walking tree, a big white snow beast, a bull-headed warrior with a double axe) instead of looking like recoloured golems. Every word in titles starts with a capital. The Become a Monster category is gone. Legends are down to twelve heroes from old epics and classic books: Beowulf, Gilgamesh, Cú Chulainn, Sigurd, the Green Knight, Roland, Don Quixote, William Tell, Väinämöinen, Morgan le Fay, Frankenstein's Creature and Captain Ahab. Anyone who bought a legend or monster that left the game gets all its XP back.

**v6.78**: A leaderboard and friends. Tap LEADERBOARD on the title screen to see the best players by the highest level they've reached. Tap FRIENDS to get your own friend code, add friends by their code or from the leaderboard, say yes or no to friend requests, see when friends are online, and join their games with one tap. Players who get kicked or banned now see a warning that says what they did, and kicked players are told they can get banned too.

**v6.68**: Ages are gone: every weapon can be crafted from the start if you have the materials. New **Server Browser** on the title screen lists every public online game for each mode (Co-op, Hero Co-op, PvP, Sandbox Arena) with the map, players and whether it's in battle, so you can join one or host your own. Bushes can be chopped (2 hits): they heal you, and sometimes drop gold, wood or a potion. They grow back.

**v6.58**: Every Blender model is made of blocks now, with no round shapes. Low is simple, Medium and High add more blocks and detail (stonework, trims, extra leaves, berries). Bushes and trees use the green leaf texture again, so they're never white.

**v6.48**: New models designed in Blender for castles, gates, all nine defense towers (every upgrade level), trees, rocks, ores, lamps, bushes, the bodies of heroes, soldiers and humanoid enemies, helmets, weapons, shields, capes and Tantrum's armor. The Graphics setting picks the style: **Low** is blocky like before (fast on phones), **Medium** is smooth low-poly, and **High** is the most detailed. Auto uses Low on phones and Medium on computers. The Blender scripts that make them are in the `blender` folder (`python3 blender/build.py` rebuilds `models/`).

**v6.38**: The Necro King is now the Ash King, a smoldering grey king with glowing orange eyes. His fire bolts burst and set you burning, and fallen fighters near him crumble into ash.

**v6.37**: An optional tutorial. New players are asked if they want it when they first press Play, and you can start it any time from the pause menu or the title screen. It walks you through moving, looking around, gathering, weapons, hiring an army, defenses, powers, army orders and starting the battle, moving on by itself when you do each thing. Skip it at any step. The prepare timer waits while you learn.

**v6.27**: Chat and voice chat in online games, and keys you can change. Press Enter (or tap the chat button) to type to the other players; bad words, emails and phone numbers are blocked. Turn on voice chat in the pause menu: Push to talk (hold [ or the mic button) or Open mic. Click a player's name to mute them. Change any key under Controls in the pause menu or Change keys on the title screen. First-person view moved from V to F5, because V is also the healing potion.

**v6.17**: The Attack now button shows its key, N, so you can start the battle early from the keyboard.

**v6.16**: More keyboard shortcuts. Esc or Backspace closes any menu (Defenses and the weapon rack too). Moving or jumping leaves a battle menu so you keep fighting. H, G, P, C and M switch straight from one menu to another. New keys: Tab quest log, / spellbook, \\ armory, 0 army orders, Enter to play from the title and to resume from pause. The full list is in the pause menu, and the Army, Defenses, Powers and Menu buttons show their keys.

**v6.06**: The castle health panel at the top is much smaller, especially on phones, so you can see more of the battle.

**v6.05**: New hotbar in the game's own style: a rounded tray, a gold ring around the weapon you're holding, and gold key badges, instead of Minecraft-style grey boxes.

**v6.04**: The game has its own address now: [towertantrum.com](https://towertantrum.com/)!

**v6.03**: Works properly on phones. Menus keep their close button on screen, the hotbar sits at the bottom in landscape, the Army, Defenses and Powers buttons no longer cover the view when your phone is upright, and the title screen buttons fit on small screens.

**v5.93**: New logo! An enraged monster smashes out of the top of a tower.

**v5.92**: The game is now called **Tower Tantrum** (it used to be Bastion). The kingdom in the story is now called Tantrum. Your saved XP, unlocks, songs and settings carry over.

**v5.91**: THE HOLLOW KING is here, the biggest boss in the game! He marches on your castle every 50 levels with void slams, a pull that drags everyone in, and shadow minions, and he gets angry at half health. On level 600 his castle cannot be hurt until he falls. He is on the install page picture too.

**v5.90**: Neater round corners on the app icon.

**v5.89**: The battle background is back to its blocky look, with the dragon moved to the left.

**v5.88**: Epic new battle background on the install page, and a simpler app icon with round corners that is easier to see.

**v5.87**: New logo! The brick tower is now split between your side and the enemy's by a blue energy slash.

**v5.86**: Tell us how to make the game better! There is a new comments section, plus credits on the title screen and install page.

**v5.85**: The game is now called **Bastion** (it used to be The Land of Agreas), with a new brick tower logo. Your saved XP, unlocks, songs and settings carry over.

**v5.65**: You can install the game! Open the [install page](https://app.towertantrum.com/install) to put Tower Tantrum on your phone, tablet or computer with its own icon. The installed game opens faster, and Solo works without internet (music needs internet).

**v5.13**: Play your own songs! Tap **My Songs** on the title screen or in the pause menu, add song files from your device (like ones you downloaded from Newgrounds) and pick when each one plays. Songs stay on your device.

**v5.03**: The game has music! Different songs play for the title screen, building, battles and boss fights, with jingles when you win or lose. Turn it off or change the volume in the pause menu.

**v3.91**: Towers got a big upgrade. Every tower (archer, cannon, mage, ballista, flame, tesla, frost, mortar, sentry) has a new symmetrical design with stepped stone bases, gold trim, team banners on all four sides and taller roofs. Towers now snap to a grid lined up with your castle, so your defenses form neat mirrored rows along the battlefield.

**v3.81**: Castles got a makeover. The fortress is now symmetrical, with matching tower pairs on the front and back walls, gold trim, banners and windows on every side.

**v3.8**: The game is now called **The World of Agreas** (it used to be Blockrealm). Your saved XP, unlocks and settings carry over.

**v3.7**: God and Devil mages, real fire/water breath, elemental blasts, gore, famous monsters.

## Found a bug?

Open an [issue](https://github.com/markyexists/Tower-Tantrum/issues) and tell us what happened. If you like the game, hit the ⭐ **Star** button up top!

## Credits

- **Creator:** Mark Yanko
- **Tester:** Noah Blake

---

## Running the game on Cloudflare

The game and its server run on Cloudflare, set up by `wrangler.jsonc` and the `cloudflare` folder. Nothing runs on Render any more.

**Easiest way (deploys by itself on every push):**

1. In the Cloudflare dashboard, open **Workers & Pages**, then **Create**, then **Import a repository**, and pick `markyexists/Tower-Tantrum`.
2. Leave the settings as they are (deploy command: `npx wrangler deploy`) and press **Deploy**.
3. For comments: open the new Worker, go to **Settings**, then **Variables and Secrets**, and add a **Secret** named `COMMENTS_TOKEN` with a GitHub token for this repo only (Issues: read and write).

**From your own computer instead:** install Node.js, then in the repo folder run `npx wrangler login` and `npx wrangler deploy`. Add the comments token with `npx wrangler secret put COMMENTS_TOKEN`.

The game appears at `https://app.towertantrum.com`. Online rooms run in one Durable Object called `Relay`.

Before each deploy, `cloudflare/build.mjs` copies the game files into a `dist` folder, and only that folder goes online. To try it on your own computer, run `npx wrangler dev`.

**Old addresses:** saves belong to a web address. Players who open the game at one of its old Cloudflare addresses see a **Move my progress** button that takes their save to `app.towertantrum.com`.

---

## Uploading to itch.io

Each new version on `main` is sent to itch.io by itself (`.github/workflows/itch.yml`). Set it up once:

1. On itch.io, create the project page: kind of project **HTML**, address ending in `tower-tantrum`, saved as a **Draft**.
2. On itch.io, open **Settings**, then **API keys**, and make a new key. Treat it like a password.
3. Here on GitHub, open **Settings**, then **Secrets and variables**, then **Actions**. Add a **secret** named `BUTLER_API_KEY` with the key, and a **variable** named `ITCH_USER` with your itch.io username.
4. Open **Actions**, then **Upload to itch.io**, and press **Run workflow**.
5. On the itch.io edit page, tick **This file will be played in the browser** on the new `html5` upload and save.
6. Still on the edit page, find **Embed options** and pick **Click to launch in fullscreen**, then save. The game then fills the whole screen. If you would rather keep it inside the page, pick **Embed in page** and type a bigger size, such as 1280 × 720. itch.io's own **Fullscreen Button** sits in the bottom right corner, where the HIT button is.

If the itch.io address ends in something else, add a variable named `ITCH_GAME` with that ending. To pause uploads, open the workflow under **Actions** and pick **Disable workflow**.

---

## Website leaderboard

**https://app.towertantrum.com/leaderboard** shows the top 100 players. The scores are in a Cloudflare D1 database named `tower-tantrum`, filled by the game's server after it checks them. Other pages can show the same list from `https://app.towertantrum.com/api/leaderboard`. The code is in `cloudflare/leaderboard.js` and `app/leaderboard.html`.

---

## Control board

The control board shows who is playing online right now and points out signs of cheating. Open it at **https://app.towertantrum.com/admin**.

It shows the players online (name, level, map, and whether they are on the title screen, playing solo or in an online game), the online games, chat, and a list of what happened. Players who look like they might be cheating show up under **Need a look**, for example when someone uses the tester name, says they are on a level higher than 600, jumps up many levels at once, moves impossibly fast, or sends messages the real game never sends. You can **Kick** a player out of online play for 10 minutes or **Ban** them for one day, and type why. The player sees a warning in the game with your reason and the warning signs, and a kicked player is told they can get banned too. A kick's 10 minutes only count down while the kicked player has the game open, so they can't wait it out by closing the game. Press **Unban** next to a kicked or banned player to let them back in early.

**Sign in with an email link (Cloudflare):**

1. In Cloudflare, open **Email Sending**, choose **Onboard Domain** and pick towertantrum.com.
2. Open the Worker (`bastion`), go to **Settings**, then **Variables and Secrets**, and add a **Secret** named `ADMIN_EMAIL` with the owner's email address.

The board then shows an "Email me a sign-in link" button instead of a password box, and `ADMIN_KEY` stops working there. The email has a link for the device it is opened on, and a short code to type if you are signing in on another device. They work once, for 15 minutes, and the browser stays signed in for 30 days. Remove `ADMIN_EMAIL` to go back to the password. The code is in `cloudflare/maillink.js`.

**Or turn it on with a password:**

1. Open the Worker, go to **Settings**, then **Variables and Secrets**, and add a **Secret** named `ADMIN_KEY`. Make the password long and don't share it.

**All players** lists everyone the server remembers, online or not, with their level, XP, when they were last seen and their friend code. You can search it and sort it.

The board only sees what players send to the online rooms, so it can't catch every cheat. The list starts fresh when the server sleeps. Kicks and bans are kept. The board lives in `admin.mjs`; the leaderboard, friends and the kick warning live in `social.mjs`. The leaderboard and friends are saved.
