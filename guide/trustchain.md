---
layout: doc
---

# TrustChain ⛓

**Immutable Audit Trail for the Agent Economy**

TrustChain is an **append-only hash chain** that provides cryptographically verifiable, tamper-evident audit trails for all agent actions. Every action — from identity creation to payments, skill execution to trust updates — is recorded as a signed, chained entry creating an immutable history.

> **Core Principle**: "What is written cannot be unwritten. What is signed cannot be denied."

---

## Overview 📋

```
┌─────────────────────────────────────────────────────────────────┐
│                    TRUSTCHAIN ARCHITECTURE                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐           │
│  │   ACTION    │   │   ACTION    │   │   ACTION    │           │
│  │  (Payment)  │   │ (Identity)  │   │  (Skill)    │           │
│  └──────┬──────┘   └──────┬──────┘   └──────┬──────┘           │
│         │                 │                 │                   │
│         ▼                 ▼                 ▼                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              TRUSTCHAIN ENTRY                            │   │
│  │  ┌──────┐ ┌────────┐ ┌────────┐ ┌───────┐ ┌─────────┐   │   │
│  │  │ 🔢 # │ │ 🔗Prev │ │ 📦Data │ │ ⏰Time│ │ 🔐Sig   │   │   │
│  │  └──────┘ └────────┘ └────────┘ └───────┘ └─────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
│         │                 │                 │                   │
│         ▼                 ▼                 ▼                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              MERKLE TREE (for anchoring)                 │   │
│  │        🌳 Root = MerkleRoot(entry1...entryN)             │   │
│  └─────────────────────────────────────────────────────────┘   │
│         │                                                      │
│         ▼                                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              PI NETWORK ANCHOR                            │   │
│  │        ⛓ BlockHeight + TxHash + Timestamp                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Core Concepts ⚙️

### Chain Structure 🔗

Each entry cryptographically links to its predecessor:

```
Entry N (Latest)
│
├── 🔢 index: 1,247                    // Sequential position
├── 🔐 hash: "0xabc123..."             // blake3(index + prevHash + payload + timestamp + nonce)
├── 🔗 prevHash: "0xdef456..."         // Hash of Entry N-1
├── 📦 payload: {                       // Action data
│     action: "payment_sent",
│     actor: "did:agent:pi:alice",
│     target: "did:agent:pi:bob",
│     data: { amount: 10, currency: "PI", memo: "API access" }
│   }
├── ⏰ timestamp: 1703123456789        // Unix ms (validated ±5min)
├── 🔢 nonce: 42,156                   // PoW nonce (optional)
├── ✍️ signature: "MEUCIQD..."         // Ed25519(signer, hash)
└── 👤 signer: "did:agent:pi:alice"    // DID of actor
     │
     ▼
Entry N-1
     │
     ▼
... (Genesis = 0x00...00)
```

### Entry TypeScript Interface 📝

```typescript
// ═══════════════════════════════════════════════════════════════
// CORE ENTRY STRUCTURE
// ═══════════════════════════════════════════════════════════════

interface TrustChainEntry {
  // ─── Chain Position ───
  index: number;                    // 🔢 Sequential index (1, 2, 3...)
  hash: string;                     // 🔐 blake3 hash of this entry (hex)
  prevHash: string;                 // 🔗 Hash of previous entry
  
  // ─── Action Data ───
  payload: TrustChainPayload;       // 📦 The action performed
  
  // ─── Cryptographic Proof ───
  timestamp: number;                // ⏰ Unix milliseconds
  nonce: number;                    // 🔢 PoW nonce (0 if not required)
  signature: string;                // ✍️ Ed25519 signature over hash
  signer: string;                   // 👤 DID of signing identity
  
  // ─── Anchoring (Optional) ───
  anchor?: AnchorProof;             // ⛓ Pi Network anchor
}

// ═══════════════════════════════════════════════════════════════
// PAYLOAD STRUCTURE
// ═══════════════════════════════════════════════════════════════

interface TrustChainPayload {
  // ─── Action Classification ───
  action: TrustAction;              // 🏷️ Type of action
  actor: string;                    // 👤 DID of actor
  target?: string;                  // 🎯 Target DID (if applicable)
  
