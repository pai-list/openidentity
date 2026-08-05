---
layout: doc
---

# Loop Architecture: Native Imports vs MCP Tools 🔄

## The Hybrid Architecture Decision

The question of whether loops should be **Native Imports (TypeScript Packages)** or **MCP Tools** is resolved by a **Hybrid Architecture** based on the usage layer:

```
                    ┌─────────────────────────────────────────┐
                    │           AxiomID Ecosystem              │
                    └──────────────────┬──────────────────────┘
                                       │
         ┌─────────────────────────────┴─────────────────────────┐
         ▼                                                       ▼
┌─────────────────────────┐                           ┌─────────────────────────┐
│    NATIVE IMPORTS       │                           │      MCP TOOLS          │
│  (Internal Fast Paths)  │                           │  (External Exposure)    │
├─────────────────────────┤                           ├─────────────────────────┤
│ • pai-agent-kit         │                           │ • pai-mcp gateway       │
│ • pai-sam compiler      │                           │ • External AI Agents    │
│ • pai-port transport    │                           │ • Agent Discovery       │
│ • Cryptographic loops   │                           │ • Cross-platform invoke │
│ • ZERO Latency          │                           │ • Open compatibility    │
└─────────────────────────┘                           └─────────────────────────┘
```

---

## When to Use Native Imports 📦

**Native Imports** are TypeScript/JavaScript packages installed via npm and imported directly in your code.

### Use Cases ✅

| Scenario | Example | Reason |
|----------|---------|--------|
| **Internal hot paths** | `pai-port` framing, `pai-sam` compilation | Nanosecond latency critical |
| **Cryptographic operations** | Ed25519 signing, key derivation | Security-sensitive, no RPC overhead |
| **Real-time streams** | WebSocket framing, NDJSON parsing | Zero serialization cost |
| **Type-safe composition** | Combining loops in agent runtime | Full TypeScript inference |
| **Build-time optimization** | Tree-shaking, dead code elimination | Smaller bundles |

### Implementation Pattern

```typescript
// packages/agent-runtime/src/loops/payment-loop.ts
import { PaymentLoop } from '@pai/loops/payment';
import { TrustChain } from '@pai/trustchain';
import { deriveKeypair } from '@axiomid/crypto';

// Direct import = zero overhead
export async function executePayment(agent: Agent, params: PaymentParams) {
  const loop = new PaymentLoop({
    trustChain: new TrustChain(agent.did),
    keypair: await deriveKeypair(agent.did, env.SOVEREIGN_KEY_SALT)
  });
  
  return loop.execute(params); // Synchronous, typed, fast
}
```

### Performance Characteristics

| Metric | Native Import | MCP Tool |
|--------|---------------|----------|
| **Latency** | ~0.01ms | ~5-50ms |
| **Throughput** | 100K+ ops/sec | 1K ops/sec |
| **Type Safety** | Full TS inference | Schema validation |
| **Bundle Size** | Tree-shaken | N/A (remote) |
| **Debugging** | Standard debugger | MCP inspector |

---

## When to Use MCP Tools 🔌

**MCP Tools** expose loops via the Model Context Protocol through the `pai-mcp` gateway.

### Use Cases ✅

| Scenario | Example | Reason |
|----------|---------|--------|
| **External agent invocation** | Claude Code calling `payment_loop` | Standardized protocol |
| **Cross-language agents** | Python agent calling TS loop | Language agnostic |
| **Dynamic discovery** | Agent finds `trust_score` at runtime | ADP integration |
| **Human-in-the-loop** | Approval workflows via chat | Conversational UX |
| **Multi-tenant isolation** | Sandboxed execution per tenant | Security boundary |

### Implementation Pattern

```typescript
// packages/mcp-gateway/src/tools/payment-loop.ts
import { McpTool } from '@pai/mcp-sdk';
import { PaymentLoop } from '@pai/loops/payment'; // Reuses native loop!

export const paymentLoopTool: McpTool = {
  name: 'payment_loop',
  description: 'Execute a Pi Network payment with trust verification',
  inputSchema: {
    type: 'object',
    properties: {
      fromAgent: { type: 'string', description: 'DID of sending agent' },
      toAgent: { type: 'string', description: 'DID of receiving agent' },
      amount: { type: 'number', description: 'Amount in PI' },
      memo: { type: 'string', description: 'Payment memo' },
      idempotencyKey: { type: 'string', description: 'Idempotency key' }
    },
    required: ['fromAgent', 'toAgent', 'amount']
  },
  handler: async (params) => {
    // Reuse the SAME native loop implementation
    const loop = new PaymentLoop({ /* config */ });
    const result = await loop.execute(params);
    
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      isError: !result.success
    };
  }
};
```

