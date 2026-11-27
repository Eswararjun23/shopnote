# ShopNote 📒🎙️

Voice-first digital khata for small shopkeepers in India. Say *"Ramesh bought groceries worth 500 rupees on credit"* and ShopNote records it, tracks balances and answers questions like *"Who has pending payments?"*.

Languages: **English, Hindi (हिन्दी), Telugu (తెలుగు)**.

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No API keys, database or `.env` file needed.

Without Docker (Node 18+): `node server.js`

## How it works

Everything runs in the browser; the server only hands out the page.

- **Voice in:** the browser's built-in speech recognition (free, no key). Use Chrome or Edge on `localhost` or `https`. Chrome needs internet for voice. A typing box and tap-to-say examples always work.
- **Understanding:** a rule-based parser (`public/parser.js`) for English, Hindi and Telugu. No AI service is used.
- **Storage:** the browser's own storage (localStorage) on the shopkeeper's device, so entries stay after refresh.
- **Voice out:** the browser reads replies aloud (can be switched off).

## Things to say

| Say | What happens |
|---|---|
| Ramesh bought groceries worth 500 rupees on credit | Credit entry, balance +500 |
| Ramesh paid 200 rupees | Payment, balance −200 |
| Sold rice for 150 cash | Cash sale |
| I spent 300 on electricity | Expense |
| What are today's total sales? | Sales total |
| Who has pending payments? | List of pending balances |
| How much did I spend today? | Expense total |
| How much does Ramesh owe? | One customer's balance |

## Tests

`npm test` runs 25 tests (parser in English, Hindi, Telugu, plus the ledger and server).

## Layout

```
server.js          tiny static server
public/index.html  the web app (voice, screen, storage)
public/parser.js   multilingual sentence parser
public/core.js     ledger logic and replies (en / hi / te)
```
