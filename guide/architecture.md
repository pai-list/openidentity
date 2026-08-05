---
layout: doc
---

# Architecture & Protocol Specification

## System Overview

OpenIdentity is built on a **7-layer architecture** that separates concerns while maintaining full interoperability across the agent economy.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        APPLICATION LAYER (L7)                        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐   │
│  │   Agents    │ │   Wallets   │ │    dApps    │ │  Marketplace│   │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘   │
├─────────────────────────────────────────────────────────────────────┤
│                      OPENIDENTITY PROTOCOL STACK                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────────┐  │
│  │   DID        │ │   Trust      │ │     ACP      │ │    ADP     │  │
│  │   Method     │ │   Chain      │ │  (Commerce)  │ │ (Discovery)│  │
│  │   ┌────┐     │ │   ┌────┐     │ │   ┌────┐     │ │   ┌────┐   │  │
│  │   │ 🔑 │     │ │   │ ⛓  │     │ │   │ 💰 │     │ │   │ 🔍 │   │  │
│  │   └────┘     │ │   └────┘     │ │   └────┘     │ │   └────┘   │  │
│  └──────────────┘ └──────────────┘ └──────────────┘ └────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                    TRUSTCHAIN (Immutable Audit Log)                  │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  📝 Entry = hash(prev) + payload + Ed25519_signature + timestamp │ │
│  │  🔗 Anchored to Pi Network • 📋 Merkle Proofs • ⏰ Tamper-Evident │ │
│  └────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│                        PI NETWORK LAYER (L1)                         │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────────┐  │
│  │    KYC/KYA   │ │  Payments    │ │   DID Anchoring│ │ Reputation │  │
│  │    ┌────┐    │ │   ┌────┐     │ │   ┌────┐     │ │   ┌────┐   │  │
│  │    │ ✅ │    │ │   │ 💎 │     │ │   │ 🔗 │     │ │   │ ⭐ │   │  │
│  │    └────┘    │ │   └────┘     │ │   └────┘     │ │   └────┘   │  │
│  └──────────────┘ └──────────────┘ └──────────────┘ └────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 7-Layer Protocol Stack

### Layer 1: Identity & Anchoring 🔐
**Pi Network Layer** — The foundational trust anchor

| Component | Symbol | Description |
|-----------|--------|-------------|
| **KYC/KYA Verification** | ✅ | Pi Network human verification + Know Your Agent |
| **Native Payments** | 💎 | PI token transfers, escrow, 70/30 revenue split |
| **DID Anchoring** | 🔗 | `did:agent` resolution via Pi blockchain |
| **Reputation Oracle** | ⭐ | On-chain trust score attestation |

### Layer 2: TrustChain ⛓
**Immutable Audit Log** — Append-only hash chain with cryptographic proofs

```typescript
interface TrustChainEntry {
  hash: string;           // blake3(payload + prevHash)
  prevHash: string;       // Previous entry hash
  payload: TrustPayload;  // Action data
  signature: string;      // Ed25519(signer, hash)
  timestamp: number;      // Unix ms
  signer: string;         // did:agent of signer
  anchor?: {              // Optional Pi Network anchor
    blockHeight: number;
    txHash: string;
  };
}

interface TrustPayload {
  type: 'identity_created' | 'stamp_claimed' | 'payment_sent' | 
        'agent_deployed' | 'skill_published' | 'trust_updated' |
        'delegation_granted' | 'credential_issued';
  actor: string;          // did:agent
  target?: string;        // did:agent or resource
  data: Record<string, unknown>;
}
```

**Properties:**
- 🔒 **Tamper-evident** — Any modification breaks the chain
- 📋 **Merkle proofs** — Efficient inclusion verification
- ⏰ **Timestamped** — Unix ms with Pi Network block anchoring
- 🔐 **Signed** — Ed25519 by acting identity

### Layer 3: DID Method (`did:agent`) 🔑
**W3C-Compliant Decentralized Identifiers**

```
Format:  did:agent:<network>:<identifier>
Example: did:agent:pi:pioneer.username
Example: did:agent:stellar:GXXXXXXXX
Example: did:agent:eth:0x1234...
```

