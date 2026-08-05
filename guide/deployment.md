---
layout: doc
---

# Deployment Examples

Deploy OpenIdentity-enabled applications across different platforms with production-ready configurations.

## Overview

OpenIdentity SDK works with any modern deployment platform. Choose your stack:

| Platform | Best For | Complexity | Cost |
|----------|----------|------------|------|
| **Vercel** | Next.js apps, edge functions | Low | Free tier |
| **Cloudflare Workers** | Edge computing, global distribution | Low | Free tier |
| **Supabase** | PostgreSQL + Auth + Realtime | Medium | Free tier |
| **MongoDB Atlas** | Document storage, flexible schema | Medium | Free tier |

---

## Vercel Deployment

### Next.js + OpenIdentity SDK

```bash
# Install dependencies
npm install @axiomid/sdk @axiomid/crypto next@latest
```

### `vercel.json` Configuration

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1", "sfo1", "lhr1"],
  "functions": {
    "src/app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "env": {
    "AXIOMID_API_KEY": "@axiomid-api-key",
    "AXIOMID_NETWORK": "mainnet",
    "SOVEREIGN_KEY_SALT": "@sovereign-key-salt",
    "PI_API_KEY": "@pi-api-key"
  }
}
```

### API Route Example (`src/app/api/verify/route.ts`)

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { AxiomSDK } from '@axiomid/sdk'

const sdk = new AxiomSDK({
  network: process.env.AXIOMID_NETWORK || 'mainnet',
  apiKey: process.env.AXIOMID_API_KEY!
})

export async function POST(req: NextRequest) {
  try {
    const { username } = await req.json()
    
    if (!username) {
      return NextResponse.json(
        { error: 'Username required' },
        { status: 400 }
      )
    }

    const passport = await sdk.verifyPassport(username)
    
    return NextResponse.json({
      trustScore: passport.trustScore,
      tier: passport.tier,
      did: passport.did,
      stamps: passport.stamps,
      agent: passport.agent
    })
  } catch (error) {
    console.error('Verification failed:', error)
    return NextResponse.json(
      { error: 'Verification failed' },
      { status: 500 }
    )
  }
}
```

### Edge Middleware (`src/middleware.ts`)

```typescript
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  // Add security headers
  const response = NextResponse.next()
  
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  // CORS for API routes
  if (req.nextUrl.pathname.startsWith('/api/')) {
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }
  
  return response
}

export const config = {
  matcher: ['/api/:path*', '/((?!_next/static|_next/image|favicon.ico).*)']
}
```

### Deploy

```bash
# Connect to Vercel
vercel login
vercel link

# Add environment variables
vercel env add AXIOMID_API_KEY
vercel env add SOVEREIGN_KEY_SALT
vercel env add PI_API_KEY

# Deploy
vercel --prod
```

---

## Cloudflare Workers Deployment

### Setup

```bash
npm install @axiomid/sdk @axiomid/crypto
npm install -D wrangler
```

### `wrangler.toml`

```toml
name = "openidentity-worker"
main = "src/index.ts"
compatibility_date = "2024-01-01"
compatibility_flags = ["nodejs_compat"]

[env.production]
vars = { ENVIRONMENT = "production" }

[env.staging]
vars = { ENVIRONMENT = "staging" }

[[d1_databases]]
binding = "DB"
database_name = "openidentity-db"
database_id = "your-database-id"

[[kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace-id"

[triggers]
crons = ["0 * * * *"]  # Hourly sync
```

### Worker Code (`src/index.ts`)

```typescript
import { AxiomSDK } from '@axiomid/sdk'
import { deriveKeypair } from '@axiomid/crypto'

interface Env {
  AXIOMID_API_KEY: string
  SOVEREIGN_KEY_SALT: string
  PI_API_KEY: string
  DB: D1Database
  CACHE: KVNamespace
}

const sdk = new AxiomSDK({
  network: 'mainnet',
  apiKey: env.AXIOMID_API_KEY
})

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url)
    
    // CORS
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: corsHeaders()
      })
    }

    try {
      // Health check
      if (url.pathname === '/health') {
        return json({ status: 'ok', timestamp: Date.now() })
      }

      // Verify passport
      if (url.pathname === '/api/verify' && req.method === 'POST') {
        const { username } = await req.json()
        const passport = await sdk.verifyPassport(username)
        return json({ passport })
      }

      // Create payment
      if (url.pathname === '/api/payment' && req.method === 'POST') {
        const body = await req.json()
        const payment = await sdk.createPayment({
          amount: body.amount,
          currency: 'PI',
          recipient: body.recipient,
          memo: body.memo
        })
        return json({ payment })
      }

      // Resolve DID
      if (url.pathname.startsWith('/api/did/')) {
        const did = url.pathname.replace('/api/did/', '')
        const doc = await sdk.resolveDID(did)
        return json({ didDocument: doc })
      }

      // Get trust score
      if (url.pathname.startsWith('/api/trust/')) {
        const did = url.pathname.replace('/api/trust/', '')
        const trust = await sdk.getTrustScore(did)
        return json({ trust })
      }

      return new Response('Not Found', { status: 404 })
    } catch (error) {
      console.error('Worker error:', error)
      return json({ error: 'Internal server error' }, 500)
    }
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() }
  })
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  }
}
```

