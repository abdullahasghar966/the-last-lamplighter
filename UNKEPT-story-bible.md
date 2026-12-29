# UNKEPT

**Story bible and build spec. Replaces the story of The Last Lamplighter in this project**

---

## 0. How to use this file

This document is both the story and the instructions for building it. Claude Code can read it from this folder. Ask for one piece at a time using the prompts in section 12.

**Rules for Claude Code, or anyone else building this:**

1. The world rules in section 2 are fixed. Do not invent exceptions.
2. Use the IDs exactly as written (`CH3_BELL`, `keep_ch3`). They connect story, levels and code.
3. Lines marked **HIDDEN** are secrets. Never reveal them in dialogue, menus or item text before the chapter named.
4. The colour red belongs only to promise threads, the Unkept made from them, and Matsu. Nothing else in the world is red. Health bars and damage flashes on the screen are the only exception.
5. Build in the order given in section 11. Do not start a chapter before the one before it is playable.

---

## 1. The game in one paragraph

You are Iori, a 17-year-old who cuts the unfinished promises of the dead. In this world a promise is a real red thread, and a broken one becomes a monster called an Unkept. When you find an Unkept that refuses to attack you, you begin to learn what the monsters really are, what is under the sea, and whose promise has been following you home for eight years.

| | |
|---|---|
| **Genre** | Story-driven action-adventure with light RPG elements |
| **Camera** | Third-person 3D, in the browser |
| **Target length** | 9 to 12 hours. The prologue and Chapter 1 form a 60-minute demo |
| **Audience** | Teen. Fantasy violence, grief, no gore |
| **Tone** | Quiet, warm and funny between fights. Sad when it has earned it |
| **Theme** | What do we owe the people we could not save? |
| **Core choice** | Every major monster can be **Cut** or **Kept** |

---

## 2. World rules

### The setting

**Tsuzuri** is a drowned valley. Only the high ground is left, broken into islands and held together by ropes as thick as streets. Forty thousand people live there. All around them lies the **Slack**, a grey, silent sea with no waves. It has risen about a hand's width each year, and lately much faster. Lowhem is the lowest ground left. Boats are safe on the Slack as long as nobody touches the water.

Everyone knows the official history. A hundred years ago the Slack drowned the land. Seven founding families swore the **Great Vow**, and its strength lifted the high ground clear of the water. The great rocks that hang in the sky are pieces they lifted too far. The **Registry** has guarded the islands ever since.

Eight years ago, on the **Night of Loose Water**, the Slack rose without warning and swallowed the lower half of the island of Lowhem. 212 people were lost.

### The fixed rules

| # | Rule | When the player learns it |
|---|---|---|
| R1 | A promise spoken aloud and sincerely meant becomes a red thread between two people. | Prologue |
| R2 | A kept promise turns gold and gives strength to both people. | Chapter 1 |
| R3 | A broken promise becomes an Unkept, a creature shaped by what was promised. | Chapter 1 |
| R4 | Cutters can sever a thread or an Unkept with Registry shears. | Chapter 1 |
| R5 | When a promise is cut, the person who was waiting for it forgets it. They become calm and a little empty. People call this being **slack-eyed**. | Seen in Chapter 1, named in Chapter 4 |
| R6 | An Unkept turns violent when the person who made the promise dies or gives up on it. | Chapter 5 |
| R7 | **HIDDEN.** An Unkept exists only while somebody is still waiting. If the monster is alive, so is the person who was promised. | Chapter 6 |
| R8 | **HIDDEN.** People in the Slack are not dead. The Slack stops anyone who is waiting for someone. No time passes for them. | Chapter 8 |
| R9 | **HIDDEN.** A person whom somebody inside the Slack is waiting *for* can walk through the Slack without being stopped. | Chapter 8 |

### The great secret

**HIDDEN until Chapter 4 (partly) and Chapter 7 (fully).**

The Great Vow was not a promise to protect the islands. As the founders raised the high ground, they called down to the nine thousand people they were leaving behind: *"We will come back for you."*

They never did. The Slack **is** that broken promise. It is the largest Unkept in the world. The islands stay up because the rope between the founders and the people below is still pulled tight by nine thousand people waiting. As those above forget, the rope sags and the sea climbs.

The Registry leadership knows this. To gain extra lift, it burns captured Unkept as fuel. Many of those Unkept belong to people waiting in the Slack, and burning the promise dissolves the person.

---

## 3. Characters

### Iori Hasami (player character), 17

A licensed cutter from Lowhem's funeral quarter. Dry, polite, tired. Good with grieving strangers and bad with friends. The script uses "they" so that you can give Iori any look or voice.

- **Wants:** to do the job quietly and never make a promise again.
- **Needs:** to forgive the nine-year-old they used to be.
- **Habit:** lights a lamp in the window every night. Says it is "just for the light". **Every save point in the game is this lamp,** or the small travelling one Iori carries. **HIDDEN until Chapter 6:** the lamp is so that Nagi can find her way home, and it is the reason Matsu never turned violent.
- **Look:** short dark hair, long undertaker's coat with the sleeves tied back, oversized shears split into two blades across the back.

### Matsu (companion), age unknown

A child-sized Unkept made of red cord, wearing a cracked white fox mask. Curious, literal, brave for about four seconds at a time. Loves soup, though it cannot eat it.

- **Wants:** to stay with Iori.
- **Habit:** counts under its breath when frightened. It always stops at **ninety-nine**. If asked why, it says, "That's where it stops."
- **Name:** *matsu* can mean "to wait" in Japanese. Everybody assumes it means "pine tree", which is its other meaning.
- **HIDDEN until Chapter 6:** Matsu is Iori's own broken promise to Nagi. It spent eight years walking home.

### Nagi Hasami, 6

Iori's little sister, lost on the Night of Loose Water. Bossy, fearless, terrible at hide and seek because she giggles. **HIDDEN until Chapter 8:** she is still six, still under the Slack, and still counting.

### Tome, 71

