---
layout: doc
---

# zeroclaw Pattern: Ultra-Lightweight Engine Architecture 🚀

## Overview

The **zeroclaw pattern** is an architectural approach inspired by Go/Rust systems programming — building engines that operate in **<10MB memory footprint** with **sub-millisecond latency**. This pattern is already proven in `pai-port` transport layer.

> **Core Philosophy**: "Zero overhead, zero bloat, zero compromise. Every byte counts. Every cycle matters."

---

## Principles ⚙️

| Principle | Implementation | Target |
|-----------|----------------|--------|
| **Zero Allocation Hot Path** | Object pooling, stack allocation, arena allocators | 0 allocs/op |
| **Fixed Memory Budget** | Pre-allocated buffers, ring buffers, no dynamic growth | <10MB total |
| **Cache-Line Awareness** | Struct layout aligned to 64-byte cache lines | Zero false sharing |
| **Branch Prediction Friendly** | Likely/unlikely hints, hot/cold path separation | <1% mispredict |
| **SIMD Where Possible** | Vectorized framing, checksum, serialization | 4-8x throughput |

---

## Architecture 🏗️

```
┌─────────────────────────────────────────────────────────────────┐
│                      zeroclaw ENGINE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Transport  │  │   Framing    │  │   Codec      │          │
│  │   (pai-port) │──►│   (TLV)      │──►│   (CBOR)     │          │
│  │   < 2MB      │   │   < 1MB      │   │   < 1MB      │          │
│  └──────────────┘   └──────────────┘   └──────────────┘          │
│         │                 │                 │                     │
│         └─────────────────┼─────────────────┘                     │
│                           ▼                                       │
│              ┌─────────────────────────┐                          │
│              │    Memory Arena (4MB)    │                          │
│              │  ┌────────────────────┐  │                          │
│              │  │ Ring Buffer (2MB)  │  │  ── Ingress/Egress    │
│              │  │ Object Pool (1MB)  │  │  ── Frames, Buffers   │
│              │  │ Stack Scratch (1MB)│  │  ── Temp allocations  │
│              │  └────────────────────┘  │                          │
│              └─────────────────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Core Components 🧩

### 1. Ring Buffer (Lock-Free)

```go
// pkg/zeroclaw/ringbuffer.go
package zeroclaw

import (
	"sync/atomic"
	"unsafe"
)

// RingBuffer - Lock-free, cache-line aligned
type RingBuffer struct {
	buf        []byte
	size       uint32
	mask       uint32
	readPos    uint64
	writePos   uint64
	_          [56]byte // Cache line padding
}

func NewRingBuffer(sizeKB int) *RingBuffer {
	size := uint32(sizeKB * 1024)
	// Round to power of 2
	size--
	size |= size >> 1
	size |= size >> 2
	size |= size >> 4
	size |= size >> 8
	size |= size >> 16
	size++
	
	return &RingBuffer{
		buf:  make([]byte, size),
		size: size,
		mask: size - 1,
	}
}

// Write - Zero-copy when possible
func (rb *RingBuffer) Write(data []byte) (int, error) {
	wp := atomic.LoadUint64(&rb.writePos)
	rp := atomic.LoadUint64(&rb.readPos)
	
	available := rb.size - uint32(wp-rp)
	if uint32(len(data)) > available {
		return 0, ErrBufferFull
	}
	
	pos := wp & uint64(rb.mask)
	n := copy(rb.buf[pos:], data)
	atomic.AddUint64(&rb.writePos, uint64(n))
	return n, nil
}

// Read - Zero-copy slice
func (rb *RingBuffer) Read() ([]byte, error) {
	rp := atomic.LoadUint64(&rb.readPos)
	wp := atomic.LoadUint64(&rb.writePos)
	
	if rp == wp {
		return nil, ErrBufferEmpty
	}
	
	// Return slice directly from buffer (zero-copy)
	start := rp & uint64(rb.mask)
	end := wp & uint64(rb.mask)
	
	var data []byte
	if end > start {
		data = rb.buf[start:end]
	} else {
		// Wrapped - need to combine (rare)
		data = append(rb.buf[start:], rb.buf[:end]...)
	}
	
	atomic.AddUint64(&rb.readPos, uint64(len(data)))
	return data, nil
}
```

### 2. Object Pool (Zero-Alloc)

```go
// pkg/zeroclaw/pool.go
package zeroclaw

import "sync"

// FramePool - Pre-allocated frame objects
type FramePool struct {
	frames sync.Pool
	size   int
}

func NewFramePool(size, count int) *FramePool {
	// Pre-allocate
	frames := make([]*Frame, count)
	for i := 0; i < count; i++ {
		frames[i] = &Frame{
			Data: make([]byte, size),
		}
	}
	
	return &FramePool{
		size: size,
		frames: sync.Pool{
			New: func() interface{} {
				return &Frame{Data: make([]byte, size)}
			},
		},
	}
}

func (p *FramePool) Get() *Frame {
	f := p.frames.Get().(*Frame)
	f.Length = 0
	f.Flags = 0
	return f
}

func (p *FramePool) Put(f *Frame) {
	if cap(f.Data) == p.size {
		p.frames.Put(f)
	}
}

