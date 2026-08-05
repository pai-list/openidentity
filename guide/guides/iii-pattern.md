---
layout: doc
---

# iii Pattern: Event-Driven Agent Architecture 📡

## Overview

The **iii pattern** (Event-Driven Architecture) transforms agent communications from synchronous HTTP requests to **asynchronous event streams** — enabling true agent autonomy, horizontal scalability, and seamless integration with the PAI-Protocol ecosystem.

> **Core Philosophy**: "Agents don't call APIs. Agents emit events. The world reacts."

---

## Architecture Shift 🔄

### Before: Synchronous HTTP (Request-Response)

```
┌─────────────┐     HTTP POST      ┌─────────────┐
│   Agent A   │ ─────────────────► │   Agent B   │
│  (Client)   │ ◄───────────────── │  (Server)   │
└─────────────┘   JSON Response    └─────────────┘
       │                              │
       ▼                              ▼
  Blocks until                    Must be
  response arrives                always up
```

**Problems:**
- ❌ Temporal coupling (both must be up)
- ❌ Scaling requires load balancers
- ❌ No natural retry/replay
- ❌ Tight API contracts
- ❌ Agent B is a "server" not an agent

---

### After: Async Events (iii Pattern)

```
┌─────────────┐     Event Stream      ┌─────────────┐
│   Agent A   │ ─────────────────────► │   Event Bus │
│  (Emitter)  │   PaymentRequested    │  (Kafka/    │
└─────────────┘                       │  NATS/Redis)│
       │                              └──────┬──────┘
       │                                     │
       ▼                                     ▼
  Continues                          ┌─────────────┐
  immediately                         │  Agent B    │
  (non-blocking)                     │ (Consumer)  │
                                      └─────────────┘
       │                                     │
       ▼                                     ▼
  Emits:                           Emits:
  PaymentCompleted            PaymentProcessed
```

**Benefits:**
- ✅ Temporal decoupling (fire-and-forget)
- ✅ Natural horizontal scaling
- ✅ Built-in replay/debugging
- ✅ Loose contracts (event schemas)
- ✅ All participants are agents

---

## Core Concepts 🧩

### 1. Event Structure

```typescript
// packages/iii/src/types.ts

interface iiiEvent<T = unknown> {
  // ─── Identity ───
  eventId: string;           // UUID v7 (time-ordered)
  eventType: string;         // Reverse domain: com.pai.payment.requested
  timestamp: number;         // Unix ms (nanosecond precision)
  
  // ─── Causation ───
  causationId?: string;      // Event that caused this
  correlationId?: string;    // Business transaction ID
  traceId?: string;          // Distributed tracing
  
  // ─── Agent Context ───
  sourceAgent: string;       // did:agent:pi:alice
  targetAgent?: string;      // did:agent:pi:bob (optional)
  
  // ─── Payload ───
  payload: T;                // Typed event data
  
  // ─── Metadata ───
  schemaVersion: number;     // For evolution
  priority: 'low' | 'normal' | 'high' | 'critical';
  ttl?: number;              // Time-to-live (ms)
  idempotencyKey?: string;   // For exactly-once
}

interface EventSchema {
  eventType: string;
  schema: JSONSchema;
  version: number;
  deprecated?: boolean;
}
```

### 2. Event Categories

| Category | Prefix | Examples |
|----------|--------|----------|
| **Identity** | `com.pai.identity.*` | `created`, `verified`, `deactivated` |
| **Commerce** | `com.pai.payment.*` | `requested`, `escrowed`, `released`, `disputed` |
| **Trust** | `com.pai.trust.*` | `score_updated`, `stamp_claimed`, `tier_changed` |
| **Skills** | `com.pai.skill.*` | `published`, `invoked`, `updated` |
| **Discovery** | `com.pai.discovery.*` | `capability_broadcast`, `agent_found` |
| **Lifecycle** | `com.pai.agent.*` | `deployed`, `paused`, `terminated` |
| **System** | `com.pai.system.*` | `health_check`, `metrics`, `alert` |