Master cutter of Lowhem who raised Iori. Smokes a pipe that is never lit. Insults people she loves. She told Iori eight years ago that she had cut the promise to Nagi. **HIDDEN until Chapter 6:** she could not bring herself to do it.

### Sayo Kurogane, 18

The Registry's best cutter. Precise, courteous, never angry. She cuts without looking at what she is cutting. **HIDDEN until Chapter 7:** to qualify at age ten she had to cut her own mother's promise, and she cannot remember what it said. She only knows that something is missing.

- **Combat:** long single blade, very fast, counterattacks.

### Daigo Tetsumori, 19

A bell-smith from Kanemori. Huge, gentle, cries at weddings of people he has not met. He has been "nearly finished" with his late father's bell for eight years.

- **Combat:** forge hammer. Slow, breaks armour, staggers groups.

### Fumi Orihara, 16

A junior archivist from Kamidana. Talks too quickly, corrects people's grammar in emergencies, cannot tell a lie without hiccupping.

- **Combat:** paper talismans. Ranged attacks, shields, slows enemies.

### Registrar Ougai Teshima (antagonist), 58

Head of the Registry. Soft-spoken, remembers every clerk's name, eats lunch alone. He gave the order to raise the Lowhem bridge on the Night of Loose Water. It saved the island and stranded 212 people. His wife Chiyo was one of them.

- **Wants:** to cut the Great Vow for ever. The nine thousand below would dissolve, and the islands would stand free, safe for good.
- **Why he is hard to hate:** he is right about the numbers, and he has included his own wife in them.
- **Never** write him shouting, gloating or enjoying cruelty.

### Supporting cast

| Name | Where | Role |
|---|---|---|
| Tarou, 11 | Lowhem | Waiting for his dead father to take him fishing |
| Sumire, 80 | Kamidana | Blind archivist, granddaughter of the founders' scribe |
| Kohaku, 24 | Yoimachi | Star actress who cannot stop performing |
| Ruri, 20 | Yoimachi | Kohaku's sister, who has had a bag packed for three years |
| Chiyo Teshima | The Slack | Ougai's wife |

---

## 4. Gameplay that carries the story

### Combat basics

| Action | What it does |
|---|---|
| **Shears, joined** | Slow, heavy, breaks guards |
| **Shears, split** | Two fast blades, builds combos |
| **Cord** | Lashes out at several enemies at once. Uses the thread meter (the old light meter) |
| **Block and parry** | Blocking just before a hit stuns the attacker |
| **Glide** | Matsu unfolds like a kite and carries Iori. **When Matsu leaves in Chapter 6, gliding stops working.** Do not explain it. Let the player find out by pressing the button |
| **Dodge** | A perfectly timed dodge slows time for one second |
| **Matsu's lantern** | A pulse that stuns enemies and shows hidden threads. Recharges |

### Vows: the special system

Before or during a fight, Iori may swear up to **three Vows**. Each gives power in return for a restriction. Break a Vow and you lose the power, and a small monster called a **Slip** appears, made from the promise you just broke.

| ID | Vow | Restriction | Reward |
|---|---|---|---|
| `vow_noheal` | "I won't tend my wounds." | No healing | +40% damage |
| `vow_nofirst` | "I won't strike first." | Attack only after an enemy attacks | Counters deal double |
| `vow_stand` | "I won't step back." | No dodging | Take half damage |
| `vow_onehand` | "One blade is enough." | Split shears only, one blade | +30% speed |
| `vow_shield` | "Nobody here gets hurt." | No ally may be knocked down | Allies recover health slowly |
| `vow_quick` | "This ends quickly." | Win within 90 seconds | Double upgrade thread |
| `vow_dark` | "Matsu, stay back." | No lantern | Cord abilities cost nothing |
| `vow_spare` | "I won't cut you." | Cannot use the Cut finisher | Bosses reveal weak points |

At the start of the game Iori refuses to use Vows with other people. Party members unlock joint Vows as trust grows. This is Iori's character arc expressed as a mechanic.

### Cut or Keep

When a major Unkept reaches 20% health it collapses and the fight pauses.

- **Cut** is always available. You gain a large amount of upgrade thread at once. The person who was waiting becomes slack-eyed, and you can visit them afterwards and see it.
- **Keep** is available only if you found all **three memory knots** hidden in that chapter. They tell you what was promised. You then play a short scene in which you fulfil the promise. You gain less thread, but earn a permanent ally or ability.

**Never label either choice good or evil.** Cutting should feel reasonable, especially early on.

### Ordinary enemies

| ID | Enemy | Born from | Behaviour |
|---|---|---|---|
| `en_slip` | Slip | Tiny fibs ("I'll be five minutes") | Weak, swarms |
| `en_tab` | Tab | "I'll pay you back" | Steals thread and flees |
| `en_later` | Later | "I'll do it tomorrow" | Slow, grows stronger the longer you ignore it |
| `en_chorus` | Chorus | Promises made by a crowd | Three bodies, one health bar |
| `en_guard` | Stand-By | "I'll protect you" | Shields other enemies |
| `en_letter` | Dead Letter | "I'll write to you" | Ranged, throws folded paper |
| `en_vow` | Hollow Vow | Wedding vows | Always in pairs. Defeat both within 5 seconds |
| `en_clerk` | Registry Cutter | Human | Blocks, uses cord, retreats when hurt |

---

## 5. Story: Act One, "Work"

### PROLOGUE: Loose Water (`CH0_FLOOD`)

**Place:** Lower Lowhem, eight years ago. Night, rain. **Length:** 6 minutes. **Combat:** none.

1. You play Iori, aged nine, walking Nagi home from a festival. Teach movement through a game of hide and seek. She giggles, so she is easy to find.
2. The bells begin. Grey water rises silently in the street. It makes no splash, and people who touch it simply stop.
3. Nagi's foot is trapped under a fallen shop sign on a rooftop. Iori is not strong enough to lift it.
4. Iori kneels, ties a red cord round her wrist and says something. **The bells drown it out. Subtitle: `[inaudible]`.** The cord glows.
5. Iori runs for help across the bridge. The player controls this. Behind Iori, the bridge begins to rise.
6. The bridge closes. Iori hammers on it. Cut to black.