  // ─── Action Data ───
  data: Record<string, unknown>;    // 📦 Action-specific data
  
  // ─── Metadata ───
  metadata?: {
    sessionId?: string;             // 🔗 Session correlation
    correlationId?: string;         // 🔗 Cross-system correlation
    tags?: string[];                // 🏷️ Filterable tags
    priority?: 'low' | 'normal' | 'high' | 'critical';
    ttl?: number;                   // ⏰ Retention hint (hours)
  };
}

// ─── Action Types ───
type TrustAction =
  // Identity
  | 'identity_created'              // ✨ New agent identity
  | 'identity_updated'              // 🔄 Key rotation, metadata
  | 'identity_deactivated'          // 🗑️ Identity revoked
  | 'key_rotated'                   // 🔄 Verification keys rotated
  
  // Trust & Reputation
  | 'stamp_claimed'                 // 🏅 Trust stamp earned
  | 'trust_score_updated'           // 📊 Trust score changed
  | 'tier_changed'                  // ⬆️⬇️ Tier promotion/demotion
  | 'xp_earned'                     // ⭐ XP awarded
  
  // Commerce (ACP)
  | 'payment_sent'                  // 💸 Payment initiated
  | 'payment_received'              // 💰 Payment received
  | 'escrow_created'                // 🔐 Funds locked
  | 'escrow_released'               // ✅ Funds released
  | 'escrow_disputed'               // ⚖️ Dispute raised
  | 'quote_requested'               // 📋 Quote requested
  | 'quote_provided'                // 💲 Quote given
  
  // Skills & Discovery (ADP)
  | 'skill_published'               // 📝 Skill listed
  | 'skill_updated'                 // 🔄 Skill modified
  | 'skill_invoked'                 // ⚡ Skill executed
  | 'capability_broadcast'          // 📢 ADP broadcast
  | 'capability_discovered'         // 🔍 Capability found
  | 'delegation_granted'            // 🤲 Permission delegated
  | 'delegation_revoked'            // 🚫 Permission revoked
  
  // Verification & Credentials
  | 'credential_issued'             // 📜 VC issued
  | 'credential_verified'           // ✅ VC verified
  | 'credential_revoked'            // 🚫 VC revoked
  | 'kya_completed'                 // ✅ KYA passed
  | 'kyc_completed';                // ✅ KYC passed
```

---

## Hash Chain Mechanics ⚙️

### Hash Calculation 🔐

```typescript
import { blake3 } from '@noble/hashes/blake3';

function computeEntryHash(entry: TrustChainEntry): string {
  // Canonical serialization for deterministic hashing
  const canonical = {
    index: entry.index,
    prevHash: entry.prevHash,
    payload: entry.payload,
    timestamp: entry.timestamp,
    nonce: entry.nonce
  };
  
  // Deterministic JSON (sorted keys, no whitespace)
  const data = JSON.stringify(canonical, Object.keys(canonical).sort());
  
  // Blake3 - fast, secure, 256-bit
  const hash = blake3(Buffer.from(data));
  
  return '0x' + Buffer.from(hash).toString('hex');
}

// Verify hash matches
function verifyHash(entry: TrustChainEntry): boolean {
  return computeEntryHash(entry) === entry.hash;
}
```

### Proof of Work (High-Value Entries) ⛏️

```typescript
interface PoWConfig {
  difficulty: number;      // Leading zero bits required
  maxNonce: number;        // Search limit
  timeout: number;         // Max mining time (ms)
}

const DEFAULT_POW_CONFIG: PoWConfig = {
  difficulty: 16,           // ~65K attempts
  maxNonce: 1_000_000,
  timeout: 5000
};

async function mineNonce(
  entry: Omit<TrustChainEntry, 'nonce' | 'hash'>,
  config: PoWConfig = DEFAULT_POW_CONFIG
): Promise<{ nonce: number; hash: string }> {
  const start = Date.now();
  let nonce = 0;
  const targetPrefix = '0'.repeat(Math.ceil(config.difficulty / 4));
  
  while (nonce < config.maxNonce && (Date.now() - start) < config.timeout) {
    const candidate = { ...entry, nonce };
    const hash = computeEntryHash(candidate as TrustChainEntry);
    
    if (hash.startsWith(targetPrefix)) {
      return { nonce, hash };
    }
    nonce++;
  }
  
  // Fallback: return best effort
  return { nonce: 0, hash: computeEntryHash({ ...entry, nonce: 0 }) };
}

