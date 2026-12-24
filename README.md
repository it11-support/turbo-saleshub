# Sales Hub TSM Repository

Sales Hub TSM is a Turbo monorepo containing the frontend, backend, shared packages, and utilities for the TSM Sales Hub platform.

## Tech Stack

- Turbo
- pnpm Workspaces
- TypeScript
- React / Next.js
- Express.js
- Prisma

## Code Quality

Code quality is continuously monitored using CodeFactor to help maintain a clean, consistent, and maintainable codebase. 

[![CodeFactor](https://www.codefactor.io/repository/github/it11-support/turbo-saleshub/badge)](https://www.codefactor.io/repository/github/it11-support/turbo-saleshub)

## Getting Started

Install dependencies:

```bash
pnpm install
```

Run all applications:

```bash
pnpm dev
```

Build all packages:

```bash
pnpm build
```

Run lint:

```bash
pnpm lint
```

Run tests:

```bash
pnpm test
```

## Order Portal Integration

Sales Hub TSM integrates with Order Portal to enable sales representatives
to create and monitor customer orders directly from Sales Hub.

### Features

- Customer selection based on the assigned salesperson (SlpCode).
- Product catalog with actual customer prices and price lists.
- Real-time SAP stock and price validation.
- Manual discount and final price adjustment.
- Order creation and order history.
- Sales order status and invoice monitoring.

### Environment Variables

Backend (`apps/backend/.env`):

```env
SALESHUB_INTEGRATION_SECRET=your_shared_integration_secret
```

Frontend (`apps/frontend/.env`):

```env
NEXT_PUBLIC_ORDER_PORTAL_API_URL=http://localhost:3001/api/v1
```

The integration secret must match the configuration on the Order Portal
backend. Never expose the integration secret to the frontend.

### Authentication

Sales Hub communicates with Order Portal using short-lived JWT
integration tokens.

- Algorithm: HS256
- Issuer: `saleshub`
- Audience: `order-portal`
- Token lifetime: 60 seconds
- Authorization: Bearer token
- Customer access: restricted by SlpCode

Supported integration scopes:

- `customers:read`
- `products:read`
- `sap:stock`
- `sap:price`
- `order:create`
- `order:read`

### Order Creation

Orders are submitted to the Order Portal API with the `saleshub` channel.

```json
{
  "channel": "saleshub",
  "cardCode": "C003712",
  "items": [
    {
      "itemCode": "73000168",
      "qty": 2,
      "discountApplied": 0
    }
  ],
  "notes": ""
}
```

Order Portal generates order numbers based on the originating channel:

| Channel | Order Number |
|---|---|
| Order Portal | `ORD-261224-0001` |
| Sales Hub | `ORD-SH-261224-0001` |

### Order Processing Workflow

```mermaid
flowchart TD
    A[Sales Hub] --> B[Order Portal API]
    B --> C[PostgreSQL]
    C --> D[DTW Export Worker]
    D --> E[SAP Business One]
    E --> F[Order Portal Sync]
    F --> C
    C --> G[Order Status and Invoices]
```

Order Portal manages order persistence, DTW export, SAP synchronization,
and customer notifications.

Sales Hub acts as an order entry and monitoring interface.

### Integration Hooks

| Hook | Purpose |
|---|---|
| `useOrderPortal` | Fetch customers, products, stock, prices and orders |
| `useOrderPortalMutation` | Submit requests to Order Portal |

Integration tokens are automatically obtained and refreshed by the
integration hooks when required.

### Related Repositories

- [Order Portal](https://github.com/it11-support/order-portal)
- [Order Portal Sync](https://github.com/it11-support/order-portal-sync)

## Repository Structure

```text
apps/
├── frontend
├── backend

packages/
├── types
```
