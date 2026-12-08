# Christmas Village · After Dark: the project in full

This document explains the whole project: where it came from, why it's shaped the way it is, how every part works, and what its limits are. For the short "how do I use it" version, see [README.md](README.md).

---

## 1. Why this exists

### Where it started
It started as **Christmas Village**, a single-page classroom game made for students. It was a snowy village with buildings you click to start an activity, including a quiz where teams earned coins and decorated a Christmas tree. It worked well in a classroom: big, bright, one screen, run by the teacher.

### What it was turned into
The goal was to take that game and **make it a whole evening of entertainment for a group of 8 adult friends** (all over 21), with Secret Santa built in. The brief was simple: *make it the best night ever, and impress.*

These decisions shaped the build:

| Decision | Choice | Consequence |
|---|---|---|
| Group size | 8 people | Teams of 2–4 work well, and games rotate turns so everyone plays |
| Drinking | "All spiked" | Forfeits are sips, with a mocktail swap for anyone not drinking and a switch to turn drinking off completely |
| Secret Santa wishlists | Yes | Needs storage that friends can reach from their own phones, so it's more than a single-device app |
| Hosting | Public GitHub repo + GitHub Pages | Everything must be a static site: no server, no database, no accounts |

### Design goals
1. **One host, one screen, zero setup for guests.** The host runs the night from a laptop on the TV. Guests need nothing installed; for Secret Santa they just open a link on their phone.
2. **A story across the night, not a pile of games.** One leaderboard, the **Naughty or Nice Cup**, runs through every game and ends in a ceremony. That's what turns separate games into an evening.
3. **Feel crafted, not templated.** Animations, sound, a wax-sealed envelope, a podium reveal, a Sorting Sack for teams. The small theatrical moments are what people remember.
4. **Adult, but kind.** Cheeky content and drinking forfeits, but always *sips, never shots*, with a soft alternative for every forfeit and house rules about water and taxis.
5. **Never lose the party.** Refreshes, closed tabs and dead wifi shouldn't ruin anything. State is saved constantly, and online features degrade gracefully.
6. **Private Secret Santa.** Nobody, not even the host if they choose, nor the storage service, should be able to see who has whom.

---

## 2. What's in it

```
index.html          The village hub: setup, programme, Cup board, ceremony
games/says.html     Santa Says: Last Elf Standing (warm-up)
games/gift.html     Naughty or Nice: The Gift Grab (main event)
games/quiz.html     The Tree Quiz (second half)
post-office.html    Santa's Post Office: Secret Santa organiser (host side)
santa.html          A friend's private Secret Santa page (guest side)
js/party.js         Shared party state: players, teams, sips, scoring, the Cup
js/mail.js          Secret Santa engine: the draw, private links, encrypted mailboxes
js/envelope.css     The animated wax-sealed envelope used by both Santa pages
README.md           Quick-start and setup instructions
PROJECT.md          This document
```

There's no build step, no framework and no dependencies. It's plain HTML, CSS and JavaScript, about 2,500 lines in total. The only external resources are Google Fonts (for the "Mountains of Christmas" display font) and jsonblob.com (for Secret Santa mailboxes).

### The night's running order
The **Tonight** panel in the hub shows the programme:

1. **Santa Says** (≈10 min): warm-up, everybody on their feet
2. **Naughty or Nice Gift Grab** (≈40 min): the main event
3. **Food break**
4. **The Tree Quiz** (≈30 min): the second half
5. **Secret Santa exchange** (≈30 min): guess your Santa, then the big reveal
6. **The Cup ceremony**: podium, drumroll, confetti

The hub's **Next up** line always points at the next unfinished act.

---

## 3. How it works: architecture

### 3.1 A static site with shared memory
Each page is a standalone HTML file, but the whole night needs to share one memory: who's playing, which teams exist, whether drinking is on, and the scores so far. That memory is a single record in the browser's `localStorage` under the key **`xv-party`**, managed by `js/party.js` (exposed as `window.Party`).

```js
{
  v: 1,
  players:  [{ n: "Maya", t: 0, m: false }],   // name, team index, on mocktails?
  teams:    [{ n: "Team Naughty", e: "😈", c: "#d7263d" }, ...],
  spiked:   true,                               // drinking forfeits on/off
  results:  { gift: { scores, pts, detail, at, teams } },  // one entry per finished game
  bonus:    [{ t: 1, p: 1, why: "Guessed their Santa", at }],
  custom:   { group: [{q, a}], likely: [], dares: [] },    // "Make it personal"
  programme:["says","gift","food","quiz","santa","cup"],
  ready:    false                               // set when the host opens the village
}
```

