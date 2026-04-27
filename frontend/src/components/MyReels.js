import React, { useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function MyReels({ setMyData, setMyUsername, myData }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async (e, forceRefresh = false) => {
    if (e) e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/my-reels', { username, forceRefresh });
      setMyData(response.data);
      setMyUsername(username);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch reels');
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data from reel breakdown
  const chartData = myData?.metrics?.reelBreakdown?.map((r, i) => ({
    name: `R${i + 1}`,
    views: r.views,
    likes: r.likes,
    comments: r.comments,
    caption: r.caption.substring(0, 40)
  })) || [];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Scraping your reels & generating AI analysis...</p>
        <p style={{ color: '#999', fontSize: '0.9em', marginTop: 10 }}>This takes 2-3 minutes (Apify scrape + Gemini analysis)</p>
      </div>
    );
  }

  const ai = myData?.aiAnalysis;

  return (
    <div>
      <h2>📱 My Reels</h2>
      <form onSubmit={handleFetch}>
        <div className="form-group">
          <label>Instagram Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your Instagram username"
          />
        </div>
        <button type="submit" className="button">Scrape My Last 30 Days</button>
      </form>

      {error && <div className="error">{error}</div>}

      {myData && myData.metrics && (
        <div>
          {myData.fromCache && (
            <div className="cached-indicator">
              📦 Loaded from cache — <button onClick={() => handleFetch(null, true)} className="button" style={{ padding: '6px 14px', fontSize: '0.85em', marginLeft: 8 }}>🔄 Force Fresh Scrape + AI Analysis</button>
            </div>
          )}
          
          {/* Metrics Cards */}
          <h3>Performance Metrics (Last 30 Days — Reels Only)</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <h3>Total Reels</h3>
              <div className="value">{myData.metrics.totalPosts}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Views</h3>
              <div className="value">{myData.metrics.avgViews.toLocaleString()}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Likes</h3>
              <div className="value">{myData.metrics.avgLikes.toLocaleString()}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Comments</h3>
              <div className="value">{myData.metrics.avgComments}</div>
            </div>
            <div className="metric-card">
              <h3>Engagement Rate</h3>
              <div className="value">{myData.metrics.avgEngagementRate}%</div>
            </div>
          </div>

          {/* Bar Chart - Per Reel Performance */}
          {chartData.length > 0 && (
            <>
              <h3>Per-Reel Performance Breakdown</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div style={{ background: 'white', padding: '12px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                              <p style={{ fontWeight: 'bold', marginBottom: 6 }}>{data.caption}...</p>
                              <p>Views: {data.views?.toLocaleString()}</p>
                              <p>Likes: {data.likes?.toLocaleString()}</p>
                              <p>Comments: {data.comments}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="views" fill="#667eea" name="Views" />
                    <Bar dataKey="likes" fill="#764ba2" name="Likes" />
                    <Bar dataKey="comments" fill="#f093fb" name="Comments" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {/* Top vs Bottom */}
          <h3>Top Performer vs Underperformer</h3>
          <div className="comparison-grid">
            <div className="comparison-card">
              <h3>🏆 Top Performer</h3>
              {myData.metrics.topPost && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Likes:</span>
                    <span className="stat-value">{myData.metrics.topPost.likesCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Comments:</span>
                    <span className="stat-value">{myData.metrics.topPost.commentsCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Views:</span>
                    <span className="stat-value">{(myData.metrics.topPost.videoViewCount || 0).toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Caption:</span>
                    <span className="stat-value" style={{ fontSize: '0.85em' }}>{myData.metrics.topPost.caption?.substring(0, 80)}...</span>
                  </div>
                </>
              )}
            </div>
            <div className="comparison-card">
              <h3>📉 Underperformer</h3>
              {myData.metrics.bottomPost && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Likes:</span>
                    <span className="stat-value">{myData.metrics.bottomPost.likesCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Comments:</span>
                    <span className="stat-value">{myData.metrics.bottomPost.commentsCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Views:</span>
                    <span className="stat-value">{(myData.metrics.bottomPost.videoViewCount || 0).toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Caption:</span>
                    <span className="stat-value" style={{ fontSize: '0.85em' }}>{myData.metrics.bottomPost.caption?.substring(0, 80)}...</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* AI DEEP ANALYSIS */}
          {ai && !ai.rawResponse && (
            <div>
              <h3 style={{ fontSize: '1.5em', marginTop: 30 }}>🧠 AI Deep Analysis</h3>
              
              {/* Overall Verdict */}
              {ai.overallVerdict && (
                <div className="idea-card" style={{ borderLeftColor: '#667eea', borderLeftWidth: 5 }}>
                  <h4>📋 Overall Verdict</h4>
                  <p style={{ fontSize: '1.05em', lineHeight: 1.7 }}>{ai.overallVerdict}</p>
                </div>
              )}

              {/* Engagement Diagnosis */}
              {ai.engagementDiagnosis && (
                <div className="idea-card" style={{ borderLeftColor: '#f5a623' }}>
                  <h4>📊 Engagement Diagnosis</h4>
                  <p>{ai.engagementDiagnosis}</p>
                </div>
              )}

              {/* What's Working */}
              {ai.whatIsWorking && ai.whatIsWorking.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#4cd964' }}>
                  <h4>✅ What's Working</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.whatIsWorking.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}

              {/* What's Not Working */}
              {ai.whatIsNotWorking && ai.whatIsNotWorking.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#ff3b30' }}>
                  <h4>❌ What's NOT Working</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.whatIsNotWorking.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}

              {/* Content Patterns */}
              {ai.contentPatterns && (
                <div className="idea-card" style={{ borderLeftColor: '#5856d6' }}>
                  <h4>🔍 Content Patterns</h4>
                  <p>{ai.contentPatterns}</p>
                </div>
              )}

              {/* Hook Analysis */}
              {ai.hookAnalysis && (
                <div className="idea-card" style={{ borderLeftColor: '#ff9500' }}>
                  <h4>🎣 Hook & Caption Analysis</h4>
                  <p>{ai.hookAnalysis}</p>
                </div>
              )}

              {/* Hashtag Analysis */}
              {ai.hashtagAnalysis && (
                <div className="idea-card" style={{ borderLeftColor: '#007aff' }}>
                  <h4>#️⃣ Hashtag Strategy</h4>
                  <p>{ai.hashtagAnalysis}</p>
                </div>
              )}

              {/* Top 3 Priorities */}
              {ai.top3Priorities && ai.top3Priorities.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#ff2d55', borderLeftWidth: 5 }}>
                  <h4>🎯 Top 3 Priorities (Do These NOW)</h4>
                  <ol style={{ marginLeft: 20, lineHeight: 2 }}>
                    {ai.top3Priorities.map((p, i) => <li key={i} style={{ fontWeight: i === 0 ? 'bold' : 'normal' }}>{p}</li>)}
                  </ol>
                </div>
              )}

              {/* Posting Schedule */}
              {ai.postingConsistency && (
                <div className="idea-card" style={{ borderLeftColor: '#34c759' }}>
                  <h4>📅 Posting Consistency & Schedule</h4>
                  <p>{ai.postingConsistency}</p>
                </div>
              )}

              {ai.postingSchedule && (
                <div className="idea-card" style={{ borderLeftColor: '#30b0c7' }}>
                  <h4>⏰ Recommended Posting Schedule</h4>
                  <p>{ai.postingSchedule}</p>
                </div>
              )}
            </div>
          )}

          {/* Raw AI response fallback */}
          {ai && ai.rawResponse && (
            <div className="idea-card">
              <h4>🧠 AI Analysis</h4>
              <p style={{ whiteSpace: 'pre-wrap' }}>{ai.overallVerdict}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MyReels;
