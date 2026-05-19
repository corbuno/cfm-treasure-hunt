# Tech Stack

## Architecture

Fully serverless on AWS. Monorepo with separate `frontend/` and `backend/` directories.

## Frontend

- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite 8
- **Routing**: react-router-dom v7
- **Linting**: ESLint with typescript-eslint
- **Module System**: ES Modules (`"type": "module"`)
- **Hosting**: S3 + CloudFront (SPA with fallback to index.html)

## Backend

- **IaC**: AWS CDK (TypeScript)
- **Runtime**: Node.js 20.x (Lambda)
- **Language**: TypeScript (strict mode, ES2020 target, CommonJS modules)
- **Database**: DynamoDB (PAY_PER_REQUEST billing)
- **API**: API Gateway REST API with Lambda integrations
- **Bundling**: esbuild (via CDK NodejsFunction, minified)
- **Auth**: Simple token-based (team ID as token), admin password via env var

## Key Libraries

| Package | Purpose |
|---------|---------|
| `aws-cdk-lib` | Infrastructure as Code |
| `@aws-sdk/client-dynamodb` | DynamoDB access |
| `@aws-sdk/lib-dynamodb` | DynamoDB Document Client |
| `uuid` | ID generation |
| `react-router-dom` | Client-side routing |

## Common Commands

### From project root

```bash
npm run frontend:dev       # Local dev server
npm run frontend:build     # Production build
npm run backend:deploy     # CDK deploy
npm run deploy             # Build frontend + deploy all
```

### Frontend (from frontend/)

```bash
npm install
npm run dev        # Local dev server
npm run build      # Production build (tsc + vite build)
npm run lint       # ESLint
```

### Backend (from backend/)

```bash
npm install
npm run build      # TypeScript compile
npx cdk synth      # Synthesize CloudFormation template
npx cdk deploy     # Deploy to AWS
npx cdk diff       # Preview changes
```

### Full Deploy

```bash
ADMIN_PASSWORD=yourpassword npm run deploy
```

## Environment Variables

- `ADMIN_PASSWORD`: Admin login password (set before `cdk deploy`, defaults to `cfm123`)
- Frontend `.env`: `VITE_API_URL` — API Gateway base URL
