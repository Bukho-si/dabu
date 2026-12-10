import { FileText, Upload, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { compressImageFile } from '@/lib/imageCompression';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

export function slipError(file: File | null): string | null {
  if (!file) return null;
  if (!ACCEPT.split(',').includes(file.type)) return 'Upload a photo (JPG, PNG) or a PDF.';
  if (file.size > MAX_BYTES) return 'The slip must be 5 MB or smaller.';
  return null;
}

/** Uploads to payment-proofs/<auth.uid()>/<file> and returns the stored path. */
export async function uploadSlip(file: File): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in again before uploading your slip.');
  const upload = file.type.startsWith('image/') ? await compressImageFile(file) : file;
  const ext = (upload.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${user.id}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('payment-proofs').upload(path, upload, { contentType: upload.type, upsert: false });
  if (error) throw new Error('Your slip could not be uploaded. Please try again.');
  return path;
}

export function SlipUpload({ file, onChange, required, disabled }: { file: File | null; onChange: (file: File | null) => void; required?: boolean; disabled?: boolean }) {
  const problem = slipError(file);
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">Deposit slip {required ? '' : <span className="font-normal text-muted-foreground">(optional)</span>}</p>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-input bg-card p-3">
          <FileText className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
          <button type="button" aria-label="Remove slip" disabled={disabled} onClick={() => onChange(null)} className="rounded-full p-1.5 hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <label className="flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input bg-muted/30 p-4 text-center">
          <Upload className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm font-semibold">Take a photo or choose a file</span>
          <span className="text-xs text-muted-foreground">JPG, PNG or PDF, up to 5 MB</span>
          <input type="file" accept={ACCEPT} className="sr-only" aria-label="Upload deposit slip" disabled={disabled} onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        </label>
      )}
      {problem && <p role="alert" className="text-xs text-destructive">{problem}</p>}
    </div>
  );
}
