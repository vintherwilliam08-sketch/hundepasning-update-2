# Hundepasning

Dette er en Vite + React webapp klar til deployment. Den bruger Firebase Firestore til at gemme entries, forslag og bookinger.

## Hurtigstart lokalt
1. Installer afhængigheder:
   ```bash
   npm install
   ```
2. Start dev-server:
   ```bash
   npm run dev
   ```
3. Åbn http://localhost:5173

## Deployment (Vercel)
1. Opret en Vercel-konto på https://vercel.com og log ind.
2. Klik 'New Project' → 'Import' → vælg 'Upload' og træk denne mappe (eller upload ZIP).
   - Alternativt: upload projektet til GitHub og importér direkte fra GitHub.
3. Vercel vil køre `npm install` og `npm run build` automatisk.
4. Under 'Environment Variables' i Vercel, tilføj om nødvendigt:
   - (Projektet har Firebase config indsat direkte i src/App.jsx.)
   - For produktion anbefales at bruge ENV vars i stedet for at hardcode keys.
5. Klik 'Deploy' — du får et live link.

Bemærk: Start med Firestore i test-mode for at undgå sikkerhedsregel-problemer mens du udvikler.
