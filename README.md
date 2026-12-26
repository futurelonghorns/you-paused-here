# You Paused Here

Scroll a pretend feed. It works out what holds your attention from your pauses alone. Then it shows you the evidence, and lets you undo one pause to see what the feed might have shown you instead.

**Try it:** the live page is linked under About, at the top of this page on GitHub. There is no account and nothing to install.

It takes about two minutes. There is a shortcut to an example on the first screen if you have less.

![The opening screen. The title is drawn as one thick route line, with a pause button inside the letter a.](images/start.jpg)

## Why

Feeds learn from more than likes. How long you stop on a post is a signal too, and it is one you give without deciding to. Being told that is easy to shrug off. Watching it happen to you is harder to ignore.

It is made for students, and for anyone who teaches or talks to them about feeds.

## What happens

1. **You scroll 24 posts**, one at a time. There is no like button.
2. **You see your longest pause**, next to your usual one.
3. **You see its guess** about what holds you, the pauses behind it, how sure it is, and how many seconds it needed. With too little evidence it says so and does not guess.
4. **You undo a pause.** The feed runs again with the same luck and that one pause made ordinary, and the posts that would have been swapped flip over on the map.

![A route map of 24 posts. Five pauses, 21 seconds in total, have been undone. Ten posts are swapped, and worry posts drop from 11 to 4, which is their even share.](images/undo.jpg)

That picture is the built-in example: a pretend visitor who lingered on worrying posts. Worry was 11 of the feed's 16 picks. By the model's own estimate, without five of those pauses, 21 seconds in total, it might have been 4, which is its even share. The rest of that feed would still have been uneven.

On the map, grey is the even mix everyone starts with, magenta is what the feed chose, and blue is what it might have chosen instead. Many cockpit displays [use magenta](https://www8.garmin.com/manuals/webhelp/GUID-1FA95EDE-BA0A-4000-B109-7E73945389F7/EN-US/GUID-B64A5FB6-7EBD-4CB9-B72C-FA3BE45DF425.html) for the route they are guiding you along, which is where the colour comes from.

## The AI

The feed is run by a small machine-learning model in [`js/model.js`](js/model.js), written from scratch with no libraries. It runs inside the page.

- **What it knows.** Each of the 72 posts has a topic (money, health, friends, technology, nature, food) and a mood (worry, outrage, wonder, comfort). Every topic is written in every mood, three times. That balance is what lets it tell "you stop for money" from "you stop for worry". It never reads the words.
- **How it learns.** After each post it compares your pause with the time those words take to read. It updates one weight per topic and mood, how erratic your pauses are, and how unsure it still is. This is Bayesian linear regression. Pauses over 12 seconds count as 12, in case you looked away.
- **How it chooses.** The first 8 posts are an even mix. After that it draws one believable set of weights and shows the post that version of you would stop for longest. This is Thompson sampling. About 1 post in 5 is random, so it keeps testing.
- **How it guesses.** It draws 1,000 believable versions of you and counts which topic or mood comes out on top. At 70% or more it says so. From 45% it calls it a hunch. Below that it refuses to guess. It also refuses if fewer than two long pauses back the answer up, because one pause is not a habit. The percentage is how often that answer came top. It is not the chance that the guess is true.
- **How undo works.** All the luck in a feed is fixed before you start, so the same feed can be run again with one pause swapped for your usual one. Posts you never saw have no real pause, so they get your usual one too. That makes the new route an estimate.

## Does it work?

Each row below is 500 pretend visitors sent through the real feed. Each one had a known habit, so the guess could be marked. "Right" includes hunches.

| Their habit | Right | Wrong | No guess |
| --- | --- | --- | --- |
| Stops 2.5 times as long for one thing | 98% | 0% | 2% |
| Stops twice as long | 85% | 1% | 14% |
| Stops 1.5 times as long | 35% | 5% | 60% |
| No habit | n/a | 16% | 84% |
| Stops 2.5 times as long, but very erratic | 60% | 4% | 36% |
| No habit, very erratic | n/a | 23% | 77% |

Nearly every wrong guess was labelled a hunch. Out of all 3,000 visitors, 9 were given a confident guess that was wrong.

**These visitors are made up.** Their habits have exactly the shape the model looks for, so treat this as a best case. It has not been tested on enough real people to say how well it does with them.

**Undo was marked too.** When every pretend visitor had a known pause for all 72 posts, the feed that would really have followed could be worked out. About 68% of the replacement posts shown were the right ones, and the number of posts swapped was close (4.6 shown, 4.4 in truth). Undoing the top pin, which is picked because it changed the most, swapped about 5 of the 24 posts. Undoing any one of the first 18 pauses swapped between 1.5 and 2.2 on average.

You can run a smaller version of this yourself: open `tests.html` and press the button.

**The posts were checked as well**, to see if they read the way they are meant to. Three AI readers, not people, sorted all 72 without seeing the labels. They agreed with the intended mood 214 times out of 216, and with the intended topic 214 times out of 216. Their answers are in [`checks/blind-readers.csv`](checks/blind-readers.csv).

## What it cannot do

- A pause is not the same as liking something. You might be confused, distracted or reading slowly.
- 24 posts is not much evidence, and it only knows 10 labels.
- After an undo, posts you never saw are given your usual pause. The new route is a rough estimate.
- It is a small model of an idea. It is not a copy of how any real app works.

## Privacy

Nothing you do leaves the page. There is no tracking and no saved data. Close the tab and it is gone. Whoever hosts the page can see that it was opened, but not what you do in it.

## Run it

Open `index.html` in a browser. That is all.

To run the checks, open `tests.html`. Add `?seed=7` to the address to get the same luck every time, which helps when recording a demo.

## What is where

| File | What it does |
| --- | --- |
| `js/model.js` | The model: learning, choosing, guessing and undoing |
| `js/posts.js` | The 72 posts |
| `js/app.js` | Scrolling, timing and the reveal |
| `js/map.js` | The route map |
| `js/scenes.js`, `js/lettering.js` | The pictures and the title, drawn in code |
| `js/tests.js`, `js/crowd.js` | The checks and the pretend visitors |
| `checks/blind-readers.csv` | How the three AI readers sorted the posts |

## Similar projects

This is not the first project to teach how feeds work, and these two are well worth your time:

- [Somekone](https://www.raspberrypi.org/blog/how-ai-shapes-your-feed-an-explainable-social-media-simulator-for-the-classroom/), a feed simulator for classrooms from the University of Eastern Finland
- [The Algorithm](https://www.mozillafoundation.org/en/blog/the-best-way-to-understand-an-algorithm-build-one/), an interactive experience backed by Mozilla

What this one tries to add is the undo, keeping topic and mood apart, and a model that says when it does not know.

## How AI was used

Claude, an AI assistant made by Anthropic, helped come up with the idea, wrote the code and drafted the posts. A student set the brief, made the decisions and is responsible for the result. No AI service runs while you use the page.

Every post and person in the feed is invented.

## Licence

[MIT](LICENSE)
