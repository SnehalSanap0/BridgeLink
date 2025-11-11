# BridgeLink Deployment Guide

## Render Deployment

### Method 1: Using render.yaml (Recommended)
1. Push your code to GitHub
2. Connect your GitHub repo to Render
3. Render will automatically detect the `render.yaml` file
4. Set your environment variables in Render dashboard
5. Deploy!

### Method 2: Manual Configuration
1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Use these settings:
   - **Environment**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Node Version**: 18 or higher

### Environment Variables Required
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Files for SPA Routing
- `server.js` - Express server that handles all routes
- `public/_redirects` - Fallback for static hosting
- `public/.htaccess` - Apache server fallback
- `render.yaml` - Render configuration
- `Procfile` - Process configuration

## Health Check
Your deployed app will have a health check endpoint at:
`https://your-app.onrender.com/health`

## Troubleshooting
1. **404 on routes**: Make sure the server.js is properly serving index.html for all routes
2. **Build fails**: Check that all dependencies are in package.json
3. **Environment variables**: Ensure all Firebase config vars are set in Render dashboard
