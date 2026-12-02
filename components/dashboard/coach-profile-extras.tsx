'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Save, X } from 'lucide-react';

/**
 * The coach's PUBLIC profile extras on his «الملف الشخصي» page — the same
 * fields and endpoint as the coach settings page (PATCH /coaches/me/profile,
 * coachProfileSchema): bio, specializations, certifications, experience
 * years and whether he is accepting new clients. Self-contained: loads its
 * own slice of GET /auth/me (coachProfile), like AvatarUpload does.
 */
export function CoachProfileExtras() {
  const [bio, setBio] = useState('');
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [newSpecialization, setNewSpecialization] = useState('');
  const [certifications, setCertifications] = useState<string[]>([]);
  const [newCertification, setNewCertification] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [isAcceptingClients, setIsAcceptingClients] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<any>('/auth/me');
        const cp = data?.coachProfile || {};
        setBio(cp.bio || '');
        setSpecializations(Array.isArray(cp.specializations) ? cp.specializations : []);
        setCertifications(Array.isArray(cp.certifications) ? cp.certifications : []);
        setExperienceYears(cp.experienceYears != null ? String(cp.experienceYears) : '');
        setIsAcceptingClients(cp.isAcceptingClients !== false);
      } catch { /* defaults stay */ }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch('/coaches/me/profile', {
        bio: bio.trim(),
        specializations,
        certifications,
        experienceYears: experienceYears === '' ? undefined : Number(experienceYears),
        isAcceptingClients,
      });
      toast.success('تم حفظ ملفك المهني بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  const chipList = (
    items: string[],
    setItems: (v: string[]) => void,
    draft: string,
    setDraft: (v: string) => void,
    placeholder: string
  ) => (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/[0.15] text-orange-700 dark:text-orange-400 rounded-lg text-sm font-medium">
            {item}
            <button
              type="button"
              aria-label={`حذف ${item}`}
              onClick={() => setItems(items.filter((x) => x !== item))}
              className="hover:text-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}
        {items.length === 0 && <span className="text-sm text-muted-foreground">لا توجد عناصر مضافة بعد</span>}
      </div>
      <div className="flex gap-2">
        <Input
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const v = draft.trim();
              if (v && !items.includes(v)) setItems([...items, v]);
              setDraft('');
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const v = draft.trim();
            if (v && !items.includes(v)) setItems([...items, v]);
            setDraft('');
          }}
        >
          إضافة
        </Button>
      </div>
    </div>
  );

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <h2 className="font-bold text-foreground mb-1">الملف المهني</h2>
      <p className="text-xs text-muted-foreground mb-4">البيانات التي يراها المتدربون عند اختيار مدربهم.</p>
      <div className="space-y-5">
        <div className="space-y-2">
          <Label className="text-sm font-medium">نبذة تعريفية</Label>
          <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="اكتب نبذة قصيرة عنك وخبرتك..." rows={4} />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">التخصصات</Label>
          {chipList(specializations, setSpecializations, newSpecialization, setNewSpecialization, 'أضف تخصصًا (مثال: بناء العضلات)')}
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">الشهادات</Label>
          {chipList(certifications, setCertifications, newCertification, setNewCertification, 'أضف شهادة (مثل NASM, PN, ISSA)')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">سنوات الخبرة</Label>
            <Input dir="ltr" type="number" min={0} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} placeholder="0" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">استقبال متدربين جدد</Label>
            <div className="flex items-center gap-3 h-10">
              <Switch checked={isAcceptingClients} onCheckedChange={setIsAcceptingClients} />
              <span className="text-sm text-muted-foreground">{isAcceptingClients ? 'متاح لاستقبال متدربين جدد' : 'غير متاح حاليًا'}</span>
            </div>
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
            <Save className="w-4 h-4 ml-2" />
            {saving ? 'جاري الحفظ...' : 'حفظ الملف المهني'}
          </Button>
        </div>
      </div>
    </div>
  );
}