// Frame - Fixed-size, reusable
type Frame struct {
	Data   []byte
	Length uint32
	Flags  uint16
	_      [2]byte // Alignment
}
```

### 3. Memory Arena (Linear Allocator)

```go
// pkg/zeroclaw/arena.go
package zeroclaw

import "unsafe"

// Arena - Bump-pointer allocator for scratch space
type Arena struct {
	buf      []byte
	offset   uint32
	size     uint32
	_        [4]byte // Alignment
}

func NewArena(sizeKB int) *Arena {
	size := uint32(sizeKB * 1024)
	return &Arena{
		buf:  make([]byte, size),
		size: size,
	}
}

func (a *Arena) Alloc(size uint32) []byte {
	// Align to 8 bytes
	aligned := (size + 7) &^ 7
	newOffset := a.offset + aligned
	
	if newOffset > a.size {
		return nil // Arena exhausted
	}
	
	ptr := unsafe.Pointer(&a.buf[a.offset])
	a.offset = newOffset
	return unsafe.Slice((*byte)(ptr), size)
}

func (a *Arena) Reset() {
	a.offset = 0
}

func (a *Arena) Checkpoint() uint32 {
	return a.offset
}

func (a *Arena) Restore(checkpoint uint32) {
	a.offset = checkpoint
}
```

---

## Integration with pai-port 🔌

```go
// cmd/pai-port/main.go
package main

import (
	"log"
	"github.com/pai-universe/pai-port/pkg/zeroclaw"
)

func main() {
	// Initialize zeroclaw engine
	engine := zeroclaw.NewEngine(zeroclaw.Config{
		RingBufferSize:  2 * 1024 * 1024,  // 2MB
		ObjectPoolSize:  1024,             // 1KB frames
		ObjectPoolCount: 8192,             // 8K frames = 8MB
		ArenaSize:       4 * 1024 * 1024,  // 4MB
	})
	defer engine.Close()
	
	// Start transport with zeroclaw framing
	transport := zeroclaw.NewTransport(engine)
	
	if err := transport.Listen(":9000"); err != nil {
		log.Fatal(err)
	}
}
```

---

## Performance Targets 📊

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Memory Footprint** | < 10MB RSS | `ps -o rss` |
| **Allocation Rate** | 0 allocs/op (hot path) | `go test -bench=. -benchmem` |
| **Latency (P99)** | < 100μs | `wrk -t4 -c100 -d30s` |
| **Throughput** | > 1M msgs/sec | `go test -bench=Transport` |
| **CPU per msg** | < 500 cycles | `perf stat` |
| **GC Pressure** | Zero (no heap allocs) | `GOGC=off` |

---

## Rust Port (Optional) 🦀

```rust
// zeroclaw-rs/src/lib.rs
use std::sync::atomic::{AtomicU64, Ordering};
use std::alloc::{Layout, alloc, dealloc};

pub struct RingBuffer {
    buf: *mut u8,
    size: usize,
    mask: usize,
    read_pos: AtomicU64,
    write_pos: AtomicU64,
}

impl RingBuffer {
    pub fn new(size_kb: usize) -> Self {
        let size = size_kb * 1024;
        let size = size.next_power_of_two();
        let layout = Layout::from_size_align(size, 64).unwrap();
        let buf = unsafe { alloc(layout) };
        
        RingBuffer {
            buf,
            size,
            mask: size - 1,
            read_pos: AtomicU64::new(0),
            write_pos: AtomicU64::new(0),
        }
    }
    
    pub fn write(&self, data: &[u8]) -> Result<usize, RingError> {
        // Lock-free implementation using atomic operations
        // ...
    }
}

impl Drop for RingBuffer {
    fn drop(&mut self) {
        let layout = Layout::from_size_align(self.size, 64).unwrap();
        unsafe { dealloc(self.buf, layout) }
    }
}
```

---

## Testing Strategy 🧪

```go
// pkg/zeroclaw/zeroclaw_test.go
package zeroclaw

import (
	"testing"
	"runtime"
)

func BenchmarkRingBufferWrite(b *testing.B) {
	rb := NewRingBuffer(1024)
	data := make([]byte, 256)
	
	b.ResetTimer()
	b.ReportAllocs()
	
	for i := 0; i < b.N; i++ {
		rb.Write(data)
		rb.Read()
	}
}

func TestZeroAllocations(t *testing.T) {
	rb := NewRingBuffer(1024)
	data := make([]byte, 256)
	
	// Warm up
	for i := 0; i < 1000; i++ {
		rb.Write(data)
		rb.Read()
	}
	
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	allocsBefore := m.Mallocs
	
	// Hot path
	for i := 0; i < 10000; i++ {
		rb.Write(data)
		rb.Read()
	}
	
	runtime.ReadMemStats(&m)
	allocsAfter := m.Mallocs
	
	if allocsAfter > allocsBefore {
		t.Errorf("Unexpected allocations: %d", allocsAfter-allocsBefore)
	}
}
```

---

## Related Patterns 🔗

- [iii Pattern: Event-Driven Architecture](/guide/guides/iii-pattern) 📡
- [browser-harness Pattern: Unified Standards](/guide/guides/browser-harness-pattern) 🌐
- [Hybrid Loop Architecture](/guide/guides/loop-architecture) 🔄
- [pai-port Transport](/guide/guides/pai-port-transport) 🚛

---

*zeroclaw — Where Systems Programming Meets Agent Economy.* ⚡