### 3. Event Flow Patterns

```
┌─────────────────────────────────────────────────────────────────┐
│                    iii EVENT FLOW PATTERNS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. FIRE-AND-FORGET (One-way)                                   │
│  ┌─────┐    Event    ┌─────┐                                    │
│  │ A   │ ──────────► │ Bus │ ──► [B, C, D consume independently]│
│  └─────┘             └─────┘                                    │
│                                                                  │
│  2. REQUEST-REPLY (Correlated)                                  │
│  ┌─────┐    Request  ┌─────┐    Reply   ┌─────┐                │
│  │ A   │ ──────────► │ Bus │ ◄───────── │ B   │                │
│  └─────┘             └─────┘            └─────┘                │
│    │                   │                   │                    │
│    └───────────────────┴─────────────────┘                     │
│              correlationId links them                            │
│                                                                  │
│  3. SAGA (Distributed Transaction)                              │
│  ┌─────┐  Step1  ┌─────┐  Step2  ┌─────┐  Step3  ┌─────┐       │
│  │ A   │ ──────► │ B   │ ──────► │ C   │ ──────► │ D   │       │
│  └─────┘         └─────┘         └─────┘         └─────┘       │
│    │              │              │              │                │
│    └──────────────┴──────────────┴──────────────┘               │
│              Compensation events on failure                      │
│                                                                  │
│  4. EVENT SOURCING (State Reconstruction)                       │
│  ┌─────┐    Event    ┌─────┐    Projection    ┌─────┐          │
│  │ A   │ ─────────► │ Bus │ ─────────────► │ Store│          │
│  └─────┘             └─────┘                └─────┘          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Implementation 🛠️

### 1. Event Bus Interface

```typescript
// packages/iii/src/event-bus.ts

interface EventBus {
  // Core operations
  publish<T>(event: iiiEvent<T>): Promise<void>;
  subscribe(pattern: string, handler: EventHandler): Subscription;
  unsubscribe(subscription: Subscription): void;
  
  // Advanced
  replay(fromTimestamp: number, pattern: string): AsyncIterable<iiiEvent>;
  snapshot(aggregateId: string): Promise<AggregateState>;
}

interface EventHandler {
  (event: iiiEvent): Promise<void>;
}

interface Subscription {
  id: string;
  pattern: string;
  handler: EventHandler;
  unsubscribe(): void;
}
```

### 2. Kafka Implementation (Production)

```typescript
// packages/iii/src/kafka-bus.ts

import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';

class KafkaEventBus implements EventBus {
  private kafka: Kafka;
  private producer: Producer;
  private consumers: Map<string, Consumer> = new Map();
  private handlers: Map<string, EventHandler[]> = new Map();
  
  constructor(config: KafkaConfig) {
    this.kafka = new Kafka(config);
    this.producer = this.kafka.producer({ 
      allowAutoCreateTopics: true,
      transactionTimeout: 30000 
    });
  }
  
  async connect(): Promise<void> {
    await this.producer.connect();
  }
  
  async publish<T>(event: iiiEvent<T>): Promise<void> {
    const topic = this.getTopic(event.eventType);
    const key = event.sourceAgent; // Partition by agent
    
    await this.producer.send({
      topic,
      messages: [{
        key,
        value: JSON.stringify(event),
        headers: {
          eventType: event.eventType,
          eventId: event.eventId,
          causationId: event.causationId || '',
          correlationId: event.correlationId || '',
          traceId: event.traceId || '',
          schemaVersion: String(event.schemaVersion),
          priority: event.priority
        },
        timestamp: String(event.timestamp)
      }],
      // Idempotent production
      acks: 'all'
    });
  }
  
