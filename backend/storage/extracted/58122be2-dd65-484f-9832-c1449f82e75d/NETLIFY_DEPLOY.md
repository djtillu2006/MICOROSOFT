# Netlify Deployment Guide

## Prerequisites
1. A Netlify account (sign up at https://www.netlify.com)
2. Your project pushed to GitHub, GitLab, or Bitbucket (recommended)
   OR you can deploy directly via Netlify CLI

## Method 1: Deploy via Netlify Dashboard (Recommended)

### Step 1: Push to Git Repository
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### Step 2: Connect to Netlify
1. Go to https://app.netlify.com
2. Click "Add new site" → "Import an existing project"
3. Connect your Git provider (GitHub/GitLab/Bitbucket)
4. Select your repository

### Step 3: Configure Build Settings
Netlify will auto-detect these settings from `netlify.toml`:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Node version:** 20

### Step 4: Set Environment Variables
**IMPORTANT:** Add your Gemini API key as an environment variable:

1. In Netlify Dashboard, go to: **Site settings** → **Environment variables**
2. Click **Add variable**
3. Add:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** `your-actual-api-key-here` (get from https://aistudio.google.com/apikey)
4. Click **Save**

### Step 5: Deploy
1. Click **Deploy site**
2. Wait for build to complete
3. Your site will be live at: `https://your-site-name.netlify.app`

## Method 2: Deploy via Netlify CLI

### Step 1: Install Netlify CLI
```bash
npm install -g netlify-cli
```

### Step 2: Login to Netlify
```bash
netlify login
```

### Step 3: Initialize Site
```bash
netlify init
```
Follow the prompts to:
- Create a new site or link to existing
- Set build command: `npm run build`
- Set publish directory: `dist`

### Step 4: Set Environment Variable
```bash
netlify env:set GEMINI_API_KEY "your-actual-api-key-here"
```

### Step 5: Deploy
```bash
netlify deploy --prod
```

## Important Notes

### Environment Variables
- **Never commit your `.env` file** (it's in `.gitignore`)
- Set `GEMINI_API_KEY` in Netlify dashboard or via CLI
- The app will use `process.env.GEMINI_API_KEY` in production

### Build Warnings
The build may show a warning about large chunks. This is normal for React apps with dependencies. You can optimize later if needed.

### Custom Domain
After deployment, you can add a custom domain in Netlify settings.

## Troubleshooting

### Build Fails
- Check that all dependencies are in `package.json`
- Verify Node version is 20
- Check build logs in Netlify dashboard

### API Key Not Working
- Verify `GEMINI_API_KEY` is set in Netlify environment variables
- Check that the variable name matches exactly
- Ensure the API key is valid and has quota available

### Site Not Loading
- Check that `netlify.toml` redirects are configured
- Verify build completed successfully
- Check browser console for errors

## Support
- Netlify Docs: https://docs.netlify.com
- Netlify Status: https://www.netlifystatus.com
