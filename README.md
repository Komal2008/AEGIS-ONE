
### One Platform. Every Digital Threat.

**AI-Powered Digital Threat Detection & Awareness Platform**

> Identify suspicious digital interactions. Understand potential risks. Make safer decisions.

<p align="center">

  [🌐 Live Demo](https://aegis-one-two.vercel.app/) &nbsp; • &nbsp; [💻 GitHub Repository](https://github.com/Komal2008/AEGIS-ONE)

</p>

---
---

## 🚀 Project Overview

The digital world connects people, but it also exposes them to phishing messages, malicious URLs, impersonation attempts, and social-engineering scams.

Most individuals lack the technical knowledge and tools needed to recognize these threats confidently.

**AEGIS ONE** addresses this challenge by bringing multiple digital threat-analysis capabilities into one unified platform.

Users can analyze suspicious messages, inspect potentially malicious URLs, and examine call transcripts for scam indicators. The platform provides AI-assisted explanations, security recommendations, centralized report management, and cross-report threat correlation.

Instead of treating every suspicious interaction as an isolated incident, AEGIS ONE aims to help individuals understand the bigger picture of their digital security.

> **Our Vision:** Make digital threat awareness accessible, understandable, and actionable for everyone.

---

## 🌍 The Problem We Are Solving

Digital scams often exploit human trust, urgency, fear, and lack of awareness.

| Common Digital Threat | Challenge for Individuals | AEGIS ONE's Approach |
|---|---|---|
| Phishing Messages | Recognizing suspicious language is difficult. | Message and Email Scanner |
| Malicious URLs | Users may not identify suspicious destinations. | URL and Link Inspector |
| Call-Based Scams | Social-engineering tactics can be difficult to recognize. | Call Scam Analyzer |
| Scattered Security Findings | Analysis results are difficult to organize. | Unified Security Reports |
| Repeated or Related Threat Indicators | Connections between separate incidents can be overlooked. | Threat Correlation |

### Why Does This Matter?

A suspicious message, link, or call may appear harmless when examined individually. Understanding its warning signs can help an individual make a safer decision.

AEGIS ONE aims to simplify that process through one accessible security workspace.

---

## 💡 Our Solution

AEGIS ONE combines three complementary scanner experiences with a centralized security-reporting workflow.

<details>
<summary><strong>Explore the platform's core capabilities</strong></summary>

| Module | What It Does | User Benefit |
|---|---|---|
| Message & Email Scanner | Examines message content for suspicious language and phishing indicators. | Understand potentially deceptive messages. |
| URL & Link Inspector | Analyzes submitted URLs and available threat-intelligence information. | Investigate suspicious links. |
| Call Scam Analyzer | Examines user-provided call transcripts for social-engineering patterns. | Recognize possible scam tactics. |
| Security Vault | Saves and organizes security reports. | Revisit previous findings. |
| Threat Correlation | Examines potential relationships between saved reports. | Explore patterns across separate incidents. |
| Unified Dashboard | Brings security workflows together. | Manage analysis in one place. |

</details>

---
# 🛡️ AEGIS ONE


## 🚀 Protecting Individuals in an Increasingly Digital World

Digital threats don't always look dangerous. A phishing message, a suspicious link, or a convincing scam call can put anyone at risk.

**AEGIS ONE** brings multiple digital security analysis capabilities into one unified workspace.

With three intelligent scanners, AI-assisted explanations, a centralized Security Vault, and Threat Correlation, AEGIS ONE helps individuals recognize warning signs and make more informed decisions online.

### ⚡ One Platform. Three Scanners. Connected Security Insights.

| 💬 Message Scanner | 🔗 URL Inspector | 📞 Call Scam Analyzer |
|:---:|:---:|:---:|
| Analyze suspicious messages | Inspect suspicious links | Analyze call transcripts |

**Beyond Detection:** Save reports, review findings, and explore potential relationships between threats through the Security Vault and Threat Correlation.

## ✨ Key Features

### 01 — Message & Email Scanner

<details>
<summary><strong>View feature details</strong></summary>

- Analyzes suspicious messages and emails.
- Identifies potentially misleading or suspicious language.
- Highlights impersonation and urgency indicators.
- Provides AI-assisted explanations.
- Suggests practical safety actions.

</details>

### 02 — URL & Link Inspector

<details>
<summary><strong>View feature details</strong></summary>

- Accepts URLs for security analysis.
- Identifies suspicious domains and link indicators.
- Uses available URLhaus threat-intelligence information.
- Presents findings and safety recommendations.

</details>

### 03 — Call Scam Analyzer

<details>
<summary><strong>View feature details</strong></summary>

- Analyzes user-provided call transcripts.
- Highlights artificial urgency and threatening language.
- Identifies requests for sensitive information.
- Explains potential social-engineering indicators.
- Provides recommended safety actions.

**Important:** This feature analyzes supplied transcripts. It does not record, intercept, or monitor live phone calls.

</details>

### 04 — Security Vault

- Centralized report storage.
- Access to previously saved scanner reports.
- Organized security findings.
- A foundation for cross-report analysis.

### 05 — Threat Correlation

**The feature that connects the platform's individual scanner workflows.**

Threat Correlation examines available indicators across saved reports to identify potential relationships.

```text
Message Report ───────┐
                      │
URL Report ───────────┼──► Threat Correlation
                      │           │
Call Report ──────────┘           ▼
                          Compare Indicators
                                  │
                                  ▼
                         Potential Relationships
                                  │
                                  ▼
                          Correlation Insights
```

This helps users explore related warning signs instead of viewing every report in isolation.

Correlation indicates potential relationships, not definitive attribution.

---

## 🔄 How AEGIS ONE Works

### End-to-End User Journey

```mermaid
flowchart TD
    A(["User Opens AEGIS ONE"]) --> B{"Choose Access"}
    B --> C["Guest Experience"]
    B --> D["Registered User Dashboard"]

    C --> E["Choose Scanner"]
    D --> E

    E --> F{"Select Threat Type"}

    F --> G["Message / Email"]
    F --> H["Suspicious URL"]
    F --> I["Call Transcript"]

    G --> J["Backend Analysis"]
    H --> J
    I --> J

    J --> K["AI-Assisted Analysis"]
    H --> L["Available URLhaus Intelligence"]
    L --> K

    K --> M["Identify Risk Indicators"]
    M --> N["Generate Security Report"]
    N --> O["Explain Findings"]
    O --> P["Recommend Safety Actions"]

    P --> Q{"Save Report?"}
    Q -->|Yes| R["Security Vault"]
    Q -->|No| S(["End"])

    R --> T["Threat Correlation"]
    T --> U["Review Potential Relationships"]
    U --> S

    style A fill:#172554,color:#fff
    style N fill:#312e81,color:#fff
    style T fill:#164e63,color:#fff
    style S fill:#14532d,color:#fff
```

---

## 🧠 What Makes AEGIS ONE Different?

Many security experiences focus on one specific category of threat.

AEGIS ONE focuses on a unified user experience.

| Evaluation Area | Single-Purpose Scanner | AEGIS ONE |
|---|---|---|
| Message Analysis | Depends on the tool | Included |
| URL Inspection | Depends on the tool | Included |
| Call Transcript Analysis | Depends on the tool | Included |
| Centralized Reports | Often separate | Security Vault |
| Cross-Report Analysis | Not always available | Threat Correlation |
| Unified User Workspace | Varies | Included |

### Our Core Differentiator

**From isolated threat checks to a connected security-awareness workflow.**

The combination of scanners, report management, and potential threat correlation is the central product idea behind AEGIS ONE.

---

## 🏗️ System Architecture

The platform uses a frontend, backend, external analysis services, and persistent data storage.

```mermaid
flowchart TB
    USER(["Individual User"])

    subgraph UI["PRESENTATION LAYER"]
        A["React + TypeScript"]
        B["Dashboard"]
        C["Scanner Interfaces"]
        D["Security Reports"]
        A --> B
        A --> C
        A --> D
    end

    subgraph API["APPLICATION LAYER"]
        E["Node.js + Express"]
        F["Message Analysis"]
        G["URL Analysis"]
        H["Call Transcript Analysis"]
        I["Better Auth"]
        E --> F
        E --> G
        E --> H
        E --> I
    end

    subgraph AI["INTELLIGENCE LAYER"]
        J["Groq AI"]
        K["URLhaus"]
    end

    subgraph STORAGE["DATA LAYER"]
        L["Prisma ORM"]
        M[("PostgreSQL / Neon")]
        N["Security Vault"]
        O["Threat Correlation"]
        L --> M
        M --> N
        N --> O
    end

    USER --> A
    B --> E
    C --> E
    D --> E
    F --> J
    G --> J
    G --> K
    H --> J
    E --> L
    O --> D
```

*The diagram represents the application's intended component relationships. Production authentication and backend connectivity must be verified independently.*

---

## ⚙️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React | Interactive user interface |
| Language | TypeScript | Type-safe application development |
| Build Tool | Vite | Frontend development and production builds |
| Styling | Tailwind CSS | Responsive interface styling |
| Backend | Node.js | Server-side application runtime |
| API Framework | Express.js | Backend API development |
| Database | PostgreSQL / Neon | Persistent data storage |
| ORM | Prisma | Database access and schema management |
| Authentication | Better Auth | Authentication workflows |
| AI | Groq AI | AI-assisted analysis |
| Threat Intelligence | URLhaus | URL-related threat intelligence |
| Deployment | Vercel | Frontend hosting |
| Version Control | Git & GitHub | Source management and collaboration |

---

## 🔬 Technical Workflow

### Scanner Analysis Pipeline

```mermaid
flowchart TD
    A["User Input"] --> B["Frontend Validation"]
    B --> C["Backend API"]
    C --> D{"Scanner Type"}

    D --> E["Message Analysis"]
    D --> F["URL Analysis"]
    D --> G["Transcript Analysis"]

    E --> H["Groq AI Analysis"]
    F --> I["URLhaus Lookup"]
    F --> H
    G --> H

    H --> J["Analysis Findings"]
    I --> J

    J --> K["Risk Indicators"]
    K --> L["Security Report"]
    L --> M["Safety Recommendations"]
    M --> N["Vault - If Saved"]
```

### Report Correlation Workflow

```mermaid
flowchart TD
    A["Saved Reports"] --> B["Retrieve Available Indicators"]
    B --> C["Normalize and Compare Indicators"]
    C --> D{"Potential Match?"}

    D -->|Yes| E["Identify Related Findings"]
    D -->|No| F["Keep Reports Separate"]

    E --> G["Create Correlation Insights"]
    F --> H["Retain Individual Findings"]

    G --> I["Display to User"]
    H --> I
    I --> J["User Reviews Results"]
```

---

## 🖥️ Product Screenshots

## 🖥️ Product Walkthrough & Screenshots

Explore how AEGIS ONE transforms individual security checks into a unified digital threat-awareness experience.

Each section highlights a core product capability, its purpose, and the value it provides to individual users.

---

### 01. 🏠 Landing Page — Your Entry to Digital Security

![AEGIS ONE Landing Page](https://github.com/user-attachments/assets/c1cceeaa-330c-405b-9542-0478c4f9974d)

The landing page introduces AEGIS ONE and its mission to make digital threat awareness accessible to everyone.

**What it offers:**
- A clear introduction to the platform.
- Access to the security-analysis experience.
- An overview of the platform's capabilities.
- A simple starting point for individual users.

**User Value:** Users can understand the purpose of AEGIS ONE and discover its security features from one place.

---

### 02. 📊 User Dashboard — One Unified Security Workspace

<img width="947" height="422" alt="image" src="https://github.com/user-attachments/assets/29c434ee-d2e1-4a8c-ac35-3eef48784350" />



The dashboard acts as the central workspace for accessing the platform's security capabilities.

**What it offers:**
- Centralized access to the scanner modules.
- An organized security-analysis experience.
- Access to saved reports and related workflows.
- A unified interface for navigating the platform.

**User Value:** Users do not need to navigate separate tools for every type of suspicious digital interaction.

---

### 03. 💬 Message & Email Scanner — Identify Suspicious Communication

<img width="872" height="397" alt="image" src="https://github.com/user-attachments/assets/bc350a26-59eb-4519-86d1-a4b45baaf4ec" />


The Message & Email Scanner examines user-submitted content for potential phishing and social-engineering indicators.

**What it offers:**
- Analysis of suspicious messages and emails.
- Identification of potentially misleading language.
- Detection of impersonation and urgency indicators.
- AI-assisted explanations and safety recommendations.

**User Value:** Helps individuals understand why a message may be suspicious before responding or sharing sensitive information.

---

### 04. 🔗 URL & Link Inspector — Investigate Suspicious Links

<img width="893" height="380" alt="image" src="https://github.com/user-attachments/assets/c1293920-15d3-47af-a46d-a86cabde8f1d" />

The URL & Link Inspector helps users examine submitted links and identify potential malicious indicators.

**What it offers:**
- URL analysis.
- Available URLhaus threat-intelligence checks.
- Identification of suspicious domains and link indicators.
- Risk-related findings and safety guidance.

**User Value:** Helps users make more informed decisions before interacting with unfamiliar links.

---

### 05. 📞 Call Scam Analyzer — Understand Social-Engineering Tactics

<img width="935" height="353" alt="image" src="https://github.com/user-attachments/assets/9dcd2e22-2972-4c53-a0f4-c72b48ec96bf" />


The Call Scam Analyzer examines user-provided call transcripts to identify possible scam-related patterns.

**What it offers:**
- Analysis of supplied conversation text.
- Identification of artificial urgency and threatening language.
- Highlighting of requests for sensitive information.
- AI-assisted explanations and recommended safety actions.

**User Value:** Helps individuals recognize possible manipulation tactics in suspicious conversations.

*Note: This feature analyzes user-provided transcripts. It does not intercept or monitor live phone calls.*

---

### 06. 🔐 Security Vault — Keep Security Reports Organized

<img width="941" height="377" alt="image" src="https://github.com/user-attachments/assets/a664b6ce-f00f-4d6e-add2-41e63655a482" />


The Security Vault provides a centralized place to save and revisit security-analysis reports.

**What it offers:**
- Storage of relevant scanner reports.
- Access to previously saved findings.
- Organized security information.
- A foundation for cross-report threat analysis.

**User Value:** Users can revisit previous findings instead of treating every security check as a separate activity.

---

### 07. 🧠 Threat Correlation — Connect the Bigger Picture

<img width="949" height="436" alt="image" src="https://github.com/user-attachments/assets/34695141-f35a-42e7-91e1-11cbbf286dfe" />


Threat Correlation examines available indicators across saved reports to identify potential relationships.

**What it offers:**
- Comparison of available indicators across reports.
- Identification of potential relationships.
- Connected threat-analysis insights.
- A consolidated view of related findings.

**User Value:** Helps users explore possible patterns across multiple suspicious interactions rather than examining each report in isolation.

*Correlation results represent potential relationships, not definitive proof of a shared threat source.*

---

### 🔄 Complete Product Experience

```text
       INDIVIDUAL USER
              |
              ▼
       AEGIS ONE DASHBOARD
              |
       ┌──────┼─────────┐
       ▼      ▼         ▼
    MESSAGE   URL      CALL
    SCANNER  INSPECTOR ANALYZER
       |      |         |
       └──────┼─────────┘
              ▼
       SECURITY REPORTS
              |
              ▼
        SECURITY VAULT
              |
              ▼
      THREAT CORRELATION
              |
              ▼
       ACTIONABLE INSIGHTS
```

**The AEGIS ONE experience:** Analyze suspicious interactions, understand potential risks, organize findings, and explore relationships between reports — all through one unified platform.



---

## 📊 Project Validation

The following checks were successfully completed during the latest validation run.

| Test / Validation | Result |
|---|---|
| Frontend Production Build | ✅ Passed |
| Backend TypeScript Build | ✅ Passed |
| Automated Test Suite | ✅ 54 Tests Passed |
| Failed Tests | 0 |

### Validation Commands

```bash
npm run build
```

```bash
cd server
npm run build
```

```bash
npm test
```

These results represent the recorded development validation. They do not guarantee that all external services or production workflows are operational.

---

## 🔐 Security, Privacy & Responsible AI

Security tools must communicate their limitations honestly.

AEGIS ONE follows these important principles:

- Server-side credentials should never be exposed in frontend code.
- User-submitted information should be handled responsibly.
- AI-generated findings should not be represented as guaranteed facts.
- Demonstration data should be distinguished from actual threat-intelligence results.
- Absence of a warning must never be presented as proof that a message or URL is safe.
- Correlation findings must be treated as potential relationships, not confirmed attribution.

### Current Limitations

| Area | Current Limitation |
|---|---|
| Call Analysis | Requires user-provided transcripts; no live call interception. |
| AI Analysis | AI-generated findings may be incomplete or inaccurate. |
| URL Intelligence | Depends on available threat-intelligence coverage. |
| Threat Correlation | Identifies potential relationships, not definitive connections. |
| Production Accounts | Backend deployment and registered-account authentication require further verification. |

---

## 🚀 Roadmap

```mermaid
flowchart LR
    A["Project Concept"] --> B["Frontend Development"]
    B --> C["Scanner Workflows"]
    C --> D["Backend & AI Integration"]
    D --> E["Vault & Correlation"]
    E --> F["Testing & Validation"]
    F --> G["Production Verification"]
    G --> H["User Testing"]
```

| Priority | Planned Improvement |
|---|---|
| High | Complete and verify production backend deployment. |
| High | Verify registered-account authentication. |
| High | Conduct structured testing with individual users. |
| Medium | Expand threat-intelligence integrations. |
| Medium | Improve report export and sharing. |
| Medium | Improve frontend bundle performance. |
| Future | Enhance analysis explainability and correlation. |

---

## 🎯 Expected Impact

AEGIS ONE is designed to create value in three ways:

| Impact Area | Intended Outcome |
|---|---|
| Awareness | Help individuals recognize potential digital threats. |
| Understanding | Explain why suspicious interactions may be risky. |
| Action | Provide practical recommendations and organized findings. |

We have not yet conducted a structured user study or measured real-world reductions in scam exposure. These are important next steps for validating the platform's impact.

---

## 🎥 Demo & Live Application

**Live Application:**  
https://aegis-one-two.vercel.app/

**Source Code:**  
https://github.com/Komal2008/AEGIS-ONE

**Demo Video:** Coming soon.

### Suggested Demo Sequence

1. Introduce the digital security problem.
2. Demonstrate the main dashboard.
3. Run a message analysis.
4. Inspect a suspicious URL.
5. Analyze a user-provided call transcript.
6. Show saved reports in the Security Vault.
7. Demonstrate Threat Correlation.

---

## 🛠️ Installation & Setup

### Prerequisites

- Node.js and npm
- Git
- PostgreSQL database
- Required backend integration credentials

### Clone the Repository

```bash
git clone https://github.com/Komal2008/AEGIS-ONE.git
cd AEGIS-ONE
```

### Install Frontend Dependencies

```bash
npm install
```

### Configure Frontend Environment

Create a root `.env` file:

```env
VITE_API_BASE_URL=http://localhost:4000
```

### Run Frontend

```bash
npm run dev
```

### Configure Backend

```bash
cd server
npm install
```

Configure the backend using the environment variables and instructions defined by the server implementation.

Typical configuration categories include:

- Database connection.
- Better Auth secret and application URL.
- Groq API credentials.
- Frontend origin and CORS settings.
- URLhaus configuration, where required.

Do not commit `.env` files, API keys, authentication secrets, or database credentials.

### Database Migration Safety

Review the migration instructions in the repository before running migrations.

- Use a dedicated test database for test migrations.
- Verify the target database before production migration.
- Do not apply draft authentication migrations to production without reviewing and approving them.
- Never expose production database credentials.

---

## 📁 Repository Structure

```text
AEGIS-ONE/
│
├── public/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── dashboard/
│   ├── scanners/
│   ├── services/
│   ├── hooks/
│   └── types/
│
├── server/
│   ├── src/
│   ├── prisma/
│   └── ...
│
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

This is a high-level representation. See the repository for the full current structure.

---

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run the relevant tests.
5. Submit a pull request with a clear explanation.

---

## 👩‍💻 Project Information

| Field | Details |
|---|---|
| Project Name | AEGIS ONE |
| Category | AI-Assisted Digital Security |
| Primary Users | Individual Users |
| Core Focus | Digital Threat Awareness |
| Frontend | React + TypeScript |
| Backend | Node.js + Express |
| Repository | [GitHub](https://github.com/Komal2008/AEGIS-ONE) |
| Live Application | [AEGIS ONE](https://aegis-one-two.vercel.app/) |
| Developer | Komal Pandey |

---

## ❤️ Final Message

Digital security should not be complicated or inaccessible.

With AEGIS ONE, we aim to bring multiple digital threat-analysis capabilities into one understandable, connected experience — helping individuals recognize warning signs, understand potential risks, and make more informed decisions online.

**One Platform. Every Digital Threat.**

*Built with the vision of making the digital world safer, one informed decision at a time.*
