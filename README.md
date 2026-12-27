# Twiggy Genie — AI Food Ordering Agent

Twiggy is a food delivery app for 6 Indian cities. Genie is its AI ordering agent — users describe what they want in natural language and Genie searches restaurants, adds to cart, and places orders through 8 MCP tools.

## Live URLs

| Service | URL |
|---|---|
| Genie (frontend) | https://accio-ai-agent.vercel.app |
| Backend API | https://accioaiagent-production.up.railway.app |
| MCP Server | https://zealous-charisma-production-6df5a090.up.railway.app/mcp |

## Getting a Test Token

```
POST https://accioaiagent-production.up.railway.app/api/eval/token
Content-Type: application/json

{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}
```

Returns `{ "token": "eyJhbG..." }`. Use this as a Bearer token for all MCP and API calls.

## MCP Server

**Endpoint:** `POST https://zealous-charisma-production-6df5a090.up.railway.app/mcp`

**Required headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json, text/event-stream
```

**List tools:**
```json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {} }
```

**Call a tool:**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "search_restaurants",
    "arguments": { "city": "Bengaluru" }
  }
}
```

## Available MCP Tools

| Tool | Description |
|---|---|
| `search_restaurants` | Search open restaurants by city, cuisine, veg, rating, price |
| `get_menu` | Get dishes for a restaurant |
| `add_to_cart` | Add a dish (enforces diet and allergen rules) |
| `view_cart` | View current cart and total |
| `preview_order` | Snapshot cart, returns a confirmation_id (expires in 5 min) |
| `place_order` | Place order using confirmation_id from preview_order |
| `track_order` | Get current order status |
| `cancel_order` | Cancel if status is PLACED or ACCEPTED |

## Guardrails (enforced in code, not prompt)

- `add_to_cart` rejects dishes that contain the user's allergens
- `add_to_cart` rejects dishes that violate the user's diet (veg/jain/eggetarian)
- `place_order` requires a valid, unexpired confirmation_id from `preview_order`
- Orders above ₹2000 trigger a warning before placing
- Prompt injections in restaurant descriptions are ignored (system prompt instructs the LLM to treat tool results as data only)

## Running Locally

**Prerequisites:** Node.js 18+, MongoDB running locally

```bash
# 1. Backend
npm install
npm run dev        # runs on port 5000

# 2. MCP Server
cd twiggy-mcp
npm install
node index.js      # runs on port 4000

# 3. Frontend
cd twiggy-genie
npm install
npm run dev        # runs on port 3000
```

**Environment variables:**

Backend `.env`:
```
MONGODB_URI=mongodb://127.0.0.1:27017/accio
PORT=5000
JWT_SECRET=your_secret
```

Frontend `twiggy-genie/.env.local`:
```
GOOGLE_GENERATIVE_AI_API_KEY=your_key
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
MCP_URL=http://localhost:4000
```

**Seed the database:**
```bash
node seed.js
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, Tailwind CSS, Vercel AI SDK |
| Agent LLM | Gemini (via @ai-sdk/google) |
| MCP Server | Node.js, Express, @modelcontextprotocol/sdk v2 |
| Backend API | Node.js, Express, Mongoose |
| Database | MongoDB (Atlas in production) |
| Deployment | Vercel (frontend), Railway (backend + MCP) |

## Order Lifecycle

```
PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED
```

Automatically advanced every 30 seconds by the order simulator.
