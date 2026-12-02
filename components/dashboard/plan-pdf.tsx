'use client';

/**
 * Plan PDF support:
 * - When a plan carries a pdfUrl (uploaded by the coach), the trainee sees an
 *   embedded viewer + a download button (PlanPdfViewer).
 * - «تصدير PDF» for structured plans opens the browser print dialog. What
 *   prints is a DEDICATED print view (fixes round items 1 + 2): a portal at
 *   <body> level, hidden on screen, styled like the platform (Cairo, orange
 *   accents, bordered cards, dark text on white regardless of the app theme)
 *   containing the FULL plan — nutrition: summary + ALL meals; training: ALL
 *   days + ALL exercises — no matter which tab is open on screen, and with no
 *   UI chrome (no tab bars, pills or buttons) in the printout.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Download, FileText, Printer } from 'lucide-react';

export function PlanPdfViewer({ pdfUrl, title }: { pdfUrl: string; title?: string }) {
  // The plain URL renders inline in the iframe below. The download button
  // uses Cloudinary's fl_attachment variant of the SAME file, which sets
  // Content-Disposition: attachment — a plain link (even with the HTML
  // `download` attribute, ignored cross-origin) only opens the PDF in a
  // new tab instead of downloading it.
  const downloadUrl = pdfUrl.includes('/upload/')
    ? pdfUrl.replace('/upload/', '/upload/fl_attachment/')
    : pdfUrl;
  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3 print:hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-foreground flex items-center gap-2">
          <FileText className="w-5 h-5 text-orange-500" />
          {title || 'نسخة PDF من الخطة'}
        </h3>
        <a href={downloadUrl} target="_blank" rel="noreferrer">
          <Button size="sm" variant="outline" className="rounded-xl">
            <Download className="w-4 h-4 ml-1" />
            تحميل PDF
          </Button>
        </a>
      </div>
      <iframe
        src={pdfUrl}
        title={title || 'خطة PDF'}
        className="w-full h-[480px] rounded-xl border border-border bg-secondary/30"
      />
      <p className="text-[11px] text-muted-foreground">
        لو لم يظهر الملف داخل الإطار في متصفحك، استخدم زر «تحميل PDF» لفتحه مباشرة.
      </p>
    </div>
  );
}

export function ExportPdfButton({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className || 'rounded-xl print:hidden'}
      onClick={() => window.print()}
      title="يفتح نافذة الطباعة — اختر «حفظ كـ PDF» لحفظ الخطة كاملة"
    >
      <Printer className="w-4 h-4 ml-1" />
      تصدير PDF
    </Button>
  );
}

/**
 * Global print rules: on screen the print portal is display:none; when
 * printing, EVERYTHING else at body level is removed from the flow (not just
 * made invisible — so no blank pages) and only the portal prints.
 */
export function PlanPrintStyles() {
  return (
    <style>{`
      .plan-print-portal { display: none; }
      @media print {
        body > *:not(.plan-print-portal) { display: none !important; }
        .plan-print-portal { display: block !important; }
        .plan-print-portal * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        @page { margin: 10mm; }
      }
    `}</style>
  );
}