Every game reads this record when it starts and writes its result back when it ends. `Party.get()` also fills in any missing fields with defaults, so older saved data never breaks a newer page.

Each game also keeps its own in-progress state (`xv-says`, `xv-gift`, `xv-quiz`). A refresh halfway through Gift Grab puts you back exactly where you were.

**Why localStorage, not a server?** The party runs on one laptop, so localStorage is instant, works offline, needs no accounts and can't go down. The trade-off is that the party lives in *that browser*; see Limitations.

### 3.2 The hub and the games
The hub (`index.html`) is the original village, reworked:

- The buildings are renamed for the night: *Naughty or Nice · Gifts, dares and drinks*, *Santa Says · Last elf standing*, *The Tree Quiz · Answer, earn, decorate*.
- The original snowman became a **red pillar box**, which is the entrance to Santa's Post Office.
- A **HUD** shows the Cup standings (top left) and the Party setup, Tonight and Full screen buttons (top right).

When you click a building, the game opens in a full-screen **iframe** over the village. When the game finishes, it sends a `postMessage('xmas-village')` to the hub, which closes the frame and refreshes the Cup. Each game file also works on its own: opened directly, its "back" button goes to `../index.html` instead. Games are locked until the host finishes setup (`ready: true`). Secret Santa is the exception, because it happens weeks before the party.

### 3.3 Party setup
The setup panel has four tabs:

- **Guests:** 8 rows by default, each with a 🍹 toggle for mocktails.
- **Teams:** choose 2, 3 or 4 teams, then **Shake the Sorting Sack** for an animated random draw (`Party.draw` splits players as evenly as possible). You can rename teams and use ⇄ to move a person.
- **Make it personal:** the host types group in-jokes:
  - *questions about the group* ("Who once fell asleep in a bath at a party?" → "Tom")
  - *Most likely to* prompts
  - *custom dares*

  These appear inside Gift Grab and as a "group" category in the Tree Quiz. This is the single best way to make the night feel like *yours*.
- **House rules:** the **Spiked** switch, plus printed rules: sips never shots, swap to water any time, nobody drives.

### 3.4 Drinking, done responsibly
All forfeits go through one function, `Party.sip(n, name)`:

- Spiked on: `"2 sips"`, or `"2 sips of mocktail"` if that player is on mocktails.
- Spiked off: `"forfeit: 2 press-ups or sing a line of a carol"`.

Because every game uses that one function, one switch changes the tone of the whole night, and nobody who isn't drinking is ever left out.

---

## 4. The games

### 4.1 Santa Says: Last Elf Standing (warm-up)
A Simon Says for the whole room. The screen calls commands; you obey only if **Santa** says so.

- **Everyone plays individually** but is colour-coded by team. With more than 4 players the layout switches to a compact mode so 8 fit on screen.
- **Lives:** 2, 3 or 4. **Lengths:** short (30 commands), medium (50) or long (80).
- **It gets harder:** every 10 commands the level rises and the timer shrinks (5.2s → 4.4 → 3.7 → 3.1 → 2.6s).
- **Trick callers:**
  - From level 2: *The Grinch says*, *Mrs Claus says*, *Rudolph says*.
  - From level 3: *Satan says*, *Santa said*, *Sauna says*.
  - From level 4: *Santa slurs*.
- **Forfeits:** caught out costs 1 sip; frozen (did nothing in time) costs 2.
- **Score:** each team's remaining lives are added up.

### 4.2 Naughty or Nice: The Gift Grab (main event)
A board of **24 wrapped gifts** (12 per team with 2 teams, 8 with 3, 6 with 4). Teams take turns choosing a gift. Inside each team, a rotating **turn order** (`S.tk`) makes sure everyone gets a go, and the screen shows who's next.

**What's inside a gift:**

| Type | How it plays |
|---|---|
| Charades | A **hold-to-peek** box shows the word only while the actor presses it, so the room can't see |
| Taboo | Describe the word without the forbidden ones, with the same hold-to-peek |
| Emoji puzzles | Decode a film or song from emoji |
| Carols | Finish the lyric (public-domain carols only) |
| Trivia | Christmas and general knowledge |
| Hot takes | Defend a spicy opinion |
| Most likely to… | Everyone points; the most-pointed-at drinks (custom prompts mixed in) |
| Never have I ever | Classic, Christmas edition |
| Dares | Silly and adult (custom dares mixed in) |
| Group questions | The host's in-jokes from *Make it personal* |

