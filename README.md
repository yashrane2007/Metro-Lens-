# 🚇 MetroLens AI

### AI-Powered Urban Mobility & Intelligent Transit Discovery

MetroLens AI is a full-stack urban mobility platform designed to make
travelling and exploring Pune smarter, easier and more accessible.

By combining Google Maps Platform, Gemini AI and multimodal transportation
planning, MetroLens helps commuters discover destinations, plan journeys
and optimise their travel experience.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Google Maps](https://img.shields.io/badge/Google_Maps-4285F4?style=for-the-badge&logo=googlemaps&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

---
[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Website-00C853?style=for-the-badge&logo=vercel&logoColor=white)]((https://metrolens-ai-rho.vercel.app/))

## 💡 The Problem

Urban commuters frequently face challenges such as:

- Lack of awareness about destinations accessible through public transport.
- Difficulty combining multiple transportation modes.
- Uncertainty about last-mile connectivity and travel expenses.
- Inefficient planning when meeting friends across different locations.
- Limited opportunities to discover nearby attractions during journeys.

MetroLens AI addresses these challenges through a unified,
AI-assisted travel planning experience.

---

## ✨ Key Features

### 🗺️ Multimodal Journey Planning

- Google Maps integration
- Location autocomplete using Google Places API
- Current location detection
- Metro, local train, bus and walking route planning
- Alternative route comparison
- Estimated journey duration and transfer information

### 🤖 AI-Powered Destination Discovery

Powered by Google Gemini, MetroLens recommends destinations based on:

- User interests
- Available travel time
- Walking preferences
- Travel budget
- Accessibility preferences
- Public transport connectivity

### 🛺 Smart Last-Mile Connectivity

Automatically identifies continuous walking distances exceeding
1 kilometre and recommends a rickshaw or cab alternative.

Travel costs are estimated using a configurable calculation of ₹19/km.

| Distance | Recommended Mode | Estimated Fare |
|----------|------------------|----------------|
| 500 m | Walking | ₹0 |
| 1 km | Walking | ₹0 |
| 1.5 km | Rickshaw / Cab | ₹28.50 |
| 2 km | Rickshaw / Cab | ₹38 |
| 5 km | Rickshaw / Cab | ₹95 |

*Fare estimates are indicative and may differ from actual road distances
and transportation charges.*

### 📸 AI Landmark Recognition

- Upload photographs of landmarks.
- Identify locations using Gemini's multimodal capabilities.
- Discover relevant information about recognised landmarks.
- Find matching locations through Google Places.
- Plan journeys to identified destinations.

### 📍 Meet in the Middle

Helps two users discover convenient meeting locations by comparing
journeys from their respective starting points.

### 🔀 Intelligent Detour Planning

Discover additional destinations along a planned journey while
considering the user's maximum acceptable extra travel time.

### 🌆 Interactive Map Experience

- Embedded Google Maps
- Public transit exploration
- Tilted perspective visualisation
- Pune Metro network atlas
- Interactive station and landmark discovery

### ⭐ Personalised Experience

- Saved destinations
- Dark and light themes
- Custom journey preferences
- Shareable journey links
- Responsive user interface

---

## 🛠️ Technology Stack

| Category | Technologies |
|----------|-------------|
| Primary Language | TypeScript |
| Frontend | React.js, HTML5, CSS3 |
| Backend | Node.js, JavaScript, Express.js |
| Artificial Intelligence | Google Gemini API |
| Location Services | Google Places API |
| Routing | Google Routes API |
| Maps | Google Maps, OpenStreetMap |
| Build Tool | Vite |
| Deployment | Vercel |
| Version Control | Git & GitHub |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[React and TypeScript Frontend]
    B --> C[Node.js Backend]
    B --> D[Interactive Map Interface]

    C --> E[Google Places API]
    C --> F[Google Routes API]
    C --> G[Google Gemini API]

    E --> H[Location Discovery]
    F --> I[Journey Planning]
    G --> J[AI Recommendations and Landmark Recognition]

    I --> K[Last-Mile Fare Estimation]

    H --> B
    J --> B
    K --> B
```

---

## 🧠 Algorithms and Concepts

MetroLens AI incorporates several computer science and software
engineering concepts:

- Breadth-First Search (BFS) for metro network traversal
- Graph-based station connectivity
- Haversine formula for geographical distance estimation
- Route ranking and filtering
- Multi-criteria destination recommendations
- Rule-based transportation mode selection
- Asynchronous API integration
- Search debouncing
- Server-side environment variable management
- Graceful fallback mechanisms

---

## 📂 Project Structure

```text
MetroLens-AI/
├── api/                 # Vercel serverless functions
├── public/              # Images, fonts and map assets
├── server/              # Backend services and routing logic
├── src/                 # React frontend
│   ├── Map.tsx          # Interactive map
│   ├── Widgets.tsx      # Reusable UI components
│   ├── atlas.ts         # Transit network data
│   ├── main.tsx         # Main application
│   ├── usePlaces.ts     # Location autocomplete
│   ├── utils.ts         # Utility functions
│   └── style.css        # Application styling
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
├── vite.config.js
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 24
- npm
- Google Maps Platform API Key
- Google Gemini API Key

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/MetroLens-AI.git
cd MetroLens-AI
npm ci
```

### Environment Variables

Create a `.env` file in the project root.

```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GEMINI_API_KEY=your_gemini_api_key
MAPS_DEMO_MODE=true
```

### Run Locally

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

---

## 🔐 Security

- Server-side API key management
- Environment-based configuration
- API request validation
- File upload size and format validation
- No hardcoded API credentials
- API failure handling and fallback mechanisms

---

## 🔮 Future Enhancements

- [ ] Native Google Maps 3D integration
- [ ] Real-time public transport vehicle tracking
- [ ] Live rickshaw and cab fare integration
- [ ] AI-powered voice navigation
- [ ] Multilingual support for English, Hindi and Marathi
- [ ] Carbon footprint estimation
- [ ] User authentication and cloud synchronisation
- [ ] Crowd density prediction
- [ ] Expansion to additional Indian cities
- [ ] Progressive Web App (PWA) support

---

## 🎯 Project Vision

To build an intelligent urban mobility ecosystem that makes public
transportation more accessible, encourages sustainable travel and
transforms everyday commuting into an opportunity for discovery.

---

## 👨‍💻 Developer

**Yash Rane**


---

<p align="center">
  Built with TypeScript, React and Google Gemini AI
</p>

<p align="center">
  Made in India 🇮🇳
</p>
