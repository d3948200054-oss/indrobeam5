import { useState } from "react";
import { Check, Copy } from "lucide-react";
export function CopyButton({ value, label = "Copy", className = "" }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };
  return <button
    type="button"
    onClick={handleCopy}
    aria-label={copied ? "Copied to clipboard" : label}
    className={`inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
  >
      {copied ? <>
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>Copied</span>
        </> : <>
          <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{label}</span>
        </>}
    </button>;
}
