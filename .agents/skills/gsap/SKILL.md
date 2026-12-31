---
name: gsap
description: GSAP (GreenSock Animation Platform) and ScrollTrigger architecture for Next.js, React, and modern web applications.
---

# GSAP Animation & ScrollTrigger Engine

## 1. Core Principles & Setup
- High-performance, GPU-accelerated motion platform.
- Package dependencies: `npm install gsap @gsap/react`
- Safe SSR registration: Register plugins (`ScrollTrigger`, `useGSAP`) strictly on the client side (`typeof window !== 'undefined'`).
- React 18/19 safe scoping via `@gsap/react` `useGSAP` hook (handles automatic cleanup and zero memory leaks).

## 2. Standard Pattern in Next.js / React
```tsx
'use client';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function AnimatedSection() {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.from('.reveal-item', {
      scrollTrigger: {
        trigger: container.current,
        start: 'top 80%',
        toggleActions: 'play none none reverse'
      },
      y: 40,
      opacity: 0,
      stagger: 0.12,
      duration: 0.8,
      ease: 'power3.out'
    });
  }, { scope: container });

  return (
    <section ref={container}>
      <div className="reveal-item">Özellik 1</div>
      <div className="reveal-item">Özellik 2</div>
    </section>
  );
}
```

## 3. Pipeline Integration (Zincirleme Bağlantı)
- **Girdi:** Taste Skill ile kurgulanan bölümler ve React Bits bileşenleri.
- **İşleyiş:** Sayfa boyunca scroll tetiklemeli (ScrollTrigger), zaman çizelgeli (timeline) ağırbaşlı geçişleri yönetir.
- **Doğrulama:** Impeccable ile FPS ve jank kontrolü yapılır, Playwright CLI ile render bütünlüğü kanıtlanır.