### Durable Object for Rate Limiting (`src/rate-limiter.ts`)

```typescript
export class RateLimiter {
  state: DurableObjectState
  env: Env

  constructor(state: DurableObjectState, env: Env) {
    this.state = state
    this.env = env
  }

  async fetch(req: Request): Promise<Response> {
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown'
    const key = `ratelimit:${ip}`
    
    const current = await this.state.storage.get<number>(key) || 0
    const limit = 100 // requests per minute
    
    if (current >= limit) {
      return new Response('Rate limited', { status: 429 })
    }
    
    await this.state.storage.put(key, current + 1, { expirationTtl: 60 })
    
    return new Response(JSON.stringify({ remaining: limit - current - 1 }), {
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
```

### Deploy

```bash
# Login
wrangler login

# Create D1 database
wrangler d1 create openidentity-db

# Create KV namespace
wrangler kv:namespace create CACHE

# Update wrangler.toml with IDs, then deploy
wrangler deploy --env production
```

---

## Supabase Deployment

### Database Schema

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pi_username TEXT UNIQUE NOT NULL,
  did TEXT UNIQUE NOT NULL,
  wallet_address TEXT,
  trust_score INTEGER DEFAULT 0,
  tier TEXT DEFAULT 'Visitor',
  xp INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stamps table
CREATE TABLE stamps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  stamp_type TEXT NOT NULL,
  stamp_data JSONB,
  xp_awarded INTEGER DEFAULT 0,
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  tx_hash TEXT
);

-- Payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(20, 8) NOT NULL,
  currency TEXT DEFAULT 'PI',
  status TEXT DEFAULT 'pending',
  tx_hash TEXT,
  approval_url TEXT,
  memo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Trust history
CREATE TABLE trust_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  tier TEXT NOT NULL,
  xp INTEGER NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_pi_username ON users(pi_username);
CREATE INDEX idx_users_did ON users(did);
CREATE INDEX idx_stamps_user_id ON stamps(user_id);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_trust_history_user_id ON trust_history(user_id);
```

### Supabase Client (`lib/supabase.ts`)

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false
  }
})

// Type-safe database helpers
export async function getUserByDID(did: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('did', did)
    .single()
  
  if (error) throw error
  return data
}

export async function recordPayment(payment: {
  user_id: string
  amount: number
  currency: string
  status: string
  tx_hash?: string
  approval_url?: string
  memo?: string
}) {
  const { data, error } = await supabase
    .from('payments')
    .insert(payment)
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function updateTrustScore(userId: string, score: number, tier: string, xp: number) {
  const { error } = await supabase
    .from('users')
    .update({ trust_score: score, tier, xp, updated_at: new Date().toISOString() })
    .eq('id', userId)
  
  if (error) throw error
  
  // Record history
  await supabase
    .from('trust_history')
    .insert({ user_id: userId, score, tier, xp })
}

export async function getTrustHistory(userId: string, limit = 100) {
  const { data, error } = await supabase
    .from('trust_history')
    .select('*')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false })
    .limit(limit)
  
  if (error) throw error
  return data
}
```