### MCP Gateway Registration

```typescript
// packages/mcp-gateway/src/index.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { paymentLoopTool } from './tools/payment-loop';
import { trustScoreTool } from './tools/trust-score';
import { identityVerifyTool } from './tools/identity-verify';

export const mcpServer = new McpServer({
  name: 'pai-mcp',
  version: '1.0.0'
});

// Register all loop tools
mcpServer.registerTool(paymentLoopTool);
mcpServer.registerTool(trustScoreTool);
mcpServer.registerTool(identityVerifyTool);
// ... more tools
```

---

## The Hybrid Pattern: Best of Both Worlds 🏗️

### Core Principle

> **Write once as Native Import. Expose via MCP when needed.**

```
┌────────────────────────────────────────────────────────────────────┐
│                      SINGLE SOURCE OF TRUTH                         │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│   @pai/loops/payment-loop.ts    ◄─── Core implementation           │
│           │                                                      │
│           ├── Native Import:  import { PaymentLoop } from ...    │
│           │              (used by pai-agent-kit, pai-sam, etc.)   │
│           │                                                      │
│           └── MCP Wrapper:    paymentLoopTool.handler()          │
│                      (used by pai-mcp gateway, external agents)  │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

### Shared Loop Interface

```typescript
// packages/loops/src/types.ts
export interface LoopConfig<Input, Output> {
  name: string;
  version: string;
  description: string;
  
  // Native execution
  execute(input: Input): Promise<LoopResult<Output>>;
  
  // MCP metadata (optional)
  mcp?: {
    toolName: string;
    inputSchema: JSONSchema;
    outputSchema: JSONSchema;
    permissions?: string[];
  };
  
  // Observability
  observability?: {
    trace: boolean;
    metrics: boolean;
    logging: 'minimal' | 'verbose';
  };
}

export interface LoopResult<Output> {
  success: boolean;
  output?: Output;
  error?: { code: string; message: string; recoverable: boolean };
  metadata: {
    durationMs: number;
    traceId: string;
    loopName: string;
  };
}
```

### Example: Payment Loop (Dual Exposure)

```typescript
// packages/loops/src/payment-loop.ts
import { LoopConfig, LoopResult } from './types';
import { TrustChain } from '@pai/trustchain';
import { deriveKeypair } from '@axiomid/crypto';
import { piNetwork } from '@pai/pi-sdk';

export interface PaymentInput {
  fromAgent: string;
  toAgent: string;
  amount: number;
  currency: 'PI';
  memo?: string;
  idempotencyKey: string;
}

export interface PaymentOutput {
  txHash: string;
  approvalUrl: string;
  trustDelta: number;
  receipt: TrustChainEntry;
}

export const paymentLoopConfig: LoopConfig<PaymentInput, PaymentOutput> = {
  name: 'payment_loop',
  version: '1.2.0',
  description: 'Execute Pi Network payment with trust verification',
  
  // ─── NATIVE EXECUTION ───
  async execute(input: PaymentInput): Promise<LoopResult<PaymentOutput>> {
    const traceId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const start = performance.now();
    
    try {
      // 1. Verify trust scores
      const [fromTrust, toTrust] = await Promise.all([
        TrustChain.getScore(input.fromAgent),
        TrustChain.getScore(input.toAgent)
      ]);
      
      if (fromTrust < 50) {
        return failure('INSUFFICIENT_TRUST', 'Sender trust score below threshold', false);
      }
      
      // 2. Derive keys
      const keypair = await deriveKeypair(input.fromAgent, process.env.SOVEREIGN_KEY_SALT!);
      
      // 3. Create payment on Pi Network
      const payment = await piNetwork.createPayment({
        from: input.fromAgent,
        to: input.toAgent,
        amount: input.amount,
        memo: input.memo,
        idempotencyKey: input.idempotencyKey
      });
      
      // 4. Record in TrustChain
      const receipt = await TrustChain.append({
        type: 'payment_sent',
        actor: input.fromAgent,
        target: input.toAgent,
        data: { amount: input.amount, txHash: payment.txHash }
      });
      
      // 5. Calculate trust delta
      const trustDelta = calculateTrustDelta(input.amount, fromTrust);
      
      return success({
        txHash: payment.txHash,
        approvalUrl: payment.approvalUrl,
        trustDelta,
        receipt
      }, traceId, start);
      
    } catch (error) {
      return failure('EXECUTION_ERROR', error.message, true, traceId, start);
    }
  },
  
  // ─── MCP EXPOSURE ───
  mcp: {
    toolName: 'payment_loop',
    inputSchema: {
      type: 'object',
      properties: {
        fromAgent: { type: 'string', format: 'did' },
        toAgent: { type: 'string', format: 'did' },
        amount: { type: 'number', minimum: 0.01, maximum: 10000 },
        currency: { type: 'string', enum: ['PI'] },
        memo: { type: 'string', maxLength: 500 },
        idempotencyKey: { type: 'string', format: 'uuid' }
      },
      required: ['fromAgent', 'toAgent', 'amount', 'idempotencyKey']
    },
    outputSchema: {
      type: 'object',
      properties: {
        txHash: { type: 'string' },
        approvalUrl: { type: 'string', format: 'uri' },
        trustDelta: { type: 'number' },
        receipt: { type: 'object' }
      }
    },
    permissions: ['payments:write', 'trustchain:write']
  }
};

