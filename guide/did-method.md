---
layout: doc
---

# DID Method Specification: `did:agent` 🔑

## Overview

The `did:agent` method defines **W3C-compliant Decentralized Identifiers** for autonomous agents on the Pi Network and compatible networks. Each identifier represents a sovereign digital identity with cryptographic proof of human authorization.

> **Design Goal**: One DID. Infinite agents. Cryptographic proof of human intent.

---

## Method Specification

### Method Name
`agent`

### Method Syntax
```
did:agent:<network>:<identifier>
```

### Components 📋

| Component | Symbol | Description | Example |
|-----------|--------|-------------|---------|
| `did:` | 🏷️ | DID scheme prefix | `did:` |
| `agent` | 🔑 | Method name | `agent` |
| `network` | 🌐 | Network identifier | `pi`, `testnet`, `stellar`, `eth` |
| `identifier` | 🏷️ | Unique agent identifier | `pioneer.username` |

### Examples 📝
```
# Pi Network Mainnet
did:agent:pi:pioneer.username

# Pi Network Testnet  
did:agent:testnet:agent.research-bot

# Stellar Network
did:agent:stellar:GABC123...

# Ethereum
did:agent:eth:0x1234abcd...

# Custom Network
did:agent:custom:org.agent-name
```

---

## Core Operations 🔧

### 1. Create (Register) ✨

```typescript
interface AgentIdentity {
  network: 'pi' | 'testnet' | 'stellar' | 'eth' | string;
  identifier: string;           // pi username, stellar address, etc.
  controller: string;           // did:agent of human controller
  verificationKeys: KeyPair[];  // Ed25519 key pairs
  services: Service[];          // Agent endpoints
  metadata?: Record<string, unknown>;
}

async function registerAgent(identity: AgentIdentity): Promise<DIDDocument> {
  // 1. Generate DID
  const did = `did:agent:${identity.network}:${identity.identifier}`;
  
  // 2. Create DID Document
  const document = await createDIDDocument({
    did,
    controller: identity.controller,
    verificationKeys: identity.verificationKeys,
    services: identity.services,
    metadata: identity.metadata
  });
  
  // 3. Anchor to Pi Network (TrustChain + Blockchain)
  const anchor = await anchorToPiNetwork({
    did,
    document,
    operation: 'create',
    controller: identity.controller
  });
  
  // 4. Record in TrustChain
  await trustChain.append({
    type: 'identity_created',
    actor: identity.controller,
    target: did,
    data: { document, anchor }
  });
  
  return { ...document, anchor };
}
```

**Flow:**
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Generate   │ ──► │  Create     │ ──► │  Anchor to  │ ──► │  Record in  │
│  DID        │     │  DID Doc    │     │  Pi Network │     │  TrustChain │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

---

### 2. Read (Resolve) 🔍

```typescript
interface ResolutionOptions {
  network?: 'mainnet' | 'testnet';
  cache?: boolean;
  verifyProofs?: boolean;
}

async function resolveDID(
  did: string, 
  options: ResolutionOptions = {}
): Promise<DIDResolutionResult> {
  const { network, identifier } = parseDID(did);
  
  // 1. Check cache
  if (options.cache) {
    const cached = await didCache.get(did);
    if (cached && !isExpired(cached)) return cached;
  }
  
  // 2. Query Pi Network DID Registry
  const registryUrl = getRegistryUrl(options.network || 'mainnet');
  const response = await fetch(
    `${registryUrl}/did/${encodeURIComponent(did)}`,
    { headers: { 'Accept': 'application/did+ld+json' } }
  );
  
  if (!response.ok) {
    return { didResolutionMetadata: { error: 'notFound' } };
  }
  
  const document = await response.json();
  
  // 3. Verify cryptographic proofs
  if (options.verifyProofs) {
    const valid = await verifyDIDDocument(document);
    if (!valid) {
      return { didResolutionMetadata: { error: 'invalidProof' } };
    }
  }
  
  // 4. Cache result
  if (options.cache) {
    await didCache.set(did, document, { ttl: 3600 });
  }
  
  return {
    didDocument: document,
    didResolutionMetadata: { contentType: 'application/did+ld+json' },
    didDocumentMetadata: { created: document.created, updated: document.updated }
  };
}
```

