 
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

</div>

---

> **Core principle:** AI and command interpretation help understand the owner's intent. Deterministic SQL calculates safe inventory quantities. PostgreSQL executes and records every approved stock movement.

## Overview

### The problem

Multi-branch retailers often face two problems simultaneously:

- **Excess inventory:** Stock sits idle in one branch, blocking working capital.
- **Stockouts:** Another branch runs short of the same product and potentially loses sales.

Without a reliable view of inventory across branches, owners may make transfer decisions using incomplete information.

### The solution

StockMitra is a centralized, voice-first inventory intelligence workspace for multi-branch retailers.

An owner can describe a stock transfer using a natural-language command. StockMitra then:

1. Identifies the product and the source and destination branches.
2. Evaluates inventory, reservations, sales and pending transfers.
3. Calculates a safe transfer quantity using centralized PostgreSQL logic.
4. Presents a recommendation with its calculation.
5. Waits for the owner's explicit approval.
6. Updates inventory and records the movement in an audit ledger.

**A recommendation never moves stock automatically. The owner remains in control.**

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
| **2. Understand** | The frontend command parser identifies the product and branches from the supported command patterns. |
| **3. Calculate** | PostgreSQL metrics determine available stock, inventory floors, transferable quantity and unmet demand. |
| **4. Recommend** | StockMitra presents a pending transfer recommendation. |
| **5. Approve or reject** | The owner explicitly decides whether the transfer should proceed. |
| **6. Record** | An approved transfer updates inventory and creates corresponding audit records in a database transaction. |

## Key features

| Feature | Description |
|---|---|
| **Inventory dashboard** | View inventory value, blocked capital, low-stock positions and pending transfers. |
| **Branch overview** | Compare inventory health and stock distribution across five branches. |
| **Inventory management** | Search, filter and inspect inventory by branch and stock status. |
| **Transfer recommendations** | Calculate safe transfers using available stock and unmet demand. |
| **Approval workflow** | Require explicit owner approval before inventory changes. |
| **Dead and excess stock visibility** | Identify stock that may be tying up working capital. |
| **Movement history** | Inspect stock movements with before-and-after quantities. |
| **Voice and text input** | Use supported browser voice input, Wispr Flow dictation or plain text. |
| **Docker setup** | Run the application locally without mandatory external API keys. |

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

## Architecture

```text
                    RETAIL OWNER
                         |
                  Voice / Text Input
                         |
                         v
                 REACT + VITE CLIENT
                 - Dashboard
                 - Inventory
                 - Branches
                 - Transfers
                 - Activity
                 - Command Parser
                         |
                    REST API
                         |
                         v
                  EXPRESS BACKEND
                 - Route handlers
                 - Service layer
                 - Transfer validation
                 - Transaction management
                         |
                         v
                   POSTGRESQL 16
                 - Branches
                 - Products
                 - Inventory
                 - Sales
                 - Stock transfers
                 - Stock movements
```

### Inventory calculation

A centralized PostgreSQL metrics function is the single source of truth for inventory calculations. The backend uses these metrics rather than duplicating calculation formulas across services.

**Core formulas**

```text
available_stock = MAX(0, on_hand - reserved)

demand_cover = CEIL(sales_30d * cover_days / 30)

effective_floor = MAX(safety_stock, demand_cover)

target_stock = MAX(safety_stock, demand_cover)

transferable = MAX(
    0,
    available_stock - effective_floor - pending_out
)

unmet_demand = MAX(
    0,
    target_stock - (available_stock + pending_in)
)

transfer_qty = MIN(
    source.transferable,
    destination.unmet_demand
)
```

The default target cover period is **15 days**.

This is a prototype demonstration policy, not a universal retail standard. Stock quantities use integer ceiling calculations to avoid floating-point rounding errors.

### Approval and audit integrity

A recommendation does not directly modify inventory.

When an owner approves a pending transfer, the backend:

1. Starts a PostgreSQL transaction.
2. Locks the transfer and relevant inventory records.
3. Revalidates source availability and destination demand.
4. Updates source and destination inventory.
5. Records outgoing and incoming stock movements.
6. Marks the transfer as approved.
7. Commits the transaction.

