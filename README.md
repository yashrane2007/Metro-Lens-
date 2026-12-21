# MetroLens AI
Pune journey planner with Google Places autocomplete, transit directions, destination suggestions, meeting points, detours and photo identification.

## GitHub and Vercel
1. Extract the ZIP. Create a private GitHub repository. Upload the extracted contents, with package.json, vercel.json, api, server, src and public at the repository root. Include .gitignore and .env.example. Never commit an actual .env file.
2. In Vercel choose Add New → Project and import the repository. Use the repository root and Node.js 24. The included configuration uses Vite and builds dist/client. Keep api and server in the project so Vercel can serve the backend.
3. Add the following environment variables in Vercel before deploying. If you edit them later, redeploy.

| Variable | Value |
| --- | --- |
| GOOGLE_MAPS_API_KEY | Your Google Maps key for Places API (New) and Routes |
| GEMINI_API_KEY | Your Gemini API key |
| MAPS_DEMO_MODE | true |

Keep keys server-side. Never prefix them with VITE_. Replace any keys pasted into chat before deploying. Demo mode omits unsupported photos and reviews. Google account settings determine quotas and charges. The app does not enable billing or enforce a spending limit.

4. Deploy. Open /api/status on your deployment. The places, routes and gemini flags indicate that variables are present. Test actual access by typing decc in To, choosing a place, and planning a journey. Try a landmark photo in Experience.
5. Push subsequent changes to GitHub to trigger linked deployments.

## Access and privacy
The original host's private login does not transfer. A private GitHub repository alone does not restrict visitors to the deployed app. Enable deployment protection covering the production URL for personal use. Otherwise visitors can consume API quotas. Add authentication and rate limits before sharing publicly. Google receives search, route and map requests. Photos chosen for identification go to Gemini.

## Local development
Use Node.js 24. Copy .env.example to .env and fill in the values locally. Run npm ci and npm run dev. For a production build run npm run build and npm start, then visit http://localhost:8080. Run node smoke.mjs for offline route checks.

GitHub Pages alone cannot run the server functions. The default Google map is embedded. Tilt is a 2D perspective effect and Atlas shows local schematic corridors. Search uses local matches if Google is unavailable. See public/photos and public/map for credits.