// When PoW is required:
const HIGH_VALUE_ACTIONS: TrustAction[] = [
  'payment_sent',
  'escrow_created', 
  'identity_deactivated',
  'credential_revoked',
  'key_rotated'
];

function requiresPoW(action: TrustAction): boolean {
  return HIGH_VALUE_ACTIONS.includes(action);
}
```

### Hash Algorithm Comparison 📊

| Algorithm | Speed | Security | Output | Used For |
|-----------|-------|----------|--------|----------|
| **Blake3** | ⚡ Fastest | 256-bit | 32 bytes | **Primary** |
| SHA-256 | Fast | 256-bit | 32 bytes | Fallback |
| SHA-3 | Medium | 256-bit | 32 bytes | Future-proof |

**Why Blake3?**
- 🚀 3-5x faster than SHA-256
- 🔒 256-bit security
- 🌳 Native tree hashing (Merkle)
- 📦 SIMD optimized

---

## Verification System ✅

### Single Entry Verification 🔍

```typescript
interface VerificationResult {
  valid: boolean;
  checks: {
    hashMatch: boolean;           // 🔐 Hash integrity
    prevHashMatch: boolean;       // 🔗 Chain continuity
    signatureValid: boolean;      // ✍️ Ed25519 signature
    timestampValid: boolean;      // ⏰ Clock skew check
    anchorValid: boolean;         // ⛓ Pi Network anchor
    powValid: boolean;            // ⛏️ PoW difficulty (if required)
  };
  errors: string[];
}

async function verifyEntry(
  entry: TrustChainEntry,
  prevHash: string,
  options: VerifyOptions = {}
): Promise<VerificationResult> {
  const errors: string[] = [];
  const checks = {
    hashMatch: false,
    prevHashMatch: false,
    signatureValid: false,
    timestampValid: false,
    anchorValid: false,
    powValid: false
  };

  // 1. 🔗 Chain Continuity
  checks.prevHashMatch = entry.prevHash === prevHash;
  if (!checks.prevHashMatch) {
    errors.push(`PREV_HASH_MISMATCH: expected ${prevHash}, got ${entry.prevHash}`);
  }

  // 2. 🔐 Hash Integrity
  const computedHash = computeEntryHash(entry);
  checks.hashMatch = computedHash === entry.hash;
  if (!checks.hashMatch) {
    errors.push(`HASH_MISMATCH: computed ${computedHash}, stored ${entry.hash}`);
  }

  // 3. ✍️ Signature Verification
  const message = computeEntryHash(entry); // Sign the hash
  const signerDoc = await resolveDID(entry.signer);
  const pubKey = extractVerificationKey(signerDoc);
  
  checks.signatureValid = await verifyEd25519(
    pubKey,
    entry.signature,
    message
  );
  if (!checks.signatureValid) {
    errors.push(`SIGNATURE_INVALID: signer ${entry.signer}`);
  }

  // 4. ⏰ Timestamp Validation (±5 min clock skew)
  const now = Date.now();
  const skew = Math.abs(now - entry.timestamp);
  const MAX_SKEW = 5 * 60 * 1000; // 5 minutes
  
  checks.timestampValid = skew <= MAX_SKEW;
  if (!checks.timestampValid) {
    errors.push(`TIMESTAMP_SKEW: ${skew}ms > ${MAX_SKEW}ms`);
  }

  // 5. ⛏️ PoW Validation (if required)
  if (requiresPoW(entry.payload.action)) {
    const hash = entry.hash;
    const difficulty = 16;
    const targetPrefix = '0'.repeat(Math.ceil(difficulty / 4));
    checks.powValid = hash.startsWith(targetPrefix);
    if (!checks.powValid) {
      errors.push(`POW_INVALID: hash ${hash} doesn't meet difficulty ${difficulty}`);
    }
  } else {
    checks.powValid = true; // Not required
  }

  // 6. ⛓ Anchor Validation (if present)
  if (entry.anchor) {
    checks.anchorValid = await verifyAnchor(entry.anchor, entry.hash);
    if (!checks.anchorValid) {
      errors.push(`ANCHOR_INVALID: anchor proof failed`);
    }
  } else {
    checks.anchorValid = true; // Not anchored yet
  }

  return {
    valid: Object.values(checks).every(v => v),
    checks,
    errors
  };
}
```

### Full Chain Verification 🔄

```typescript
async function verifyChain(
  entries: TrustChainEntry[],
  options: {
    startIndex?: number;
    endIndex?: number;
    verifyAnchors?: boolean;
    parallel?: boolean;
  } = {}
): Promise<{ valid: boolean; results: VerificationResult[]; stats: ChainStats }> {
  
  const results: VerificationResult[] = [];
  let prevHash = '0x' + '0'.repeat(64); // Genesis
  
  const chain = options.endIndex 
    ? entries.slice(options.startIndex, options.endIndex)
    : entries;
  
  // Parallel verification for performance
  if (options.parallel && chain.length > 100) {
    const chunks = chunkArray(chain, 100);
    for (const chunk of chunks) {
      const chunkResults = await Promise.all(
        chunk.map((entry, i) => verifyEntry(entry, prevHash))
      );
      results.push(...chunkResults);
      prevHash = chunk[chunk.length - 1].hash;
    }
  } else {
    for (const entry of chain) {
      const result = await verifyEntry(entry, prevHash);
      results.push(result);
      prevHash = entry.hash;
      
      // Early exit on failure
      if (!result.valid && options.verifyAnchors) break;
    }
  }

  const stats = calculateChainStats(chain, results);
  
  return {
    valid: results.every(r => r.valid),
    results,
    stats
  };
}

