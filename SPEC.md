# Shark Tank Arena (PS 09) — Frozen Team Contract

## 1. API Response Envelope (/api/v1)
- Success: { "success": true, "data": <payload>, "message": "optional" }
- Error: { "success": false, "error": { "code": "ERROR_CODE", "message": "Readable text", "details": [] } }
- Auth Header: Authorization: Bearer <accessToken>

## 2. Pitch Phases (Server-Controlled State Machine)
LOBBY -> PITCH -> QNA -> OFFERS -> NEGOTIATION -> DEAL | NO_DEAL -> CLOSED

## 3. Core Rules
- Founder minimum retained stake: 51% (0 < equityPct <= 49).
- Offer types: EQUITY | DEBT | ROYALTY | MIXED.
- privateEval and shark budgetLeft are NEVER emitted to founder or audience sockets.
