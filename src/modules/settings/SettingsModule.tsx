import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Link2,
  Server,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../../core/storeContext';
import { Card } from '../../design-system/components/Card';
import { Badge } from '../../design-system/components/Badge';
import { secureGetJson } from '../../core/http';
import { parseTradingStatus } from '../trading/tradingParser';
import {
  buildBackupBundle,
  downloadBackupFile,
  restoreBackupJson,
} from '../../core/storage/backup';
import { haptics } from '../../core/haptics';

const SHORTCUT_EXAMPLES = [
  {
    label: 'تسجيل مصروف بنزين سريع',
    url: 'umuri://expense?amount=50&category=بنزين&note=تعبئة',
  },
  {
    label: 'تسجيل مصروف أكل سريع',
    url: 'umuri://expense?amount=35&category=أكل',
  },
  {
    label: 'فتح قسم المالية مباشرة',
    url: 'umuri://open?tab=finance',
  },
];

export function SettingsModule() {
  const {
    prep,
    finance,
    writing,
    watchlist,
    settings,
    tradingCache,
    updateSettings,
    setTradingSnapshot,
    replaceAllModules,
    showToast,
  } = useAppStore();

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pasteJson, setPasteJson] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTestConnection = async () => {
    void haptics.light();
    setTesting(true);
    setTestResult(null);

    const res = await secureGetJson<unknown>(
      settings.tradingApiBaseUrl,
      '/api/status',
      settings.tradingBearerToken
    );

    setTesting(false);
    if (res.ok && res.data) {
      const parsed = parseTradingStatus(res.data);
      setTradingSnapshot(parsed);
      void haptics.success();
      setTestResult({
        ok: true,
        msg: `اتصال ناجح — ${parsed.portfolios.length} محفظة (${
          parsed.paperMode ? 'PAPER_MODE' : 'LIVE'
        })`,
      });
    } else {
      setTestResult({
        ok: false,
        msg: res.error ?? 'تعذّر الاتصال بالسيرفر.',
      });
    }
  };

  const handleExportBackup = async () => {
    void haptics.medium();
    const bundle = buildBackupBundle({
      prep,
      finance,
      writing,
      watchlist,
      settings,
      trading_cache: tradingCache,
    });
    const json = downloadBackupFile(bundle);
    try {
      await navigator.clipboard.writeText(json);
      showToast('تم تصدير النسخة الاحتياطية ونسخها للحافظة', 'positive');
    } catch {
      showToast('تم تصدير ملف النسخة الاحتياطية (JSON)', 'positive');
    }
  };

  const handleImportText = async (raw: string) => {
    if (!raw.trim()) return;
    try {
      const restored = await restoreBackupJson(raw);
      replaceAllModules(restored);
      setPasteJson('');
      void haptics.success();
      showToast('تمت استعادة جميع الوحدات بنجاح', 'positive');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'فشل استيراد النسخة الاحتياطية', 'negative');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void handleImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopy = async (text: string) => {
    void haptics.selection();
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ الرابط إلى الحافظة', 'gold');
    } catch {
      showToast('انسخ الرابط يدوياً من الحقل', 'gold');
    }
  };

  return (
    <div className="space-y-4">
      {/* Trading Server HTTPS Connection */}
      <Card className="space-y-3.5 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-lux-gold" strokeWidth={1.6} />
            <h3 className="text-[15px] font-semibold text-white">اتصال سيرفر التداول (قراءة فقط)</h3>
          </div>
          <Badge variant="olive">HTTPS فقط</Badge>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-white/50">
            رابط السيرفر (Tailscale Serve أو Cloudflare Tunnel)
          </label>
          <input
            type="url"
            dir="ltr"
            value={settings.tradingApiBaseUrl}
            onChange={(e) =>
              updateSettings((s) => ({ ...s, tradingApiBaseUrl: e.target.value }))
            }
            placeholder="https://bot.tailnet.ts.net"
            className="lux-input text-left"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-white/50">Read-Only Bearer Token</label>
          <input
            type="password"
            dir="ltr"
            value={settings.tradingBearerToken}
            onChange={(e) =>
              updateSettings((s) => ({ ...s, tradingBearerToken: e.target.value }))
            }
            placeholder="••••••••••••••••"
            className="lux-input text-left"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-white/50">
            رابط لوحة التحكم الكاملة (لفتحها في سفاري عند الحاجة)
          </label>
          <input
            type="url"
            dir="ltr"
            value={settings.tradingWebDashboardUrl}
            onChange={(e) =>
              updateSettings((s) => ({ ...s, tradingWebDashboardUrl: e.target.value }))
            }
            placeholder="https://bot.tailnet.ts.net"
            className="lux-input text-left"
          />
        </div>

        <button
          type="button"
          disabled={testing || !settings.tradingApiBaseUrl.trim()}
          onClick={handleTestConnection}
          className="lux-btn-gold flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-semibold disabled:opacity-40"
        >
          <CheckCircle2 size={15} strokeWidth={2} />
          <span>{testing ? 'جاري اختبار الاتصال...' : 'اختبار الاتصال بـ /api/status'}</span>
        </button>

        {testResult && (
          <p
            className={`rounded-xl border px-3 py-2 text-[12px] ${
              testResult.ok
                ? 'border-lux-oliveBorder bg-lux-olive text-lux-positive'
                : 'border-lux-negative/30 bg-lux-negative/10 text-lux-negative'
            }`}
          >
            {testResult.msg}
          </p>
        )}
      </Card>

      {/* Unified JSON Backup & Restore */}
      <Card className="space-y-3.5 p-4">
        <h3 className="text-[15px] font-semibold text-white">النسخ الاحتياطي والاستعادة</h3>
        <p className="text-[12px] leading-relaxed text-white/55">
          تصدير أو استعادة ملف JSON واحد يجمع جميع الوحدات المخزّنة محلياً داخل الجهاز.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="lux-btn-gold flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-semibold"
          >
            <Download size={15} strokeWidth={2} />
            <span>تصدير JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-lux-elevated py-2.5 text-[12px] font-medium text-white active:scale-95"
          >
            <Upload size={15} strokeWidth={1.7} />
            <span>استيراد ملف</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="space-y-2 border-t border-white/[0.07] pt-3">
          <textarea
            rows={3}
            dir="ltr"
            value={pasteJson}
            onChange={(e) => setPasteJson(e.target.value)}
            placeholder='أو الصق محتوى النسخة الاحتياطية JSON هنا للاستعادة...'
            className="lux-input resize-none text-left text-[12px]"
          />
          {pasteJson.trim() && (
            <button
              type="button"
              onClick={() => void handleImportText(pasteJson)}
              className="w-full rounded-xl border border-lux-gold/40 bg-lux-gold/15 py-2 text-[12px] font-semibold text-lux-gold active:scale-95"
            >
              استعادة من النص الملصق
            </button>
          )}
        </div>
      </Card>

      {/* Apple Shortcuts URL Scheme Guide */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Link2 size={16} className="text-lux-gold" strokeWidth={1.6} />
          <h3 className="text-[15px] font-semibold text-white">دليل اختصارات الآيفون (umuri://)</h3>
        </div>
        <p className="text-[12px] text-white/55">
          استخدم إجراء «فتح عناوين URL» في تطبيق Apple Shortcuts لتسجيل المصاريف من شاشة القفل فوراً.
        </p>

        <div className="space-y-2">
          {SHORTCUT_EXAMPLES.map((ex) => (
            <div
              key={ex.url}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-lux-elevated p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-white">{ex.label}</p>
                <p className="mt-0.5 truncate text-[11px] text-lux-gold/85" dir="ltr">
                  {ex.url}
                </p>
              </div>
              <button
                type="button"
                aria-label="نسخ"
                onClick={() => void handleCopy(ex.url)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lux-surface text-white/70 active:scale-95"
              >
                <Copy size={14} strokeWidth={1.7} />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