interface ChainStats {
  totalEntries: number;
  validEntries: number;
  invalidEntries: number;
  anchoredEntries: number;
  powEntries: number;
  timeSpan: { start: number; end: number };
  actionsBreakdown: Record<TrustAction, number>;
  uniqueActors: number;
}
```

---

## Anchoring to Pi Network ⛓

### Anchor Structure 🔗

```typescript
interface AnchorProof {
  // ─── Anchor Data ───
  chainHash: string;          // 🔐 Hash of chain head
  chainLength: number;        // 📏 Total entries
  merkleRoot: string;         // 🌳 Merkle root of batch
  timestamp: number;          // ⏰ Anchor timestamp
  
  // ─── Pi Network Proof ───
  blockHeight: number;        // 📦 Pi block number
  txHash: string;             // 🔗 Pi transaction hash
  confirmations: number;      // ✅ Block confirmations
  
  // ─── Verification ───
  proof: string;              // ✍️ Anchor signature
  anchorVersion: number;      // 🔢 Anchor format version
}
```

### Anchoring Process 🔄

```
┌─────────────────────────────────────────────────────────────────┐
│                    PERIODIC ANCHORING FLOW                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  TRUSTCHAIN ENTRIES                                              │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                     │
│  │ #1 │ │ #2 │ │ #3 │ │ #4 │ │ #5 │ │ #6 │  ... (100 entries)  │
│  └──┬─┘ └──┬─┘ └──┬─┘ └──┬─┘ └──┬─┘ └──┬─┘                     │
│     │       │       │       │       │       │                   │
│     └───────┴───────┴───────┴───────┴───────┘                   │
│                          │                                        │
│                          ▼                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              MERKLE TREE CONSTRUCTION                      │    │
│  │  Leaf = hash(entry)                                       │    │
│  │  Root = MerkleRoot(leaves...)                             │    │
│  └─────────────────────────────────────────────────────────┘    │
│                          │                                        │
│                          ▼                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              ANCHOR TRANSACTION                            │    │
│  │  {                                                         │    │
│  │    chainHash: "0xabc...",     // Head hash                 │    │
│  │    chainLength: 1247,         // Total entries             │    │
│  │    merkleRoot: "0xdef...",    // Batch Merkle root         │    │
│  │    timestamp: 1703123456789   // Unix ms                   │    │
│  │  }                                                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                          │                                        │
│                          ▼                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              PI NETWORK SUBMISSION                         │    │
│  │  piNetwork.submitTransaction({                            │    │
│  │    to: 'trustchain.anchor.pi',                           │    │
│  │    data: anchorData,                                     │    │
│  │    fee: estimateFee()                                    │    │
│  │  })                                                        │    │
│  └─────────────────────────────────────────────────────────┘    │
│                          │                                        │
│                          ▼                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              CONFIRMATION WAIT                             │    │
│  │  Wait for 6 confirmations (≈ 1 min)                       │    │
│  └─────────────────────────────────────────────────────────┘    │
│                          │                                        │
│                          ▼                                        │
│  ✅ ANCHORED - Chain head now blockchain-immutable              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Anchoring Policy ⚙️