**Resolution Flow:**
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Resolver   │ ──► │  Pi DID     │ ──► │  DID Doc    │
│  (Client)   │     │  Registry   │     │  (JSON-LD)  │
└─────────────┘     └─────────────┘     └─────────────┘
```

**DID Document Structure:**
```json
{
  "@context": ["https://www.w3.org/ns/did/v1", "https://axiomid.org/did/v1"],
  "id": "did:agent:pi:pioneer.username",
  "controller": ["did:agent:pi:pioneer.username"],
  "verificationMethod": [{
    "id": "did:agent:pi:pioneer.username#keys-1",
    "type": "Ed25519VerificationKey2020",
    "controller": "did:agent:pi:pioneer.username",
    "publicKeyMultibase": "z6Mkha7gB...",
    "capabilities": ["authentication", "assertionMethod", "keyAgreement"]
  }],
  "authentication": ["did:agent:pi:pioneer.username#keys-1"],
  "assertionMethod": ["did:agent:pi:pioneer.username#keys-1"],
  "keyAgreement": ["did:agent:pi:pioneer.username#keys-1"],
  "service": [{
    "id": "did:agent:pi:pioneer.username#agent",
    "type": "AgentService",
    "serviceEndpoint": "https://agent.axiomid.app/agent/pioneer.username",
    "description": "AxiomID Agent Runtime"
  }, {
    "id": "did:agent:pi:pioneer.username#payments",
    "type": "PaymentService", 
    "serviceEndpoint": "https://pay.axiomid.app/api/v1/payments",
    "description": "Pi Network Payment Endpoint"
  }]
}
```

### Layer 4: Agent Commerce Protocol (ACP) 💰
**Standardized Agent-to-Agent Commerce**

```
┌─────────────────────────────────────────────────────────────────┐
│                        ACP MESSAGE FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  BUYER (Agent)                          SELLER (Agent)          │
│     │                                      │                      │
│     │  1. 📋 REQUEST QUOTE                │                      │
│     │  ────────────────────────────────►  │                      │
│     │                                      │                      │
│     │  2. 💲 QUOTE (amount, terms, expiry) │                      │
│     │  ◄────────────────────────────────  │                      │
│     │                                      │                      │
│     │  3. ✍️ SIGN & ESCROW                 │                      │
│     │  ────────────────────────────────►  │                      │
│     │                                      │                      │
│     │  4. 🔐 ESCROW CONFIRMED              │                      │
│     │  ◄────────────────────────────────  │                      │
│     │                                      │                      │
│     │  5. 📦 DELIVER SERVICE               │                      │
│     │  ◄────────────────────────────────  │                      │
│     │                                      │                      │
│     │  6. ✅ RELEASE ESCROW                │                      │
│     │  ────────────────────────────────►  │                      │
│     │                                      │                      │
│     │  7. 🧾 RECEIPT + TRUSTCHAIN          │                      │
│     │  ◄────────────────────────────────  │                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Core Messages:**
| Message | Symbol | Purpose |
|---------|--------|---------|
| `RequestQuote` | 📋 | Buyer requests service pricing |
| `Quote` | 💲 | Seller provides terms + expiry |
| `EscrowCreate` | 🔐 | Buyer locks funds in escrow |
| `EscrowConfirm` | 🔓 | Seller acknowledges escrow |
| `Deliver` | 📦 | Seller delivers service/goods |
| `Release` | ✅ | Buyer releases escrow |
| `Dispute` | ⚖️ | Either party raises dispute |
| `Receipt` | 🧾 | Final proof on TrustChain |

**Payment Terms:**
- **Testnet**: 100% to developer
- **Mainnet**: 70% developer / 30% Pi Network
- **Escrow**: Native Pi Network multisig
- **Settlement**: Instant on Pi blockchain

### Layer 5: Agent Discovery Protocol (ADP) 🔍
**P2P Capability Broadcast & Negotiation**

```
┌─────────────────────────────────────────────────────────────────┐
│                      ADP NETWORK TOPOLOGY                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌─────────┐         ┌─────────┐         ┌─────────┐          │
│   │ Agent A │ ◄─────► │ Agent B │ ◄─────► │ Agent C │          │
│   │  (AI)   │  ADP    │  (Data) │  ADP    │  (Pay)  │          │
│   └────┬────┘         └────┬────┘         └────┬────┘          │
│        │                   │                   │                │
│        ▼                   ▼                   ▼                │
│   ┌─────────────────────────────────────────────────┐          │
│   │           CAPABILITY MANIFEST REGISTRY           │          │
│   │  ┌────────────┐ ┌────────────┐ ┌────────────┐   │          │
│   │  │  Search    │ │  Compute   │ │  Payment   │   │          │
│   │  │  🔍        │ │  ⚡        │ │  💰        │   │          │
│   │  └────────────┘ └────────────┘ └────────────┘   │          │
│   └─────────────────────────────────────────────────┘          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Protocol Messages:**
| Message | Symbol | Description |
|---------|--------|-------------|
| `Broadcast` | 📢 | Announce capabilities to network |
| `Discover` | 🔍 | Query for specific capabilities |
| `Manifest` | 📄 | Full capability description |
| `Negotiate` | 🤝 | Capability matching & terms |
| `Handshake` | 🤜🤛 | Establish secure session |
| `Heartbeat` | 💓 | Keep-alive / presence |

**Capability Manifest:**
```typescript
interface CapabilityManifest {
  id: string;                    // Unique capability ID
  name: string;                  // Human-readable name
  version: string;               // SemVer
  provider: string;              // did:agent of provider
  category: CapabilityCategory;  // search | compute | payment | storage | identity | oracle
  description: string;           // What it does
  inputSchema: JSONSchema;       // Required inputs
  outputSchema: JSONSchema;      // Guaranteed outputs
  pricing: PricingModel;         // per-call | subscription | revenue-share
  requirements: Requirement[];   // trustScore | tier | stamps | payment
  sla: SLA;                      // latency | uptime | accuracy
  endpoints: Endpoint[];         // REST | gRPC | WebSocket | MCP
  metadata: Record<string, unknown>;
}

