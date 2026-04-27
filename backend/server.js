const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.set('trust proxy', 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Data cache directory
const DATA_DIR = path.join(__dirname, '../data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper functions
function getCachePath(filename) {
  return path.join(DATA_DIR, filename);
}

function saveCache(filename, data) {
  fs.writeFileSync(getCachePath(filename), JSON.stringify(data, null, 2));
}

function loadCache(filename) {
  const filepath = getCachePath(filename);
  if (fs.existsSync(filepath)) {
    return JSON.parse(fs.readFileSync(filepath, 'utf8'));
  }
  return null;
}

// Apify scraping function - uses run-sync-get-dataset-items for simplicity
async function scrapeInstagramAccount(username) {
  try {
    const cleanUsername = username.replace('@', '').trim();

    const input = {
      directUrls: [`https://www.instagram.com/${cleanUsername}/`],
      resultsType: 'posts',
      resultsLimit: 30,
      searchType: 'user',
      searchLimit: 1,
      addParentData: false
    };

    console.log(`[Apify] Scraping ${cleanUsername}...`);

    const response = await axios.post(
      `https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items?token=${process.env.APIFY_API_KEY}`,
      input,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 300000 // 5 minutes
      }
    );

    console.log(`[Apify] Got ${response.data?.length || 0} items for ${cleanUsername}`);
    return response.data;
  } catch (error) {
    console.error('Apify error:', error.response?.status, error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || error.message || 'Apify request failed');
  }
}

// Filter to only reels posted in the last 30 days
function filterReelsLast30Days(posts) {
  if (!posts || posts.length === 0) return [];

  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);

  return posts.filter(p => {
    // Must be a reel/video
    const isReel = p.type === 'Video' || p.productType === 'clips' || p.videoViewCount !== undefined || p.videoUrl;
    if (!isReel) return false;

    // Must be within last 30 days
    const postDate = new Date(p.timestamp || p.takenAtTimestamp * 1000 || p.createdAt || 0).getTime();
    return postDate >= thirtyDaysAgo;
  });
}

// Get views for a post — videoPlayCount is closest to what Instagram shows in Insights
function getViews(p) {
  return p.videoPlayCount || p.videoViewCount || 0;
}

