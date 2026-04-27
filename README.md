# 📊 Instagram Reels Analyzer

A full-stack tool to **analyze your Instagram Reels performance**, spy on competitors, generate AI-powered content strategies, and research trending hashtags — all from one dashboard.

![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![React](https://img.shields.io/badge/React-18-blue) ![License](https://img.shields.io/badge/License-MIT-yellow)

---

## ✨ Features

| Tab | What it does |
|-----|-------------|
| **My Reels** | Scrapes your last 30 days of Reels, calculates engagement metrics, and generates a deep AI analysis of your content strategy |
| **Competitors** | Scrapes any public account's Reels with per-reel breakdowns, engagement badges, hashtag clouds, and quick insights |
| **Compare** | Side-by-side comparison of you vs. a competitor with charts and an 8-section AI competitive analysis |
| **Content Ideas** | AI-generated full content strategy: content pillars, 7+ reel ideas with hooks/captions, weekly schedule, hashtag strategy |
| **Hashtags** | Research up to 5 hashtags at once — see trending reels, co-occurring tags, content mix, and engagement stats |

---

## 🏗️ Tech Stack

- **Frontend:** React 18, Recharts, React Icons
- **Backend:** Node.js, Express
- **Scraping:** [Apify](https://apify.com) (Instagram Scraper + Hashtag Scraper)
- **AI:** [Google Gemini](https://ai.google.dev) (2.5 Flash Lite with fallback chain)
- **Caching:** File-based JSON cache (1-hour expiry)

---

## 🔑 API Keys You'll Need

You need **2 API keys** to run this project. Both have free tiers — no credit card required.

### 1. Apify API Key (Free tier available)

Apify is used to scrape Instagram data (posts, reels, hashtags).

**How to get it:**
1. Go to [https://apify.com](https://apify.com) and sign up for free
2. After signing in, go to **Settings → Integrations** (or visit [https://console.apify.com/account/integrations](https://console.apify.com/account/integrations))
3. Copy your **Personal API Token**

**Free tier details:**
- New accounts get **$5 free usage credits** per month
- Each scrape costs roughly $0.01–$0.05 depending on the number of posts
- This is enough for ~100+ scrapes/month for casual use
- No credit card required to start

### 2. Google Gemini API Key (Free)

Gemini is used for AI-powered analysis (deep analysis, competitor comparison, content strategy).

**How to get it:**
1. Go to [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"** and select or create a Google Cloud project
4. Copy the generated key

**Free tier details:**
- Gemini API has a **generous free tier**
- 15 requests per minute / 1 million tokens per minute for `gemini-2.5-flash-lite`
- Completely free for personal/prototype use — no credit card required
- Full pricing details: [https://ai.google.dev/pricing](https://ai.google.dev/pricing)

---

## 🚀 Quick Setup

### Prerequisites

- **Node.js** 18+ — [download here](https://nodejs.org)
- **npm** (comes with Node.js)
- **Git** — [download here](https://git-scm.com)

### 1. Clone the repo

```bash
git clone https://github.com/parnika182-cool/InstagramAnalyzer.git
cd InstagramAnalyzer
```

### 2. Install dependencies

```bash
# Install both backend and frontend at once
npm run install-all
```

Or manually:
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Set up environment variables

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and add your API keys:

```env
APIFY_API_KEY=your_apify_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
NODE_ENV=development
```

### 4. Start the app

You need **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm start
```
Backend runs on [http://localhost:5000](http://localhost:5000)

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
```
Frontend opens at [http://localhost:3000](http://localhost:3000)

### One-click setup (optional)

**Windows:**
```bash
setup.bat
```

**Mac/Linux:**
```bash
chmod +x setup.sh
./setup.sh
```

---

## 📁 Project Structure

```
InstagramAnalyzer/
├── backend/
│   ├── server.js          # Express API – all routes, Apify/Gemini integration, caching
│   ├── .env.example       # Template for environment variables
│   └── package.json
├── frontend/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.js          # Main app with 5-tab navigation
│       ├── App.css         # All styles
│       └── components/
│           ├── MyReels.js         # Personal reels analysis + AI deep dive
│           ├── Competitors.js     # Competitor scraping + insights
│           ├── Compare.js         # Side-by-side comparison + AI analysis
│           ├── ContentIdeas.js    # AI content strategy generator
│           └── HashtagResearch.js # Hashtag research with trending reels
├── data/                   # Auto-generated cache directory (gitignored)
├── setup.bat               # Windows setup script
├── setup.sh                # Mac/Linux setup script
├── package.json            # Root package with install-all script
└── README.md
```

---

## 📖 How to Use

### My Reels
1. Enter your Instagram username
2. Click **"Analyze My Reels"**
3. View metrics cards (total views, avg engagement, etc.)
4. Scroll down for per-reel bar charts, top/bottom comparison, and a 10-section AI deep analysis

### Competitors
1. Enter any **public** Instagram username
2. Click **"Analyze Competitor"**
3. See their metrics, per-reel breakdown with engagement badges, hashtag strategy cloud, and quick insights
4. Use **"Force Fresh Scrape"** to bypass cache

### Compare
1. Your username auto-fills from the My Reels tab
2. Enter a competitor username
3. Click **"Compare"** to see side-by-side charts and an 8-section AI competitive analysis

### Content Ideas
1. Analyze your reels first (My Reels tab)
2. Optionally analyze a competitor and provide a creative direction (e.g. "Curly haired corporate girl who likes to travel and shop")
3. Click **"Generate Content Strategy"** for a full AI plan: content pillars, 7+ reel ideas with hooks & captions, weekly schedule, and hashtag strategy

### Hashtags
1. Enter up to 5 hashtags (comma-separated, e.g. `travel, fashion, officeoutfit`)
2. Click **"Research Hashtags"**
3. See trending reels, engagement stats, co-occurring tags, and content mix for each hashtag
4. Click any hashtag in the cloud to copy it

---

## ⚙️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/my-reels` | Scrape & analyze your reels (with AI deep analysis) |
| `POST` | `/api/competitor-reels` | Scrape & analyze a competitor's reels |
| `POST` | `/api/compare` | AI-powered comparison of two accounts |
| `POST` | `/api/content-strategy` | Generate full AI content strategy |
| `POST` | `/api/hashtag-research` | Research hashtags with trending reels |
| `GET` | `/api/cached-data` | List all cached data files |
| `DELETE` | `/api/cache/:file` | Delete a specific cache file |

---

## 🗂️ Caching

Scraped data is cached as JSON files in the `data/` directory:

| File pattern | Content |
|-------------|---------|
| `my-reels-{username}.json` | Your reels data + metrics |
| `competitor-{username}.json` | Competitor data + metrics |
| `comparison-{you}-vs-{them}.json` | Comparison results |
| `content-strategy-{timestamp}.json` | Generated strategies |
| `hashtag-{tag}.json` | Hashtag research results |

Cache expires after **1 hour**. Use "Force Fresh Scrape" buttons or delete cache files via the API to refresh.

---

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| **"Request failed with status 402"** | Apify free credits exhausted — check balance at [console.apify.com](https://console.apify.com) |
| **"Gemini model not found"** | The app auto-retries with 3 fallback models. If all fail, verify your Gemini API key |
| **Scrape returns no data** | The account may be **private** — only public accounts can be scraped |
| **Port 5000 in use** | Change `PORT` in `backend/.env`, or kill the process using that port |
| **Frontend can't reach backend** | Ensure backend is running on port 5000 — the frontend proxies requests to it |
| **Slow scraping** | First-time scrapes take 30–60 seconds (Apify runs a browser). Subsequent loads use cache |

---

## 📝 Important Notes

- **Privacy:** This tool only works with **public** Instagram accounts. It does not require Instagram login or access any private data.
- **Rate Limits:** The app includes retry logic with exponential backoff for Gemini (3 attempts with 20s/40s/60s delays) and handles Apify rate limits gracefully.
- **Cost:** Both APIs have free tiers sufficient for personal use. For heavy usage, you may need paid plans (~$49/mo for Apify, pay-as-you-go for Gemini).
- **Data:** All data stays local on your machine in the `data/` folder. Nothing is sent to third parties beyond the Apify and Gemini API calls.

---

## 📄 License

MIT — free to use, modify, and distribute.

---

Built with ❤️ using React, Node.js, Apify, and Google Gemini.

MIT License

## Support

For issues or questions, please open an issue in the repository.