> **IORI (17, voice only):** People ask what the worst part of the job is. They expect me to say the monsters.

**Title card: UNKEPT**

---

### CHAPTER 1: Funeral Work (`CH1_LOWHEM`)

**Place:** Lowhem, a poor harbour island of net lofts and laundry lines. **Length:** 50 minutes.
**Purpose:** teach combat, exploration and Cut or Keep. Introduce Matsu.

**Beats**

1. Iori attends the funeral of Kihei, a fisherman, and quietly cuts his small unfinished promises: a debt, a borrowed ladder. This is the cutting tutorial.
2. Kihei's son Tarou asks whether his father left anything for him. Iori says no. It is a lie, because there was one thread too thick to cut.
3. That night the thread becomes an Unkept and wrecks the harbour. Iori hunts it through the net lofts. This is the combat tutorial.
4. In the highest loft, Iori finds a second Unkept: a small red thing in a fox mask, sitting very still.

> **IORI:** ...You're meant to attack me.
>
> **MATSU:** Oh. Sorry. Do you want me to?
>
> **IORI:** No.
>
> **MATSU:** Good. I don't think I'd be any good at it.

5. Iori raises the shears and cannot do it. Matsu follows Iori like a duckling and helps by lighting hidden threads.
6. **Boss: The Long Cast** (`boss_ch1`). A towering figure of fishing line and hooks that keeps turning to face the open sea. It throws hooks, tears up the floorboards and drags you closer.
7. **Choice.** See below.
8. At home Tome sees Matsu. She goes completely still, then asks whether it wants soup. **HIDDEN: she knows exactly what it is.**
9. Iori lights the lamp in the window. This is the first save point.

> **MATSU:** Who's that for?
>
> **IORI:** Nobody. It's just for the light.

**Memory knots:** a child-sized fishing rod; a tide chart with a birthday circled; a note reading "past the breakwater, just us two".

| Choice | What happens | Flag |
|---|---|---|
| **Cut** | Tarou smiles politely the next day and sells his father's boat for almost nothing. He cannot think why he kept it. | `keep_ch1 = false` |
| **Keep** | Iori rows Tarou past the breakwater at dawn with the Unkept drifting beside them. He catches one tiny fish. The monster turns gold and is gone. **Reward:** Tarou's boat, for fast travel. | `keep_ch1 = true` |

---

### CHAPTER 2: Inspection (`CH2_INSPECT`)

**Place:** Lowhem and the great rope bridge. **Length:** 45 minutes.
**Purpose:** introduce the Registry, Sayo and Vows.

**Beats**

1. The Registry arrives to investigate the harbour. Sayo Kurogane searches the house while Matsu hides in a cupboard. **Gameplay:** answer her questions while covering Matsu's noises. Through the door, the player can just hear counting: *"...ninety-seven, ninety-eight, ninety-nine."* Then silence.
2. Sayo is kind to Tome and thorough with everything else. She notices the lamp.

> **SAYO:** Oil is expensive in Lowhem. Who are you expecting?
>
> **IORI:** No one.
>
> **SAYO:** Then it's a waste of oil.

3. Unkept are multiplying on every island. By order of the Registrar, all licensed cutters are drafted. Iori must travel the chain and clear it.
4. On the bridge, Sayo tests Iori in a duel and teaches the Vow system by using it against them. The player cannot win. Surviving for two minutes counts as success.
5. A large Unkept climbs the bridge. Sayo kills it in one stroke. In the second before it dies, it is holding out a pair of small shoes. Only Iori and the player see this.
6. Registrar Ougai speaks to the drafted cutters. He is brief, sad and convincing.

> **OUGAI:** I will not ask you to swear anything to me. I have never found that it helps. I will only ask you to look at how high the water is, and then go to work.

7. Tome packs food for the journey. There are two portions.

**Unlocks:** Vows, the map, the side promises in section 9.

---

### CHAPTER 3: The Bell That Won't Ring (`CH3_BELL`)

**Place:** Kanemori, an island of forges, chimneys and bronze. Orange light, falling ash. **Length:** 70 minutes.
**Purpose:** first ally. Show that a promise can be a hiding place.

**Beats**

1. Kanemori's flood bell cracked on the Night of Loose Water. That is why Lowhem had so little warning. Everybody waits politely for Daigo to finish the new one.
2. Daigo greets Iori with too much food and a list of reasons the bell is not ready. The bell is perfect. It has been ready for years.
3. Each night something tolls inside the forge and people wake with their ears ringing.
4. **Dungeon: the Great Foundry.** Vertical level with cranes, moulds and cooling channels. Pour bronze to make bridges. Matsu is frightened of the furnace and counts again.
5. Daigo admits it: his father promised they would ring the bell together. If Daigo rings it alone, his father is really gone.
6. **Boss: The Hollow Bell** (`boss_ch3`). A giant bell on human legs with nothing inside. Its toll sends out rings to jump over. Shatter the shell with Daigo's hammer.

**Memory knots:** two pairs of ear protectors, one large and one small; a father's height marks on a door; a bell rope worn smooth in two places.

| Choice | What happens | Flag |
|---|---|---|
| **Cut** | Daigo rings the bell the next morning without a flicker of feeling. He joins you and talks about work. | `keep_ch3 = false` |
| **Keep** | Daigo and the Unkept pull the rope together in a short rhythm sequence. The bell rings, and the player hears it on every island. **Reward:** joint Vow with Daigo, who becomes your loudest friend. | `keep_ch3 = true` |

> **DAIGO:** I thought if I finished it, that'd be the end of him.
>
> **IORI:** And?
>
> **DAIGO:** It's just really loud, actually. *(crying)* He'd have loved it. It's so loud.

---

## 6. Story: Act Two, "Truth"

### CHAPTER 4: Ink Under Ink (`CH4_ARCHIVE`)

