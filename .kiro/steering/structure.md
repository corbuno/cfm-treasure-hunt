# Project Structure

```
cfm-treasure-hunt/
├── frontend/                    # React SPA
│   ├── src/
│   │   ├── api.ts              # API client (fetch wrapper, auth helpers)
│   │   ├── App.tsx             # Root component with routes
│   │   ├── main.tsx            # Entry point
│   │   ├── components/         # Shared/reusable components
│   │   │   ├── Layout.tsx      # App shell with navigation
│   │   │   └── PasswordInput.tsx
│   │   └── pages/              # Route-level page components
│   │       ├── AdminEventsPage.tsx
│   │       ├── AdminTeamsPage.tsx
│   │       ├── DashboardPage.tsx
│   │       ├── EventsPage.tsx
│   │       ├── LeaderboardPage.tsx
│   │       ├── LoginPage.tsx
│   │       ├── ProfilePage.tsx
│   │       ├── RegisterPage.tsx
│   │       └── TreasuresPage.tsx
│   ├── public/                 # Static assets (favicon, icons)
│   ├── index.html              # HTML entry
│   ├── vite.config.ts
│   └── package.json
├── backend/                    # AWS CDK + Lambda handlers
│   ├── src/
│   │   ├── cdk-app.ts         # CDK app entry point
│   │   ├── stack.ts           # CDK stack (DynamoDB, API GW, Lambda, S3, CloudFront)
│   │   ├── handlers/          # Lambda function handlers (one per resource)
│   │   │   ├── admin-teams.ts
│   │   │   ├── events.ts
│   │   │   ├── leaderboard.ts
│   │   │   ├── teams.ts
│   │   │   └── treasures.ts
│   │   └── lib/               # Shared backend utilities
│   │       ├── auth.ts        # Auth helpers
│   │       ├── dynamo.ts      # DynamoDB operations (CRUD per table)
│   │       ├── response.ts    # HTTP response builders (success, error, CORS)
│   │       ├── scoring.ts     # Points calculation logic
│   │       └── types.ts       # TypeScript interfaces (Event, Team, Treasure, etc.)
│   ├── cdk.json
│   ├── tsconfig.json
│   └── package.json
└── README.md
```

## Conventions

- **One Lambda per resource**: Each handler file manages all HTTP methods for its resource (GET/POST/PUT/DELETE dispatched via `event.httpMethod`)
- **Shared lib pattern**: Common logic (DB access, responses, types) lives in `backend/src/lib/`
- **Page-per-route**: Each frontend route maps to a dedicated page component in `frontend/src/pages/`
- **API client centralized**: All backend calls go through `frontend/src/api.ts`
- **Types defined once**: Backend types in `backend/src/lib/types.ts` — frontend duplicates as needed
- **CORS handled uniformly**: Every Lambda response includes CORS headers via `response.ts` helpers
- **CDK deploys frontend**: The CDK stack handles S3 bucket deployment of the built frontend assets
