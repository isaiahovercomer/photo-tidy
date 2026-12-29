/**
 * 登入國家紀錄：藉著 Cloudflare request.cf.country 寫入 login_geo 表，
 * 只存兩碼國家代碼，不存任何 IP、使用者 ID 或信箱。
 */

const SITE = 'album-keeper';
const COUNTRY_RE = /^[A-Z]{2}$/;
const EXCLUDED_COUNTRIES = new Set(['XX', 'T1']);

interface LoginGeoDb {
  prepare(query: string): {
    bind(...values: unknown[]): { run(): Promise<unknown> };
  };
}

interface CfRequest extends Request {
  cf?: { country?: unknown };
}

export async function recordLoginGeo(
  request: Request | null | undefined,
  env: { DB?: unknown } | null | undefined,
  provider: string
): Promise<void> {
  try {
    const db = env?.DB as LoginGeoDb | undefined;
    if (!db || typeof db.prepare !== 'function') return;

    const rawCountry = (request as CfRequest | null | undefined)?.cf?.country;
    if (typeof rawCountry !== 'string') return;
    const country = rawCountry.trim().toUpperCase();
    if (!COUNTRY_RE.test(country) || EXCLUDED_COUNTRIES.has(country)) return;

    const normalizedProvider = typeof provider === 'string' ? provider.trim() : '';
    if (!normalizedProvider) return;

    await db
      .prepare('INSERT INTO login_geo (site, provider, country, at) VALUES (?, ?, ?, ?)')
      .bind(SITE, normalizedProvider, country, Date.now())
      .run();
  } catch {
    // 吞掉所有資料庫或環境例外，絕不影響正常登入流程
  }
}
