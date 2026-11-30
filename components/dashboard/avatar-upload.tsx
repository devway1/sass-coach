'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, tokenStore, uploadAvatar } from '@/lib/api';
import { useAuthStore } from '@/store';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Camera, Loader2 } from 'lucide-react';

/**
 * Profile-picture upload control shared by the trainee / coach / admin
 * settings pages. Uploads to POST /api/auth/me/avatar (Cloudinary-backed)
 * and, on success, updates both the local preview and the auth store so the
 * new avatar shows across the dashboards immediately.
 */
export function AvatarUpload({ initialUrl, fallback = '؟' }: { initialUrl?: string; fallback?: string }) {
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(initialUrl);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // If the parent page didn't supply the current avatar, fetch it ourselves.
  useEffect(() => {
    if (initialUrl !== undefined) { setAvatarUrl(initialUrl); return; }
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) return;
      try {
        const me = await api.get<any>('/auth/me');
        const user = me?.user || me;
        if (!cancelled && user?.avatarUrl) setAvatarUrl(user.avatarUrl);
      } catch { /* not logged in / API down — fallback initials stay */ }
    })();
    return () => { cancelled = true; };
  }, [initialUrl]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!tokenStore.access) {
      toast.error('سجّل الدخول أولاً لرفع صورة حقيقية');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploading(true);
    try {
      const { avatarUrl: newUrl } = await uploadAvatar(file);
      setAvatarUrl(newUrl);
      setPreview(null);
      const { user, setUser } = useAuthStore.getState();
      if (user) setUser({ ...user, avatar_url: newUrl });
      toast.success('تم تحديث صورتك الشخصية');
    } catch (e) {
      setPreview(null);
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفع الصورة');
    } finally {
      setUploading(false);
      URL.revokeObjectURL(objectUrl);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-6">
      <Avatar className="h-20 w-20">
        <AvatarImage src={preview || avatarUrl} />
        <AvatarFallback>{fallback}</AvatarFallback>
      </Avatar>
      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          aria-label="اختيار صورة الملف الشخصي"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
        >
          {uploading ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Camera className="w-4 h-4 ml-2" />}
          {uploading ? 'جاري الرفع...' : 'تحميل صورة جديدة'}
        </Button>
        <p className="text-xs text-muted-foreground">
          صيغ مدعومة: JPG, PNG, GIF (الحد الأقصى 10 MB)
        </p>
      </div>
    </div>
  );
}
