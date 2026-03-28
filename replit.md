# Silicon Curator — AI Laptop Recommendation Platform

## Overview
A premium, production-grade AI-powered laptop recommendation web application for the Indian market. Uses Google Gemini AI for personalized recommendations, image generation, and chat.

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite 6
- **Styling**: Tailwind CSS 4
- **AI**: Google Gemini 2.0 Flash (chat, recommendations, image generation, simulations)
- **Auth**: Firebase Google Sign-In
- **Database**: Firestore (chat history, user preferences)
- **Animations**: Motion (Framer Motion)

## Architecture
```
src/
  App.tsx          — Main app with all views and state management
  types.ts         — Shared TypeScript interfaces
  index.css        — Dark/Light mode theme system
  firebase.ts      — Firebase initialization
  main.tsx         — Entry point
  services/
    geminiService.ts  — All Gemini AI interactions
  data/
    mockData.ts       — Static laptop data for homepage sections
  lib/
    utils.ts          — Tailwind class utility
```

## Key Features
- **Dark/Light mode** — toggle with localStorage persistence
- **Smart Filter Panel** — budget range, usage type, brand (Dell priority), RAM, GPU, portability slider
- **AI Recommendations** — weighted scoring with Dell boost, confidence score display
- **Laptop Cards** — badges (Best Value, Top Pick, Trending), tags, favorites, compare
- **Compare Feature** — side-by-side comparison of up to 3 laptops
- **Case Simulations** — AI-generated real-world usage scenarios per laptop
- **Explain Like I'm 5** — simplified AI explanation of any laptop
- **Price Drop Alerts** — mock notification system
- **Favorites/Bookmarks** — localStorage + Firestore for logged-in users
- **Search History** — tracked per session in localStorage
- **Premium Home Sections** — Trending, Best Under ₹50k, Best for Coding
- **AI Chat** — ChatGPT-style conversational laptop advisor
- **Image Lab** — AI-generated laptop design visualizations

## Configuration
- Port: 5000 (Vite dev server)
- Theme: Dark by default, light mode via `html.light` class
- Secrets required: `GEMINI_API_KEY`, Firebase config in `firebase-applet-config.json`

## Running
```bash
npm run dev   # Starts on port 5000
```