  async subscribe(pattern: string, handler: EventHandler): Promise<Subscription> {
    const topic = this.getTopic(pattern);
    const groupId = `iii-${pattern}-${Date.now()}`;
    
    const consumer = this.kafka.consumer({ groupId });
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning: false });
    
    const subscriptionId = `sub-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    
    await consumer.run({
      eachMessage: async ({ message }: EachMessagePayload) => {
        try {
          const event = JSON.parse(message.value?.toString() || '{}') as iiiEvent;
          await handler(event);
        } catch (error) {
          // Dead letter queue
          await this.sendToDLQ(message, error);
        }
      }
    });
    
    this.consumers.set(subscriptionId, consumer);
    this.handlers.set(subscriptionId, [handler]);
    
    return {
      id: subscriptionId,
      pattern,
      handler,
      unsubscribe: async () => {
        await consumer.disconnect();
        this.consumers.delete(subscriptionId);
        this.handlers.delete(subscriptionId);
      }
    };
  }
  
  private getTopic(eventType: string): string {
    // com.pai.payment.requested → pai.payment.requested
    return `iii.${eventType.replace('com.pai.', '')}`;
  }
  
  private async sendToDLQ(message: any, error: Error): Promise<void> {
    // Send to dead letter queue for inspection
    await this.producer.send({
      topic: 'iii.dlq',
      messages: [{
        value: JSON.stringify({
          originalMessage: message,
          error: error.message,
          timestamp: Date.now()
        })
      }]
    });
  }
}
```

### 3. NATS Implementation (Lightweight)

```typescript
// packages/iii/src/nats-bus.ts

import { connect, NatsConnection, Subscription, JsonCodec } from 'nats.ws';

class NatsEventBus implements EventBus {
  private nc: NatsConnection;
  private subscriptions: Map<string, Subscription> = new Map();
  private codec = JsonCodec<iiiEvent>();
  
  async connect(url: string): Promise<void> {
    this.nc = await connect({ servers: url });
  }
  
  async publish<T>(event: iiiEvent<T>): Promise<void> {
    const subject = this.getSubject(event.eventType);
    this.nc.publish(subject, this.codec.encode(event), {
      headers: {
        'event-id': event.eventId,
        'causation-id': event.causationId || '',
        'correlation-id': event.correlationId || '',
        'trace-id': event.traceId || '',
        'priority': event.priority
      }
    });
  }
  
  async subscribe(pattern: string, handler: EventHandler): Promise<Subscription> {
    const subject = this.getSubject(pattern);
    const sub = this.nc.subscribe(subject);
    
    (async () => {
      for await (const msg of sub) {
        try {
          const event = this.codec.decode(msg.data);
          await handler(event);
        } catch (error) {
          // Handle error
        }
      }
    })();
    
    const id = `sub-${Date.now()}`;
    this.subscriptions.set(id, sub);
    
    return {
      id,
      pattern,
      handler,
      unsubscribe: async () => {
        await sub.unsubscribe();
        this.subscriptions.delete(id);
      }
    };
  }
  
  private getSubject(eventType: string): string {
    return `iii.${eventType.replace(/\./g, '.')}`;
  }
}
```

---

## Agent Integration 🤖

### Event-Driven Agent Base Class

