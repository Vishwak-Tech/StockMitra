<div align="center">

# StockMitra

### Voice-First Retail Inventory Intelligence

Move the right stock to the right branch with transparent calculations and owner-controlled approvals.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

**Scaler × Wispr Flow · Build for Bharat Hackathon 2026**

[Overview](#overview) · [Screenshots](#screenshots) · [How it works](#how-it-works) · [Architecture](#architecture) · [Quick start](#quick-start) · [API](#rest-api-reference) · [Limitations](#current-limitations)

</div>

<p align="center">
  <img src="docs/images/dashboard.png" alt="StockMitra overview with the transfer assistant" width="900">
</p>

> **Core principle:** A rule-based command parser identifies the owner's request. Deterministic SQL calculates safe inventory quantities. PostgreSQL executes and records every approved stock movement.

---

## Overview

### The problem

Multi-branch retailers often face two problems at the same time:

- **Excess inventory:** stock sits idle in one branch, blocking working capital.
- **Stockouts:** another branch runs short of the same product and potentially loses sales.

Without a reliable view of inventory across branches, owners may make transfer decisions using incomplete information.

### The solution

StockMitra is a centralized, voice-first inventory intelligence workspace for multi-branch retailers.

An owner describes a stock transfer in a plain-language command. StockMitra then:

1. identifies the product and the source and destination branches,
2. evaluates inventory, reservations, sales and pending transfers,
3. calculates a safe transfer quantity using centralized PostgreSQL logic,
4. presents a recommendation with its calculation,
5. waits for the owner's explicit approval,
6. updates inventory and records the movement in an audit ledger.

**A recommendation never moves stock automatically. The owner stays in control.**

---

## Screenshots
<div align="center">

# StockMitra

### Voice-First Retail Inventory Intelligence

Move the right stock to the right branch with transparent calculations and owner-controlled approvals.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

**Scaler × Wispr Flow · Build for Bharat Hackathon 2026**

[Overview](#overview) · [Screenshots](#screenshots) · [How it works](#how-it-works) · [Architecture](#architecture) · [Quick start](#quick-start) · [API](#rest-api-reference) · [Limitations](#current-limitations)

</div>

> **Core principle:** A rule-based command parser identifies the owner's request. Deterministic SQL calculates safe inventory quantities. PostgreSQL executes and records every approved stock movement.

---

## Overview

### The problem

Multi-branch retailers often face two problems at the same time:

- **Excess inventory:** stock sits idle in one branch, blocking working capital.
- **Stockouts:** another branch runs short of the same product and potentially loses sales.

Without a reliable view of inventory across branches, owners may make transfer decisions using incomplete information.

### The solution

StockMitra is a centralized, voice-first inventory intelligence workspace for multi-branch retailers.

An owner describes a stock transfer in a plain-language command. StockMitra then:

1. identifies the product and the source and destination branches,
2. evaluates inventory, reservations, sales and pending transfers,
3. calculates a safe transfer quantity using centralized PostgreSQL logic,
4. presents a recommendation with its calculation,
5. waits for the owner's explicit approval,
6. updates inventory and records the movement in an audit ledger.

**A recommendation never moves stock automatically. The owner stays in control.**

---

## Screenshots

<table>
  <tr>
    <td colspan="2" valign="top">
      <a href="https://github.com/user-attachments/assets/d9506862-e6a6-4697-a95c-15ac6dd7d7b9"><img src="https://github.com/user-attachments/assets/d9506862-e6a6-4697-a95c-15ac6dd7d7b9" alt="StockMitra overview with the transfer command assistant"></a>
      <br><sub><b>1. Overview.</b> Business metrics and the assistant where transfer commands are entered.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/recommendation.png"><img src="docs/images/recommendation.png" alt="Transfer recommendation with its calculation and approval actions"></a>
      <br><sub><b>2. Recommendation.</b> A calculation-backed transfer with approve and reject actions.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/user-attachments/assets/0c3f4ddd-30c5-484d-bac9-75e95aec9bb8"><img src="https://github.com/user-attachments/assets/0c3f4ddd-30c5-484d-bac9-75e95aec9bb8" alt="Searchable, filterable inventory by branch and stock status"></a>
      <br><sub><b>3. Inventory.</b> Search and filter stock by branch and status.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/user-attachments/assets/87021739-a66d-4662-8307-b9466d2ba4b3"><img src="https://github.com/user-attachments/assets/87021739-a66d-4662-8307-b9466d2ba4b3" alt="Branch overview comparing inventory health across five branches"></a>
      <br><sub><b>4. Branches.</b> Compare inventory health across all five branches.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/user-attachments/assets/1b5e2187-6091-4222-89bf-5889d867d537"><img src="https://github.com/user-attachments/assets/1b5e2187-6091-4222-89bf-5889d867d537" alt="Stock movement ledger with before-and-after quantities"></a>
      <br><sub><b>5. Activity.</b> Every movement with before-and-after quantities.</sub>
    </td>
  </tr>
</table>

<sub>Click any image to enlarge it.</sub>

---

## How it works

```mermaid
flowchart TD
    A["Retail owner"] --> B["Voice or text command"]
    B --> C["React frontend and command parser"]
    C --> D["Express REST API"]
    D --> E["PostgreSQL inventory metrics"]
    E --> F["Deterministic transfer calculation"]
    F --> G["Transfer recommendation"]
    G --> H{"Owner decision"}
    H -->|Reject| I["Mark recommendation rejected"]
    H -->|Approve| J["Validate and execute transaction"]
    J --> K["Update source and destination inventory"]
    K --> L["Write stock movement ledger"]
```

| Step | What happens |
|---|---|
| **1. Ask** | The owner types or speaks a stock-transfer request. |
| **2. Understand** | The command parser identifies the product and branches from supported command patterns. |
| **3. Calculate** | PostgreSQL metrics determine available stock, inventory floors, transferable quantity and unmet demand. |
| **4. Recommend** | StockMitra presents a pending transfer recommendation. |
| **5. Approve or reject** | The owner explicitly decides whether the transfer proceeds. |
| **6. Record** | An approved transfer updates inventory and writes audit records in one database transaction. |

---

## Key features

| Feature | Description |
|---|---|
| **Inventory dashboard** | Inventory value, blocked capital, low-stock positions and pending transfers. |
| **Branch overview** | Compare inventory health and stock distribution across five branches. |
| **Inventory management** | Search, filter and inspect inventory by branch and stock status. |
| **Transfer recommendations** | Calculation-backed transfers using available stock and unmet demand. |
| **Approval workflow** | Explicit owner approval before any inventory change. |
| **Dead and excess stock visibility** | Identify stock that may be tying up working capital. |
| **Movement history** | Stock movements with before-and-after quantities. |
| **Voice and text input** | Browser voice input, Wispr Flow dictation or plain text. |
| **Docker setup** | Runs locally with no mandatory external API keys. |

---

## Demo environment

StockMitra includes a fictional retail business, **Vastram**, with five branches and seeded demonstration data.

| Branch ID | City |
|---|---|
| BR-001 | Hyderabad |
| BR-002 | Vijayawada |
| BR-003 | Chennai |
| BR-004 | Bengaluru |
| BR-005 | Mumbai |

The application uses demonstration data and does not connect to a real retailer's inventory system.

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, JavaScript |
| Styling | Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL 16, node-postgres (`pg`) |
| Infrastructure | Docker, Docker Compose |
| Voice input | Browser Web Speech API |
| Testing | Node.js built-in test runner |

---

## Architecture

```mermaid
flowchart TB
    owner(["Retail owner"])

    subgraph client["React + Vite client"]
        parser["Command parser"]
        ui["Dashboard, Inventory, Branches, Transfers, Activity"]
    end

    subgraph server["Express 5 backend"]
        routes["Route handlers"]
        services["Service layer"]
        validation["Transfer validation and transactions"]
    end

    subgraph db["PostgreSQL 16 - source of truth"]
        tables["Branches, Products, Inventory, Sales"]
        metrics["Inventory metrics function"]
        ledger["Stock transfers and stock movements"]
    end

    owner -->|"voice or text"| parser
    parser --> ui
    ui -->|"REST API"| routes
    routes --> services
    services --> validation
    validation --> metrics
    validation --> ledger
    metrics --> tables
```

### Inventory calculation

A centralized PostgreSQL metrics function is the single source of truth for inventory calculations. The backend uses these metrics instead of duplicating formulas across services.

```text
available_stock = MAX(0, on_hand - reserved)

demand_cover    = CEIL(sales_30d * cover_days / 30)

effective_floor = MAX(safety_stock, demand_cover)

target_stock    = MAX(safety_stock, demand_cover)

transferable    = MAX(0, available_stock - effective_floor - pending_out)

unmet_demand    = MAX(0, target_stock - (available_stock + pending_in))

transfer_qty    = MIN(source.transferable, destination.unmet_demand)
```

The default target cover period is **15 days**. This is a prototype demonstration policy, not a universal retail standard. Ceiling calculations use integer arithmetic to avoid floating-point rounding errors in stock quantities.

### Approval and audit integrity

A recommendation does not directly modify inventory. When the owner approves a pending transfer, the backend:

1. starts a PostgreSQL transaction,
2. locks the transfer and the relevant inventory records,
3. revalidates source availability and destination demand,
4. updates source and destination inventory,
5. records the outgoing and incoming stock movements,
6. marks the transfer as approved,
7. commits the transaction.

If validation fails, the transaction is rolled back, so a stale recommendation cannot silently move stock. The movement ledger records each quantity change with the on-hand quantities before and after it.

---

## Quick start

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Docker Compose
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Vishwak-Tech/StockMitra.git
cd StockMitra
```

### 2. Start the application

```bash
docker compose up --build -d
```

This starts PostgreSQL 16, the Express backend and the React/Vite frontend. The schema and seed data are loaded automatically when PostgreSQL creates a new, empty data volume.

### 3. Open StockMitra

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5432` |

The first start can take a minute while images build and the database initializes. When `/api/health` reports healthy, the app is ready.

### 4. View logs

```bash
docker compose logs -f
```

### 5. Stop

```bash
docker compose down
```

This removes the containers and keeps the PostgreSQL data volume.

### 6. Reset the demo data

> **Warning:** this deletes the PostgreSQL volume, including all transfer history and movement records. Use it only to restore the original seeded demo.

```bash
docker compose down -v
docker compose up --build -d
```

### Troubleshooting

| Problem | Fix |
|---|---|
| Port 5173, 4000 or 5432 already in use | Stop the other process using that port, then run `docker compose up --build -d` again. |
| Frontend loads but shows no data | Check `docker compose ps` and `docker compose logs -f`, then confirm `/api/health` is healthy. |
| Data looks stale or changed after testing | Reset the demo data with `docker compose down -v`. |

---

## Try it

1. Open http://localhost:5173 and go to **Overview**.
2. Enter a supported command, for example `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.`
3. Click **Analyze command**.
4. Review the recommendation and its calculation.
5. **Approve** or **Reject** it.
6. Open **Activity** to inspect the stock movements and their before-and-after quantities.

### Example commands

The command parser is rule-based pattern matching, not a language model. It recognizes supported English, Hindi and Telugu command patterns.

| Language | Example |
|---|---|
| English | `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.` |
| Hindi (romanized) | `Hyderabad se Vijayawada mein Red Kanjivaram Saree bhejo.` |
| Telugu (romanized) | `Hyderabad nundi Vijayawada ki Red Kanjivaram Saree pampinchandi.` |

Voice recognition depends on browser support and available speech services. Plain-text input is always available as a fallback. Explanations in the current demo are in English.

---

## REST API reference

All endpoints use the `/api` prefix.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | API and database health |
| `GET` | `/dashboard` | Dashboard metrics |
| `GET` | `/inventory` | Searchable, filterable inventory |
| `GET` | `/branches` | Branch inventory summaries |
| `GET` | `/transfers` | Transfer history |
| `POST` | `/transfers` | Create a transfer recommendation |
| `POST` | `/transfers/:id/approve` | Approve a pending transfer |
| `POST` | `/transfers/:id/reject` | Reject a pending transfer |
| `GET` | `/activity` | Stock movement audit history |

The API returns structured JSON. Error responses include descriptive error information and appropriate HTTP status codes.

<details>
<summary><strong>Example requests</strong></summary>

<br>

**Health check**

```bash
curl http://localhost:4000/api/health
```

**Fetch inventory**

```bash
curl "http://localhost:4000/api/inventory?page=1&limit=10&status=all"
```

**Fetch branches**

```bash
curl http://localhost:4000/api/branches
```

**Create a transfer recommendation**

```bash
curl -X POST http://localhost:4000/api/transfers \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 1,
    "sourceBranchId": 1,
    "destinationBranchId": 2
  }'
```

**Approve or reject a transfer**

```bash
curl -X POST http://localhost:4000/api/transfers/1/approve
curl -X POST http://localhost:4000/api/transfers/1/reject
```

</details>

---

## Project structure

```text
StockMitra/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/            # command parser and its tests
│   │   └── ...
│   ├── Dockerfile
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── services/
│   │   └── ...
│   ├── db/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── Dockerfile
│   └── package.json
│
├── docs/images/              # README screenshots
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Running tests

**Backend**

```bash
cd server
npm install
npm test
```

The backend uses Node.js's built-in test runner.

**Frontend build and lint**

```bash
cd client
npm install
npm run build
npm run lint
```

---

## Security and configuration

- Docker Compose contains simple **development** database credentials for local demonstration. They are not production secrets and must not be reused in a real deployment.
- The core workflow does not require any external or paid API key.
- The PostgreSQL service is intended for local development and must not be exposed publicly.
- The prototype does not implement user authentication or role-based access control.

---

## Current limitations

StockMitra is a hackathon prototype, not a production retail ERP.

- Uses fictional seeded demonstration data.
- No user authentication or role-based access control.
- No integration with real POS, billing or ERP systems.
- Uses a prototype 15-day target cover policy.
- Supports one open pending recommendation per SKU.
- No multi-destination transfer splitting.
- Voice recognition depends on browser and speech-service availability.
- Explanations are English-only in the current demo.
- No predictive demand forecasting.

## Roadmap

- [ ] Integrate real billing and POS systems
- [ ] Add secure authentication and branch-level permissions
- [ ] Support configurable replenishment policies
- [ ] Add CSV imports from existing retail systems
- [ ] Explore demand forecasting and seasonal analysis
- [ ] Expand multilingual voice and explanation support

---

<div align="center">

**StockMitra: Voice-First Retail Inventory Intelligence**

Built for the Scaler × Wispr Flow Build for Bharat Hackathon 2026.

*Help retailers move the right stock to the right branch.*

</div>
---

## How it works

```mermaid
flowchart TD
    A["Retail owner"] --> B["Voice or text command"]
    B --> C["React frontend and command parser"]
    C --> D["Express REST API"]
    D --> E["PostgreSQL inventory metrics"]
    E --> F["Deterministic transfer calculation"]
    F --> G["Transfer recommendation"]
    G --> H{"Owner decision"}
    H -->|Reject| I["Mark recommendation rejected"]
    H -->|Approve| J["Validate and execute transaction"]
    J --> K["Update source and destination inventory"]
    K --> L["Write stock movement ledger"]
```

| Step | What happens |
|---|---|
| **1. Ask** | The owner types or speaks a stock-transfer request. |
| **2. Understand** | The command parser identifies the product and branches from supported command patterns. |
| **3. Calculate** | PostgreSQL metrics determine available stock, inventory floors, transferable quantity and unmet demand. |
| **4. Recommend** | StockMitra presents a pending transfer recommendation. |
| **5. Approve or reject** | The owner explicitly decides whether the transfer proceeds. |
| **6. Record** | An approved transfer updates inventory and writes audit records in one database transaction. |

---

## Key features

| Feature | Description |
|---|---|
| **Inventory dashboard** | Inventory value, blocked capital, low-stock positions and pending transfers. |
| **Branch overview** | Compare inventory health and stock distribution across five branches. |
| **Inventory management** | Search, filter and inspect inventory by branch and stock status. |
| **Transfer recommendations** | Calculation-backed transfers using available stock and unmet demand. |
| **Approval workflow** | Explicit owner approval before any inventory change. |
| **Dead and excess stock visibility** | Identify stock that may be tying up working capital. |
| **Movement history** | Stock movements with before-and-after quantities. |
| **Voice and text input** | Browser voice input, Wispr Flow dictation or plain text. |
| **Docker setup** | Runs locally with no mandatory external API keys. |

---

## Demo environment

StockMitra includes a fictional retail business, **Vastram**, with five branches and seeded demonstration data.

| Branch ID | City |
|---|---|
| BR-001 | Hyderabad |
| BR-002 | Vijayawada |
| BR-003 | Chennai |
| BR-004 | Bengaluru |
| BR-005 | Mumbai |

The application uses demonstration data and does not connect to a real retailer's inventory system.

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, JavaScript |
| Styling | Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL 16, node-postgres (`pg`) |
| Infrastructure | Docker, Docker Compose |
| Voice input | Browser Web Speech API |
| Testing | Node.js built-in test runner |

---

## Architecture

```mermaid
flowchart TB
    owner(["Retail owner"])

    subgraph client["React + Vite client"]
        parser["Command parser"]
        ui["Dashboard, Inventory, Branches, Transfers, Activity"]
    end

    subgraph server["Express 5 backend"]
        routes["Route handlers"]
        services["Service layer"]
        validation["Transfer validation and transactions"]
    end

    subgraph db["PostgreSQL 16 - source of truth"]
        tables["Branches, Products, Inventory, Sales"]
        metrics["Inventory metrics function"]
        ledger["Stock transfers and stock movements"]
    end

    owner -->|"voice or text"| parser
    parser --> ui
    ui -->|"REST API"| routes
    routes --> services
    services --> validation
    validation --> metrics
    validation --> ledger
    metrics --> tables
```

### Inventory calculation

A centralized PostgreSQL metrics function is the single source of truth for inventory calculations. The backend uses these metrics instead of duplicating formulas across services.

```text
available_stock = MAX(0, on_hand - reserved)

demand_cover    = CEIL(sales_30d * cover_days / 30)

effective_floor = MAX(safety_stock, demand_cover)

target_stock    = MAX(safety_stock, demand_cover)

transferable    = MAX(0, available_stock - effective_floor - pending_out)

unmet_demand    = MAX(0, target_stock - (available_stock + pending_in))

transfer_qty    = MIN(source.transferable, destination.unmet_demand)
```

The default target cover period is **15 days**. This is a prototype demonstration policy, not a universal retail standard. Ceiling calculations use integer arithmetic to avoid floating-point rounding errors in stock quantities.

### Approval and audit integrity

A recommendation does not directly modify inventory. When the owner approves a pending transfer, the backend:

1. starts a PostgreSQL transaction,
2. locks the transfer and the relevant inventory records,
3. revalidates source availability and destination demand,
4. updates source and destination inventory,
5. records the outgoing and incoming stock movements,
6. marks the transfer as approved,
7. commits the transaction.

If validation fails, the transaction is rolled back, so a stale recommendation cannot silently move stock. The movement ledger records each quantity change with the on-hand quantities before and after it.

---

## Quick start

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Docker Compose
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Vishwak-Tech/StockMitra.git
cd StockMitra
```

### 2. Start the application

```bash
docker compose up --build -d
```

This starts PostgreSQL 16, the Express backend and the React/Vite frontend. The schema and seed data are loaded automatically when PostgreSQL creates a new, empty data volume.

### 3. Open StockMitra

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5432` |

The first start can take a minute while images build and the database initializes. When `/api/health` reports healthy, the app is ready.

### 4. View logs

```bash
docker compose logs -f
```

### 5. Stop

```bash
docker compose down
```

This removes the containers and keeps the PostgreSQL data volume.

### 6. Reset the demo data

> **Warning:** this deletes the PostgreSQL volume, including all transfer history and movement records. Use it only to restore the original seeded demo.

```bash
docker compose down -v
docker compose up --build -d
```

### Troubleshooting

| Problem | Fix |
|---|---|
| Port 5173, 4000 or 5432 already in use | Stop the other process using that port, then run `docker compose up --build -d` again. |
| Frontend loads but shows no data | Check `docker compose ps` and `docker compose logs -f`, then confirm `/api/health` is healthy. |
| Data looks stale or changed after testing | Reset the demo data with `docker compose down -v`. |

---

## Try it

1. Open http://localhost:5173 and go to **Overview**.
2. Enter a supported command, for example `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.`
3. Click **Analyze command**.
4. Review the recommendation and its calculation.
5. **Approve** or **Reject** it.
6. Open **Activity** to inspect the stock movements and their before-and-after quantities.

### Example commands

The command parser is rule-based pattern matching, not a language model. It recognizes supported English, Hindi and Telugu command patterns.

| Language | Example |
|---|---|
| English | `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.` |
| Hindi (romanized) | `Hyderabad se Vijayawada mein Red Kanjivaram Saree bhejo.` |
| Telugu (romanized) | `Hyderabad nundi Vijayawada ki Red Kanjivaram Saree pampinchandi.` |

Voice recognition depends on browser support and available speech services. Plain-text input is always available as a fallback. Explanations in the current demo are in English.

---

## REST API reference

All endpoints use the `/api` prefix.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | API and database health |
| `GET` | `/dashboard` | Dashboard metrics |
| `GET` | `/inventory` | Searchable, filterable inventory |
| `GET` | `/branches` | Branch inventory summaries |
| `GET` | `/transfers` | Transfer history |
| `POST` | `/transfers` | Create a transfer recommendation |
| `POST` | `/transfers/:id/approve` | Approve a pending transfer |
| `POST` | `/transfers/:id/reject` | Reject a pending transfer |
| `GET` | `/activity` | Stock movement audit history |

The API returns structured JSON. Error responses include descriptive error information and appropriate HTTP status codes.

<details>
<summary><strong>Example requests</strong></summary>

<br>

**Health check**

```bash
curl http://localhost:4000/api/health
```

**Fetch inventory**

```bash
curl "http://localhost:4000/api/inventory?page=1&limit=10&status=all"
```

**Fetch branches**

```bash
curl http://localhost:4000/api/branches
```

**Create a transfer recommendation**

```bash
curl -X POST http://localhost:4000/api/transfers \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 1,
    "sourceBranchId": 1,
    "destinationBranchId": 2
  }'
```

**Approve or reject a transfer**

```bash
curl -X POST http://localhost:4000/api/transfers/1/approve
curl -X POST http://localhost:4000/api/transfers/1/reject
```

</details>

---

## Project structure

```text
StockMitra/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/            # command parser and its tests
│   │   └── ...
│   ├── Dockerfile
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── services/
│   │   └── ...
│   ├── db/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── Dockerfile
│   └── package.json
│
├── docs/images/              # README screenshots
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Running tests

**Backend**

```bash
cd server
npm install
npm test
```

The backend uses Node.js's built-in test runner.

**Frontend build and lint**

```bash
cd client
npm install
npm run build
npm run lint
```

---

## Security and configuration

- Docker Compose contains simple **development** database credentials for local demonstration. They are not production secrets and must not be reused in a real deployment.
- The core workflow does not require any external or paid API key.
- The PostgreSQL service is intended for local development and must not be exposed publicly.
- The prototype does not implement user authentication or role-based access control.

---

## Current limitations

StockMitra is a hackathon prototype, not a production retail ERP.

- Uses fictional seeded demonstration data.
- No user authentication or role-based access control.
- No integration with real POS, billing or ERP systems.
- Uses a prototype 15-day target cover policy.
- Supports one open pending recommendation per SKU.
- No multi-destination transfer splitting.
- Voice recognition depends on browser and speech-service availability.
- Explanations are English-only in the current demo.
- No predictive demand forecasting.

## Roadmap

- [ ] Integrate real billing and POS systems
- [ ] Add secure authentication and branch-level permissions
- [ ] Support configurable replenishment policies
- [ ] Add CSV imports from existing retail systems
- [ ] Explore demand forecasting and seasonal analysis
- [ ] Expand multilingual voice and explanation support

---

<div align="center">

**StockMitra: Voice-First Retail Inventory Intelligence**

Built for the Scaler × Wispr Flow Build for Bharat Hackathon 2026.

*Help retailers move the right stock to the right branch.*

</div>
