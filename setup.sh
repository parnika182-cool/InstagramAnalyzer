#!/bin/bash
echo "Starting Instagram Reels Analyzer..."
echo ""
echo "Installing dependencies..."
cd backend
npm install
cd ../frontend
npm install
cd ..
echo ""
echo "Setup complete! Now run in two separate terminals:"
echo "Terminal 1: cd backend && npm start"
echo "Terminal 2: cd frontend && npm start"
