# PROMPTS.md — Key AI Coding Prompts Log

## Prompt 1 — Backend Foundation, Mongoose Models, Auth, Startup APIs & Seed Script (Member A)
**Prompt:**
> Act as a senior MERN backend engineer. Implement the complete Platform Foundation, Auth, Models, Startup/Deck Upload APIs, and Seed Script for "Shark Tank Arena (PS 09)" inside the existing `server/` directory using ES Modules, Mongoose, Zod, bcryptjs, jsonwebtoken, and multer. Create all 7 Mongoose models (`User`, `Startup`, `Shark`, `Event`, `Pitch`, `Poll`, `Scorecard`), Zod validation and JWT RBAC middlewares, `/api/v1/auth` and `/api/v1/startups` routes (with 15MB PDF limit and `0 < equityPct <= 49` rule), and an idempotent `scripts/seed.js` with 5 fictional sharks, demo users, and 3 completed pitches.

**Outcome:** Generated all 7 Mongoose schemas, JWT authentication & role-based middlewares, Founder startup/deck upload endpoints, and the demo database seeder.

