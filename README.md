# Spiik

Spiik is a speaking coach that starts in the language you think in. I built it for people who know what they want to say but freeze when they have to say it in English.

I say my idea in Hindi, get a short English talk made from it, say that talk aloud, and see how I spoke: filler words, pace, long pauses and clarity.

**Try it: https://spiik-coach.onrender.com** (if the server has gone to sleep, the first visit can take a minute to load)

This is my entry for the Sarvam Year-End Hackathon. It is a work in progress.

## Run it

You need Node 22.12 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Then open http://localhost:5173 and allow the microphone. It starts in mock mode, which needs no key and spends no credits. Mock mode records you for real, but the answers are made up.

To use real Sarvam calls, put your key in `.env` and change the mode, then restart:

```bash
SARVAM_MODE=real
SARVAM_API_KEY=your-key
```

The key stays on the server. The page never sees it.

To run it the way it runs live, with one server on http://localhost:3000:

```bash
npm run build
npm start
```

## Put it online

`render.yaml` holds the setup for [Render](https://render.com), on its free plan.

1. In Render, make a new Blueprint and connect this repo.
2. Type in `SARVAM_API_KEY` when Render asks for it. It never goes in the repo.
3. Deploy, then open the link Render gives you.

A push doesn't change the live link, unless it edits `render.yaml`. I press deploy in Render when I want that.

The free plan sleeps after 15 minutes with no visitors, and waking up takes about a minute. To avoid that, the server asks for its own address every 10 minutes until the date in `KEEP_AWAKE_UNTIL`. I gave it an end date because Render shares 750 free hours a month between all my free services, and one that never sleeps uses nearly all of them.

### Limits

Each visitor normally gets 5 ideas and 5 talks an hour, and the live link takes 100 of each a day. Both are raised to 1000 while I film the demo. The server counts them, because every one spends my credits. To count per visitor, it keeps their address in memory for about an hour. The counts start again whenever the server restarts or wakes up. On my own computer the hourly limit is 60, set in `.env`.

## Which Sarvam product does what

| Product                | Job in Spiik                                                    | Where                                                   | Status              |
| ---------------------- | --------------------------------------------------------------- | ------------------------------------------------------- | ------------------- |
| Saaras v4, `translate` | Turns my Hindi idea into English text                           | `src/server/sarvam/real.ts`                             | Works on real calls |
| Saaras v4, `verbatim`  | Transcribes my English talk, ums included, with word times      | `src/server/sarvam/real.ts`                             | Works on real calls |
| Sarvam 105B            | Writes the English talk, and words the tip in Hindi and English | `src/server/sarvam/chat.ts`, `make-talk.ts`, `coach.ts` | Works on real calls |
| Sarvam Prism           | Scores clarity from 1 to 5                                      | `src/server/sarvam/clarity.ts`                          | Works on real calls |
| Bulbul v4 Flash        | Reads the tip aloud in Hindi                                    | `src/server/sarvam/real.ts`, `src/server/tips.ts`       | Works on real calls |

Prism reads the transcript with the fillers taken out and picks one of five levels, from "I can't tell what the point is" to "One clear point, easy to repeat to someone else". If that call fails, clarity says "Not measured" and the other three measures still show.

Bulbul only speaks when someone taps the button, because each voice costs credits. The page asks for a tip by its id and can't send any text, so nobody can use my key as a free voice service. The server makes each voice once and forgets it, and the tip, after 10 minutes. In mock mode the button plays a second of silence.

My code chooses what the tip is about and what it advises. 105B only puts it into words.

105B used to fill out short ideas with lines I never said, such as "Thank you for listening". Now an idea of 20 words or fewer skips the model, and the talk is my own words in English. For a longer idea, plain code in `src/server/sarvam/said.ts` drops any sentence that shares too few words with what I said. A made-up detail inside a true sentence can still get through.

## How it looks

Hindi letters hang from a line and English letters stand on one, so I drew the whole site on one line. Yellow is always Hindi and blue is always English. In the results, words stand on the line, ums fall through it, and it breaks where no words were heard inside a sentence.

The typeface is Anek, by Ek Type, because it covers both scripts. The colours, the line and the motion are in `src/web/styles.css`. Motion turns off for anyone who asks their device for less of it.

## How it counts

Plain code counts filler words, pace and long pauses. Every threshold is in `src/scoring/targets.ts`. They are my first guesses, so the page calls them practice targets.

Sarvam takes 30 seconds of audio at most, and a talk can be 60. The page cuts it into pieces of 25 seconds or less at a quiet moment, and the server moves each word's time by where its piece started.

Recordings stay in memory and are dropped once the result is back.

The filler count can be too low. In real calls with two computer-voice clips, each with five fillers in its script, Saaras wrote down all five in one and only two in the other. In that second clip I found at least two places with a voice sound and no word for it. In a 20-second clip of my own voice I said three, and it found all three. That is only one clip, so the page still calls the count an estimate.

The transcript shows a gap of half a second or more inside a sentence as a dashed box with its length. That means no words were heard there. I don't guess that it was an um, and it never adds to the filler count. A gap of 3 seconds or more still counts as a long pause.

To see an error screen in mock mode, add one of these to the address: `?mock=busy`, `no-credits`, `no-speech`, `no-english`, `offline`, `limit`, `daily-limit`, `mic-refused`, `too-short` or `no-voice`.

## Where it comes from

The scoring ideas come from an earlier project of mine, also called Spiik. All the code here is new.

I don't speak Hindi, so I tested the translation with clips made by Bulbul. `npm run probe:hindi` runs that test again.

## Check it

```bash
npm run check
```

That runs the formatter check, the linter, the type check and the tests.