// Calculate engagement metrics
function calculateMetrics(posts) {
  if (!posts || posts.length === 0) return null;

  const reels = filterReelsLast30Days(posts);
  // If date filtering gives 0 results, fall back to video-type posts only
  const validPosts = reels.length > 0 ? reels : posts.filter(p =>
    (p.type === 'Video' || p.productType === 'clips' || p.videoViewCount !== undefined) &&
    (p.likesCount !== undefined || p.commentsCount !== undefined)
  );

  if (validPosts.length === 0) return null;

  const sumViews = validPosts.reduce((s, p) => s + getViews(p), 0);
  const sumLikes = validPosts.reduce((s, p) => s + (p.likesCount || 0), 0);
  const sumComments = validPosts.reduce((s, p) => s + (p.commentsCount || 0), 0);

  const avgViews = sumViews / validPosts.length;
  const avgLikes = sumLikes / validPosts.length;
  const avgComments = sumComments / validPosts.length;
  const avgEngagement = avgViews > 0 ? ((avgLikes + avgComments) / avgViews) * 100 : 0;

  const sorted = [...validPosts].sort((a, b) => ((b.likesCount || 0) + (b.commentsCount || 0)) - ((a.likesCount || 0) + (a.commentsCount || 0)));

  // Build per-reel breakdown
  const reelBreakdown = validPosts.map(p => ({
    caption: (p.caption || '').substring(0, 120),
    likes: p.likesCount || 0,
    comments: p.commentsCount || 0,
    views: getViews(p),
    engagement: getViews(p) > 0 ? (((p.likesCount || 0) + (p.commentsCount || 0)) / getViews(p) * 100).toFixed(2) : '0',
    date: p.timestamp || (p.takenAtTimestamp ? new Date(p.takenAtTimestamp * 1000).toISOString() : 'unknown'),
    hashtags: (p.caption || '').match(/#\w+/g) || [],
    url: p.url || p.shortCode ? `https://www.instagram.com/reel/${p.shortCode}/` : ''
  }));

  return {
    totalPosts: validPosts.length,
    avgViews: Math.round(avgViews),
    avgLikes: Math.round(avgLikes),
    avgComments: Math.round(avgComments),
    avgEngagementRate: avgEngagement.toFixed(2),
    totalViews: sumViews,
    totalLikes: sumLikes,
    totalComments: sumComments,
    topPost: sorted[0],
    bottomPost: sorted[sorted.length - 1],
    reelBreakdown
  };
}

// Deep AI analysis using Gemini
async function generateDeepAnalysis(username, metrics) {
  try {
    const reelData = metrics.reelBreakdown.map((r, i) => 
      `Reel ${i + 1}: "${r.caption}" | Views: ${r.views} | Likes: ${r.likes} | Comments: ${r.comments} | Engagement: ${r.engagement}% | Hashtags: ${r.hashtags.join(', ') || 'none'} | Date: ${r.date}`
    ).join('\n');

    const prompt = `You are a senior social media marketing strategist who has grown 100+ Instagram accounts. Your job is to analyze @${username}'s Instagram Reels performance and give them a brutally honest, actionable audit.

Here is the REAL data from their last 30 days:

ACCOUNT: @${username}
TOTAL REELS (last 30 days): ${metrics.totalPosts}
TOTAL VIEWS: ${metrics.totalViews.toLocaleString()}
AVG VIEWS PER REEL: ${metrics.avgViews.toLocaleString()}
AVG LIKES PER REEL: ${metrics.avgLikes}
AVG COMMENTS PER REEL: ${metrics.avgComments}
AVG ENGAGEMENT RATE: ${metrics.avgEngagementRate}%

INDIVIDUAL REEL PERFORMANCE:
${reelData}

TOP PERFORMER: "${(metrics.topPost?.caption || '').substring(0, 100)}" — ${metrics.topPost?.likesCount} likes, ${metrics.topPost?.commentsCount} comments
WORST PERFORMER: "${(metrics.bottomPost?.caption || '').substring(0, 100)}" — ${metrics.bottomPost?.likesCount} likes, ${metrics.bottomPost?.commentsCount} comments

Now give me a DEEP analysis. Be specific. Reference their actual content. No generic advice.

Return a JSON object with these exact keys:

{
  "overallVerdict": "One paragraph honest assessment of where this account stands. Reference their actual numbers.",
  "postingConsistency": "Analysis of their posting frequency. Are they posting enough? Too much? What cadence should they aim for?",
  "whatIsWorking": ["Array of 3-5 specific things working well, referencing their actual top-performing content and WHY it worked"],
  "whatIsNotWorking": ["Array of 3-5 specific things NOT working, referencing actual underperforming reels and WHY they flopped"],
  "engagementDiagnosis": "Deep dive into their engagement rate. Is ${metrics.avgEngagementRate}% good or bad for their size? What's causing low engagement? Are people watching but not engaging? Are captions weak?",
  "contentPatterns": "What patterns do you see? Which topics/formats/hooks get the most views? Which fall flat? Be specific about their content themes.",
  "hashtagAnalysis": "Analysis of their hashtag strategy based on the hashtags used across reels. Are they effective? Too broad? Too niche?",
  "top3Priorities": ["Priority 1: Most impactful change they should make RIGHT NOW", "Priority 2: Second most important", "Priority 3: Third"],
  "postingSchedule": "Recommended posting schedule based on their current output and what they should aim for",
  "hookAnalysis": "Analysis of their opening hooks/captions. What makes their top reels hook people? What's weak about the underperformers?"
}

Be specific. Be honest. Reference their actual content. No fluff.`;

    // Try multiple model names with retry for rate limits
    const modelNames = ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite', 'gemini-2.5-flash'];
    let responseText = null;
    
    for (const modelName of modelNames) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          console.log(`[Gemini] Trying model: ${modelName} (attempt ${attempt + 1})`);
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent(prompt);
          responseText = result.response.text();
          console.log(`[Gemini] Success with model: ${modelName}`);
          break;
        } catch (modelErr) {
          const msg = modelErr.message || '';
          // If rate limited, wait and retry same model
          if (msg.includes('429') || msg.includes('quota') || msg.includes('Too Many Requests')) {
            const waitTime = (attempt + 1) * 20000; // 20s, 40s, 60s
            console.log(`[Gemini] Rate limited on ${modelName}, waiting ${waitTime / 1000}s...`);
            await new Promise(r => setTimeout(r, waitTime));
            continue;
          }
          // If model not found, skip to next model
          console.log(`[Gemini] Model ${modelName} not available: ${msg.substring(0, 80)}`);
          break;
        }
      }
      if (responseText) break;
    }

    if (!responseText) throw new Error('Gemini API quota exhausted. Please wait a few minutes or check your billing at https://ai.google.dev');

    // Strip markdown code fences
    const cleaned = responseText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/m, '').trim();

    try {
      return JSON.parse(cleaned);
    } catch {
      return { overallVerdict: responseText, rawResponse: true };
    }
  } catch (error) {
    console.error('Gemini analysis error:', error.message);
    return null;
  }
}