```typescript
interface AnchoringPolicy {
  // Trigger conditions (OR logic)
  maxEntriesPerAnchor: 100;      // 📦 Max entries per batch
  maxTimeBetweenAnchors: 600_000; // ⏰ 10 minutes max
  minConfirmations: 6;           // ✅ Required confirmations
  
  // Gas optimization
  batchAnchors: true;            // 📦 Batch multiple if pending
  dynamicFee: true;              // 💰 Adjust fee based on network
  
  // Reliability
  retryOnFailure: true;          // 🔄 Retry failed anchors
  maxRetries: 3;
  fallbackToTestnet: false;      // 🚫 Don't fallback
}

const ANCHORING_POLICY: AnchoringPolicy = {
  maxEntriesPerAnchor: 100,
  maxTimeBetweenAnchors: 10 * 60 * 1000,
  minConfirmations: 6,
  batchAnchors: true,
  dynamicFee: true,
  retryOnFailure: true,
  maxRetries: 3,
  fallbackToTestnet: false
};
```

### Anchor Verification ✅

```typescript
async function verifyAnchor(
  anchor: AnchorProof,
  expectedChainHash: string
): Promise<boolean> {
  // 1. Verify chain hash matches
  if (anchor.chainHash !== expectedChainHash) return false;
  
  // 2. Verify Pi Network transaction
  const tx = await piNetwork.getTransaction(anchor.txHash);
  if (!tx || tx.blockHeight !== anchor.blockHeight) return false;
  
  // 3. Verify confirmations
  const currentHeight = await piNetwork.getBlockHeight();
  const confirmations = currentHeight - anchor.blockHeight + 1;
  if (confirmations < 6) return false;
  
  // 4. Verify anchor data in transaction
  const anchorData = parseAnchorData(tx.data);
  if (anchorData.chainHash !== anchor.chainHash) return false;
  if (anchorData.merkleRoot !== anchor.merkleRoot) return false;
  
  // 5. Verify anchor signature
  const anchorSigner = await getAnchorSigner();
  return verifyEd25519(anchorSigner, anchor.proof, anchor.chainHash);
}
```

---

## Verification API 🌐

### REST Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/trustchain/entry/{hash}` | GET | Get single entry |
| `/api/v1/trustchain/verify` | GET | Verify entry/segment |
| `/api/v1/trustchain/entries` | GET | Paginated entries |
| `/api/v1/trustchain/stats` | GET | Chain statistics |
| `/api/v1/trustchain/anchors` | GET | Anchor history |
| `/api/v1/trustchain/stream` | WS | Real-time entries |

### Verify Single Entry

```bash
GET /api/v1/trustchain/verify?hash=0xabc123def456...
```

**Response:**
```json
{
  "valid": true,
  "entry": {
    "index": 1247,
    "hash": "0xabc123def456...",
    "prevHash": "0x789abc...",
    "payload": {
      "action": "payment_sent",
      "actor": "did:agent:pi:alice",
      "target": "did:agent:pi:bob",
      "data": { "amount": 10, "currency": "PI" }
    },
    "timestamp": 1703123456789,
    "nonce": 42156,
    "signature": "MEUCIQD...",
    "signer": "did:agent:pi:alice",
    "anchor": {
      "chainHash": "0xabc123...",
      "blockHeight": 847291,
      "txHash": "0x9f8e7d...",
      "confirmations": 12
    }
  },
  "checks": {
    "hashMatch": true,
    "prevHashMatch": true,
    "signatureValid": true,
    "timestampValid": true,
    "anchorValid": true,
    "powValid": true
  },
  "anchored": true,
  "anchorTx": "0x9f8e7d...",
  "confirmations": 12
}
```