```typescript
// packages/agent-kit/src/iii-agent.ts

abstract class iiiAgent {
  protected bus: EventBus;
  protected agentId: string;
  private subscriptions: Subscription[] = [];
  
  constructor(bus: EventBus, agentId: string) {
    this.bus = bus;
    this.agentId = agentId;
  }
  
  // Emit event
  protected async emit<T>(eventType: string, payload: T, options: {
    targetAgent?: string;
    causationId?: string;
    correlationId?: string;
    priority?: 'low' | 'normal' | 'high' | 'critical';
  } = {}): Promise<void> {
    const event: iiiEvent<T> = {
      eventId: uuidv7(),
      eventType,
      timestamp: Date.now(),
      sourceAgent: this.agentId,
      targetAgent: options.targetAgent,
      causationId: options.causationId,
      correlationId: options.correlationId,
      priority: options.priority || 'normal',
      payload,
      schemaVersion: 1
    };
    
    await this.bus.publish(event);
  }
  
  // Handle incoming events
  protected async on<T>(eventType: string, handler: (event: iiiEvent<T>) => Promise<void>): Promise<void> {
    const subscription = await this.bus.subscribe(eventType, async (event) => {
      // Filter by target if specified
      if (event.targetAgent && event.targetAgent !== this.agentId) {
        return;
      }
      await handler(event);
    });
    this.subscriptions.push(subscription);
  }
  
  // Request-reply pattern
  protected async request<T, R>(
    eventType: string, 
    payload: T, 
    replyType: string,
    timeout = 30000
  ): Promise<R> {
    const correlationId = uuidv4();
    
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error('Request timeout')), timeout);
      
      const replySub = this.bus.subscribe(replyType, async (event) => {
        if (event.correlationId === correlationId) {
          clearTimeout(timeoutId);
          await replySub.unsubscribe();
          resolve(event.payload as R);
        }
      });
      
      this.emit(eventType, payload, { correlationId });
    });
  }
  
  async shutdown(): Promise<void> {
    await Promise.all(this.subscriptions.map(s => s.unsubscribe()));
  }
}

// Usage Example
class PaymentAgent extends iiiAgent {
  constructor(bus: EventBus) {
    super(bus, 'did:agent:pi:payment-agent');
    
    // Handle payment requests
    this.on('com.pai.payment.requested', async (event) => {
      const { amount, toAgent, memo } = event.payload;
      
      // Process payment
      const result = await this.processPayment(event.payload);
      
      // Emit completion
      await this.emit('com.pai.payment.completed', {
        paymentId: result.id,
        txHash: result.txHash,
        amount: result.amount
      }, {
        causationId: event.eventId,
        correlationId: event.correlationId,
        targetAgent: event.sourceAgent
      });
    });
  }
  
  private async processPayment(payload: any) {
    // Payment logic here
    return { id: 'pay_123', txHash: '0xabc...', amount: payload.amount };
  }
}
```

---

## Schema Registry 📋

```typescript
// packages/iii/src/schema-registry.ts

class SchemaRegistry {
  private schemas: Map<string, EventSchema> = new Map();
  
  register(schema: EventSchema): void {
    if (this.schemas.has(schema.eventType)) {
      const existing = this.schemas.get(schema.eventType)!;
      if (schema.version <= existing.version) {
        throw new Error(`Schema version must increase: ${schema.eventType}`);
      }
    }
    this.schemas.set(schema.eventType, schema);
  }
  
  get(eventType: string): EventSchema | undefined {
    return this.schemas.get(eventType);
  }
  
  validate(event: iiiEvent): { valid: boolean; errors: string[] } {
    const schema = this.schemas.get(event.eventType);
    if (!schema) return { valid: false, errors: ['Unknown event type'] };
    
    // JSON Schema validation
    const errors = validate(schema.schema, event.payload);
    return { valid: errors.length === 0, errors };
  }
}

// Payment Event Schema
const paymentRequestedSchema: EventSchema = {
  eventType: 'com.pai.payment.requested',
  version: 1,
  schema: {
    type: 'object',
    required: ['fromAgent', 'toAgent', 'amount', 'currency', 'idempotencyKey'],
    properties: {
      fromAgent: { type: 'string', format: 'did' },
      toAgent: { type: 'string', format: 'did' },
      amount: { type: 'number', minimum: 0.01, maximum: 1000000 },
      currency: { type: 'string', enum: ['PI'] },
      memo: { type: 'string', maxLength: 500 },
      idempotencyKey: { type: 'string', format: 'uuid' }
    }
  }
};
```

---

## Observability 📊

### Event Metrics

```typescript
// packages/iii/src/metrics.ts

interface EventMetrics {
  // Throughput
  eventsPublished: Counter;
  eventsConsumed: Counter;
  eventsFailed: Counter;
  
  // Latency
  publishLatency: Histogram;
  consumeLatency: Histogram;
  endToEndLatency: Histogram;
  
  // Queue health
  queueLag: Gauge;
  consumerCount: Gauge;
  dlqSize: Gauge;
}

// Distributed Tracing Integration
interface TracedEvent extends iiiEvent {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  
  // W3C TraceContext headers
  traceparent: string;    // 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01
  tracestate?: string;
}
```