**Place:** Kamidana, a terraced island of paper houses and one enormous library. Pale green and cream. **Length:** 75 minutes.
**Purpose:** crack the official history. Second ally.

**Beats**

1. The library's books are going blank. Fumi Orihara has been reporting it for months using the proper form.
2. Fumi sees Matsu at once. She tries to lie about it to a guard and hiccups eleven times. The guard assumes she is ill and lets everyone go.
3. **Dungeon: the Stacks.** Shelves rearrange themselves when you read a book aloud. Puzzles use sentences with missing words.
4. Fumi has noticed that people whose promises are cut all have the same expression. The old word for it was *slack-eyed*. Iori, who has cut hundreds, stops talking for a while.
5. **Boss: The Redactor** (`boss_ch4`). A creature of black ink with a hundred brushes for hands. It erases parts of the arena, and then parts of your interface, including your health bar.
6. It was born from the founders' scribe, who promised her granddaughter Sumire to write down what really happened, and was forced to paint over it.
7. Whichever choice you make, one line of the Great Vow becomes readable: ***"...come back for you."*** The rest is still covered.

**Memory knots:** a brush with a child's tooth marks; a birthday poem with one line blacked out; a founder's portrait with eight figures painted over to leave seven.

| Choice | What happens | Flag |
|---|---|---|
| **Cut** | Sumire, eighty and blind, stops asking people to read to her. | `keep_ch4 = false` |
| **Keep** | Iori reads the uncovered line to Sumire, who has waited seventy-four years to hear it. **Reward:** Fumi's joint Vow and a codex that translates founder writing. | `keep_ch4 = true` |

> **FUMI:** "Come back for you." That isn't a promise to protect people. Grammatically, that's a promise to people who aren't *there*.

---

### CHAPTER 5: Everyone Smiles in Yoimachi (`CH5_THEATRE`)

**Place:** Yoimachi, the theatre island, where lanterns keep it permanently evening. Purple and gold. **Length:** 80 minutes.
**Purpose:** the fun chapter, which then ruins your life. Midpoint of the game.

**Beats**

1. The party arrives for the Lantern Festival. Allow twenty minutes of joy: masks, food stalls, a shooting game. Everybody assumes Matsu is in costume. For one night it can walk about openly.

> **MATSU:** Iori. A man gave me a sweet and said, "Nice costume."
>
> **IORI:** What did you say?
>
> **MATSU:** I said, "Nice costume," back. He wasn't wearing one. He got upset.

2. Matsu asks Iori to promise they will come to the festival again next year. Iori changes the subject. Matsu says it is all right. Set the flag `matsu_asked = true`. **This line returns in the ending.**
3. The star actress Kohaku has been on stage for three days. The audience cannot stop clapping. Their hands are raw.
4. Backstage, Ruri explains. Her sister promised her "one more show, and then we'll leave this place." That was three years ago. There was always one more show. Kohaku has given up on leaving, and the promise has turned violent. **This teaches rule R6.**
5. **Dungeon: Behind the Curtain.** Stage sets change around you: a painted ocean, a cardboard war, a love scene you have to act out with dialogue choices.
6. **Boss: The Encore** (`boss_ch5`). A puppet of curtains and spotlights in three acts, a comedy, a romance and a tragedy. Each act has new rules. Performing the stage directions on screen weakens it.
7. After the fight a spotlight falls on Matsu. Its mask has slipped. Two thousand people see a living Unkept holding Iori's hand.
8. Sayo is in the audience. She has orders. She also has a clear opening to strike, and hesitates, which has never happened before. The party escapes through the under-stage.
9. By morning Iori's face is on every wall. Protecting an Unkept is treason.

**Memory knots:** a packed bag with dust on it; two boat tickets three years out of date; a script on which every "THE END" has been crossed out.

| Choice | What happens | Flag |
|---|---|---|
| **Cut** | Kohaku stops at last. Ruri unpacks the bag and cannot remember why she was angry. | `keep_ch5 = false` |
| **Keep** | Kohaku bows, removes her make-up on stage and walks out with her sister while the crowd is silent. **Reward:** the actors' network, meaning disguises and safe houses. | `keep_ch5 = true` |

---

### CHAPTER 6: What Tome Didn't Cut (`CH6_BRIDGE`)

**Place:** Lowhem again, in heavy rain. All colour is faded. **Length:** 60 minutes.
**Purpose:** the central reveal, the worst thing Iori says, and the death of Tome.

**Beats**

1. The party hides in Tome's house. The Slack is already at the harbour steps. The lamp in the window is lit. Tome has kept it burning while Iori was away.
2. Daigo asks, innocently, what kind of promise Matsu came from. Nobody answers. Tome puts down her pipe.

> **TOME:** I told you I'd cut it.
>
> **IORI:** Cut what?
>
> **TOME:** You were nine. You wouldn't eat. I sat by your bed with the shears for three nights. I've cut four thousand threads in my life, and I couldn't cut that one.
>
> *(Iori looks at Matsu. Matsu looks at the floor.)*
>
> **MATSU:** I was going to tell you. I wanted you to like me first.

3. **HIDDEN secret revealed:** Matsu is Iori's broken promise to Nagi. It climbed out of the Slack eight years ago, on the far side of the chain, and has been walking home ever since. *"It took a long time. I've only got little legs."*
4. Iori breaks.

> **IORI:** Every day I've tried to stop hearing it. And the whole time you've been sitting there eating soup.
>
> **MATSU:** I can't eat soup.
>
> **IORI:** I wish she'd done it. I wish she'd cut you.

5. Silence. Iori walks out into the rain. When Iori comes back, the fox mask is not by the fire. Matsu has gone.
6. The Slack rises. It is the Night of Loose Water again. Three hundred people must cross the bridge, and the Registry orders it raised.
7. **Set piece: Hold the Bridge.** Not a boss but a defence. Protect the crossing in waves while Tome, inside the winch house, jams the mechanism with her own body and her own shears so that the bridge stays down.
8. Everyone crosses. Tome cannot leave, because the bridge would rise. Iori reaches the winch-house window as the grey water comes in.

