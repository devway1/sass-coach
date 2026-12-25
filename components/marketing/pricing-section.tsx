'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Star, Zap, Shield, AlertCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuthStore } from '@/store';
import { toast } from 'sonner';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface ApiPackage {
  id: string;
  slug?: string;
  name: string;
  description?: string | null;
  price: number;
  currency?: string;
  durationMonths?: number;
  features?: unknown;
  isPopular?: boolean;
}

interface PlanCard {
  id: string;
  /** Real backend package id (id above is the slug, used as the React key). */
  apiId: string;
  name: string;
  price: number;
  currencyLabel: string;
  duration: string;
  description?: string | null;
  features: string[];
  isPopular: boolean;
}

const ICONS = [Zap, Star, Shield];
const COLORS = [
  { color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
  { color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
  { color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
];

function toFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    // 'weeklyFollowUp' is a machine-readable feature flag, not a bullet.
    return raw.filter((f): f is string => typeof f === 'string' && f !== 'weeklyFollowUp');
  }
  return [];
}

export function PricingSection() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isTrainee = isAuthenticated && user?.role === 'client';
  const [plans, setPlans] = useState<PlanCard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [mySubs, setMySubs] = useState<any[]>([]);
  const [subscribingId, setSubscribingId] = useState<string | null>(null);

  // A logged-in trainee's own subscriptions, so each plan button can show
  // its real state (current plan / pending activation) instead of always
  // sending the user back to the register form (QA 2026-11-30).
  useEffect(() => {
    if (!isTrainee) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/subscriptions');
        if (!cancelled) setMySubs(Array.isArray(data) ? data : data?.items || []);
      } catch { /* subscribe attempt will surface the error */ }
    })();
    return () => { cancelled = true; };
  }, [isTrainee]);

  // Subscribing from the public site lands the trainee in the dashboard
  // subscription page (spec item 14): there he confirms «هل أنت متأكد من
  // الاشتراك في خطة كذا؟», chooses his coach, and completes payment.
  const subscribe = (plan: PlanCard) => {
    router.push(`/dashboard/subscription?package=${encodeURIComponent(plan.id)}`);
  };

  const subForPlan = (plan: PlanCard) =>
    mySubs.find((s: any) => (s.package?.id || s.packageId) === plan.apiId);

  const staffHome = user?.role === 'coach' ? '/coach/dashboard' : '/admin/dashboard';

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    (async () => {
      try {
        const data = await api.get<ApiPackage[]>('/packages', { auth: false });
        if (cancelled) return;
        if (Array.isArray(data)) {
          setPlans(
            data.map((pkg) => ({
              id: pkg.slug || pkg.id,
              apiId: pkg.id,
              name: pkg.name,
              price: pkg.price,
              currencyLabel: !pkg.currency || pkg.currency === 'SAR' || pkg.currency === 'EGP' ? 'ج.م' : pkg.currency,
              duration:
                pkg.durationMonths && pkg.durationMonths > 1 ? `${pkg.durationMonths} شهور` : 'شهر',
              description: pkg.description,
              features: toFeatures(pkg.features),
              isPopular: !!pkg.isPopular,
            }))
          );
        } else {
          setFailed(true);
        }
      } catch {
        // No fallback plans: on failure we show an honest error note instead
        // of invented pricing.
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const loading = plans === null && !failed;

  return (
    <section id="pricing" className="section-padding bg-background">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            الباقات والأسعار
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            استثمر في جسمك وصحتك
          </h2>
          <p className="text-muted-foreground">
            باقات مرنة تناسب احتياجاتك وميزانيتك مع ضمان استرداد المبلغ خلال 7 أيام
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-6" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-3xl border-2 border-border bg-card p-7">
                <Skeleton className="mb-4 h-12 w-12 rounded-xl" />
                <Skeleton className="mb-2 h-6 w-24" />
                <Skeleton className="mb-6 h-10 w-20 rounded-lg" />
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <Skeleton className="mt-7 h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {failed && (
          <div className="max-w-xl mx-auto mb-6 flex items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-5 text-center">
            <AlertCircle className="w-5 h-5 text-orange-500 shrink-0" />
            <p className="text-muted-foreground text-sm font-medium">
              تعذر تحميل الباقات حالياً — تحقق من الاتصال وحاول مرة أخرى
            </p>
            <Button variant="outline" className="rounded-xl" onClick={() => setReloadKey((k) => k + 1)}>إعادة المحاولة</Button>
          </div>
        )}

        {!loading && !failed && plans !== null && plans.length === 0 && (
          <p className="text-center text-muted-foreground mb-6">لا توجد باقات متاحة حالياً</p>
        )}

        {plans !== null && plans.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {plans.map((plan, i) => {
              const Icon = ICONS[i % ICONS.length];
              const style = COLORS[i % COLORS.length];
              const sub = isTrainee ? subForPlan(plan) : null;
              return (
                <div
                  key={plan.id}
                  className={cn(
                    'rounded-3xl p-7 border-2 transition-all duration-300 hover:shadow-2xl relative flex flex-col',
                    plan.isPopular
                      ? 'border-orange-500 shadow-xl shadow-orange-500/20 bg-card scale-[1.02]'
                      : 'border-border bg-card hover:-translate-y-1'
                  )}
                >
                  {/* Popular Badge */}
                  {plan.isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <Badge className="bg-orange-500 text-white border-none px-4 py-1 font-bold text-xs shadow-lg shadow-orange-500/30">
                        الأكثر شيوعاً
                      </Badge>
                    </div>
                  )}

                  {/* Plan Header */}
                  <div className="mb-6">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center mb-4',
                        style.bg
                      )}
                    >
                      <Icon className={cn('w-6 h-6', style.color)} />
                    </div>
                    <h3 className="text-xl font-black text-foreground">{plan.name}</h3>
                    {plan.description && (
                      <p className="text-muted-foreground text-sm mt-1">{plan.description}</p>
                    )}
                  </div>

                  {/* Price */}
                  <div className="mb-6">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-foreground">{plan.price}</span>
                      <span className="text-muted-foreground font-medium">
                        {plan.currencyLabel} / {plan.duration}
                      </span>
                    </div>
                  </div>

                  {/* Features (from the API only) */}
                  {plan.features.length > 0 && (
                    <ul className="space-y-3 mb-8 flex-1">
                      {plan.features.map((feature, fi) => (
                        <li key={fi} className="flex items-start gap-2.5 text-sm">
                          <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                          <span className="text-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* CTA — logged-in trainees subscribe in place (POST
                      /subscriptions); guests go to the register form; staff
                      go to their dashboard. Previously every button linked
                      to /register even for a signed-in trainee (QA 2026-11-30). */}
                  {isTrainee && sub?.status === 'ACTIVE' ? (
                    <Button disabled className="mt-auto w-full rounded-2xl font-bold py-6 bg-green-500 text-white">
                      باقتك الحالية ✓
                    </Button>
                  ) : isTrainee && sub?.status === 'PENDING' ? (
                    <Button disabled className="mt-auto w-full rounded-2xl font-bold py-6 bg-amber-500 text-white">
                      قيد التفعيل — بانتظار تأكيد الدفع
                    </Button>
                  ) : isTrainee ? (
                    <Button
                      onClick={() => subscribe(plan)}
                      className={cn(
                        'mt-auto w-full rounded-2xl font-bold py-6',
                        plan.isPopular
                          ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25'
                          : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground'
                      )}
                    >
                      اشترك الآن
                    </Button>
                  ) : isAuthenticated ? (
                    <Link href={staffHome} className="mt-auto">
                      <Button className="w-full rounded-2xl font-bold py-6 bg-secondary hover:bg-secondary/80 text-secondary-foreground">
                        لوحة التحكم
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/register" className="mt-auto">
                      <Button
                        className={cn(
                          'w-full rounded-2xl font-bold py-6',
                          plan.isPopular
                            ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25'
                            : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground'
                        )}
                      >
                        ابدأ الآن
                      </Button>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Guarantee */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-3 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-2xl px-6 py-4">
            <Shield className="w-5 h-5 text-green-600 dark:text-green-400" />
            <span className="text-green-700 dark:text-green-400 font-semibold text-sm">
              ضمان استرداد المبلغ خلال 7 أيام - بدون شروط
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
