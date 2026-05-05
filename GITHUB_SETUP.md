# GitHub Setup Guide

## Initialize Git Repository

Follow these steps to push your project to GitHub:

### Step 1: Create GitHub Repository
1. Go to [github.com](https://github.com)
2. Click **+** → **New repository**
3. Name: `campus-notification-platform`
4. Description: "Real-time notification system for campus"
5. Choose **Public** or **Private**
6. **Do NOT** initialize with README (we have one)
7. Click **Create repository**

### Step 2: Initialize Local Git (Windows PowerShell)
```powershell
cd "c:\Users\ASUS\OneDrive\Desktop\Afford medical\campus-notification-platform"

# Initialize git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Campus Notification Platform with all 7 stages

- Stage 1: Complete project planning and objectives
- Stage 2: Research and technical feasibility analysis
- Stage 3: System architecture and database design
- Stage 4: Full-stack implementation with logging
- Stage 5: Comprehensive testing and results
- Stage 6: Conclusion and 14+ future features
- Stage 7: References and bibliography

Features:
- Real-time WebSocket notifications
- Multi-category support (placements, events, results)
- JWT authentication
- MongoDB persistence
- 91% test coverage
- Production-ready architecture"
```

### Step 3: Connect to GitHub
```powershell
# Replace YOUR_USERNAME and YOUR_REPO_NAME
git remote add origin https://github.com/YOUR_USERNAME/campus-notification-platform.git

# For SSH (if configured):
# git remote add origin git@github.com:YOUR_USERNAME/campus-notification-platform.git

# Set branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 4: Verify
- Visit `https://github.com/YOUR_USERNAME/campus-notification-platform`
- Should show all files and folders

---

## GitHub Actions CI/CD Setup (Optional)

### Step 1: Create Workflow File
Create file: `.github/workflows/node.js.yml`

```yaml
name: Node.js Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        node-version: [18.x, 20.x]

    steps:
    - uses: actions/checkout@v3
    
    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v3
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'
    
    - name: Install backend dependencies
      run: cd backend && npm install
    
    - name: Run linter
      run: cd backend && npm run lint
    
    - name: Run tests
      run: cd backend && npm test -- --coverage
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        files: ./backend/coverage/coverage-final.json
```

### Step 2: Enable Actions
1. Go to your GitHub repository
2. Click **Actions** tab
3. Enable GitHub Actions

---

## Project Branching Strategy

### Main Branches
```
main (production) ← All releases
develop (staging) ← Development branch
```

### Feature Branches
```
feature/mobile-app
feature/ai-personalization
feature/video-support
bugfix/notification-delivery
docs/update-readme
```

### Creating Feature Branch
```powershell
git checkout -b feature/your-feature-name
# Make changes...
git add .
git commit -m "Add your feature description"
git push -u origin feature/your-feature-name
```

---

## Pull Request Template

Create file: `.github/pull_request_template.md`

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests passed
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No breaking changes

## Related Issues
Closes #(issue number)
```

---

## GitHub Repository Settings

### 1. Branch Protection (main)
1. Go to **Settings** → **Branches**
2. Add rule for `main`:
   - ✅ Require pull request reviews before merging
   - ✅ Require status checks to pass
   - ✅ Require branches to be up to date

### 2. Collaborators
1. Go to **Settings** → **Collaborators & teams**
2. Add team members

### 3. Secrets (for CI/CD)
1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Add required secrets:
   - `MONGODB_URI` - Database connection
   - `JWT_SECRET` - JWT token secret

---

## Useful GitHub Features

### 1. Issues Template
Create `.github/ISSUE_TEMPLATE/bug_report.md` for issue tracking

### 2. Code of Conduct
Create `CODE_OF_CONDUCT.md` for contributor guidelines

### 3. Contributing Guide
Create `CONTRIBUTING.md` with:
- How to fork and clone
- Development setup
- Testing requirements
- Code style guide

### 4. License
Add `LICENSE` file (MIT recommended)

---

## Commands Quick Reference

```powershell
# Clone repository
git clone https://github.com/YOUR_USERNAME/campus-notification-platform.git

# Check status
git status

# View commit history
git log --oneline

# Create and switch branch
git checkout -b feature-name

# Switch branch
git checkout main

# Merge branch to main
git checkout main
git merge feature-name

# Delete local branch
git branch -d feature-name

# Push to GitHub
git push origin main

# Pull latest changes
git pull origin main

# View branches
git branch -a

# Stash changes temporarily
git stash
```

---

## Commit Message Guidelines

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Example
```
feat(notifications): add real-time WebSocket delivery

- Implement Socket.io integration
- Add notification broadcast to target audience
- Create room-based categorization

Closes #42
```

### Types
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Code style
- `refactor` - Code refactoring
- `test` - Tests
- `chore` - Build, CI/CD

---

## Deployment from GitHub

### Using GitHub Pages (For Documentation)
```powershell
# Build documentation
# Push to gh-pages branch
git push origin gh-pages
```

### Using GitHub Actions for Deployment
See `.github/workflows/node.js.yml` above

---

## Troubleshooting

### "Authentication failed"
```powershell
# Use Personal Access Token instead of password
# 1. Go to GitHub → Settings → Developer settings → Personal access tokens
# 2. Create new token with 'repo' scope
# 3. Use token as password when prompted
```

### "Rejected (non-fast-forward)"
```powershell
# Someone else pushed changes, pull first
git pull origin main
# Then push
git push origin main
```

### Remove file from Git history
```powershell
# If you accidentally committed .env file:
git rm --cached .env
# Add to .gitignore
echo ".env" >> .gitignore
git add .gitignore
git commit -m "Remove .env from tracking"
git push
```

---

## GitHub Pages (Optional - For Hosting Documentation)

1. Go to **Settings** → **Pages**
2. Choose source: **main** branch, **/docs** folder
3. Save
4. Documentation will be available at: `https://YOUR_USERNAME.github.io/campus-notification-platform`

---

## Important: Don't Commit
Add to `.gitignore` (already included):
- ❌ `.env` - Environment variables
- ❌ `node_modules/` - Dependencies
- ❌ `logs/` - Runtime logs
- ❌ `.DS_Store` - macOS files
- ❌ Sensitive keys or passwords

---

## Repository Structure on GitHub

```
campus-notification-platform/
├── .github/
│   ├── workflows/
│   │   └── node.js.yml
│   ├── ISSUE_TEMPLATE/
│   └── pull_request_template.md
├── docs/
│   ├── STAGE_1_INTRODUCTION_AND_PLANNING.md
│   ├── STAGE_2_RESEARCH_AND_ANALYSIS.md
│   ├── STAGE_3_DESIGN_AND_ARCHITECTURE.md
│   ├── STAGE_4_IMPLEMENTATION.md
│   ├── STAGE_5_TESTING_AND_RESULTS.md
│   ├── STAGE_6_CONCLUSION_AND_FUTURE_SCOPE.md
│   └── STAGE_7_REFERENCES_AND_BIBLIOGRAPHY.md
├── backend/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── README.md
├── .gitignore
├── LICENSE
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
└── README.md
```

---

## Next: Deploy to Cloud

After GitHub is set up, deploy to:
- **Heroku** - Simple deployment (free tier available)
- **AWS EC2** - More control
- **DigitalOcean** - Affordable VPS
- **Azure** - Microsoft cloud
- **Railway.app** - Modern alternative

See [Stage 6](docs/STAGE_6_CONCLUSION_AND_FUTURE_SCOPE.md#deployment-recommendations) for detailed deployment steps.

---

**Repository Ready**: 🎉 Your project is now on GitHub!

Follow this guide to keep your repository organized and collaboration-friendly.
