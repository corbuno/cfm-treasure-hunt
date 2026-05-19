# CFM Treasure Hunt 🏴‍☠️

A web application for teams participating in a FinOps / Cloud Financial Management treasure hunt workshop. Teams compete to find the most valuable CFM improvement opportunities.

## Architecture

Fully serverless on AWS:
- **Frontend**: React + TypeScript (Vite), hosted on S3 + CloudFront
- **API**: API Gateway + Lambda (TypeScript)
- **Database**: DynamoDB
- **IaC**: AWS CDK

## Project Structure

```
cfm-treasure-hunt/
├── frontend/          # React SPA
│   └── src/
│       ├── api.ts           # API client
│       ├── components/      # Shared components
│       └── pages/           # Route pages
├── backend/           # AWS CDK + Lambda handlers
│   └── src/
│       ├── handlers/        # Lambda functions
│       ├── lib/             # Shared utilities
│       ├── stack.ts         # CDK stack definition
│       └── cdk-app.ts       # CDK app entry
└── README.md
```

## Scoring System

Each treasure earns points based on:
- **Metal**: Bronze (1pt), Silver (2pt), Gold (3pt)
- **Monthly Savings**: $0-100 (1pt), $100-1000 (2pt), >$1000 (3pt)
- **Savings %**: 1-5% (1pt), 5-10% (2pt), >10% (3pt)
- **Bonus**: +1pt for immediate implementation, +1pt for ongoing governance

## Getting Started

### Prerequisites
- Node.js 20+
- AWS CLI configured
- AWS CDK CLI (`npm install -g aws-cdk`)

### Install

```bash
npm install --prefix frontend
npm install --prefix backend
```

### Local Development (Frontend)

```bash
cp frontend/.env.example frontend/.env   # Set your API URL
npm run frontend:dev
```

### Deploy

```bash
npx cdk bootstrap --prefix backend   # First time only
npm run frontend:build
ADMIN_PASSWORD=yourpassword npm run backend:deploy
```

After deployment, CDK outputs the API URL and CloudFront distribution URL.

### Environment Variables

Set `ADMIN_PASSWORD` environment variable before deploying to configure the admin password (required, no default).

## Usage

1. **Admin** logs in and creates an event
2. **Teams** register, join the event, and start recording treasures
3. **Everyone** can view the leaderboard to see rankings