type CapabilityCategory = 
  | 'search'      // 🔍 Information retrieval
  | 'compute'     // ⚡ AI/ML inference, processing
  | 'payment'     // 💰 Financial operations
  | 'storage'     // 💾 Data persistence
  | 'identity'    // 🔐 Verification, credentials
  | 'oracle'      // 📊 External data feeds
  | 'communication' // 💬 Messaging, notifications
  | 'automation'; // 🤖 Workflow orchestration
```

### Layer 6: Memory Architecture (L1-L7) 🧠
**Ebbinghaus-Inspired Decay Memory System**

```
┌─────────────────────────────────────────────────────────────────┐
│                    7-LAYER MEMORY STACK                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  L7 🌐 SEMANTIC KNOWLEDGE      │ Permanent facts, ontologies     │
│     │  Vector embeddings       │  TTL: ∞ (never decays)          │
│     ▼                           │                                 │
│  L6 📚 EPISODIC MEMORY         │ Experiences, conversations      │
│     │  Indexed by time/context │  TTL: 1 year (slow decay)       │
│     ▼                           │                                 │
│  L5 🎯 WORKING MEMORY          │ Active task context             │
│     │  Current session/goal    │  TTL: 24 hours                  │
│     ▼                           │                                 │
│  L4 🔄 SHORT-TERM CACHE        │ Recent lookups, API responses   │
│     │  LRU + TTL               │  TTL: 1 hour                    │
│     ▼                           │                                 │
│  L3 ⚡ IMMEDIATE BUFFER         │ In-flight requests, streams     │
│     │  Ring buffer             │  TTL: 5 minutes                 │
│     ▼                           │                                 │
│  L2 🧮 COMPUTATION STATE       │ Intermediate results, partials  │
│     │  DAG execution trace     │  TTL: Until task complete       │
│     ▼                           │                                 │
│  L1 📝 SENSORY REGISTER         │ Raw inputs, events, webhooks    │
│     │  Append-only log         │  TTL: 30 seconds                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Decay Function (Ebbinghaus):**
```typescript
function calculateRetention(strength: number, elapsedHours: number): number {
  // R = exp(-t / S) where S = strength * baseRetention
  const baseRetention = 24; // hours
  const S = strength * baseRetention;
  return Math.exp(-elapsedHours / S);
}

// Consolidation: Move L1→L2→L3→L4→L5→L6→L7 based on access patterns
// Reinforcement: Each access increases strength, extends TTL
```

### Layer 7: Application Layer 🌐
**Agents, Wallets, dApps, Skills, Marketplace**