> **TOME:** Stop that face. Listen. A thread only lasts while there's someone holding the other end. You know that. I taught you that.
>
> **IORI:** Tome, give me your hand...
>
> **TOME:** It's *still here*, you daft child. Eight years. Think about *why*.
>
> *(The water reaches her. She stops, pipe in hand, looking annoyed.)*

9. **Rule R7 revealed.** If Matsu exists, someone is still waiting. Nagi is alive.
10. The last shot is the lamp in the window of the empty house, going under and still burning.

**No choice in this chapter.** Tome's shears replace Iori's. All damage rises by 25%.

---

## 7. Story: Act Three, "Return"

### CHAPTER 7: The Spindle (`CH7_SPINDLE`)

**Place:** the Registry tower. White stone, perfect order, no shadows. **Length:** 80 minutes.
**Purpose:** the full truth, Ougai's argument and Sayo's decision.

**Beats**

1. Matsu has walked to the Spindle and given itself up in exchange for a pardon for Iori. The pardon arrives by post. It is properly stamped.
2. **Infiltration.** Stealth and combat. If `keep_ch5` is true, the actors provide uniforms and the first section can be passed without fighting.
3. **The Furnace.** The party finds thousands of captured Unkept being burned to keep the islands up. Some hold toys. One is counting. It is not Matsu, only another child's promise.
4. Fumi finds the founders' original document, unredacted: ***"To those we leave below: we will come back for you."*** The great secret in section 2 is now fully known.
5. **Optional room: the Stub Vault.** The Registry keeps the end of every thread it has ever cut. Fumi can find Sayo's. **This is the only requirement for recruiting Sayo.**
6. **Boss: Sayo Kurogane** (`boss_ch7`). A true duel this time, with no monster and no music for the first phase. She uses three Vows at once.

| If you... | What happens | Flag |
|---|---|---|
| **Give her the stub** | She holds it and hears her mother's voice: *"I'll be home by the time you've learned to use that thing."* She cries without understanding why, then understanding. She joins the party. | `sayo_joined = true` |
| **Do not have it** | She loses, steps aside and says, "Go. I'll report that you were faster." She does not join. | `sayo_joined = false` |

7. **Ougai's office.** He offers tea. He does not deny anything.

> **IORI:** There are people down there.
>
> **OUGAI:** Nine thousand, two hundred and thirteen, since Tome. I have all their names. The water reaches the last doorstep in eleven months. There are forty thousand people up here. If you have a third number, I should like very much to hear it.
>
> **IORI:** Your wife is one of them.
>
> **OUGAI:** I have done this sum every night for eight years. She is in it every time.

8. His plan: only a blade made from an equally strong promise can cut the Great Vow. Most Unkept come from people who gave up. Matsu comes from someone who never did. He will forge Matsu into the final shears.
9. Iori attacks and loses. Ougai, with real regret, opens the floor. Iori falls into the Slack.

---

### CHAPTER 8: Ninety-Nine (`CH8_SLACK`)

**Place:** under the Slack. A drowned country in silver and grey, with sound muffled. The only colour is one red thread from Iori's wrist, running into the distance. **Length:** 60 minutes.
**Purpose:** the emotional heart of the game.

**Beats**

1. Iori wakes and can walk. Around them stand thousands of people, perfectly still, all looking up. **Rules R8 and R9 revealed:** the Slack stops those who wait. Iori is being waited for.
2. **Exploration with almost no combat.** Follow the thread and Matsu's faint voice, counting. The clothes on the people go from a hundred years old to eight years old. Tome is here, still looking annoyed. So is the eighth founder, painted out of the portrait in Chapter 4 because she was the only one who went back. A woman wearing the same wedding ring as Ougai is standing where the bridge used to be.
3. **Boss: The One Who Ran** (`boss_ch8`). A nine-year-old Iori made of water, always running away. Attacking makes it faster and larger. Every hit you land hurts you. **The only way to win is to put the shears away and walk to it.** Do not show a hint for the first three minutes. After that, Matsu's voice says, "You could just say hello."

> **IORI:** You weren't strong enough to lift it. You were nine. You went to get someone who was.
>
> **YOUNG IORI:** I didn't come back.
>
> **IORI:** I know. We're nearly there.

4. The rooftop from the prologue. Nagi sits under the shop sign, eyes shut, hands over them, playing hide and seek. The missing audio from the prologue finally plays:

> **IORI (9):** Shut your eyes and count to a hundred. I'll come back and take you home.
>
> **NAGI (6):** You'd better. I count really fast.

5. She is at **ninety-nine**. She has been on ninety-nine for eight years. The player now understands every time that Matsu has counted.
6. Iori, seventeen now, lifts the sign easily. It weighs almost nothing. But Nagi does not wake. She cannot leave while the Slack stands. Iori must go up and end it, which means leaving her here a second time.
7. Iori cannot say the words. Matsu's voice comes down the thread.

> **MATSU:** Say it. It's all right.
>
> **IORI:** Look what happened the last time.
>
> **MATSU:** *I* happened the last time. I didn't mind.

8. **The player must press a button to make the promise.** Do not let it be skipped. Iori: *"Hold on one more. I'm coming back."*
9. **The climb.** Daigo's bell rings from above to show the way. Everyone who crossed the bridge in Chapter 6 is hauling on the rope.

---

### CHAPTER 9: The Great Vow (`CH9_KNOT`)

**Place:** the root of the Spindle, where a red rope as wide as a house goes down into the grey. Sunrise. **Length:** 60 minutes.
**Purpose:** final battle and final choice.

**Final boss: Ougai Teshima** (`boss_final`)

