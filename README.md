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

Then open http://localhost:5173. It starts in mock mode, which needs no key and spends no credits.

To see an error screen in mock mode, add one of these to the address: `?mock=busy`, `no-credits`, `no-speech`, `no-english`, `offline`, `limit`, `mic-refused` or `too-short`.

## Check it

```bash
npm run check
```

That runs the formatter check, the linter, the type check and the tests.
