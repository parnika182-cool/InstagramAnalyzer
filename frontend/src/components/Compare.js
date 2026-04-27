import React, { useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function Compare({ myData, competitorData, myUsername, competitorUsername }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [comparison, setComparison] = useState(null);

  const handleCompare = async () => {
    if (!myData || !competitorData) {
      setError('Please scrape both your account and a competitor first');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/compare', {
        myUsername,
        competitorUsername
      });
      setComparison(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compare');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Generating AI-powered competitive analysis...</p>
        <p style={{ color: '#999', fontSize: '0.9em', marginTop: 10 }}>Gemini is analyzing both accounts (30-60 seconds)</p>
      </div>
    );
  }

  if (!myData || !competitorData) {
    return (
      <div className="error">
        Please scrape both your account (My Reels tab) and a competitor (Competitors tab) first
      </div>
    );
  }

  const comparisonChartData = [
    { name: 'Avg Views', 'You': myData.metrics.avgViews, 'Competitor': competitorData.metrics.avgViews },
    { name: 'Avg Likes', 'You': myData.metrics.avgLikes, 'Competitor': competitorData.metrics.avgLikes },
    { name: 'Avg Comments', 'You': myData.metrics.avgComments, 'Competitor': competitorData.metrics.avgComments }
  ];

  const engagementCompare = [
    { name: 'Engagement %', 'You': parseFloat(myData.metrics.avgEngagementRate), 'Competitor': parseFloat(competitorData.metrics.avgEngagementRate) },
    { name: 'Like-to-View %', 'You': myData.metrics.avgViews > 0 ? parseFloat(((myData.metrics.avgLikes / myData.metrics.avgViews) * 100).toFixed(2)) : 0, 'Competitor': competitorData.metrics.avgViews > 0 ? parseFloat(((competitorData.metrics.avgLikes / competitorData.metrics.avgViews) * 100).toFixed(2)) : 0 },
    { name: 'Reels/Week', 'You': parseFloat((myData.metrics.totalPosts / 4).toFixed(1)), 'Competitor': parseFloat((competitorData.metrics.totalPosts / 4).toFixed(1)) }
  ];

  const ai = comparison?.aiAnalysis;

  return (
    <div>
      <h2>📊 Compare</h2>
      <button className="button" onClick={handleCompare}>
        {comparison ? '🔄 Re-generate Comparison' : 'Generate AI Comparison'}
      </button>

      {error && <div className="error">{error}</div>}

      {comparison && (
        <div>
          {/* AI Verdict Banner */}
          {ai && !ai.rawResponse && ai.verdict && (
            <div className="idea-card" style={{ borderLeftColor: '#667eea', borderLeftWidth: 5, marginTop: 20, background: 'rgba(102, 126, 234, 0.05)' }}>
              <h4 style={{ fontSize: '1.2em' }}>⚡ AI Verdict</h4>
              <p style={{ fontSize: '1.05em', lineHeight: 1.7 }}>{ai.verdict}</p>
            </div>
          )}

          <h3>Side-by-Side: @{myUsername} vs @{competitorUsername}</h3>

          {/* Views/Likes/Comments Chart */}
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="You" fill="#667eea" />
                <Bar dataKey="Competitor" fill="#764ba2" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Engagement & Frequency Chart */}
          <h3>Engagement & Posting Cadence</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={engagementCompare}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="You" fill="#4cd964" />
                <Bar dataKey="Competitor" fill="#ff9500" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Stats Cards */}
          <div className="comparison-grid">
            <div className="comparison-card">
              <h3>📈 Your Performance</h3>
              <div className="stat-row"><span className="stat-label">Avg Views:</span><span className="stat-value">{comparison.myAccount.avgViews.toLocaleString()}</span></div>
              <div className="stat-row"><span className="stat-label">Avg Likes:</span><span className="stat-value">{comparison.myAccount.avgLikes.toLocaleString()}</span></div>
              <div className="stat-row"><span className="stat-label">Avg Comments:</span><span className="stat-value">{comparison.myAccount.avgComments}</span></div>
              <div className="stat-row"><span className="stat-label">Engagement Rate:</span><span className="stat-value">{comparison.myAccount.avgEngagementRate}%</span></div>
              <div className="stat-row"><span className="stat-label">Total Reels:</span><span className="stat-value">{comparison.myAccount.totalPosts}</span></div>
              <div className="stat-row"><span className="stat-label">Total Views:</span><span className="stat-value">{comparison.myAccount.totalViews?.toLocaleString()}</span></div>
            </div>
            <div className="comparison-card">
              <h3>🎯 Competitor Performance</h3>
              <div className="stat-row"><span className="stat-label">Avg Views:</span><span className="stat-value">{comparison.competitor.avgViews.toLocaleString()}</span></div>
              <div className="stat-row"><span className="stat-label">Avg Likes:</span><span className="stat-value">{comparison.competitor.avgLikes.toLocaleString()}</span></div>
              <div className="stat-row"><span className="stat-label">Avg Comments:</span><span className="stat-value">{comparison.competitor.avgComments}</span></div>
              <div className="stat-row"><span className="stat-label">Engagement Rate:</span><span className="stat-value">{comparison.competitor.avgEngagementRate}%</span></div>
              <div className="stat-row"><span className="stat-label">Total Reels:</span><span className="stat-value">{comparison.competitor.totalPosts}</span></div>
              <div className="stat-row"><span className="stat-label">Total Views:</span><span className="stat-value">{comparison.competitor.totalViews?.toLocaleString()}</span></div>
            </div>
          </div>

          {/* Performance Ratios */}
          <div className="comparison-card" style={{ marginTop: 15 }}>
            <h4>📏 Performance Ratios</h4>
            <div className="stat-row">
              <span className="stat-label">Your Views vs Theirs:</span>
              <span className="stat-value" style={{ color: parseFloat(comparison.analysis.avgViewsRatio) >= 1 ? '#4cd964' : '#ff3b30' }}>
                {comparison.analysis.avgViewsRatio}x {parseFloat(comparison.analysis.avgViewsRatio) >= 1 ? '✅' : '⚠️'}
              </span>
            </div>
            <div className="stat-row">
              <span className="stat-label">Your Engagement vs Theirs:</span>
              <span className="stat-value" style={{ color: parseFloat(comparison.analysis.avgEngagementRatio) >= 1 ? '#4cd964' : '#ff3b30' }}>
                {comparison.analysis.avgEngagementRatio}x {parseFloat(comparison.analysis.avgEngagementRatio) >= 1 ? '✅' : '⚠️'}
              </span>
            </div>
          </div>

          {/* AI SECTIONS */}
          {ai && !ai.rawResponse && (
            <div>
              <h3 style={{ fontSize: '1.5em', marginTop: 30 }}>🧠 AI Competitive Analysis</h3>

              {/* Your Strengths */}
              {ai.yourStrengths && ai.yourStrengths.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#4cd964', borderLeftWidth: 5 }}>
                  <h4>💪 Your Strengths (What You Do Better)</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.yourStrengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {/* Competitor Strengths */}
              {ai.competitorStrengths && ai.competitorStrengths.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#ff9500', borderLeftWidth: 5 }}>
                  <h4>🎯 What @{competitorUsername} Does Better</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.competitorStrengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {/* Content Gaps */}
              {ai.contentGaps && ai.contentGaps.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#ff3b30', borderLeftWidth: 5 }}>
                  <h4>🕳️ Content Gaps (What You're Missing)</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.contentGaps.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </div>
              )}

              {/* Stolen Ideas */}
              {ai.stolenIdeas && ai.stolenIdeas.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#5856d6', borderLeftWidth: 5 }}>
                  <h4>🔥 Reel Ideas to Steal From Them</h4>
                  <ol style={{ marginLeft: 20, lineHeight: 1.9 }}>
                    {ai.stolenIdeas.map((idea, i) => <li key={i} style={{ marginBottom: 8 }}>{idea}</li>)}
                  </ol>
                </div>
              )}

              {/* Engagement Tactics */}
              {ai.engagementTactics && ai.engagementTactics.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#007aff', borderLeftWidth: 5 }}>
                  <h4>🎣 Engagement Tactics to Adopt</h4>
                  <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                    {ai.engagementTactics.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              )}

              {/* Posting Strategy */}
              {ai.postingStrategy && (
                <div className="idea-card" style={{ borderLeftColor: '#f5a623', borderLeftWidth: 5 }}>
                  <h4>📅 Posting Strategy</h4>
                  <p style={{ lineHeight: 1.7 }}>{ai.postingStrategy}</p>
                </div>
              )}

              {/* Quick Wins */}
              {ai.quickWins && ai.quickWins.length > 0 && (
                <div className="idea-card" style={{ borderLeftColor: '#4cd964', borderLeftWidth: 5, background: 'rgba(76, 217, 100, 0.05)' }}>
                  <h4>⚡ Quick Wins (Do This Week)</h4>
                  <ol style={{ marginLeft: 20, lineHeight: 1.9 }}>
                    {ai.quickWins.map((w, i) => <li key={i} style={{ marginBottom: 6, fontWeight: 500 }}>{w}</li>)}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Raw AI response fallback */}
          {ai && ai.rawResponse && (
            <div className="idea-card" style={{ marginTop: 20 }}>
              <h4>🧠 AI Analysis</h4>
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{ai.verdict}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Compare;
