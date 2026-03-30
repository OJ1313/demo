# Varsha Agro Backend Setup

## Quick Start
```bash
cd backend
npm install
npx prisma db push
npm run dev
```

Backend runs on http://localhost:3001

## Endpoints
- GET /api/sheds
- POST /api/eggs {shedId, date, total, gradeA, mort}
- GET /api/stock/:shedId
- POST /api/deliveries {stockId, customerType, qty}
- GET /api/manure
- POST /api/manure {shedId, date, kg, bags}

Frontend connects via fetch('/api/...')