### Verify Chain Segment

```bash
GET /api/v1/trustchain/verify?from=1000&to=1247
```

**Response:**
```json
{
  "valid": true,
  "stats": {
    "totalEntries": 248,
    "validEntries": 248,
    "invalidEntries": 0,
    "anchoredEntries": 248,
    "powEntries": 12,
    "timeSpan": { "start": 1703000000000, "end": 1703123456789 },
    "actionsBreakdown": {
      "payment_sent": 89,
      "skill_invoked": 124,
      "stamp_claimed": 35
    },
    "uniqueActors": 47
  }
}
```

### Real-time Stream (WebSocket)

```javascript
// Connect to live TrustChain feed
const ws = new WebSocket('wss://api.axiomid.app/trustchain/stream');

ws.onopen = () => {
  // Subscribe to filters
  ws.send(JSON.stringify({
    type: 'subscribe',
    filters: {
      actions: ['payment_sent', 'skill_invoked'],
      actors: ['did:agent:pi:alice'],
      minPriority: 'normal'
    }
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'entry':
      console.log('🔗 New TrustChain entry:', message.entry);
      break;
    case 'anchor':
      console.log('⛓ New anchor:', message.anchor);
      break;
    case 'stats':
      console.log('📊 Chain stats updated:', message.stats);
      break;
  }
};

// Heartbeat
setInterval(() => ws.send(JSON.stringify({ type: 'ping' })), 30000);
```

---

## CLI Verification Tools 🛠️

### PAI CLI Commands

```bash
# Install
npm install -g @pai/cli

# Verify single entry
pai trustchain verify --hash 0xabc123def456...

# Verify chain segment
pai trustchain verify --from 1000 --to 1247

# Verify entire chain
pai trustchain verify --all

# Verify with anchors
pai trustchain verify --anchors

# Export verification report
pai trustchain verify --from 1000 --to 1247 --output report.json

# Stream live entries
pai trustchain stream --filter 'action=payment_sent'

# Show chain stats
pai trustchain stats

# Show anchor history
pai trustchain anchors --limit 20
```

### SDK Verification

```typescript
import { TrustChainVerifier } from '@axiomid/sdk';

const verifier = new TrustChainVerifier({
  network: 'mainnet',
  rpcUrl: 'https://api.axiomid.app',
  cache: true,
  cacheTTL: 300
});

// Verify single entry
const result = await verifier.verifyEntry('0xabc123...');
console.log('Valid:', result.valid);
console.log('Anchored:', result.anchored);
console.log('Confirmations:', result.confirmations);

// Verify chain segment
const segmentResult = await verifier.verifySegment({
  from: 1000,
  to: 1247,
  parallel: true
});
console.log('Segment valid:', segmentResult.valid);
console.log('Stats:', segmentResult.stats);

// Subscribe to live entries
verifier.onEntry((entry) => {
  if (entry.payload.action === 'payment_sent') {
    console.log('💸 Payment:', entry.payload.data.amount, 'PI');
  }
});

// Get chain statistics
const stats = await verifier.getStats();
console.log('Total entries:', stats.totalEntries);
console.log('Anchored:', stats.anchoredEntries);
console.log('Unique actors:', stats.uniqueActors);
```

---

## Security Considerations 🔒

### Threat Model & Mitigations