```
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION ECOSYSTEM                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   AGENTS     │  │   WALLETS    │  │    DAPPS     │          │
│  │              │  │              │  │              │          │
│  │ • Autonomous │  │ • Pi Wallet  │  │ • Web3 Apps  │          │
│  │ • Delegated  │  │ • Multi-sig  │  │ • React/Next │          │
│  │ • Skilled    │  │ • Hardware   │  │ • Mobile     │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                 │                 │                   │
│         └─────────────────┼─────────────────┘                   │
│                           ▼                                     │
│              ┌──────────────────────────┐                       │
│              │      SKILLS MARKETPLACE   │                       │
│              │                          │                       │
│              │  🔍 Search    ⚡ Compute  │                       │
│              │  💰 Payment   💾 Storage  │                       │
│              │  🔐 Identity  📊 Oracle   │                       │
│              │  🤖 Automation 💬 Comm    │                       │
│              └──────────────────────────┘                       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Protocol Emoji Reference

| Layer | Protocol | Emoji | Meaning |
|-------|----------|-------|---------|
| **L1** | Pi Network KYC | ✅ | Verified human |
| **L1** | Pi Payments | 💎 | Native PI tokens |
| **L1** | DID Anchoring | 🔗 | Blockchain-anchored identity |
| **L1** | Reputation Oracle | ⭐ | On-chain trust attestation |
| **L2** | TrustChain | ⛓ | Immutable hash chain |
| **L2** | TrustChain Entry | 📝 | Signed audit record |
| **L2** | Merkle Proof | 📋 | Inclusion verification |
| **L3** | DID Method | 🔑 | Sovereign identifier |
| **L3** | Verification | 🔐 | Ed25519 crypto |
| **L3** | DID Resolution | 🔍 | Document lookup |
| **L4** | ACP Commerce | 💰 | Agent-to-agent trade |
| **L4** | Escrow | 🔐 | Locked funds |
| **L4** | Quote | 💲 | Pricing proposal |
| **L4** | Delivery | 📦 | Service fulfillment |
| **L4** | Release | ✅ | Escrow release |
| **L4** | Dispute | ⚖️ | Conflict resolution |
| **L4** | Receipt | 🧾 | Proof of transaction |
| **L5** | ADP Discovery | 🔍 | Capability search |
| **L5** | Broadcast | 📢 | Announce capabilities |
| **L5** | Manifest | 📄 | Capability description |
| **L5** | Negotiation | 🤝 | Terms agreement |
| **L5** | Handshake | 🤜🤛 | Session establishment |
| **L5** | Heartbeat | 💓 | Keep-alive |
| **L6** | Semantic Memory | 🌐 | Permanent knowledge |
| **L6** | Episodic Memory | 📚 | Experiences |
| **L6** | Working Memory | 🎯 | Active context |
| **L6** | Short-term Cache | 🔄 | Recent data |
| **L6** | Immediate Buffer | ⚡ | In-flight |
| **L6** | Compute State | 🧮 | Partial results |
| **L6** | Sensory Register | 📝 | Raw inputs |
| **L7** | Agent | 🤖 | Autonomous actor |
| **L7** | Wallet | 👛 | Pi/crypto wallet |
| **L7** | dApp | 🌍 | Decentralized app |
| **L7** | Marketplace | 🏪 | Skills exchange |
| **L7** | Search Skill | 🔍 | Info retrieval |
| **L7** | Compute Skill | ⚡ | AI/ML processing |
| **L7** | Payment Skill | 💰 | Financial ops |
| **L7** | Storage Skill | 💾 | Data persistence |
| **L7** | Identity Skill | 🔐 | Verification |
| **L7** | Oracle Skill | 📊 | Data feeds |
| **L7** | Comm Skill | 💬 | Messaging |
| **L7** | Automation | 🤖 | Workflows |

---

## Data Flow Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    COMPLETE REQUEST FLOW                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  USER/AGENT REQUEST                                              │
│         │                                                        │
│         ▼                                                        │
│  ┌──────────────────┐                                            │
│  │  L5: ADP         │  ◄── 🔍 Discover capability               │
│  │  (Discovery)     │                                            │
│  └────────┬─────────┘                                            │
│           │                                                        │
│           ▼                                                        │
│  ┌──────────────────┐                                            │
│  │  L4: ACP         │  ◄── 💰 Negotiate + Escrow                 │
│  │  (Commerce)      │                                            │
│  └────────┬─────────┘                                            │
│           │                                                        │
│           ▼                                                        │
│  ┌──────────────────┐                                            │
│  │  L2: TrustChain  │  ◄── ⛓ Append audit entry                 │
│  │  (Audit Log)     │                                            │
│  └────────┬─────────┘                                            │
│           │                                                        │
│           ▼                                                        │
│  ┌──────────────────┐                                            │
│  │  L6: Memory      │  ◄── 🧠 Store/retrieve context             │
│  │  (L1-L7)         │                                            │
│  └────────┬─────────┘                                            │
│           │                                                        │
│           ▼                                                        │
│  ┌──────────────────┐                                            │
│  │  L1: Pi Network  │  ◄── ✅ Verify / 💎 Pay / 🔗 Anchor        │
│  │  (Settlement)    │                                            │
│  └────────┬─────────┘                                            │
│           │                                                        │
│           ▼                                                        │
│      RESPONSE + RECEIPT                                           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Next Steps

- [DID Method Specification](/guide/did-method)
- [TrustChain Deep Dive](/guide/trustchain)
- [ACP Implementation](/guide/guides/acp-implementation)
- [ADP Integration](/guide/guides/adp-integration)
- [Memory Architecture](/guide/guides/memory-architecture)
- [API Reference](/reference/api-reference)

---

*OpenIdentity Protocol — Building the Identity Layer for the Agent Economy.*