# 🛡️ AEGIS ONE
### One Platform. Every Digital Threat.

<p align="center">
  An AI-powered digital threat protection platform designed to help people identify, understand, and stay safe from online threats.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
</p>

---

## 🌐 About AEGIS ONE

Digital threats are becoming increasingly sophisticated. Phishing messages, malicious URLs, and social engineering scams can affect anyone — not just people with technical knowledge.

**AEGIS ONE** aims to bring essential digital threat detection tools together in one simple, accessible platform.

Instead of navigating multiple security tools, users can analyze suspicious digital interactions and receive understandable security insights with recommended safety actions.

## 🚀 Core Features

### 1. 📧 Message & Email Scanner
- Analyze suspicious messages and emails.
- Identify potential phishing indicators.
- Detect suspicious language and impersonation patterns.
- Provide understandable security insights.

### 2. 🔗 URL Scanner
- Analyze suspicious website links and URLs.
- Identify potentially malicious domains.
- Integrate threat intelligence sources.
- Present clear risk information.

### 3. 📞 Call Scam Analyzer
- Analyze user-provided call transcripts.
- Identify social engineering indicators.
- Detect artificial urgency, threats, and requests for sensitive information.
- Highlight potential scam patterns.

*Note: Call analysis is based on user-provided transcripts. AEGIS ONE does not intercept live phone calls.*

## ✨ Unified Security Reports

All three scanners are designed to provide a consistent security report containing:

- Risk classification
- Detected suspicious indicators
- AI-generated explanations
- Recommended safety actions
- Scan timestamp

## 🎯 Project Goals

- Make digital security easier for non-technical users.
- Bring multiple threat analysis tools into one platform.
- Provide clear and actionable security insights.
- Encourage safer digital habits.
- Build a scalable and user-friendly security solution.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type-safe development |
| Vite | Development and build tooling |
| Tailwind CSS | UI styling |
| Node.js & Express | Backend API (planned) |
| Fireworks AI | AI-powered analysis (planned) |
| Supabase | Database and authentication (planned) |
| URLhaus / Google Safe Browsing | Threat intelligence integrations (planned) |

*Technology integrations and planned components will be updated as development progresses.*

## 🏗️ Project Structure

```text
AEGIS-ONE/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── lib/
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

*The structure may evolve as the project develops.*

## ⚙️ Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/AEGIS-ONE.git
```

2. Navigate to the project directory:

```bash
cd AEGIS-ONE
```

3. Install dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the local URL displayed in your terminal.

### Scanner API Configuration

The browser scanners call the Express API using `VITE_API_BASE_URL`. Set it to the backend origin before building or deploying the frontend (for example, `http://localhost:4000` locally or the deployed API origin in production). If omitted, development defaults to `http://localhost:4000` and production uses the frontend's origin. This variable is public browser configuration; never put Groq or URLhaus credentials in it.

### Authentication Backend Configuration

Authentication is served from `/api/auth` and requires server-only `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` values. Configure Google and GitHub OAuth with `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET`; their provider callback URLs are `${BETTER_AUTH_URL}/api/auth/callback/google` and `${BETTER_AUTH_URL}/api/auth/callback/github`. Email delivery uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` (Gmail SMTP supports ports 465 and 587). Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of exact frontend origins. Never expose these credentials in frontend configuration.

The additive Better Auth Prisma migrations are drafts and have not been applied. The test-only command `npm run db:migrate:auth-test` uses `AUTH_TEST_DATABASE_URL` and refuses URLs unless they target `localhost` or `127.0.0.1` and database `aegis_auth_test`; it never reads `DATABASE_URL`. It applies all pending migrations to that test database, so use it only after separate approval. The running application always requires `DATABASE_URL`, including local development. Auth integration tests explicitly create their Prisma client using the guarded `AUTH_TEST_DATABASE_URL`; ordinary application code never falls back to that test-only target.

Production migrations have a separate command, `npm run db:migrate:production`, which uses `prisma-production.config.ts` and `DATABASE_URL` only. It requires `NODE_ENV=production`, `NEON_PROJECT_ID`, `EXPECTED_NEON_PROJECT_ID`, `EXPECTED_NEON_HOST`, and `EXPECTED_NEON_DATABASE`; it refuses to proceed unless the project identifiers match and the URL host and database match the expected target. Neon project IDs are not encoded in standard connection URLs, so `NEON_PROJECT_ID` must be independently verified and configured. Leave these target values unset until the production Neon project, endpoint, and database have been manually confirmed. This command runs `prisma migrate deploy`; do not use `db:migrate` for production.

## 🔐 Security & Privacy

AEGIS ONE is being designed with user privacy and responsible security practices in mind.

- Sensitive API keys must remain on the backend.
- User-submitted data should be handled securely.
- Security results should communicate uncertainty honestly.
- Demo results must be clearly distinguished from actual threat intelligence checks.
- No tool should claim a URL or message is safe without sufficient verification.

## 🗺️ Development Roadmap

- [x] Project concept and product direction
- [x] Initial frontend development
- [ ] Complete responsive frontend
- [ ] Message & Email Scanner integration
- [ ] URL Scanner integration
- [ ] Call Scam Analyzer integration
- [ ] Backend API development
- [ ] AI analysis integration
- [ ] Security history
- [ ] Testing and validation
- [ ] Deployment


## ⚠️ Disclaimer

AEGIS ONE is a digital security assistance project under development. Its analysis is intended to help users identify potential threats and should not be considered a guarantee of security. Always verify suspicious requests through trusted official channels.

## 👩‍💻 Author

**Komal Pandey**

Building AEGIS ONE with a focus on practical problem-solving, AI, and digital safety.

---

<p align="center">
  **AEGIS ONE — One Platform. Every Digital Threat.**
  <br/>
  Building a safer digital experience, one scan at a time. 🛡️
</p>