**Surprise gifts** keep the scoreboard unpredictable:

- **Grinch Tax**: pay 2 points or the team sips.
- **Santa's Bonus**: +4 points.
- **Swap!**: swap scores with a team.
- **Sticky Fingers**: steal 3 points.
- **Mistletoe**: two people are under it. A kiss on the cheek, a hug, or both take 2 sips; good sports earn +2.
- **Cheers!**: everyone drinks together.
- **Santa's Rule**: the picker makes a rule for the rest of the game (no first names, drink with your left hand…). Break it, take a sip.
- **Elf on the Shelf**: someone becomes the Elf. Whenever they put their glass on their head, everybody copies, and the last to notice sips.

Timed challenges have a built-in countdown. The game ends with a **final betting round**: teams wager points on one last challenge (reindeer names, Christmas films, songs, the Twelve Days). Even a team that's far behind can still win.

### 4.3 The Tree Quiz (second half)
This is the original classroom quiz, kept and reworked for adults. It reuses the original tree artwork, shop and effects.

- **Categories:** Film Night, Carols & Charts, Around the World, Food & Drink, Emoji Decode, and **About Us** (from *Make it personal*; needs at least 4 entries).
- **Rounds:**
  - A **captain** rotates each round (`Party.turnOf`) and has 20 seconds to answer.
  - Then "**3, 2, 1, show!**" and the reveal.
  - The host taps which teams were right. Right answers earn 3 coins. If nobody gets it, the captains drink. The team in last place gets a 1-coin sympathy prize if it missed.
- **Shop:** every second round, coins buy decorations: a ball (1), snow (2), lights (3) or the **star** (5). A full tree earns the star, and the star wins.
- **Snowballs** (optional): hit the team in the lead, knock off a decoration, and its captain sips.
- **Lengths:** 20, 30 or 40 minutes; the number of rounds is worked out from the time.
- **Score:** the value of each team's tree, plus 100 to whoever placed the winning star.

### 4.4 The Naughty or Nice Cup
Games score in very different units (lives, points, coins), so the Cup converts each game into **rank points** and then weights them.

| Teams | 1st | 2nd | 3rd | 4th |
|---|---|---|---|---|
| 2 | 3 | 1 | | |
| 3 | 3 | 2 | 1 | |
| 4 | 4 | 3 | 2 | 1 |

- **Ties share points:** two teams tied for 1st of 3 each get (3+2)/2 = 2.5.
- **Weights:** Santa Says ×1, Gift Grab ×2, Tree Quiz ×2. The warm-up matters, but the big games matter more.
- **Bonuses:**
  - +1 to a team each time one of its members correctly guesses their Secret Santa.
  - Manual ± points from the Cup board for anything the host likes: best jumper, bribery, heroic singing.
- **Replaying is safe:** `Party.report()` replaces a game's previous result, so playing a game twice never double-counts it.

**The ceremony** dims the room, plays a drumroll, and reveals the podium **from last place to first**, with fanfare and confetti for the winner. The Cup board also shows a full breakdown per game, so every point can be checked.

---

## 5. Santa's Post Office (Secret Santa)

This is the most technically involved part. It works across many phones with **no server, no accounts and no logins**, and it keeps the matches secret.

### 5.1 The flow
1. **Setup (host):**
   - group name, budget and currency, date, a note
   - names: typed in, or imported with *Use the party guest list*
   - **Keep these two apart** pairs, such as couples or housemates
   - an optional **Keep it a secret from me too**, so the host can play without seeing anyone's match
2. **Draw:** a shuffle animation, then each person gets a **private link**. The Post Office offers Share, WhatsApp and Copy buttons with a ready-written message.
3. **Guests open their link** (`santa.html`) and see a sealed envelope marked *A letter for {name}*. They **break the seal** and the letter rises out showing who they're buying for, with confetti and a bell. Below that:
   - **Your mission:** budget, date, note
   - **Their wishlist:** what their person would love, what to avoid, sizes
   - **Ask them anonymously:** a private chat thread with their person
   - **Your wishlist:** their own wishes, which go only to *their* Santa
   - **Messages from your Santa:** questions from whoever is buying for them, which they can reply to
   - The page checks for new messages every 30 seconds.