---

## Migration from HTTP 🔄

### Gradual Migration Strategy

```typescript
// packages/iii/src/http-bridge.ts

class HttpEventBridge {
  constructor(private bus: EventBus) {}
  
  // Wrap existing HTTP endpoints
  async handleRequest(req: Request, eventType: string): Promise<Response> {
    const payload = await req.json();
    const correlationId = req.headers.get('x-correlation-id') || uuidv4();
    
    // Emit event
    await this.bus.publish({
      eventId: uuidv7(),
      eventType,
      timestamp: Date.now(),
      sourceAgent: 'http-bridge',
      causationId: req.headers.get('x-event-id'),
      correlationId,
      priority: 'normal',
      payload,
      schemaVersion: 1
    });
    
    // For request-reply, wait for response
    if (this.isRequestReply(eventType)) {
      return this.waitForReply(correlationId);
    }
    
    return new Response(JSON.stringify({ accepted: true, correlationId }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
```

---

## Testing 🧪

```typescript
// packages/iii/__tests__/event-bus.test.ts

describe('iii Event Bus', () => {
  let bus: EventBus;
  let receivedEvents: iiiEvent[] = [];
  
  beforeEach(() => {
    bus = new InMemoryEventBus();
    receivedEvents = [];
  });
  
  it('should publish and subscribe', async () => {
    await bus.subscribe('com.pai.test', async (event) => {
      receivedEvents.push(event);
    });
    
    await bus.publish({
      eventId: 'test-1',
      eventType: 'com.pai.test',
      timestamp: Date.now(),
      sourceAgent: 'did:agent:pi:test',
      payload: { message: 'hello' },
      schemaVersion: 1
    });
    
    await waitFor(() => receivedEvents.length === 1);
    expect(receivedEvents[0].payload.message).toBe('hello');
  });
  
  it('should maintain causality', async () => {
    const causationId = 'event-1';
    
    await bus.publish({
      eventId: 'event-1',
      eventType: 'com.pai.step1',
      timestamp: Date.now(),
      sourceAgent: 'did:agent:pi:a',
      payload: {},
      schemaVersion: 1
    });
    
    await bus.publish({
      eventId: 'event-2',
      eventType: 'com.pai.step2',
      timestamp: Date.now(),
      sourceAgent: 'did:agent:pi:b',
      causationId,
      payload: {},
      schemaVersion: 1
    });
    
    const events = await bus.replay(0, 'com.pai.step2');
    expect(events[0].causationId).toBe('event-1');
  });
  
  it('should support idempotency', async () => {
    const idempotencyKey = 'pay-123';
    
    await bus.publish({
      eventId: 'evt-1',
      eventType: 'com.pai.payment.requested',
      timestamp: Date.now(),
      sourceAgent: 'did:agent:pi:a',
      payload: { idempotencyKey },
      schemaVersion: 1
    });
    
    // Duplicate should be detected
    await bus.publish({
      eventId: 'evt-2',
      eventType: 'com.pai.payment.requested',
      timestamp: Date.now(),
      sourceAgent: 'did:agent:pi:a',
      payload: { idempotencyKey },
      schemaVersion: 1
    });
    
    // Only one should be processed
    const processed = await getProcessedPayments(idempotencyKey);
    expect(processed).toHaveLength(1);
  });
});
```

---

## Related Patterns 🔗

- [zeroclaw Pattern: Ultra-Lightweight Engine](/guide/guides/zeroclaw-pattern) ⚡
- [browser-harness Pattern: Unified Standards](/guide/guides/browser-harness-pattern) 🌐
- [Hybrid Loop Architecture](/guide/guides/loop-architecture) 🔄
- [Agent Commerce Protocol (ACP)](/guide/guides/acp-implementation) 💰

---

*iii — Where Events Flow, Agents Grow.* 📡