If validation fails, the transaction is rolled back. A stale recommendation cannot silently move stock.

The movement ledger records quantity changes along with the on-hand quantities before and after each movement.

## Quick start

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Docker Compose.
- Git.

### 1. Clone the repository

```bash
git clone <YOUR_PUBLIC_GITHUB_REPOSITORY_URL>
cd stockmitra
```

Replace the repository URL with your actual public GitHub repository URL.

### 2. Start the application

```bash
docker compose up --build -d
```

This starts:

- PostgreSQL 16
- Express backend
- React/Vite frontend

The database schema and seed data are initialized automatically when PostgreSQL creates a new, empty data volume.

### 3. Open StockMitra

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5432` |

### 4. View application logs

```bash
docker compose logs -f
```

### 5. Stop the application

```bash
docker compose down
```

This stops and removes the containers while preserving the PostgreSQL data volume.

### 6. Reset demo data

> **Warning:** This deletes the PostgreSQL volume, including all transfer history and movement records. Use only when you want to restore the original seeded demo environment.

```bash
docker compose down -v
docker compose up --build -d
```

The database will be recreated from the schema and seed SQL files.

## Try it

1. Open the application at http://localhost:5173.
2. Navigate to the Overview page.
3. Enter a supported transfer command, for example:

   `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.`

4. Click **Analyze command**.
5. Review the recommendation and its calculation.
6. Approve or reject the recommendation.
7. Open **Activity** to inspect the resulting stock movements and before-and-after quantities.

### Example commands

The command parser is designed for supported English, Hindi and Telugu command patterns.

| Language | Example |
|---|---|
| English | `Transfer Red Kanjivaram Saree from Hyderabad to Vijayawada.` |
| Hindi (Romanized) | `Hyderabad se Vijayawada mein Red Kanjivaram Saree bhejo.` |
| Telugu (Romanized) | `Hyderabad nundi Vijayawada ki Red Kanjivaram Saree pampinchandi.` |

Voice recognition depends on browser support and available speech services. Plain-text input is available as a fallback. The current demo's explanations are in English.

## REST API reference

All endpoints use the `/api` prefix.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | API and database health |
| `GET` | `/dashboard` | Dashboard metrics |
| `GET` | `/inventory` | Searchable and filterable inventory |
| `GET` | `/branches` | Branch inventory summaries |
| `GET` | `/transfers` | Transfer history |
| `POST` | `/transfers` | Create a transfer recommendation |
| `POST` | `/transfers/:id/approve` | Approve a pending transfer |
| `POST` | `/transfers/:id/reject` | Reject a pending transfer |
| `GET` | `/activity` | Stock movement audit history |

### Example requests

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

The API returns structured JSON responses. Error responses include descriptive error information and appropriate HTTP status codes.

## Project structure

```text
stockmitra/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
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
├── docker-compose.yml
└── README.md
```

## Running tests

### Backend tests

```bash
cd server
npm install
npm test
```

The backend uses Node.js's built-in test runner.

### Frontend build and lint

```bash
cd client
npm install
npm run build
npm run lint
```

## Security and configuration

- Docker Compose contains simple development database credentials for local demonstration. They are not production secrets and must not be reused in a real deployment.
- The core workflow does not require a Gemini API key or another paid external API.
- The PostgreSQL service is intended for local development and should not be exposed publicly.
- The current prototype does not implement user authentication or role-based access control.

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

- [ ] Integrate real billing and POS systems.
- [ ] Add secure authentication and branch-level permissions.
- [ ] Support configurable replenishment policies.
- [ ] Add CSV imports from existing retail systems.
- [ ] Explore demand forecasting and seasonal analysis.
- [ ] Expand multilingual voice and explanation support.

---

<div align="center">

**StockMitra — Voice-First Retail Inventory Intelligence**

Built for the Scaler × Wispr Flow Build for Bharat Hackathon 2026.

*Help retailers move the right stock to the right branch.*

</div>