**Resolution Flow:**
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Parse DID  │ ──► │  Query Pi   │ ──► │  Verify     │ ──► │  Return DID │
│  Components │     │  Registry   │     │  Signatures │     │  Document   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

---

### 3. Update (Rotate Keys) 🔄

```typescript
interface KeyRotationRequest {
  did: string;
  newKeys: KeyPair[];           // New Ed25519 key pairs
  proof: string;                // Signed by current controller
  reason?: 'rotation' | 'compromise' | 'upgrade';
}

async function rotateKeys(request: KeyRotationRequest): Promise<DIDDocument> {
  // 1. Verify authorization proof
  const authorized = await verifyControllerProof(request.did, request.proof);
  if (!authorized) throw new Error('Unauthorized key rotation');
  
  // 2. Create update operation
  const update = {
    did: request.did,
    action: 'update',
    version: Date.now(),
    verificationMethod: request.newKeys.map((k, i) => ({
      id: `${request.did}#keys-${i + 1}`,
      type: 'Ed25519VerificationKey2020',
      controller: request.did,
      publicKeyMultibase: toMultibase(k.publicKey),
      capabilities: ['authentication', 'assertionMethod', 'keyAgreement']
    })),
    proof: await signUpdate(request.did, request.newKeys)
  };
  
  // 3. Anchor to Pi Network
  const anchor = await anchorToPiNetwork({
    did: request.did,
    operation: 'update',
    payload: update,
    previousVersion: await getCurrentVersion(request.did)
  });
  
  // 4. Record in TrustChain
  await trustChain.append({
    type: 'key_rotated',
    actor: request.did,
    target: request.did,
    data: { newKeys: request.newKeys.map(k => k.publicKey), anchor }
  });
  
  // 5. Invalidate cache
  await didCache.invalidate(request.did);
  
  return resolveDID(request.did);
}
```

**Rotation Schedule:**
| Trigger | Symbol | Frequency |
|---------|--------|-----------|
| Scheduled Rotation | 🔄 | Every 90 days |
| Key Compromise | 🚨 | Immediate |
| Algorithm Upgrade | ⬆️ | As needed |
| Controller Change | 👤 | On transfer |

---

### 4. Deactivate (Revoke) 🗑️

```typescript
interface DeactivationRequest {
  did: string;
  reason: 'compromise' | 'transfer' | 'retirement' | 'policy';
  proof: string;           // Signed by controller
  recoveryProof?: string;  // For social recovery
}