| Threat | Symbol | Severity | Mitigation |
|--------|--------|----------|------------|
| **Key Compromise** | 🔓 | Critical | HSM storage, 90-day rotation, instant revocation |
| **Replay Attacks** | 🔁 | High | Nonce + timestamp validation (±5 min) |
| **Chain Forking** | 🍴 | High | Pi Network anchoring, Merkle proofs |
| **Timestamp Manipulation** | ⏰ | Medium | Network time sync, ±5 min skew limit |
| **PoW Bypass** | ⛏️ | Medium | Dynamic difficulty, fallback to anchor |
| **Anchor Censorship** | 🚫 | Low | Multi-network anchoring, decentralized validators |
| **Data Poisoning** | ☠️ | Low | Schema validation, signature verification |

### Key Compromise Response 🚨

```typescript
async function handleKeyCompromise(compromisedDID: string): Promise<void> {
  // 1. 🚨 Immediate: Mark keys as compromised
  await keyRegistry.markCompromised(compromisedDID);
  
  // 2. 🔄 Force rotation (bypass 90-day wait)
  await rotateKeys({
    did: compromisedDID,
    newKeys: generateKeyPairs(3),
    reason: 'compromise'
  });
  
  // 3. 📝 Record in TrustChain
  await trustChain.append({
    action: 'key_rotated',
    actor: compromisedDID,
    target: compromisedDID,
    data: { reason: 'compromise', emergency: true }
  });
  
  // 4. 📢 Notify dependent systems
  await notifyDependents(compromisedDID, 'key_compromise');
  
  // 5. 🔍 Audit recent entries
  await auditRecentEntries(compromisedDID, { hours: 72 });
}
```

---

## Performance & Scaling 📈

### Optimization Strategies

| Strategy | Symbol | Impact |
|----------|--------|--------|
| **Blake3 Hashing** | ⚡ | 3-5x faster than SHA-256 |
| **Parallel Verification** | 🔄 | Linear scaling with cores |
| **Merkle Tree Batching** | 🌳 | O(log n) anchor verification |
| **LRU Cache** | 💾 | 99%+ cache hit rate |
| **Stream Processing** | 🌊 | Real-time without polling |
| **Incremental Verification** | 📦 | Verify only new entries |

### Benchmarks

| Operation | Time (avg) | Throughput |
|-----------|------------|------------|
| Hash computation | 0.02 ms | 50,000/sec |
| Signature verification | 0.15 ms | 6,600/sec |
| Single entry verification | 0.5 ms | 2,000/sec |
| Chain segment (1000 entries) | 120 ms | 8,300/sec |
| Anchor submission | 2.5 sec | - |
| WebSocket latency | < 10 ms | - |

---

## Monitoring & Observability 📊

### Key Metrics

| Metric | Symbol | Target | Alert Threshold |
|--------|--------|--------|-----------------|
| Chain growth rate | 📈 | 100+ entries/min | < 10/min |
| Verification latency | ⏱️ | < 100 ms | > 500 ms |
| Anchor confirmation time | ⛓ | < 60 sec | > 300 sec |
| Invalid entry rate | ❌ | 0% | > 0.01% |
| PoW success rate | ⛏️ | 100% | < 99% |
| Unique actors/day | 👥 | Growing | Declining |

### Health Checks

```typescript
async function healthCheck(): Promise<HealthStatus> {
  const checks = {
    chainAccessible: await checkChainAccess(),
    anchorSync: await checkAnchorSync(),
    verifierResponsive: await checkVerifier(),
    cacheHealthy: await checkCache(),
    webSocketConnected: await checkWebSocket()
  };
  
  return {
    healthy: Object.values(checks).every(v => v),
    checks,
    timestamp: Date.now()
  };
}
```

---

## References 📚

- [TrustChain Specification](https://github.com/pai-universe/openidentity/blob/main/specs/trustchain.md) 📖
- [Pi Network Anchoring](https://developers.minepi.com/docs/anchoring) ⛓
- [Blake3 Specification](https://github.com/BLAKE3-team/BLAKE3-specs) ⚡
- [Sigstore Integration](https://docs.sigstore.dev/) 🔐
- [W3C Verifiable Credentials](https://www.w3.org/TR/vc-data-model/) 📜
- [Agent Commerce Protocol](/guide/guides/acp-implementation) 💰
- [Agent Discovery Protocol](/guide/guides/adp-integration) 🔍

---

*TrustChain — Where Every Action Leaves a Mark.* ⛓