| Phase | What happens |
|---|---|
| **1. The Office** | Ougai fights with the Great Shears, forged round Matsu. He is economical and never insults you. He swears no Vows. |
| **2. The Blade** | Matsu speaks from inside the shears and warns you before each attack: "Left! Sorry! Left again!" Hit the bindings, never the red thread. Freeing Matsu ends the phase. |
| **3. The Raised Bridge** | Ougai's own Unkept arrives. On the Night of Loose Water he told Chiyo, "I'll lower it again at dawn." It is a vast broken drawbridge with a sunrise painted on it. It is not attacking you. It is trying to reach him. Fight to keep it from crushing you both. |

Ougai falls to his knees in front of it. He has heard it creaking every night for eight years.

> **OUGAI:** I was so careful never to promise anything again.
>
> **IORI:** Did it help?
>
> **OUGAI:** *(after a long time)* No.

The Great Vow is fraying. Iori holds the Great Shears. Matsu stands beside them. **The final choice appears.**

---

## 8. Endings

### Which endings are offered

```
majors = count of true among:
         keep_ch1, keep_ch3, keep_ch4, keep_ch5, sayo_joined     (0 to 5)
side_kept = number of side promises kept                         (0 to 8)

ENDING A "Cut"    always offered
ENDING B "Keep"   always offered
ENDING C "Carry"  offered only if majors >= 4 AND side_kept >= 5
```

### ENDING A: Cut (`END_A`)

Iori cuts the Great Vow. A thread that size is cut at both ends: the people below dissolve, and the people above forget they were ever waiting for them. The sea goes still, then clear, then empty. The islands stand free, safe for ever. Forty thousand people live.

Matsu holds Iori's sleeve as it fades. *"It's all right. I got to go to a festival."*

**Epilogue.** One year later. Iori is calm, successful and a little empty. In the evening, Iori lights a lamp and places it in the window. They look at it, puzzled. They cannot think who it is for.

They blow it out.

### ENDING B: Keep (`END_B`)

Iori climbs down the rope. The Slack drains as the promise is honoured, and the great ropes that held up the high ground go loose all at once. With too few people to steady them, whole hillsides fall. Yoimachi and Kanemori break apart. Many are saved. Some are not. Ougai was right about the numbers, and Iori will have to live with that.

On the rooftop, Nagi opens her eyes.

> **NAGI:** ...One hundred. You took *ages*.
>
> **IORI:** I know. I'm sorry.
>
> **NAGI:** You got tall.

Iori turns to introduce Matsu. There is a cracked fox mask on the tiles and nobody wearing it. A kept promise does not need to wait any longer.

**Epilogue.** People born a hundred years apart rebuild on muddy ground. Iori sets the mask in the window beside the lamp.

### ENDING C: Carry (`END_C`, true ending)

Iori refuses both. *"It was never supposed to be one person's promise."*

Daigo's bell rings on every island. One by one, everyone whose promise you kept takes hold of the rope. Depending on your choices that means Tarou, Sumire, Kohaku and Ruri, and the people from the side promises. **Gameplay:** the camera visits each of them, and the player holds a button to add their strength. If Sayo joined you, she holds on with her bare hands. Finally Ougai goes to the winch, and at dawn, eight years late, he lowers the bridge.

The high ground settles as gently as a sleeping child being put to bed. Nine thousand people breathe in. Tome says, "About time." Chiyo looks at her husband for a long while before she takes his hand.

On the rooftop:

> **NAGI:** ...One hundred.

Matsu begins to turn gold.

> **IORI:** No. Wait. Not yet.
>
> **MATSU:** I'm really good at waiting. I don't have to any more, though. That's nice, isn't it?
>
> **IORI:** You asked me something. At the festival. I didn't answer.
>
> **MATSU:** You changed the subject.
>
> **IORI:** We'll go again next year. All of us. I promise.
>
> *(Matsu laughs, and is light, and is gone.)*

**Epilogue.** One year later, by the sea, which now has waves. It is the evening of the Lantern Festival. Nagi, seven, is already late and blaming everybody else. Iori lights the lamp in the window and picks up a cracked fox mask to bring along.

Round Iori's wrist is a thin red thread that was not there before. Iori notices it glowing.

From somewhere very close, a small voice:

> *"One... two..."*

**Cut to black. End.**

---

## 9. Side promises

Each is a 10 to 15 minute quest that needs no new enemies. Keeping one adds 1 to `side_kept`, and that person appears at the rope in Ending C.

| ID | Place | Opens | The promise | How to keep it | Reward |
|---|---|---|---|---|---|
| `side_01` | Lowhem | Ch 2 | A cook swore to recreate his late wife's broth. | Collect three ingredients and taste-test with Tome (with Daigo after Chapter 6). | Healing soup |
| `side_02` | Lowhem | Ch 2 | Two old rivals promised a rematch at a board game. One is losing his memory. | Win or lose a short puzzle game on his behalf. | `vow_nofirst` upgrade |
| `side_03` | Kanemori | Ch 3 | An apprentice promised her mother a letter each month and stopped a year ago. | Find out why, then deliver the first letter by hand. | Cord length up |
| `side_04` | Kanemori | Ch 3 | A miner promised to bring everybody back up. One lamp is still missing. | Find the lamp in an optional cave and bring it home. | Lantern radius up |
| `side_05` | Kamidana | Ch 4 | A boy promised to return a library book. He is now sixty and ashamed. | Walk him to the desk. The fine is enormous. | Fumi's shield upgrade |
| `side_06` | Kamidana | Ch 4 | A teacher promised a failing pupil that she would not give up on him. | Help him pass using the sentence puzzles. | `vow_spare` upgrade |
| `side_07` | Yoimachi | Ch 5 | A stagehand promised someone a dance and lost his nerve. | A rhythm game. He is dreadful. It does not matter. | Dodge window longer |
| `side_08` | Yoimachi | Ch 5 | A retired Registry cutter promised to apologise to the families she visited. | Go with her to three doors. Not all of them open. | Daigo's stagger upgrade |

All side promises stay available until the start of Chapter 9. Lowhem's move to a refugee camp on Kanemori after Chapter 6.

---

## 10. Look, sound and story flags

### Colour by chapter

