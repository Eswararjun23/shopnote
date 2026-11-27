# ShopNote – Voice-First Digital Khata

## 1. Project Overview

ShopNote is a simple, voice-first digital ledger designed for small shopkeepers in India. It helps shopkeepers maintain daily sales, customer credit records, payments, and expenses without depending on traditional paper notebooks.

The application supports English, Hindi, and Telugu, making it easier for users to record transactions in their preferred language.

## 2. Problem Statement

Many small shopkeepers maintain customer credit, daily sales, and expenses in handwritten notebooks. This can lead to calculation errors, forgotten payments, difficulty tracking outstanding balances, and time-consuming record management.

## 3. Our Solution

ShopNote provides a simple digital khata where shopkeepers can record transactions using voice or text. It automatically processes supported transaction commands, updates the ledger, and displays useful financial summaries.

## 4. Key Features

- Voice-based transaction entry
- Manual text entry
- English, Hindi, and Telugu language support
- Customer credit and payment tracking
- Daily sales and expense recording
- Pending balance and transaction summaries
- Recent transaction history
- Undo functionality
- Demo data for testing
- Responsive user interface
- Local browser storage

## 5. Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Docker
- Browser Speech Recognition
- Browser Speech Synthesis
- LocalStorage

## 6. How to Run the Project

### Using Docker

Make sure Docker Desktop is installed and running.

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Open the project folder:

```bash
cd ShopNote
```

Build and start the application:

```bash
docker compose up --build
```

Open the application in your browser:

```text
http://localhost:3000
```

### Without Docker

Install Node.js 18 or later.

Run:

```bash
npm install
npm start
```

Then visit:

```text
http://localhost:3000
```

## 7. Testing

Run the project's automated tests using:

```bash
npm test
```

## 8. Data and Privacy

ShopNote stores transaction data locally in the browser using LocalStorage.

No database or API key is required to start the application.

Data is currently stored in the user's browser and is not automatically synchronized across devices.

## 9. Limitations

- Voice recognition depends on browser support.
- Voice recognition may require an internet connection in some browsers.
- Transaction data is stored locally in the browser.
- The current prototype does not provide cloud synchronization or multi-user access.

## 10. Future Improvements

- Cloud-based data synchronization
- Secure user authentication
