'use client';

/**
 * Plan PDF support (spec batch E):
 * - When a plan carries a pdfUrl (uploaded by the coach), the trainee sees an
 *   embedded viewer + a download button.
 * - «تصدير PDF» for structured plans uses the browser print view: the page's
 *   print stylesheet hides everything except the element with
 *   [data-print-area], so the trainee saves/prints just the plan.
 */
import { Button } from '@/components/ui/button';
import { Download, FileText, Printer } from 'lucide-react';

export function PlanPdfViewer({ pdfUrl, title }: { pdfUrl: string; title?: string }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3 print:hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-foreground flex items-center gap-2">
          <FileText className="w-5 h-5 text-orange-500" />
          {title || 'نسخة PDF من الخطة'}
        </h3>
        <a href={pdfUrl} target="_blank" rel="noreferrer" download>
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
      title="يفتح نافذة الطباعة — اختر «حفظ كـ PDF» لحفظ الخطة"
    >
      <Printer className="w-4 h-4 ml-1" />
      تصدير PDF
    </Button>
  );
}

/** Global print rules: only the [data-print-area] subtree prints. */
export function PlanPrintStyles() {
  return (
    <style>{`
      @media print {
        body * { visibility: hidden !important; }
        [data-print-area], [data-print-area] * { visibility: visible !important; }
        [data-print-area] { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; }
      }
    `}</style>
  );
}
