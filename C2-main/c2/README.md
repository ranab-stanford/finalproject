# DJ Set Library App

A React Native application for discovering and collecting your favorite DJ sets from YouTube.

## Setup Instructions

### API Key Setup

This app requires a YouTube Data API key to function. Follow these steps to set it up:

1. Get a YouTube API key:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one
   - Enable the "YouTube Data API v3"
   - Create API credentials (API key)
   - Optionally, restrict the API key to only the YouTube Data API

2. Configure the app with your API key:
   - Option 1 (Recommended): Create a `.env` file in the root directory with:
     ```
     YOUTUBE_API_KEY=YOUR_ACTUAL_API_KEY_HERE
     ```
   - Option 2: Copy `config.example.ts` to `config.ts` and add your API key

### Installation

```bash
# Install dependencies
npm install

# Start the app
npm start
```

## Features

- Search for DJ sets on YouTube
- Save your favorite sets to your collection
- View detailed information about each set
- Play sets directly in the app

## Notes

- The YouTube API has daily quota limits. If you exceed these, you'll need to wait until the next day or create a new project with a new API key.
- Never commit your API key to version control.