4. **Status (host):** **Check who has opened their link** shows, for each person, whether they've opened their link and written a wishlist, without revealing any matches.
5. **Party night:** *Start the gift exchange* opens a full-screen ceremony:
   - People are called in a random order.
   - Each person guesses who their Santa was, then opens an envelope that reveals the truth.
   - A correct guess earns +1 Cup point for the guesser's team.

### 5.2 The draw
`Mail.draw(names, blocked)` is a **randomised backtracking search**:

- Everyone gives exactly once and receives exactly once.
- Nobody draws themselves, and blocked pairs never draw each other (in either direction).
- It **avoids 2-cycles** (A gives to B *and* B gives to A), which makes the night less predictable. If the blocked pairs make that impossible, it relaxes this rule before giving up.
- It retries with fresh shuffles up to 60 times. It returns `null` only when no valid draw exists, for example when blocked pairs make one impossible, and the Post Office then says so.

### 5.3 Private links
Each link carries **only its owner's own match**:

```
santa.html#v1.<scrambled payload>
payload = { v, g: giver, r: receiver, e: {t: group, b: budget, c: currency, d: date, n: note},
            m: [myMailboxId, myKey], o: [receiversMailboxId, receiversKey] }
```

- It's in the URL **fragment** (`#…`), which browsers never send to any server, so GitHub Pages never sees it.
- The JSON is lightly **scrambled** (an XOR with a fixed mask, then base64url). This is *not* security. It just stops a chat app's link preview or a glance over someone's shoulder from showing a name.
- Links are about 340 characters, short enough for WhatsApp.

### 5.4 Encrypted mailboxes
Wishlists and anonymous messages have to travel *between* phones, so they need storage somewhere. With no server, the project uses **jsonblob.com**, a free public JSON storage service that needs no account:

- **Each person gets one mailbox:** `{ wish: {love, no, size}, opened, wished, thread: [{f: 's'|'m', t, at}] }`.
  - `f: 's'` = from their Santa, `f: 'm'` = from me.
- **Each mailbox is encrypted** with its own random **AES-GCM 128-bit key**, generated in the browser with the WebCrypto API. jsonblob only ever stores `{iv, ct}` ciphertext.
- **Keys live only inside the private links.** Your link has your own mailbox key (to read questions from your Santa and write your wishlist) and your receiver's mailbox key (to read their wishlist and post anonymous questions). Nobody else's.
- **Writes are read-modify-write:** open, decrypt, change, re-encrypt, save.

So the storage service sees only gibberish, and a guest can read exactly two mailboxes: their own and their receiver's.

### 5.5 The host link
The host needs to manage the event from any device, for example drawing on a phone in November and running the reveal on the party laptop. On a successful draw, the whole event (names, links and mailbox references) is encrypted into its own jsonblob, and the host gets a **host link**: `post-office.html#h=<id + key>`. Opening it on any device restores the whole Post Office. It's shown under **🔑 Your host key**, with a warning to bookmark it and never share it, because it can see everything.

### 5.6 Graceful failure
If creating mailboxes fails (offline, jsonblob down, an old browser without WebCrypto), the Post Office **still completes the draw**. It switches off the wishlist and chat features and says so plainly. A broken or mistyped guest link shows a friendly error page instead of a blank screen.

---

## 6. Look and feel

- **Visual language:** the original village's SVG artwork (snow, lit windows, the tree), extended with a pillar box, new signage and a gradient pass. Deep reds, golds and night-sky blues, with "Mountains of Christmas" for display type.
- **The envelope** (`js/envelope.css`): a reusable CSS component with a 3D flap that rotates open, a wax seal that bursts, a letter that rises out, and a gentle wiggle while waiting to be opened.
- **Theatre:** the Sorting Sack shake, confetti, bells, the drumroll and fanfare, the podium rising block by block, snowfall behind the night-mode reveal.
- **Phones vs TV:** the hub and games are designed for a big landscape screen; the Secret Santa pages are designed mobile-first.
- **Accessibility touches:** keyboard-reachable buildings (`role="button"`, `tabindex`), labelled controls, and `prefers-reduced-motion` respected for the envelope animations.

---

## 7. How it was built and tested