| Chapter | Main colours | Feeling | Music idea |
|---|---|---|---|
| Prologue | Dark blue, silver | Dread | Bells only, then silence |
| 1 and 2 | Salt white, faded indigo | Ordinary life | Solo shamisen, harbour sounds |
| 3 | Orange, bronze, soot | Warmth | Deep drums, hammer rhythm |
| 4 | Cream, pale green | Curiosity | Plucked strings, paper sounds |
| 5 | Purple, gold | Joy, then panic | Full festival band that slips out of tune |
| 6 | Grey, with one yellow lamp | Grief | Rain. No music until Tome's last line |
| 7 | White, black | Control | Ticking, held organ notes |
| 8 | Silver, with one red thread | Stillness | A child counting. Nagi's theme, slowed |
| 9 and endings | Sunrise pink and gold | Release | Every earlier theme together |

**Matsu's counting is a sound effect as well as a story clue.** Use it as a warning whenever a hidden danger is near. By Chapter 8 the player will know it by heart.

### Story flags

| Flag | Type | Set in | Used in |
|---|---|---|---|
| `keep_ch1` | true/false | Ch 1 | Fast travel, endings |
| `keep_ch3` | true/false | Ch 3 | Daigo's dialogue, endings |
| `keep_ch4` | true/false | Ch 4 | Fumi's joint Vow, endings |
| `keep_ch5` | true/false | Ch 5 | Ch 7 stealth route, endings |
| `matsu_asked` | true/false | Ch 5 (always true) | Ending C |
| `has_tome_shears` | true/false | Ch 6 (always true) | Damage |
| `sayo_stub_found` | true/false | Ch 7 | Sayo boss result |
| `sayo_joined` | true/false | Ch 7 | Ch 9 party, endings |
| `side_kept` | 0 to 8 | Any time from Ch 2 | Endings |
| `knots_found_[chapter]` | 0 to 3 | Ch 1, 3, 4, 5 | Unlocks Keep |

---

## 11. Building it in this project

UNKEPT replaces The Last Lamplighter. It keeps the engine that game already has (three.js, in `vale/`) and changes the story, the names, the look and the bosses.

### Where each place goes on the existing map

