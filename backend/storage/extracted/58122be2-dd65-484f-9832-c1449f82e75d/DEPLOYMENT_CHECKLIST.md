# Quick Deployment Checklist

## ✅ Pre-Deployment Checklist

- [x] Build configuration (`netlify.toml`) created
- [x] Vite config updated for production
- [x] `.env` added to `.gitignore`
- [x] Build tested locally (`npm run build` works)
- [ ] Code pushed to Git repository
- [ ] Netlify account created
- [ ] Environment variable `GEMINI_API_KEY` ready

## 🚀 Quick Deploy Steps

### Option A: Via Netlify Dashboard (Easiest)

1. **Push to Git:**
   ```bash
   git add .
   git commit -m "Ready for Netlify deployment"
   git push
   ```

2. **Connect to Netlify:**
   - Go to https://app.netlify.com
   - Click "Add new site" → "Import an existing project"
   - Connect your Git provider
   - Select your repository

3. **Set Environment Variable:**
   - Go to: Site settings → Environment variables
   - Add: `GEMINI_API_KEY` = `your-api-key-here`
   - Save

4. **Deploy:**
   - Click "Deploy site"
   - Wait for build (usually 1-2 minutes)
   - Your site is live! 🎉

### Option B: Via Netlify CLI

```bash
# Install CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod

# Set environment variable
netlify env:set GEMINI_API_KEY "your-api-key-here"
```

## 📝 Important Notes

- **API Key:** Must be set in Netlify dashboard (not in code)
- **Build Time:** ~1-2 minutes
- **Site URL:** `https://your-site-name.netlify.app`
- **Custom Domain:** Can be added later in Netlify settings

## 🔍 Verify Deployment

After deployment, check:
- [ ] Site loads at the Netlify URL
- [ ] File upload works
- [ ] API calls succeed (check browser console)
- [ ] No errors in Netlify build logs

## 🆘 Troubleshooting

**Build fails?**
- Check Netlify build logs
- Verify Node version is 20
- Ensure all dependencies are in `package.json`

**API not working?**
- Verify `GEMINI_API_KEY` is set in Netlify
- Check API key has quota available
- Look for errors in browser console

**Need help?**
- See `NETLIFY_DEPLOY.md` for detailed guide
- Check Netlify docs: https://docs.netlify.com