// Helper functions
function success<Output>(output: Output, traceId: string, start: number): LoopResult<Output> {
  return {
    success: true,
    output,
    metadata: { durationMs: performance.now() - start, traceId, loopName: 'payment_loop' }
  };
}

function failure(code: string, message: string, recoverable: boolean, traceId?: string, start?: number): LoopResult<any> {
  return {
    success: false,
    error: { code, message, recoverable },
    metadata: { durationMs: start ? performance.now() - start : 0, traceId: traceId || '', loopName: 'payment_loop' }
  };
}
```

---

## Decision Matrix 📋

| Factor | Choose Native Import | Choose MCP Tool |
|--------|---------------------|-----------------|
| **Caller** | Internal TypeScript code | External agents, CLI, chat |
| **Latency Budget** | < 1ms | 10-100ms acceptable |
| **Type Safety** | Critical (compile-time) | Runtime validation OK |
| **Deployment** | Same process/bundle | Separate service |
| **Discovery** | Static imports | Dynamic (ADP) |
| **Security** | Full trust boundary | Sandboxed/tenanted |
| **Versioning** | Lockfile (package.json) | Semantic (MCP protocol) |

---

## Migration Path 🔄

### From Native → MCP Exposure

```bash
# 1. Loop already exists as native package
# @pai/loops/payment-loop

# 2. Add MCP metadata to loop config
# (as shown in payment-loop.ts above)

# 3. Register in MCP gateway
# packages/mcp-gateway/src/tools/payment-loop.ts

# 4. Deploy gateway
wrangler deploy --env production

# 5. External agents can now discover via ADP
curl https://mcp.pai.build/tools/payment_loop
```

### From MCP → Native Optimization

```typescript
// If an MCP tool becomes a hot path, promote to native:
import { PaymentLoop } from '@pai/loops/payment'; // Direct import

// Instead of:
const result = await mcpClient.call('payment_loop', params);
```

---

## Loop Registry 📚

| Loop | Native Package | MCP Tool | Status |
|------|----------------|----------|--------|
| `payment_loop` | `@pai/loops/payment` | `payment_loop` | ✅ Live |
| `trust_score_loop` | `@pai/loops/trust` | `trust_score` | ✅ Live |
| `identity_verify_loop` | `@pai/loops/identity` | `identity_verify` | ✅ Live |
| `skill_invoke_loop` | `@pai/loops/skill` | `skill_invoke` | 🚧 Building |
| `agent_deploy_loop` | `@pai/loops/deploy` | `agent_deploy` | 📋 Planned |
| `memory_consolidate_loop` | `@pai/loops/memory` | `memory_consolidate` | 📋 Planned |

---

## Agent-First Design 🤖

### For Human Developers
```bash
# Install loops as dependencies
npm install @pai/loops/payment @pai/loops/trust @pai/loops/identity

# Use directly with full TypeScript support
import { PaymentLoop } from '@pai/loops/payment';
```

### For AI Agents (via MCP)
```json
// Agent discovers available loops
{
  "method": "tools/list",
  "params": {}
}

// Response includes all loops as MCP tools
{
  "tools": [
    { "name": "payment_loop", "description": "..." },
    { "name": "trust_score", "description": "..." },
    { "name": "identity_verify", "description": "..." }
  ]
}

// Agent invokes
{
  "method": "tools/call",
  "params": {
    "name": "payment_loop",
    "arguments": { "fromAgent": "did:agent:pi:alice", "toAgent": "did:agent:pi:bob", "amount": 10 }
  }
}
```

---

## Related Documentation

- [Agent Commerce Protocol (ACP)](/guide/guides/acp-implementation) 💰
- [Agent Discovery Protocol (ADP)](/guide/guides/adp-integration) 🔍
- [MCP Gateway Setup](/guide/guides/mcp-gateway-setup) 🔌
- [Loop Development Guide](/guide/guides/loop-development) 🛠️
- [TrustChain Anchoring](/guide/trustchain) ⛓

---

*Loop Architecture — Write Once, Run Everywhere: Native Speed, MCP Reach.* 🔄