| UNKEPT place | Existing place | Map point | What it still needs |
|---|---|---|---|
| Lowhem (upper town, Tome's house) | Lanternrest | `POI.town`, 9 m high | Nothing for now |
| Lower Lowhem (drowned) | Southbridge hamlet | `POI.hamlet`, 1.8 m high | Nothing. The net shop's flat roof, with the fallen sign, is there for Chapter 8 |
| The Lowhem bridge | Built | `lower.js` | Nothing. `town.lower.raise(0 to 1)` moves it, and the winch house stands beside the gate |
| The breakwater and harbour | Mirror Lake shore | Built, in `harbour.js` | Nothing |
| The great rope bridge | North of the harbour, across the bay | Built, in `ropebridge.js` | Nothing. `span(u, v)` gives a point on it |
| Inside Tome's house | One room, high above the sea, hidden when empty | Built, in `house.js` | Nothing. `W.indoors(true)` turns it on, then place people in it |
| Kanemori (forges, the bell) | Millfields | `POI.farm`, 17 m | A foundry building. The windmills can stay and drive the bellows |
| Kamidana (library) | Whisperwood shrine | `POI.forest`, 20 m | A library building |
| Yoimachi (theatre) | Cliff watchtower | `POI.tower`, 42 m | A stage, seats and lanterns |
| The Spindle (Registry) | Stormspire | `POI.spire`, 98 m | A furnace room and an office. The tower already exists |
| Under the Slack | The same map, with the water above you | Whole map | Grey fog, no sky, still figures |

**The rising Slack.** The water is one flat surface at height 0, made in `terrain.js`. Raise it and turn it grey:

| When | Water height | Effect |
|---|---|---|
| Prologue, start | 0 m | Lower Lowhem is dry |
| Prologue, end, and Chapters 1 to 5 | 7.6 m | Lower Lowhem is flooded. Upper Lowhem is dry |
| Chapter 6 | rises to about 10 m | Upper Lowhem floods too |
| Endings B and C | back to 0 m | The drowned village returns |

Height 7.6 m was tested in the running game and floods the right places. This is built: `SLACK` in `terrain.js` holds the current height.

### What becomes what in the code

| Existing | Becomes | File |
|---|---|---|
| Toren | Iori: short dark hair, dark coat, no red scarf, shears instead of the lantern staff | `cast.js`, `hero.js` |
| Ilva (`rival`, `ally`, `beaten` modes) | Sayo. She already fights as a rival and helps as an ally | `cast.js`, `beasts.js` |
| Oriel, Pell | Tome, Tarou | `people.js` |
| Other named townsfolk | Daigo, Fumi, Ougai, Kohaku, Ruri, Sumire | `people.js` |
| Gloamhound | Slip | `beasts.js` |
| Gloam wisp | Dead Letter | `beasts.js` |
| Gloam warden | Stand-By | `beasts.js` |
| Old Cinder, the Unlit King | Starting points for The Long Cast and later bosses | `beasts.js` |
| `chapter1` to `chapter5` | `CH0_FLOOD` to `CH9_KNOT` | `story.js` |
| Eight side quests | `side_01` to `side_08` | `quests.js` |
| Three beacons | Lamps that save the game | `town.js` |
| Duel at Highmere | The training duel with Sayo from Chapter 2, also playable from the menu | `highmere/` |
| Save data `vale-save` | A new save name, `unkept-save`, so that old saves cannot break the new story | `story.js`, `main.js` |

**Already working, so reuse it:** movement, dodge, block and perfect parry, attack chain and slam, gliding, dialogue boxes, goals and map markers, boss health bar, side quest journal, touch and gamepad controls, day, dusk and storm skies.

**Changing the Slack from a chapter:** call `land.slack(height)`. The water, grass, shoreline, movement, camera and enemies all follow it. The map drawing is made once at the start, so it needs redrawing if the height changes a lot.

**Stage 2 is built:** the prologue, in `prologue.js`, and Chapter 1, in `chapter1.js`. The bridge and causeway are in `lower.js`, the red cord in `cord.js`. Matsu is in `matsu.js` and `matsubody.js`: `matsu.join()` and `matsu.leave()` bring Matsu in and out, and gliding and the lantern come and go with them. `matsu.count()` starts the counting, and `matsu.say(text)` shows a speech bubble.

**Matsu and other people:** near anyone except Tome, Matsu becomes a knot of cord on Iori's belt. Scenes where others may see Matsu, such as the festival, need this switched off.

**What Chapter 1 added, for later chapters to reuse:**

- `choose(title, text, options)` in `story.js` pauses for a decision, such as Cut or Keep.
- `threads.js` draws promises between two points and can cut them. `knots.js` holds memory knots, which can be hidden until Matsu's lantern shines nearby.
- `S.flags` holds story flags, `S.knots` the memory knots found, and `S.flags.thread` the thread taken, which makes attacks stronger. `S.step` and `S.sub` are checkpoints inside a chapter.
- `harbour.js` is the harbour, `longcast.js` the boss, and `ferry.js` the boat travel earned by keeping the promise.

**Stage 3 is built:** Vows and Chapter 2.

- `vows.js` holds all eight Vows. `V` opens the panel. `me.oath` is how movement, fighting and the lantern ask about them, and `S.flags.vows` unlocks them.
- `vow_shield` is listed but locked, because no ally can be knocked down yet. `vow_spare` opens only against a great Unkept, and there is none between Chapter 1 and Chapter 3. Joint Vows are not built.
- Ordinary Unkept now leave a little upgrade thread once Vows are learned, so that `vow_quick` has something to double. The amounts are in `THREAD` in `vows.js`.
- `chapter2.js` is Chapter 2, in six scenes. It starts when the player chooses to go home and sleep, so there is free time after Chapter 1.
- `ask(who, line, answers)` in `story.js` gives quick answers in a conversation. `choose` is still the one for big decisions.
- Sayo has `oath` (her own Vows), `floor` (health she cannot go below), `might`, `ease`, and an `act` mode with `to` and `look` for scenes. In the duel she goes easier each time the player falls.
- Any Unkept can be moved by a scene instead of its own mind: set `puppet` to a function, and `big` for its size.
- Lines in Chapter 2 that are not in section 5 were written to join the beats together.

**Speed.** `shade.js` keeps the shadows of things that never move and redraws only what moves. Anything added to the scene while the world is being built is treated as never moving, unless it is listed in `town.moving` or marked `userData.loose`. Things added later are always treated as moving.

**After Chapter 2** the game goes to free roaming until Chapter 3 exists.

**Does not exist yet:** side promises (including `side_01` and `side_02`, which Chapter 2 should open), a second ally with health of their own, joint Vows, and the inside of any building except Tome's house.

### Build order

| Stage | Build | Finished when |
|---|---|---|
| **1. New skin (done)** | Names, title screen, Iori, Sayo, Tome, grey Slack at the right height, all Lamplighter story text removed | No old name appears anywhere in the game |
| **2. Demo (done)** | Prologue and Chapter 1, Matsu, The Long Cast, memory knots, Cut or Keep, lamp save point | A stranger can finish it without your help |
| **3. Systems (done)** | Vows, story flags, dialogue choices, Chapter 2 and the Sayo duel | Chapter 2 plays from start to end |
| **4. First new place** | Chapter 3: the foundry, Daigo as an ally, the bell | A new chapter needs only new art, text and one boss |
| **5. Middle** | Chapters 4, 5 and 6, plus four side promises | The Chapter 6 reveal works on a test player |
| **6. End** | Chapters 7, 8 and 9 and all three endings | All flags lead to the right ending |
| **7. Polish** | Remaining side promises, sound, balance | You are happy for strangers to play it |

**If you need a smaller game,** make Prologue, 1, 3, 6, 8 and 9. Introduce Ougai, Sayo and the Vow system at the end of Chapter 1. Move the founders' document from Chapter 4 to Tome's house in Chapter 6, and move Matsu's festival question to Kanemori in Chapter 3. Have Matsu captured by the Registry after Chapter 6, let Iori jump into the Slack to find Nagi, and explain Ougai's plan at the start of Chapter 9. Offer Ending C if `keep_ch1` and `keep_ch3` are both true.

---

## 12. Prompts for Claude Code

Open Claude Code in this folder and send these one at a time. Play the result before moving to the next.

**Every commit in this project is pushed to a public GitHub repository automatically, and commits on `main` go live on your website.** Stay on the `story/unkept` branch until the demo is good enough to replace the live game.

**Prompt 1: New skin**

> Read UNKEPT-story-bible.md. Do Stage 1 from section 11 on the story/unkept branch: replace every Lamplighter name and line of story text, restyle Toren as Iori and Ilva as Sayo, turn Oriel into Tome, make the water the grey Slack at 7.6 m and fix everything that assumes the water is at height 0. Run the game, show me screenshots, and do not commit until I say so.

**Prompt 2: Prologue**

> Build `CH0_FLOOD` from section 5 in vale/js/story.js. Follow the beats in order and use the dialogue exactly as written. Do not reveal anything marked HIDDEN. Play it through yourself, then tell me what to test.

**Prompt 3: Matsu, and Cut or Keep**

> Add Matsu as a companion who follows Iori, and add memory knots, story flags and the Cut or Keep choice from section 4. Test them with one ordinary enemy before using them in a chapter.

**Prompt 4: Build a chapter** (reuse this for each chapter)

> Build `CH1_LOWHEM` from section 5. Follow the beats in order. Include the memory knots, the boss, both choice outcomes and the flags. Use section 11 for where it goes on the map. When you finish, play both choices yourself and tell me what to test.

**Prompt 5: Check a chapter**

> Compare what you built for `CH1_LOWHEM` with UNKEPT-story-bible.md. List every beat, line, flag and memory knot as done, partly done or missing. Then fix the missing ones.
