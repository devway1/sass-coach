'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useEffect, useRef, useState } from 'react';
import { api, uploadProgressPhoto, PHOTO_TYPE_LABELS, ProgressPhoto, ProgressPhotoType } from '@/lib/api';
import { toast } from 'sonner';
import { Camera, RefreshCw } from 'lucide-react';

const ANGLES: ProgressPhotoType[] = ['FRONT', 'SIDE_RIGHT', 'SIDE_LEFT', 'BACK'];

/**
 * Starting-photos section (spec item 6): the trainee's latest photo per
 * angle from GET /progress-photos, uploadable/replaceable at any time.
 * Uploads go through the unified progress-photo flow — a photo uploaded in
 * a week that has a check-in attaches to that check-in (coach sees it in
 * his review); otherwise it is his standalone starting/current set.
 */
export function StartingPhotos() {
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const load = async () => {
    try {
      const data = await api.get<ProgressPhoto[]>('/progress-photos');
      setPhotos(Array.isArray(data) ? data : []);
    } catch { /* section stays empty on failure */ } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const latestOf = (type: ProgressPhotoType) => photos.find((p) => p.type === type);

  const handleFile = async (type: ProgressPhotoType, file: File | undefined) => {
    if (!file) return;
    setUploading(type);
    try {
      await uploadProgressPhoto(file, type);
      toast.success(`تم رفع الصورة (${PHOTO_TYPE_LABELS[type]})`);
      await load();
    } catch {
      toast.error('تعذر رفع الصورة');
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {ANGLES.map((type) => {
        const photo = latestOf(type);
        return (
          <div key={type} className="space-y-2">
            <div className="aspect-[3/4] rounded-xl border border-border bg-secondary/30 overflow-hidden flex items-center justify-center">
              {loading ? (
                <span className="text-xs text-muted-foreground">...</span>
              ) : photo ? (
                <LightboxImage src={photo.url} alt={PHOTO_TYPE_LABELS[type]} className="w-full h-full object-cover" />
              ) : (
                <div className="text-center text-muted-foreground px-2">
                  <Camera className="w-6 h-6 mx-auto mb-1 opacity-50" />
                  <p className="text-xs">لا توجد صورة</p>
                </div>
              )}
            </div>
            <p className="text-sm font-semibold text-foreground text-center">{PHOTO_TYPE_LABELS[type]}</p>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={(el) => { fileRefs.current[type] = el; }}
              onChange={(e) => handleFile(type, e.target.files?.[0])}
            />
            <button
              onClick={() => fileRefs.current[type]?.click()}
              disabled={uploading === type}
              className="w-full text-xs font-semibold rounded-lg border border-border py-2 hover:bg-secondary/60 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${uploading === type ? 'animate-spin' : ''}`} />
              {uploading === type ? 'جاري الرفع...' : photo ? 'استبدال الصورة' : 'رفع صورة'}
            </button>
          </div>
        );
      })}
    </div>
  );
}