/** Renders the print-only document at <body> level (outside the app tree). */
export function PrintPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return createPortal(
    <div className="plan-print-portal" dir="rtl" style={{ fontFamily: "'Cairo', 'Segoe UI', Tahoma, sans-serif", color: '#171717', background: '#ffffff' }}>
      {children}
    </div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Nutrition print view — plan summary + ALL meals in one document     */
/* ------------------------------------------------------------------ */

export type NutritionPrintPlan = {
  title: string;
  description?: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  startDate?: string;
  endDate?: string;
  meals: {
    id: string;
    name: string;
    time?: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    foods: { name: string; quantity: number; unit: string; calories: number; protein: number }[];
  }[];
};

function PrintHeader({ kicker, title, meta }: { kicker: string; title: string; meta?: string }) {
  return (
    <div style={{ borderBottom: '3px solid #f97316', paddingBottom: 10, marginBottom: 16 }}>
      <p style={{ color: '#ea580c', fontWeight: 800, fontSize: 12, margin: 0 }}>SASS-Coach — {kicker}</p>
      <h1 style={{ fontSize: 22, fontWeight: 900, margin: '4px 0 0' }}>{title}</h1>
      {meta ? <p style={{ color: '#525252', fontSize: 12, margin: '2px 0 0' }}>{meta}</p> : null}
    </div>
  );
}

const ppCard: React.CSSProperties = {
  border: '1.5px solid #d4d4d4',
  borderRadius: 12,
  padding: '12px 14px',
  marginBottom: 12,
  breakInside: 'avoid',
  background: '#ffffff',
};

export function NutritionPlanPrintView({ plan }: { plan: NutritionPrintPlan }) {
  const proteinCal = Math.round(plan.protein * 4);
  const carbsCal = Math.round(plan.carbs * 4);
  const fatsCal = Math.round(plan.fats * 9);
  const base = plan.calories > 0 ? plan.calories : proteinCal + carbsCal + fatsCal;
  const pctOf = (v: number) => (base > 0 ? Math.round((v / base) * 100) : 0);
  const meta = [
    plan.startDate ? `بدأت في ${plan.startDate}` : '',
    plan.endDate ? `تنتهي في ${plan.endDate}` : '',
  ].filter(Boolean).join(' — ');
  return (
    <div>
      <PrintHeader kicker="النظام الغذائي" title={plan.title || 'خطتي الغذائية'} meta={meta} />
      <div style={ppCard}>
        <h2 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 10px', color: '#ea580c' }}>إجمالي السعرات والماكرو اليومي</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          {[
            { label: 'السعرات', value: `${plan.calories}`, unit: 'سعرة' },
            { label: 'البروتين', value: `${plan.protein}`, unit: 'جرام' },
            { label: 'الكربوهيدرات', value: `${plan.carbs}`, unit: 'جرام' },
            { label: 'الدهون', value: `${plan.fats}`, unit: 'جرام' },
          ].map((m) => (
            <div key={m.label} style={{ flex: 1, border: '1px solid #e5e5e5', borderRadius: 10, padding: '8px 6px', textAlign: 'center', background: '#fff7ed' }}>
              <div style={{ fontSize: 11, color: '#525252' }}>{m.label}</div>
              <div style={{ fontSize: 19, fontWeight: 900 }}>{m.value}</div>
              <div style={{ fontSize: 10, color: '#737373' }}>{m.unit}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 11.5, color: '#404040', margin: '10px 0 0' }}>
          توزيع السعرات: بروتين {proteinCal} سعرة ({pctOf(proteinCal)}٪) · كربوهيدرات {carbsCal} سعرة ({pctOf(carbsCal)}٪) · دهون {fatsCal} سعرة ({pctOf(fatsCal)}٪)
        </p>
      </div>
      {plan.description ? (
        <div style={ppCard}>
          <h2 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 6px', color: '#ea580c' }}>وصف الخطة من مدربك</h2>
          <p style={{ fontSize: 12.5, lineHeight: 1.9, margin: 0, whiteSpace: 'pre-wrap' }}>{plan.description}</p>
        </div>
      ) : null}
      <h2 style={{ fontSize: 16, fontWeight: 900, margin: '14px 0 10px' }}>الوجبات ({plan.meals.length})</h2>
      {plan.meals.map((meal) => (
        <div key={meal.id} style={ppCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid #e5e5e5', paddingBottom: 6, marginBottom: 8 }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 800, margin: 0 }}>
              {meal.name}
              {meal.time ? <span style={{ fontSize: 11.5, color: '#737373', fontWeight: 600 }}> · {meal.time}</span> : null}
            </h3>
            <span style={{ fontSize: 11.5, color: '#404040', fontWeight: 700 }}>
              {meal.calories} سعرة · بروتين {meal.protein}ج · كارب {meal.carbs}ج · دهون {meal.fats}ج
            </span>
          </div>
          {meal.foods.length === 0 ? (
            <p style={{ fontSize: 12, color: '#737373', margin: 0 }}>لا توجد مكونات مسجلة لهذه الوجبة</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ color: '#737373', textAlign: 'right' }}>
                  <th style={{ padding: '3px 0', fontWeight: 700 }}>المكوّن</th>
                  <th style={{ padding: '3px 0', fontWeight: 700 }}>الكمية</th>
                  <th style={{ padding: '3px 0', fontWeight: 700 }}>السعرات</th>
                  <th style={{ padding: '3px 0', fontWeight: 700 }}>البروتين</th>
                </tr>
              </thead>
              <tbody>
                {meal.foods.map((f, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '4px 0', fontWeight: 600 }}>{f.name}</td>
                    <td style={{ padding: '4px 0' }}>{f.quantity} {f.unit}</td>
                    <td style={{ padding: '4px 0' }}>{f.calories ? `${f.calories} سعرة` : '—'}</td>
                    <td style={{ padding: '4px 0' }}>{f.protein ? `${f.protein}ج` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
      <p style={{ fontSize: 10.5, color: '#a3a3a3', textAlign: 'center', marginTop: 8 }}>تم إنشاء هذا المستند من منصة SASS-Coach</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Training print view — ALL days + ALL exercises in one document      */
/* ------------------------------------------------------------------ */

export type WorkoutPrintDay = {
  name: string;
  focus?: string;
  weekNumber: number;
  exercises: {
    id: string;
    name: string;
    sets: number;
    reps: string;
    restSeconds: number;
    notes?: string;
    imageUrl?: string;
    muscleGroups: string[];
  }[];
};

export function WorkoutPlanPrintView({
  plan,
  days,
}: {
  plan: { title: string; description?: string; coachName?: string; startDate?: string; daysPerWeek?: number };
  days: WorkoutPrintDay[];
}) {
  const totalExercises = days.reduce((s, d) => s + d.exercises.length, 0);
  const meta = [
    plan.coachName ? `من إعداد المدرب ${plan.coachName}` : '',
    plan.startDate ? `تاريخ البدء: ${plan.startDate}` : '',
    `${plan.daysPerWeek ?? days.length} أيام/أسبوع`,
    `${totalExercises} تمرين`,
  ].filter(Boolean).join(' · ');
  return (
    <div>
      <PrintHeader kicker="البرنامج التدريبي" title={plan.title || 'برنامجي التدريبي'} meta={meta} />
      {plan.description ? (
        <div style={ppCard}>
          <h2 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 6px', color: '#ea580c' }}>وصف البرنامج</h2>
          <p style={{ fontSize: 12.5, lineHeight: 1.9, margin: 0, whiteSpace: 'pre-wrap' }}>{plan.description}</p>
        </div>
      ) : null}
      {days.map((day, di) => (
        <div key={di} style={{ marginBottom: 16 }}>
          <div style={{ background: '#fff7ed', border: '1.5px solid #fdba74', borderRadius: 12, padding: '9px 14px', marginBottom: 10, breakInside: 'avoid' }}>
            <h2 style={{ fontSize: 15.5, fontWeight: 900, margin: 0 }}>
              الأسبوع {day.weekNumber} — {day.name}
              {day.focus ? <span style={{ color: '#ea580c' }}> · {day.focus}</span> : null}
            </h2>
            <p style={{ fontSize: 11.5, color: '#525252', margin: '2px 0 0' }}>{day.exercises.length} تمرين في هذا اليوم</p>
          </div>
          {day.exercises.map((ex, ei) => (
            <div key={ex.id || ei} style={{ ...ppCard, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              {ex.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ex.imageUrl} alt={ex.name} style={{ width: 92, height: 69, objectFit: 'cover', borderRadius: 8, border: '1px solid #e5e5e5', flexShrink: 0 }} />
              ) : null}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13.5, fontWeight: 800, margin: 0 }}>
                  {ei + 1}. {ex.name}
                  {ex.muscleGroups.length ? (
                    <span style={{ fontSize: 10.5, color: '#ea580c', fontWeight: 700 }}> · {ex.muscleGroups.join('، ')}</span>
                  ) : null}
                </p>
                <p style={{ fontSize: 12, color: '#404040', margin: '3px 0 0' }}>
                  {ex.sets} مجموعات × {ex.reps}
                  {ex.restSeconds > 0 ? ` · راحة ${ex.restSeconds} ثانية` : ''}
                </p>
                {ex.notes ? <p style={{ fontSize: 11.5, color: '#525252', margin: '3px 0 0' }}>ملاحظات: {ex.notes}</p> : null}
              </div>
            </div>
          ))}
          {day.exercises.length === 0 ? (
            <p style={{ fontSize: 12, color: '#737373' }}>لا توجد تمارين مسجلة في هذا اليوم</p>
          ) : null}
        </div>
      ))}
      <p style={{ fontSize: 10.5, color: '#a3a3a3', textAlign: 'center', marginTop: 8 }}>تم إنشاء هذا المستند من منصة SASS-Coach</p>
    </div>
  );
}