### Process
1. **Pitch first.** A plan was proposed and agreed before any code: the four acts, the Cup, Spiked mode, the Post Office, and "Make it personal".
2. **Shared core first** (`party.js`), so every game would speak the same language for teams, sips and scores.
3. **Secret Santa** (`mail.js`, `post-office.html`, `santa.html`), the riskiest part, built early.
4. **The three games**, adapted from the classroom originals with adult content, team rotation and Cup reporting.
5. **The hub:** setup tabs, programme, Cup board, ceremony.
6. **Visual QA:** many rounds of screenshots at TV and phone sizes, fixing overflow, overlap and wrapping each time.

### Testing
Testing ran in a real headless Chromium (Playwright), against a local `python3 -m http.server`:

- **Hub:** guests, team draw, custom content, the Cup, the ceremony.
- **All three games:** played start to finish, each reporting to the Cup.
- **Secret Santa end-to-end:**
  - Blocked pairs are respected.
  - Each link opens and reveals the right person.
  - A wishlist reaches the right Santa.
  - Anonymous questions and replies flow both ways.
  - The host link restores the event in a fresh browser.
  - The party-night reveal awards Cup bonuses.
- **Every run is checked for JavaScript errors** (none in the final runs).

The storage service was **mocked** in tests: jsonblob blocks requests from cloud servers, so the real service couldn't be called from the build environment. The mock follows jsonblob's documented API, but **one real-world test on a phone is still needed** (see the README).

### Bugs worth remembering
- Blank guest rows disappeared when switching tabs. Fixed by always topping the list up to 8.
- Typing a name in the Post Office lost focus on every keystroke because the whole list re-rendered. Fixed by updating only the changed parts.
- 8 players overflowed Santa Says. Fixed with a compact layout above 4 players.
- Night-mode overlay translucency, envelope overlap on small phones, and the ceremony button cut off on short screens were all fixed in visual QA.

---

## 8. Limitations and honest caveats

- **jsonblob is a free third-party service** with no uptime guarantee. If it's down, wishlists and chat pause; the draw itself is unaffected. Do the README's two-name test before the real draw, and draw early enough to redo it if needed.
- **The links are the keys.** Anyone who gets hold of someone's private link can see that person's match and messages. Anyone with the host link can see everything. Treat them like a house key.
- **Mailboxes aren't access-controlled.** Someone who learned a mailbox ID could overwrite it with junk. They couldn't read it or forge a message, because AES-GCM detects tampering, but they could wipe it. With IDs that are never shown anywhere, this is a very low risk for a friend group.
- **Two writes at the same moment** to one mailbox could overwrite each other, because saving is read-modify-write without locking. That's rare at friend-group scale; the 30-second refresh shows the real state.
- **The party lives in one browser.** Scores, teams and game progress are in that laptop's localStorage. Use the same laptop and browser all night, and don't use a private window, which forgets everything when closed.
- **Content is English and fairly British-flavoured** (sips, jumpers, pillar boxes). It's easy to change; see below.

---

## 9. Making it your own

- **No code needed:** use *Make it personal* in Party setup for group questions, *Most likely to* prompts and dares.
- **Changing built-in content:** each game keeps its content in plain arrays near the top of its file:
  - `games/gift.html`: `CHARADES`, `TABOO`, `EMOJI`, `CAROLS`, `TRIVIA`, `HOT`, `DARES`, `LIKELY`, `NHIE`, `FINAL`
  - `games/says.html`: `CMDS`
  - `games/quiz.html`: the `QS` question bank, as `[question, [right answer, wrong, wrong, wrong]]`
- **Team names and colours:** `TEAM_PRESETS` in `js/party.js`.
- **Game weights in the Cup:** the `w` value in `GAMES` in `js/party.js`.
- **Adding a new game:** make a page that reads `Party.get()`, calls `Party.report('<key>', teamScores)` when it ends, then posts `'xmas-village'` to its parent. Add it to `GAMES` and give it a building in `index.html`.

---

## 10. Deployment

The repository is **TheZizo/christmas**. To publish it:

1. Make the repository **public**: Settings → General → Change visibility.
2. Go to Settings → **Pages** → *Deploy from a branch* → `main`, folder `/ (root)`.
3. The site will be at **https://thezizo.github.io/christmas/**.

To run it locally, use `python3 -m http.server` in the folder and open `http://localhost:8000`. Secret Santa's encryption needs `http(s)://`; it doesn't work from `file://`.

---

*Built for one very good night. Merry Christmas. 🎄*
