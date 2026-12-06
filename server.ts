import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_REDIRECTS = 6;
const REQUEST_TIMEOUT_MS = 18_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB

type ProxyErrorCode =
  | 'INVALID_URL'
  | 'EDITOR_URL'
  | 'DEV_URL'
  | 'DISALLOWED_HOST'
  | 'AUTH_REQUIRED'
  | 'TOO_MANY_REDIRECTS'
  | 'RESPONSE_TOO_LARGE'
  | 'GAS_HTML_ERROR'
  | 'INVALID_JSON'
  | 'UPSTREAM_HTTP'
  | 'NETWORK_ERROR';

interface ValidationResult {
  ok: boolean;
  url?: string;
  host?: string;
  errorCode?: ProxyErrorCode;
  error?: string;
}

function validateGoogleTargetUrl(rawUrl: string): ValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, errorCode: 'INVALID_URL', error: 'URL je prazen.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      errorCode: 'INVALID_URL',
      error: 'Neveljaven spletni naslov (URL).',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      ok: false,
      errorCode: 'INVALID_URL',
      error: 'Dovoljene so samo varne HTTPS povezave.',
    };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return {
      ok: false,
      errorCode: 'DISALLOWED_HOST',
      error: 'Povezava vsebuje nedovoljene podatke ali vrata.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;

  if (host === 'accounts.google.com' || host.endsWith('.accounts.google.com')) {
    return {
      ok: false,
      errorCode: 'AUTH_REQUIRED',
      error:
        'Google zahteva prijavo. V Google Apps Script nastavite Uvedi → Upravljaj uvedbe → Dostop: "Kdorkoli (Anyone)", pri neposredni Google Preglednici pa Deli → "Vsakdo s povezavo (Ogledovalec)".',
    };
  }

  if (host === 'script.google.com') {
    if (pathname.startsWith('/home/projects/') || pathname.startsWith('/d/')) {
      return {
        ok: false,
        errorCode: 'EDITOR_URL',
        error:
          'Prilepili ste naslov urejevalnika Google Apps Script. Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija in kopirajte Web App URL, ki se konča na /exec.',
      };
    }

    if (/^\/(a\/macros\/[^/]+\/s|macros\/s)\/[A-Za-z0-9_-]+\/dev\/?$/.test(pathname)) {
      return {
        ok: false,
        errorCode: 'DEV_URL',
        error:
          'Uporabili ste testni /dev naslov, ki zahteva Google prijavo. Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija in uporabite naslov, ki se konča na /exec.',
      };
    }

    if (/^\/(a\/macros\/[^/]+\/s|macros\/s)\/[A-Za-z0-9_-]+\/exec\/?$/.test(pathname)) {
      return { ok: true, url: parsed.toString(), host };
    }

    return {
      ok: false,
      errorCode: 'INVALID_URL',
      error:
        'Neveljaven Google Apps Script URL. Naslov mora biti oblike https://script.google.com/macros/s/.../exec.',
    };
  }

  if (host === 'script.googleusercontent.com') {
    if (pathname.startsWith('/macros/') || pathname.startsWith('/a/macros/')) {
      return { ok: true, url: parsed.toString(), host };
    }
    return {
      ok: false,
      errorCode: 'DISALLOWED_HOST',
      error: 'Nedovoljena pot na script.googleusercontent.com.',
    };
  }

  if (host === 'docs.google.com') {
    if (/^\/spreadsheets\/d\/(e\/)?[A-Za-z0-9_-]+(\/.*)?$/.test(pathname)) {
      return { ok: true, url: parsed.toString(), host };
    }
    return {
      ok: false,
      errorCode: 'INVALID_URL',
      error:
        'Neveljaven naslov Google Preglednice. Naslov mora vsebovati /spreadsheets/d/...',
    };
  }

  return {
    ok: false,
    errorCode: 'DISALLOWED_HOST',
    error:
      'Povezava je dovoljena samo do Google Apps Script (script.google.com) ali Google Preglednic (docs.google.com).',
  };
}

function extractPlainTextFromHtml(html: string): string {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
  return withoutScripts.slice(0, 260);
}

async function readTextWithLimit(response: globalThis.Response, maxBytes: number): Promise<string> {
  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('RESPONSE_TOO_LARGE');
  }

  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('RESPONSE_TOO_LARGE');
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('RESPONSE_TOO_LARGE');
      }
      chunks.push(value);
    }
  }

  return Buffer.concat(chunks).toString('utf8');
}

async function fetchGoogleWithSafeRedirects(
  initialUrl: string,
  method: 'GET' | 'POST',
  payload?: unknown,
): Promise<
  | { ok: true; status: number; contentType: string; text: string; finalUrl: string }
  | { ok: false; errorCode: ProxyErrorCode; status?: number; error: string }