async function deactivateDID(request: DeactivationRequest): Promise<void> {
  // 1. Verify authorization
  const authorized = await verifyControllerProof(request.did, request.proof);
  if (!authorized) throw new Error('Unauthorized deactivation');
  
  // 2. Create deactivation record
  const deactivation = {
    did: request.did,
    action: 'deactivate',
    reason: request.reason,
    timestamp: Date.now(),
    proof: request.proof,
    recoveryProof: request.recoveryProof
  };
  
  // 3. Anchor to Pi Network (final anchor)
  await anchorToPiNetwork({
    did: request.did,
    operation: 'deactivate',
    payload: deactivation
  });
  
  // 4. Record in TrustChain
  await trustChain.append({
    type: 'identity_deactivated',
    actor: request.did,
    target: request.did,
    data: { reason: request.reason }
  });
  
  // 5. Mark as deactivated in registry
  await didRegistry.markDeactivated(request.did);
}
```

---

## DID Document Structure 📄

```json
{
  "@context": [
    "https://www.w3.org/ns/did/v1",
    "https://w3id.org/security/suites/ed25519-2020/v1",
    "https://axiomid.org/did/v1"
  ],
  "id": "did:agent:pi:pioneer.username",
  "controller": ["did:agent:pi:pioneer.username"],
  "alsoKnownAs": ["did:agent:stellar:GABC123..."],
  "verificationMethod": [{
    "id": "did:agent:pi:pioneer.username#keys-1",
    "type": "Ed25519VerificationKey2020",
    "controller": "did:agent:pi:pioneer.username",
    "publicKeyMultibase": "z6Mkha7gB...",
    "capabilities": [
      "authentication",
      "assertionMethod", 
      "keyAgreement",
      "capabilityInvocation",
      "capabilityDelegation"
    ]
  }],
  "authentication": ["did:agent:pi:pioneer.username#keys-1"],
  "assertionMethod": ["did:agent:pi:pioneer.username#keys-1"],
  "keyAgreement": ["did:agent:pi:pioneer.username#keys-1"],
  "capabilityInvocation": ["did:agent:pi:pioneer.username#keys-1"],
  "capabilityDelegation": ["did:agent:pi:pioneer.username#keys-1"],
  "service": [{
    "id": "did:agent:pi:pioneer.username#agent",
    "type": "AgentService",
    "serviceEndpoint": {
      "uri": "https://agent.axiomid.app/agent/pioneer.username",
      "accept": ["application/json", "application/didcomm+json"],
      "routingKeys": ["did:agent:pi:pioneer.username#keys-1"]
    },
    "description": "AxiomID Agent Runtime - Autonomous execution"
  }, {
    "id": "did:agent:pi:pioneer.username#payments",
    "type": "PaymentService",
    "serviceEndpoint": {
      "uri": "https://pay.axiomid.app/api/v1/payments",
      "accept": ["application/json"]
    },
    "description": "Pi Network Native Payment Endpoint"
  }, {
    "id": "did:agent:pi:pioneer.username#discovery",
    "type": "DiscoveryService",
    "serviceEndpoint": "https://adp.axiomid.app/discover",
    "description": "Agent Discovery Protocol Endpoint"
  }],
  "created": "2026-01-15T10:30:00Z",
  "updated": "2026-06-20T14:45:00Z",
  "version": 3
}
```

### Document Fields Explained 📖

| Field | Symbol | Purpose |
|-------|--------|---------|
| `@context` | 📚 | JSON-LD contexts for interoperability |
| `id` | 🔑 | The DID itself |
| `controller` | 👤 | Human/organization controlling this DID |
| `alsoKnownAs` | 🔗 | Equivalent DIDs on other networks |
| `verificationMethod` | 🔐 | Public keys with capabilities |
| `authentication` | 🔓 | Keys for DID authentication |
| `assertionMethod` | ✍️ | Keys for signing credentials |
| `keyAgreement` | 🤝 | Keys for encryption |
| `capabilityInvocation` | ⚡ | Keys for invoking capabilities |
| `capabilityDelegation` | 🤲 | Keys for delegating capabilities |
| `service` | 🌐 | Service endpoints (agent, payments, discovery) |

---

## Resolution Process Details 🔍

```
┌─────────────────────────────────────────────────────────────────┐
│                    COMPLETE RESOLUTION FLOW                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. INPUT: did:agent:pi:pioneer.username                         │
│              │                                                    │
│              ▼                                                    │
│  2. PARSE: network=pi, identifier=pioneer.username               │
│              │                                                    │
│              ▼                                                    │
│  3. CACHE CHECK: Memory → Redis → Disk                            │
│     │                          │                                 │
│     ├── HIT ──► RETURN DOCUMENT                                   │
│     │                          │                                 │
│     ▼                          ▼                                 │
│  4. FETCH: https://api.minepi.com/v1/did/...                      │
│              │                                                    │
│              ▼                                                    │
│  5. VALIDATE:                                                         │
│     ├── ✅ Signature verification (Ed25519)                        │
│     ├── ✅ Controller authorization                                │
│     ├── ✅ Proof chain integrity (TrustChain)                      │
│     ├── ✅ Pi Network anchor verification                          │
│     └── ✅ Service endpoint reachability                           │
│              │                                                    │
│              ▼                                                    │
│  6. ENRICH: Add computed fields                                     │
│     ├── trustScore (from TrustChain)                               │
│     ├── tier (from stamps)                                         │
│     ├── activeAgent (from runtime)                                 │
│     └── capabilities (from ADP)                                    │
│              │                                                    │
│              ▼                                                    │
│  7. CACHE: Store with TTL                                           │
│              │                                                    │
│              ▼                                                    │
│  8. RETURN: DIDResolutionResult                                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Error Codes ❌

