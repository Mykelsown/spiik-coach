# Spiik

Spiik is a speaking coach that starts in the language you think in. I built it for people who know what they want to say but freeze when they have to say it in English.

I say my idea in Hindi, get a short English talk made from it, say that talk aloud, and see how I spoke: filler words, pace, long pauses and clarity.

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

## Which Sarvam product does what

| Product                | Job in Spiik                                               | Where                       | Status              |
| ---------------------- | ---------------------------------------------------------- | --------------------------- | ------------------- |
| Saaras v4, `translate` | Turns my Hindi idea into English text                      | `src/server/sarvam/real.ts` | Works on real calls |
| Saaras v4, `verbatim`  | Transcribes my English talk, ums included, with word times | `src/server/sarvam/real.ts` | Works on real calls |
| Sarvam 105B            | Writes the English talk and the tip                        |                             | Not connected yet   |
| Sarvam Prism           | Scores clarity                                             |                             | Not connected yet   |
| Bulbul v4 Flash        | Reads the tip aloud in Hindi                               |                             | Not connected yet   |

Until 105B is connected, real mode shows my own translated words split in three, with no tip. Until Prism is, clarity says "Not measured".

## How it counts

Plain code counts filler words, pace and long pauses. Every threshold is in `src/scoring/targets.ts`. They are my first guesses, so the page calls them practice targets.

Sarvam takes 30 seconds of audio at most, and a talk can be 60. The page cuts it into pieces of 25 seconds or less at a quiet moment, and the server moves each word's time by where its piece started.

Recordings stay in memory and are dropped once the result is back.

I tested the filler count on real calls with a computer voice. I have not yet checked it on my own voice against a hand count. Until I do, the page calls it an estimate.

To see an error screen in mock mode, add one of these to the address: `?mock=busy`, `no-credits`, `no-speech`, `no-english`, `offline`, `limit`, `mic-refused` or `too-short`.

## Check it

```bash
npm run check
```

That runs the formatter check, the linter, the type check and the tests.