> {
  let currentUrl = initialUrl;
  let currentMethod: 'GET' | 'POST' = method;
  const serializedBody =
    method === 'POST' && payload !== undefined
      ? typeof payload === 'string'
        ? payload
        : JSON.stringify(payload)
      : undefined;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = validateGoogleTargetUrl(currentUrl);
    if (!check.ok || !check.url) {
      return {
        ok: false,
        errorCode: check.errorCode || 'INVALID_URL',
        error: check.error || 'Neveljaven URL.',
      };
    }

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(check.url, {
        method: currentMethod,
        headers:
          currentMethod === 'POST'
            ? {
                'Content-Type': 'text/plain;charset=utf-8',
                Accept: 'application/json, text/plain, */*',
              }
            : {
                Accept: 'application/json, text/csv, text/plain, */*',
              },
        body: currentMethod === 'POST' ? serializedBody : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Omrežna napaka';
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        error:
          msg.includes('abort') || msg.includes('timeout')
            ? 'Časovna omejitev pri povezavi z Google strežnikom (18 s). Poskusite znova.'
            : `Povezava do Google strežnika ni uspela: ${msg}`,
      };
    }

    const isRedirect =
      upstream.status === 301 ||
      upstream.status === 302 ||
      upstream.status === 303 ||
      upstream.status === 307 ||
      upstream.status === 308;

    if (isRedirect) {
      const location = upstream.headers.get('location');
      if (!location) {
        return {
          ok: false,
          errorCode: 'UPSTREAM_HTTP',
          status: upstream.status,
          error: `Google je vrnil preusmeritev (${upstream.status}) brez ciljnega naslova.`,
        };
      }

      try {
        currentUrl = new URL(location, check.url).toString();
      } catch {
        return {
          ok: false,
          errorCode: 'INVALID_URL',
          error: 'Google je vrnil neveljaven preusmeritveni naslov.',
        };
      }

      // Per HTTP spec and Google Apps Script Web App behavior:
      // POST -> 302/303 -> script.googleusercontent.com/macros/echo must continue as GET.
      if (
        currentMethod === 'POST' &&
        (upstream.status === 301 || upstream.status === 302 || upstream.status === 303)
      ) {
        currentMethod = 'GET';
      }
      continue;
    }

    try {
      const text = await readTextWithLimit(upstream, MAX_RESPONSE_BYTES);
      return {
        ok: true,
        status: upstream.status,
        contentType: upstream.headers.get('content-type') || '',
        text,
        finalUrl: check.url,
      };
    } catch (err) {
      if (err instanceof Error && err.message === 'RESPONSE_TOO_LARGE') {
        return {
          ok: false,
          errorCode: 'RESPONSE_TOO_LARGE',
          error: 'Odgovor iz Google Preglednice presega dovoljeno velikost (5 MB).',
        };
      }
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        error: 'Napaka pri branju odgovora iz Google strežnika.',
      };
    }
  }

  return {
    ok: false,
    errorCode: 'TOO_MANY_REDIRECTS',
    error: 'Preveč preusmeritev pri povezavi z Google strežnikom.',
  };
}

function looksLikeHtml(text: string, contentType: string): boolean {
  const trimmed = text.trimStart().toLowerCase();
  return (
    contentType.toLowerCase().includes('text/html') ||
    trimmed.startsWith('<!doctype html') ||
    trimmed.startsWith('<html')
  );
}

function looksLikeGoogleAuthHtml(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('accounts.google.com') ||
    lower.includes('servicelogin') ||
    lower.includes('you need access') ||
    lower.includes('request access') ||
    lower.includes('zahtevajte dostop') ||
    lower.includes('prijavite se') ||
    lower.includes('sign in - google accounts')
  );
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/google-proxy', async (req: Request, res: Response) => {
    const body = req.body as {
      url?: unknown;
      method?: unknown;
      payload?: unknown;
      expect?: unknown;
    } | null;

    if (!body || typeof body.url !== 'string') {
      res.status(400).json({
        ok: false,
        errorCode: 'INVALID_URL',
        error: 'Manjka parameter url.',
      });
      return;
    }

    const method: 'GET' | 'POST' = body.method === 'POST' ? 'POST' : 'GET';
    const expect: 'json' | 'text' = body.expect === 'text' ? 'text' : 'json';

    const result = await fetchGoogleWithSafeRedirects(body.url, method, body.payload);

    if (!result.ok) {
      res.status(200).json({
        ok: false,
        errorCode: result.errorCode,
        status: result.status,
        error: result.error,
      });
      return;
    }

    if (looksLikeHtml(result.text, result.contentType)) {
      if (looksLikeGoogleAuthHtml(result.text)) {
        res.status(200).json({
          ok: false,
          errorCode: 'AUTH_REQUIRED',
          status: result.status,
          error:
            expect === 'text'
              ? 'Google Preglednica ni javno berljiva. Kliknite Deli (Share) → Splošni dostop: "Vsakdo s povezavo (Ogledovalec)".'
              : 'Google Apps Script zahteva prijavo. Odprite Apps Script → Uvedi → Upravljaj uvedbe → Uredi in nastavite Dostop: "Kdorkoli (Anyone)".',
        });
        return;
      }

      const snippet = extractPlainTextFromHtml(result.text);
      res.status(200).json({
        ok: false,
        errorCode: 'GAS_HTML_ERROR',
        status: result.status,
        error: snippet
          ? `Google Apps Script je vrnil napako (HTML): ${snippet}`
          : 'Google Apps Script je vrnil HTML stran namesto JSON podatkov. Preverite, ali je v Code.gs pravilno objavljena koda in funkcija doGet/doPost.',
      });
      return;
    }

    if (result.status >= 400) {
      res.status(200).json({
        ok: false,
        errorCode: 'UPSTREAM_HTTP',
        status: result.status,
        error: `Google strežnik je vrnil HTTP ${result.status}.`,
      });
      return;
    }

    if (expect === 'text') {
      res.status(200).json({
        ok: true,
        status: result.status,
        text: result.text,
      });
      return;
    }

    try {
      const parsed = JSON.parse(result.text) as unknown;
      res.status(200).json({
        ok: true,
        status: result.status,
        data: parsed,
      });
    } catch {
      res.status(200).json({
        ok: false,
        errorCode: 'INVALID_JSON',
        status: result.status,
        error:
          'Strežnik ni vrnil veljavnega JSON odgovora. Preverite, ali ste prilepili pravi Web App URL (/exec) in objavili najnovejšo različico Code.gs.',
      });
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ŠtefŠola server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