// Routes

// Get own reels
app.post('/api/my-reels', async (req, res) => {
  try {
    const { username, forceRefresh } = req.body;
    if (!username) return res.status(400).json({ error: 'Username required' });

    // Check cache first
    const cached = loadCache(`my-reels-${username}.json`);
    if (!forceRefresh && cached && cached.timestamp && Date.now() - cached.timestamp < 3600000) {
      return res.json({ ...cached, fromCache: true });
    }

    const posts = await scrapeInstagramAccount(username);
    const metrics = calculateMetrics(posts);

    if (!metrics) {
      return res.status(400).json({ error: 'No reels found for this account in the last 30 days' });
    }

    // Generate deep AI analysis
    console.log(`[Gemini] Generating deep analysis for ${username}...`);
    const aiAnalysis = await generateDeepAnalysis(username, metrics);

    const data = {
      username,
      posts,
      metrics,
      aiAnalysis,
      timestamp: Date.now(),
      scrapedAt: new Date().toISOString()
    };

    saveCache(`my-reels-${username}.json`, data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get competitor reels
app.post('/api/competitor-reels', async (req, res) => {
  try {
    const { username, forceRefresh } = req.body;
    if (!username) return res.status(400).json({ error: 'Username required' });

    const cached = loadCache(`competitor-${username}.json`);
    if (!forceRefresh && cached && cached.timestamp && Date.now() - cached.timestamp < 3600000) {
      return res.json({ ...cached, fromCache: true });
    }

    const posts = await scrapeInstagramAccount(username);
    const metrics = calculateMetrics(posts);

    const data = {
      username,
      posts,
      metrics,
      timestamp: Date.now(),
      scrapedAt: new Date().toISOString()
    };

    saveCache(`competitor-${username}.json`, data);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Compare accounts
app.post('/api/compare', async (req, res) => {
  try {
    const { myUsername, competitorUsername } = req.body;
    if (!myUsername || !competitorUsername) {
      return res.status(400).json({ error: 'Both usernames required' });
    }

    // Load cached data or fetch
    let myData = loadCache(`my-reels-${myUsername}.json`);
    let competitorData = loadCache(`competitor-${competitorUsername}.json`);

    if (!myData) {
      const posts = await scrapeInstagramAccount(myUsername);
      myData = {
        username: myUsername,
        posts,
        metrics: calculateMetrics(posts)
      };
      saveCache(`my-reels-${myUsername}.json`, myData);
    }

    if (!competitorData) {
      const posts = await scrapeInstagramAccount(competitorUsername);
      competitorData = {
        username: competitorUsername,
        posts,
        metrics: calculateMetrics(posts)
      };
      saveCache(`competitor-${competitorUsername}.json`, competitorData);
    }

    const comparison = {
      myAccount: myData.metrics,
      competitor: competitorData.metrics,
      analysis: {
        avgViewsRatio: (myData.metrics.avgViews / competitorData.metrics.avgViews).toFixed(2),
        avgEngagementRatio: (parseFloat(myData.metrics.avgEngagementRate) / parseFloat(competitorData.metrics.avgEngagementRate)).toFixed(2),
        strengths: myData.metrics.avgLikes > competitorData.metrics.avgLikes ? ['Higher average likes'] : ['Lower average likes'],
        gaps: myData.metrics.totalPosts < competitorData.metrics.totalPosts ? ['Post less frequently'] : []
      }
    };

    // Generate AI-powered competitive analysis
    console.log(`[Gemini] Generating competitive analysis: ${myUsername} vs ${competitorUsername}...`);
    try {
      const myReels = (myData.metrics.reelBreakdown || []).map((r, i) =>
        `Reel ${i+1}: "${r.caption}" | Views: ${r.views} | Likes: ${r.likes} | Comments: ${r.comments} | Eng: ${r.engagement}% | Hashtags: ${r.hashtags.join(', ') || 'none'}`
      ).join('\n');
      const compReels = (competitorData.metrics.reelBreakdown || []).map((r, i) =>
        `Reel ${i+1}: "${r.caption}" | Views: ${r.views} | Likes: ${r.likes} | Comments: ${r.comments} | Eng: ${r.engagement}% | Hashtags: ${r.hashtags.join(', ') || 'none'}`
      ).join('\n');

      const prompt = `You are a senior Instagram growth strategist. Compare these two accounts and give brutally specific, actionable insights. Reference actual reel content from both accounts.

=== MY ACCOUNT: @${myUsername} ===
Reels (last 30 days): ${myData.metrics.totalPosts}
Avg Views: ${myData.metrics.avgViews} | Avg Likes: ${myData.metrics.avgLikes} | Avg Comments: ${myData.metrics.avgComments}
Engagement Rate: ${myData.metrics.avgEngagementRate}%
Total Views: ${myData.metrics.totalViews.toLocaleString()}

MY REELS:
${myReels}

=== COMPETITOR: @${competitorUsername} ===
Reels (last 30 days): ${competitorData.metrics.totalPosts}
Avg Views: ${competitorData.metrics.avgViews} | Avg Likes: ${competitorData.metrics.avgLikes} | Avg Comments: ${competitorData.metrics.avgComments}
Engagement Rate: ${competitorData.metrics.avgEngagementRate}%
Total Views: ${competitorData.metrics.totalViews.toLocaleString()}

COMPETITOR REELS:
${compReels}

Return a JSON object with these exact keys:

{
  "verdict": "2-3 sentence honest verdict. Who's winning and why? Reference actual numbers.",
  "yourStrengths": ["3-4 specific things you do BETTER than the competitor, with evidence from actual reels"],
  "competitorStrengths": ["3-4 specific things the COMPETITOR does better, with evidence"],
  "contentGaps": ["3-5 content types/topics/formats the competitor does that you DON'T. Be specific about what content to create."],
  "stolenIdeas": ["3-5 specific reel ideas you can STEAL from the competitor's best performing content. Include the hook, format, and why it would work for your audience."],
  "engagementTactics": ["3-4 engagement tactics the competitor uses that you should adopt — be specific about caption style, CTA usage, hashtag strategy, hook patterns"],
  "postingStrategy": "Compare posting frequency and recommend optimal cadence. Who posts more? Who gets better ROI per post?",
  "quickWins": ["3 things you can do THIS WEEK to close the gap, based on what's working for the competitor"]
}

Be specific. Reference actual captions and content. No generic advice.`;

      const modelNames = ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite', 'gemini-2.5-flash'];
      let responseText = null;
      for (const modelName of modelNames) {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            console.log(`[Gemini] Compare: trying ${modelName} (attempt ${attempt + 1})`);
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent(prompt);
            responseText = result.response.text();
            console.log(`[Gemini] Compare: success with ${modelName}`);
            break;
          } catch (modelErr) {
            const msg = modelErr.message || '';
            if (msg.includes('429') || msg.includes('quota') || msg.includes('Too Many Requests')) {
              await new Promise(r => setTimeout(r, (attempt + 1) * 20000));
              continue;
            }
            break;
          }
        }
        if (responseText) break;
      }

      if (responseText) {
        const cleaned = responseText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/m, '').trim();
        try {
          comparison.aiAnalysis = JSON.parse(cleaned);
        } catch {
          comparison.aiAnalysis = { verdict: responseText, rawResponse: true };
        }
      }
    } catch (aiErr) {
      console.error('[Gemini] Compare analysis error:', aiErr.message);
    }

    saveCache(`comparison-${myUsername}-vs-${competitorUsername}.json`, comparison);
    res.json(comparison);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate content strategy with Gemini
app.post('/api/content-strategy', async (req, res) => {
  try {
    const { myData, competitorData, direction } = req.body;

    if (!direction) {
      return res.status(400).json({ error: 'Please describe your content direction' });
    }
    if (!myData?.metrics) {
      return res.status(400).json({ error: 'Please scrape your account first (My Reels tab)' });
    }

    // Build rich reel data for the prompt
    const myReels = (myData.metrics.reelBreakdown || []).map((r, i) =>
      `Reel ${i+1}: "${r.caption}" | Views: ${r.views} | Likes: ${r.likes} | Comments: ${r.comments} | Eng: ${r.engagement}% | Hashtags: ${r.hashtags.join(', ') || 'none'} | Date: ${r.date}`
    ).join('\n');

    let compSection = '';
    if (competitorData?.metrics) {
      const compReels = (competitorData.metrics.reelBreakdown || []).map((r, i) =>
        `Reel ${i+1}: "${r.caption}" | Views: ${r.views} | Likes: ${r.likes} | Comments: ${r.comments} | Eng: ${r.engagement}% | Hashtags: ${r.hashtags.join(', ') || 'none'}`
      ).join('\n');
      compSection = `
=== COMPETITOR: @${competitorData.username} ===
Reels: ${competitorData.metrics.totalPosts} | Avg Views: ${competitorData.metrics.avgViews} | Avg Likes: ${competitorData.metrics.avgLikes} | Engagement: ${competitorData.metrics.avgEngagementRate}%
Their top reel: "${(competitorData.metrics.topPost?.caption || '').substring(0, 100)}" — ${competitorData.metrics.topPost?.likesCount} likes

COMPETITOR REELS:
${compReels}`;
    }

    const prompt = `You are a top-tier Instagram content strategist who has built viral content calendars for 100+ creators. You have access to REAL performance data. Your job is to create a hyper-specific content strategy.

=== MY ACCOUNT: @${myData.username} ===
Reels (last 30 days): ${myData.metrics.totalPosts}
Avg Views: ${myData.metrics.avgViews} | Avg Likes: ${myData.metrics.avgLikes} | Avg Comments: ${myData.metrics.avgComments}
Engagement Rate: ${myData.metrics.avgEngagementRate}%
Total Views: ${myData.metrics.totalViews?.toLocaleString() || 0}
Best reel: "${(myData.metrics.topPost?.caption || '').substring(0, 100)}" — ${myData.metrics.topPost?.likesCount} likes
Worst reel: "${(myData.metrics.bottomPost?.caption || '').substring(0, 100)}" — ${myData.metrics.bottomPost?.likesCount} likes

MY REELS:
${myReels}
${compSection}

DESIRED DIRECTION: "${direction}"

Based on ALL of this data, generate a comprehensive content strategy. Reference actual reel performance. Be specific — no generic advice.

Return a JSON object with these exact keys:

{
  "strategyOverview": "2-3 sentence overview of the strategy you're recommending and WHY, based on what's working in their data.",
  "contentPillars": [
    {"pillar": "Pillar name", "description": "Why this pillar fits their data + direction", "exampleTopics": ["topic1", "topic2", "topic3"]}
  ],
  "whatToDouble": ["3-4 things from their existing content that ARE working and they should do MORE of. Reference actual reels."],
  "whatToStop": ["2-3 things from their content that are NOT working and should be dropped or changed. Reference actual reels."],
  "reelIdeas": [
    {"title": "Reel concept title", "hook": "Exact first 3 seconds script/text", "format": "Talking head / B-roll / Text overlay / etc", "caption": "Full caption with hashtags", "whyItWorks": "Why this idea will perform based on their data"}
  ],
  "weeklySchedule": {"monday": "content type", "wednesday": "content type", "friday": "content type", "notes": "Why this cadence"},
  "hashtagStrategy": {"primary": ["5 main hashtags to use"], "secondary": ["5 niche/rotation hashtags"], "avoid": ["hashtags to stop using and why"]},
  "captionFormulas": ["3-4 proven caption formulas tailored to their niche, with fill-in-the-blank templates"],
  "hookFormulas": ["4-5 hook formulas that would work for their content type, based on what performed best"],
  "growthTactics": ["3-4 specific growth tactics beyond just posting — collabs, trends, engagement strategies"]
}

Make the reel ideas VERY specific and ready to film. Include 7 reel ideas minimum.`;

    console.log(`[Gemini] Generating content strategy...`);
    const modelNames = ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite', 'gemini-2.5-flash'];
    let responseText = null;
    
    for (const modelName of modelNames) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          console.log(`[Gemini] Strategy: trying ${modelName} (attempt ${attempt + 1})`);
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent(prompt);
          responseText = result.response.text();
          console.log(`[Gemini] Strategy: success with ${modelName}`);
          break;
        } catch (modelErr) {
          const msg = modelErr.message || '';
          if (msg.includes('429') || msg.includes('quota') || msg.includes('Too Many Requests')) {
            await new Promise(r => setTimeout(r, (attempt + 1) * 20000));
            continue;
          }
          break;
        }
      }
      if (responseText) break;
    }

    if (!responseText) throw new Error('Gemini API quota exhausted. Please wait and try again.');

    const cleaned = responseText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/m, '').trim();

    try {
      const strategy = JSON.parse(cleaned);
      saveCache(`content-strategy-${Date.now()}.json`, strategy);
      res.json(strategy);
    } catch {
      res.json({
        strategyOverview: responseText,
        rawResponse: true
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Hashtag research - scrape top posts for given hashtags
app.post('/api/hashtag-research', async (req, res) => {
  try {
    const { hashtags, resultsLimit } = req.body;
    if (!hashtags || !Array.isArray(hashtags) || hashtags.length === 0) {
      return res.status(400).json({ error: 'Provide an array of hashtags' });
    }

    const limit = Math.min(resultsLimit || 20, 50);
    const allResults = {};

    for (const rawTag of hashtags.slice(0, 5)) { // max 5 hashtags per request
      const tag = rawTag.replace(/^#/, '').trim().toLowerCase();
      if (!tag) continue;

      // Check cache
      const cacheFile = `hashtag-${tag}.json`;
      const cached = loadCache(cacheFile);
      if (cached && cached.timestamp && Date.now() - cached.timestamp < 3600000) {
        allResults[tag] = cached;
        continue;
      }

      console.log(`[Apify] Scraping hashtag #${tag}...`);

      try {
        const response = await axios.post(
          `https://api.apify.com/v2/acts/apify~instagram-hashtag-scraper/run-sync-get-dataset-items?token=${process.env.APIFY_API_KEY}`,
          {
            hashtags: [tag],
            resultsLimit: limit,
            resultsType: 'reels'
          },
          {
            headers: { 'Content-Type': 'application/json' },
            timeout: 300000
          }
        );

        const posts = response.data || [];
        console.log(`[Apify] Got ${posts.length} posts for #${tag}`);

        // Analyze the hashtag posts
        const reels = posts.filter(p => p.type === 'Video' || p.productType === 'clips');
        const images = posts.filter(p => p.type === 'Image' || p.type === 'Sidecar');

        const totalLikes = posts.reduce((s, p) => s + (p.likesCount || 0), 0);
        const totalComments = posts.reduce((s, p) => s + (p.commentsCount || 0), 0);
        const totalViews = reels.reduce((s, p) => s + (p.videoPlayCount || p.videoViewCount || 0), 0);

        // Extract co-occurring hashtags
        const coHashtags = {};
        posts.forEach(p => {
          const tags = (p.caption || '').match(/#\w+/g) || [];
          tags.forEach(t => {
            const clean = t.toLowerCase();
            if (clean !== `#${tag}`) {
              coHashtags[clean] = (coHashtags[clean] || 0) + 1;
            }
          });
        });

        // Sort co-hashtags by frequency
        const topCoHashtags = Object.entries(coHashtags)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([ht, count]) => ({ hashtag: ht, count }));

        // Top posts by engagement
        const topPosts = [...posts]
          .sort((a, b) => ((b.likesCount || 0) + (b.commentsCount || 0)) - ((a.likesCount || 0) + (a.commentsCount || 0)))
          .slice(0, 5)
          .map(p => ({
            caption: (p.caption || '').substring(0, 200),
            likes: p.likesCount || 0,
            comments: p.commentsCount || 0,
            views: p.videoPlayCount || p.videoViewCount || 0,
            type: p.type || 'Unknown',
            owner: p.ownerUsername || 'unknown',
            url: p.url || '',
            date: p.timestamp || '',
            hashtags: (p.caption || '').match(/#\w+/g) || []
          }));

        // Content type distribution
        const contentMix = {
          reels: reels.length,
          images: images.length,
          total: posts.length,
          reelPercentage: posts.length > 0 ? ((reels.length / posts.length) * 100).toFixed(1) : 0
        };

        // Average metrics
        const avgLikes = posts.length > 0 ? Math.round(totalLikes / posts.length) : 0;
        const avgComments = posts.length > 0 ? Math.round(totalComments / posts.length) : 0;
        const avgReelViews = reels.length > 0 ? Math.round(totalViews / reels.length) : 0;

        const hashtagData = {
          hashtag: tag,
          postsAnalyzed: posts.length,
          metrics: {
            avgLikes,
            avgComments,
            avgReelViews,
            totalLikes,
            totalComments,
            totalViews
          },
          contentMix,
          topCoHashtags,
          topPosts,
          timestamp: Date.now()
        };

        saveCache(cacheFile, hashtagData);
        allResults[tag] = hashtagData;
      } catch (scrapeErr) {
        console.error(`[Apify] Error scraping #${tag}:`, scrapeErr.message);
        allResults[tag] = { hashtag: tag, error: scrapeErr.message };
      }
    }

    res.json(allResults);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all cached data
app.get('/api/cached-data', (req, res) => {
  try {
    const files = fs.readdirSync(DATA_DIR);
    const data = {};
    files.forEach(file => {
      if (file.endsWith('.json')) {
        data[file] = loadCache(file);
      }
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear cache
app.delete('/api/cache/:file', (req, res) => {
  try {
    const filepath = getCachePath(req.params.file);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
