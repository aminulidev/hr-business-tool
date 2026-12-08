'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { track } from '@/lib/analytics';
import { copyText } from '@/lib/copy-text';

export default function CopyCitation({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(text);
        setCopied(ok);
        if (ok) track('copy_result', { method: 'citation' });
      }}
      className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copied' : 'Copy the source line'}
    </button>
  );
}
