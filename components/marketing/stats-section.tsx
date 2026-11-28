'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const stats = [
  {
    value: 500,
    suffix: '+',
    label: 'عميل محوّل',
    description: 'من مختلف دول العالم العربي',
    color: 'text-orange-500',
    bg: 'bg-orange-50 dark:bg-orange-500/10',
  },
  {
    value: 98,
    suffix: '%',
    label: 'نسبة رضا العملاء',
    description: 'تقييمات حقيقية من عملائنا',
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-500/10',
  },
  {
    value: 5,
    suffix: '+',
    label: 'سنوات خبرة',
    description: 'في التدريب والتغذية الرياضية',
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-500/10',
  },
  {
    value: 12,
    suffix: ' كجم',
    label: 'متوسط الخسارة',
    description: 'للعميل الواحد في 3 أشهر',
    color: 'text-rose-600',
    bg: 'bg-rose-50 dark:bg-rose-500/10',
  },
];

function AnimatedCounter({
  value,
  suffix,
  duration = 2000,
}: {
  value: number;
  suffix: string;
  duration?: number;
}) {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;
    let start = 0;
    const step = value / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [hasStarted, value, duration]);

  return (
    <div ref={ref} className="text-4xl font-black tabular-nums">
      {count}
      {suffix}
    </div>
  );
}

export function StatsSection() {
  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container-custom">
        <div className="text-center mb-12">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            الأرقام تتحدث
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground">
            إنجازات حقيقية وأرقام موثّقة
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div
              key={index}
              className={cn(
                'rounded-2xl p-6 text-center transition-all duration-300 hover:scale-105 hover:shadow-xl',
                stat.bg
              )}
            >
              <div className={cn('mb-1', stat.color)}>
                <AnimatedCounter value={stat.value} suffix={stat.suffix} />
              </div>
              <div className="font-bold text-foreground text-base mt-2">{stat.label}</div>
              <div className="text-muted-foreground text-xs mt-1.5">{stat.description}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
