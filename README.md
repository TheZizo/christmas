# 🎄 Christmas Village · After Dark

A full Christmas party night for a grown-up friend group, plus a Secret Santa organiser.
It's all one static website, with no accounts and no app to install.

**Live site:** https://thezizo.github.io/christmas/ (once GitHub Pages is switched on, see below)

---

## What's inside

| Stop in the village | What it is |
|---|---|
| **Party setup** (top right) | Add your guests (tap 🍹 for anyone on mocktails) and shake the Sorting Sack to split everyone into 2–4 teams. You can also add in-jokes under *Make it personal* and set house rules. |
| **Santa Says** · Last elf standing | The warm-up. Everyone plays at once. Do the move only when *Santa* says so. Watch out for the Grinch, "Satan says" and "Santa slurs". Each wrong move costs a life and a sip. |
| **Naughty or Nice** · Gift Grab | The main event: a board of 24 wrapped gifts. Teams take turns picking one. Each gift hides charades, taboo, emoji puzzles, hot takes, *Most likely to*, dares, or a surprise (steal, swap, Santa tax, mistletoe…). It finishes with a betting round. |
| **The Tree Quiz** | The second half. Team captains rotate, answers are revealed with "3, 2, 1, show!", and coins buy decorations for your team's tree. The best tree wins. |
| **Santa's Post Office** (the red pillar box) | The Secret Santa organiser. Details below. |
| **The Naughty or Nice Cup** | Every game feeds one leaderboard (top left). At the end, the host runs the **Cup ceremony**, revealing the podium from last place to first. |

### How the Cup is scored
- Each game gives rank points: 3 / 1 with 2 teams, 3 / 2 / 1 with 3 teams, 4 / 3 / 2 / 1 with 4 teams. Tied teams share the points.
- Gift Grab and the Tree Quiz count **double**.
- On party night, a team gets **+1** each time one of its members guesses their Secret Santa.
- The host can add or take away points from the Cup board for anything else (best outfit, bribery…).

### Spiked mode
With **Spiked** on (House rules), forfeits are sips, never shots. Mocktail guests get "sips of mocktail" instead. With it off, forfeits are silly dares instead. Water and taxis are part of the house rules for a reason. 🥂

---

## Party night: the running order

1. Open the site on a laptop connected to the TV, and press **Full screen**.
2. **Party setup** → guests → teams → *Open the village*.
3. **Tonight** (top right) shows the programme: Santa Says → Gift Grab → break → Tree Quiz → Secret Santa reveal → Cup ceremony.
4. Click a building to play its game. When a game ends, its points go straight to the Cup.
5. Everything is saved in that browser, so a refresh or an accidental close won't lose anything.

## Secret Santa: do this a week or two before

1. Open **Santa's Post Office** (`post-office.html`).
2. Enter the group name, budget, date and an optional note. Add everyone's names. Use *Keep these two apart* for any two people who shouldn't draw each other, such as couples.
   - Turn on **"Keep it a secret from me too"** if you're playing as well.
3. Press **🎲 Draw the names**. Everyone gets a **private link**. Send each person theirs (Share / WhatsApp / Copy).
4. When a friend opens their link, they break a wax seal and find out who they're buying for. On the same page they can:
   - fill in **their own wishlist**, which goes only to their Secret Santa
   - read their person's wishlist
   - **ask their person a question anonymously**, and answer questions from their own Santa
5. **Bookmark your host link** (under *🔑 Your host key* on the Post Office page). It brings the event back on any device, and **↻ Check who has opened their link** shows who has seen their link and who has written a wishlist.
6. On the night, open the Post Office from the village (the red pillar box) and press **Start the gift exchange** under *🎁 Party night*. Each person guesses who their Santa was, then opens the envelope. Correct guesses earn Cup points.

**Privacy:** each link contains only its owner's own match. Wishlists and messages are stored on jsonblob.com, a free public storage service, but they're encrypted in the browser first. The keys travel only inside the private links, so the storage service sees only gibberish. If storage is ever unreachable, the draw still works and only the wishlist and chat features are switched off.

> ✅ **Before sending links to everyone:** do a quick test. Draw with two test names, open one link on your phone, and type something in the wishlist. If it saves, you're good. Then press *Start over with a new draw* and do the real draw.

---

## Putting it online (GitHub Pages)

1. On GitHub, go to **Settings → General → Danger Zone → Change visibility → Public**. Pages on a free account needs a public repository.
2. Then go to **Settings → Pages → Build and deployment**: choose *Deploy from a branch*, branch **main**, folder **/ (root)**, and Save.
3. After a minute or two the site is at **https://thezizo.github.io/christmas/**.

## Running it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly from disk works for the games, but the Secret Santa crypto needs `http://` or `https://`.)

## Files

```
index.html          the village hub: setup, programme, Cup and ceremony
games/says.html     Santa Says
games/gift.html     Naughty or Nice Gift Grab
games/quiz.html     The Tree Quiz
post-office.html    Secret Santa organiser (host)
santa.html          each friend's private Secret Santa page
js/party.js         shared party state, teams, scoring, sips
js/mail.js          the draw, private links, encrypted mailboxes
js/envelope.css     the wax-sealed envelope
```

Merry Christmas! 🎅
