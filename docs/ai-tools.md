# AI tools used

| Tool | What we used it for |
|---|---|
| Claude (Anthropic) | Help writing and reviewing code, writing tests and documentation, and research on existing solutions |
| Groq API (openai/gpt-oss-120b), inside the app | The assistant described in the README, on for every visitor through the team proxy. It only drafts an order or a reply, and a person checks it before anything is saved or sent. The app works fully without it. A device can use its own Claude API (Anthropic) key instead. |
| Kokoro-82M text to speech (open source, Apache-2.0) | The demo video's voiceover |