### Edge Functions (`supabase/functions/verify-passport/index.ts`)

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { AxiomSDK } from 'npm:@axiomid/sdk'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { username } = await req.json()
    
    const sdk = new AxiomSDK({
      network: 'mainnet',
      apiKey: Deno.env.get('AXIOMID_API_KEY')!
    })

    const passport = await sdk.verifyPassport(username)
    
    return new Response(
      JSON.stringify({ passport }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

### Deploy

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-ref

# Push migrations
supabase db push

# Deploy edge functions
supabase functions deploy verify-passport

# Set secrets
supabase secrets set AXIOMID_API_KEY=your-key
supabase secrets set SOVEREIGN_KEY_SALT=your-salt
```

---

## MongoDB Atlas Deployment

### Connection Setup

```typescript
// lib/mongodb.ts
import { MongoClient, Db, Collection } from 'mongodb'

const uri = process.env.MONGODB_URI!
const dbName = process.env.MONGODB_DB || 'openidentity'

let client: MongoClient
let db: Db

export async function connectDB(): Promise<Db> {
  if (db) return db
  
  client = new MongoClient(uri, {
    maxPoolSize: 10,
    minPoolSize: 2,
  })
  
  await client.connect()
  db = client.db(dbName)
  
  // Create indexes
  await createIndexes(db)
  
  return db
}

async function createIndexes(db: Db) {
  await db.collection('users').createIndex({ piUsername: 1 }, { unique: true })
  await db.collection('users').createIndex({ did: 1 }, { unique: true })
  await db.collection('stamps').createIndex({ userId: 1 })
  await db.collection('payments').createIndex({ userId: 1 })
  await db.collection('trustHistory').createIndex({ userId: 1, recordedAt: -1 })
}

export async function getCollection<T>(name: string): Promise<Collection<T>> {
  const db = await connectDB()
  return db.collection<T>(name)
}
```

### Models

```typescript
// models/User.ts
export interface User {
  _id?: string
  piUsername: string
  did: string
  walletAddress?: string
  trustScore: number
  tier: 'Visitor' | 'Citizen' | 'Validator' | 'Sovereign'
  xp: number
  createdAt: Date
  updatedAt: Date
}

// models/Stamp.ts
export interface Stamp {
  _id?: string
  userId: string
  stampType: string
  stampData: Record<string, unknown>
  xpAwarded: number
  verifiedAt: Date
  txHash?: string
}

// models/Payment.ts
export interface Payment {
  _id?: string
  userId: string
  amount: number
  currency: 'PI'
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  txHash?: string
  approvalUrl?: string
  memo?: string
  createdAt: Date
  completedAt?: Date
}
```

### Repository Pattern

```typescript
// repositories/UserRepository.ts
import { getCollection } from '../lib/mongodb'
import { User } from '../models/User'
import { ObjectId } from 'mongodb'

export class UserRepository {
  private async getCol() {
    return getCollection<User>('users')
  }

  async findByDID(did: string): Promise<User | null> {
    const col = await this.getCol()
    return col.findOne({ did })
  }

  async findByPiUsername(username: string): Promise<User | null> {
    const col = await this.getCol()
    return col.findOne({ piUsername: username })
  }

  async create(user: Omit<User, '_id'>): Promise<User> {
    const col = await this.getCol()
    const result = await col.insertOne({
      ...user,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return { ...user, _id: result.insertedId.toString() }
  }

  async updateTrustScore(did: string, trustScore: number, tier: string, xp: number): Promise<void> {
    const col = await this.getCol()
    await col.updateOne(
      { did },
      { 
        $set: { 
          trustScore, 
          tier, 
          xp, 
          updatedAt: new Date() 
        } 
      }
    )
    // Record history
    await this.recordTrustHistory(did, trustScore, tier, xp)
  }

  private async recordTrustHistory(did: string, score: number, tier: string, xp: number): Promise<void> {
    const col = await getCollection('trustHistory')
    await col.insertOne({
      userDid: did,
      score,
      tier,
      xp,
      recordedAt: new Date()
    })
  }
}
```

### API Routes (Next.js)

```typescript
// src/app/api/users/[did]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/repositories/UserRepository'
import { AxiomSDK } from '@axiomid/sdk'

const userRepo = new UserRepository()
const sdk = new AxiomSDK({
  network: 'mainnet',
  apiKey: process.env.AXIOMID_API_KEY!
})

export async function GET(
  req: NextRequest,
  { params }: { params: { did: string } }
) {
  try {
    const user = await userRepo.findByDID(params.did)
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    
    return NextResponse.json({ user })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { did: string } }
) {
  try {
    const body = await req.json()
    
    if (body.action === 'sync_trust') {
      const passport = await sdk.verifyPassport(body.username)
      await userRepo.updateTrustScore(
        params.did,
        passport.trustScore,
        passport.tier,
        passport.xp
      )
      return NextResponse.json({ success: true, trustScore: passport.trustScore })
    }
    
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}
```

### Deploy to Atlas

```bash
# 1. Create MongoDB Atlas cluster (free M0 tier)
# 2. Get connection string
# 3. Add to environment variables
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/openidentity
MONGODB_DB=openidentity

# 4. Deploy with your preferred platform (Vercel, Railway, Render, etc.)
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `AXIOMID_API_KEY` | Yes | AxiomID API key from dashboard |
| `AXIOMID_NETWORK` | No | `mainnet` or `testnet` (default: mainnet) |
| `SOVEREIGN_KEY_SALT` | Yes | HMAC salt for key derivation |
| `PI_API_KEY` | Yes | Pi Network API key |
| `NEXT_PUBLIC_SUPABASE_URL` | For Supabase | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Supabase | Supabase anon key |
| `MONGODB_URI` | For MongoDB | MongoDB Atlas connection string |
| `MONGODB_DB` | For MongoDB | Database name |

---

## Quick Comparison

| Feature | Vercel | Cloudflare | Supabase | MongoDB |
|---------|--------|------------|----------|---------|
| **Edge Functions** | ✅ | ✅ | ✅ | ❌ |
| **Database** | ❌ | D1/KV | PostgreSQL | MongoDB |
| **Auth** | NextAuth | Custom | Built-in | Custom |
| **Realtime** | ❌ | ❌ | ✅ | Change Streams |
| **Free Tier** | Generous | Generous | Generous | M0 Free |
| **Global CDN** | ✅ | ✅ | ✅ | Atlas |
| **TypeScript** | ✅ | ✅ | ✅ | ✅ |

---

## Next Steps

- [API Reference](/reference/api-reference) — Complete API documentation
- [SDK Setup](/guide/guides/sdk-setup) — Client integration guide
- [Pi KYC Integration](/guide/guides/pi-kyc.md) — Identity verification
- [Trust Score](/guide/guides/trust-score.md) — Understanding trust metrics

---

*Need help? Join our [Discord](https://discord.gg/axiomid) or check the [GitHub repo](https://github.com/pai-universe/openidentity).*