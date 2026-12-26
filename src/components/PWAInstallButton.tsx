import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, QrCode, Smartphone, X } from 'lucide-react';
import QRCode from 'qrcode';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types/skiSchool';

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
  variant?: 'primary' | 'subtle' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  compact = false,
  variant = 'primary',
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const installUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!showModal || !installUrl) return;
    let active = true;
    QRCode.toDataURL(installUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0B1B2B', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [showModal, installUrl]);

  if (isInstalled) return null;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowModal(true);
  };

  const modalContent =
    showModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowModal(false);
            }}
          >
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl">
              <div className="sticky top-0 z-10 bg-white px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <QrCode className="w-5 h-5 text-[#EA580C] shrink-0" />
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0B1B2B] truncate">
                    {lang === 'sl' ? 'Namesti ŠtefŠola na telefon' : 'Install ŠtefŠola on Phone'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Close"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setShowModal(false);
                    }}
                    className="w-full min-h-[50px] rounded-xl bg-[#EA580C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:bg-[#C2410C]"
                  >
                    <Download className="w-5 h-5" />
                    <span>
                      {lang === 'sl' ? 'Namesti takoj na to napravo' : 'Install Directly Now'}
                    </span>
                  </button>
                )}

                {/* Scannable QR Code centered */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center text-center">
                  <p className="text-xs font-bold text-[#0B1B2B] mb-3">
                    {lang === 'sl'
                      ? 'Skenirajte QR kodo s kamero telefona za takojšnje odpiranje in namestitev:'
                      : 'Scan this QR code with your phone camera to open and install immediately:'}
                  </p>

                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR code ŠtefŠola"
                      className="w-48 h-48 mx-auto rounded-xl border border-slate-200 bg-white p-2"
                    />
                  ) : (
                    <div className="w-48 h-48 mx-auto rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xs text-slate-400">
                      QR
                    </div>
                  )}

                  <div className="mt-3 w-full flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={installUrl}
                      className="flex-1 min-w-0 min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px] text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="min-h-[40px] px-3 rounded-lg bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                    >
                      {copiedUrl ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedUrl
                          ? lang === 'sl'
                            ? 'Kopirano'
                            : 'Copied'
                          : lang === 'sl'
                            ? 'Kopiraj'
                            : 'Copy'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Android & iOS Direct Steps */}
                <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="font-extrabold text-[#0B1B2B] mb-1">Android (Chrome)</div>
                    <p>
                      {lang === 'sl'
                        ? '1. Skenirajte QR kodo in odprite povezavo v Chrome. 2. Tapnite gumb "Na telefon" ali meni ⋮ → "Namesti aplikacijo" (deluje popolnoma offline kot ikona na zaslonu).'
                        : '1. Scan QR and open in Chrome. 2. Tap "Install Phone" or menu ⋮ → "Install app" for offline home-screen icon.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="font-extrabold text-[#0B1B2B] mb-1">
                      iPhone / iPad (Safari)
                    </div>
                    <p>
                      {lang === 'sl'
                        ? '1. Odprite QR povezavo v Safariju. 2. Tapnite ikono Deli (Share) → "Dodaj na začetni zaslon" → Dodaj.'
                        : '1. Open the QR link in Safari. 2. Tap Share → "Add to Home Screen" → Add.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  {lang === 'sl' ? 'Zapri' : 'Close'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        title={lang === 'sl' ? 'Namesti na telefon' : 'Install app'}
        aria-label={lang === 'sl' ? 'Namesti na telefon' : 'Install app'}
        className={
          variant === 'menu'
            ? 'w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#EA580C] hover:bg-orange-50 flex items-center gap-2 transition whitespace-nowrap'
            : `inline-flex items-center justify-center gap-1.5 rounded-xl font-bold active:scale-[0.98] transition whitespace-nowrap shrink-0 ${
                variant === 'subtle'
                  ? 'min-h-[36px] px-2 bg-orange-50 border border-orange-200 text-[#EA580C] hover:bg-orange-100 text-xs'
                  : compact
                    ? 'min-h-[42px] px-3 bg-[#EA580C] text-white hover:bg-[#C2410C] text-xs'
                    : 'min-h-[46px] px-4 bg-[#EA580C] text-white hover:bg-[#C2410C] text-sm w-full'
              }`
        }
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span className={variant === 'subtle' ? 'hidden 2xl:inline' : ''}>
          {variant === 'menu'
            ? lang === 'sl'
              ? 'Namesti na telefon'
              : 'Install app'
            : lang === 'sl'
              ? 'Na telefon'
              : 'Install Phone'}
        </span>
      </button>

      {modalContent}
    </>
  );
};