| Code | Symbol | HTTP | Description |
|------|--------|------|-------------|
| `notFound` | 🔍 | 404 | DID not found in registry |
| `invalidFormat` | ❌ | 400 | Invalid DID syntax |
| `deactivated` | 🗑️ | 410 | DID deactivated |
| `networkError` | 🌐 | 503 | Network resolution failed |
| `invalidProof` | 🔐 | 400 | Cryptographic proof invalid |
| `unauthorized` | 🚫 | 401 | Controller proof invalid |
| `rateLimited` | ⏱️ | 429 | Too many requests |

---

## Security Considerations 🔒

### Key Management
1. **🔄 Rotation**: Rotate keys every 90 days (automated)
2. **🚨 Compromise**: Immediate revocation + rotation
3. **⬆️ Upgrade**: Post-quantum ready (Ed25519 → ML-DSA)
4. **💾 Backup**: Encrypted shards via Shamir's Secret Sharing

### Recovery
- **Social Recovery**: 3-of-5 guardian signatures
- **Time-locked**: 7-day delay for contested recovery
- **Audit Trail**: All recovery attempts in TrustChain

### Threat Model
| Threat | Symbol | Mitigation |
|--------|--------|------------|
| Key Theft | 🔓 | HSM storage, rotation, revocation |
| DID Hijacking | 🎭 | Controller proof required for all ops |
| Registry Poisoning | 🧪 | Merkle proofs, Pi Network anchoring |
| Replay Attacks | 🔁 | Nonce + timestamp in all operations |
| Man-in-the-Middle | 🕵️ | TLS + DIDComm encryption |

---

## Network-Specific Details 🌐

### Pi Network (`pi`, `testnet`)
- **Registry**: `https://api.minepi.com/v1/did`
- **Anchoring**: Pi blockchain (block height + tx hash)
- **KYC Binding**: Required for `pi` network
- **Rate Limits**: 100 req/min per IP

### Stellar (`stellar`)
- **Registry**: Stellar Name System / Custom
- **Anchoring**: Stellar transaction memo
- **Keys**: Ed25519 (native)

### Ethereum (`eth`)
- **Registry**: ENS / Custom resolver
- **Anchoring**: Ethereum transaction log
- **Keys**: secp256k1 (ECDSA)

---

## Implementation Checklist ✅

When implementing `did:agent` resolver:
- [ ] Parse and validate DID syntax
- [ ] Support all network identifiers
- [ ] Implement caching with TTL
- [ ] Verify Ed25519 signatures
- [ ] Verify TrustChain proofs
- [ ] Verify Pi Network anchors
- [ ] Handle all error codes
- [ ] Support DIDComm messaging
- [ ] Implement key rotation
- [ ] Support deactivation
- [ ] Add rate limiting
- [ ] Log all resolutions

---

## References 📚

- [W3C DID Core](https://www.w3.org/TR/did-core/) 📖
- [W3C DID Resolution](https://www.w3.org/TR/did-resolution/) 🔍
- [Pi Network DID Registry](https://api.minepi.com/v1/did) 🌐
- [OpenIdentity GitHub](https://github.com/pai-universe/openidentity) 💻
- [Agent Commerce Protocol](/guide/guides/acp-implementation) 💰
- [Agent Discovery Protocol](/guide/guides/adp-integration) 🔍

---

*`did:agent` — Your Identity. Your Rules. Your Agents.* 🔑