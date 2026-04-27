import React, { useState } from 'react';
import axios from 'axios';
import MyReels from './components/MyReels';
import Competitors from './components/Competitors';
import Compare from './components/Compare';
import ContentIdeas from './components/ContentIdeas';
import HashtagResearch from './components/HashtagResearch';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('my-reels');
  const [myData, setMyData] = useState(null);
  const [competitorData, setCompetitorData] = useState(null);
  const [myUsername, setMyUsername] = useState('');
  const [competitorUsername, setCompetitorUsername] = useState('');

  const renderContent = () => {
    switch(activeTab) {
      case 'my-reels':
        return <MyReels setMyData={setMyData} setMyUsername={setMyUsername} myData={myData} />;
      case 'competitors':
        return <Competitors setCompetitorData={setCompetitorData} setCompetitorUsername={setCompetitorUsername} competitorData={competitorData} />;
      case 'compare':
        return <Compare myData={myData} competitorData={competitorData} myUsername={myUsername} competitorUsername={competitorUsername} />;
      case 'content-ideas':
        return <ContentIdeas myData={myData} competitorData={competitorData} />;
      case 'hashtag-research':
        return <HashtagResearch />;
      default:
        return null;
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>📊 Instagram Reels Analyzer</h1>
        <p>Analyze your reels, learn from competitors, and generate AI-powered content strategies</p>
        <div className="nav-tabs">
          <button 
            className={activeTab === 'my-reels' ? 'active' : ''} 
            onClick={() => setActiveTab('my-reels')}
          >
            My Reels
          </button>
          <button 
            className={activeTab === 'competitors' ? 'active' : ''} 
            onClick={() => setActiveTab('competitors')}
          >
            Competitors
          </button>
          <button 
            className={activeTab === 'compare' ? 'active' : ''} 
            onClick={() => setActiveTab('compare')}
          >
            Compare
          </button>
          <button 
            className={activeTab === 'content-ideas' ? 'active' : ''} 
            onClick={() => setActiveTab('content-ideas')}
          >
            Content Ideas
          </button>
          <button 
            className={activeTab === 'hashtag-research' ? 'active' : ''} 
            onClick={() => setActiveTab('hashtag-research')}
          >
            #️⃣ Hashtags
          </button>
        </div>
      </header>

      <div className="content-section">
        {renderContent()}
      </div>
    </div>
  );
}

export default App;
