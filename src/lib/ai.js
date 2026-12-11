// AI provayder qatı: Anthropic (Claude), OpenAI, Google Gemini və OpenRouter.
// Brauzer birbaşa provayderin API-sinə müraciət edir; açar yalnız istifadəçinin brauzerində qalır.
import { detectProvider, loadSettings } from './settings.js';

// ---- Anthropic SDK: yalnız lazım olanda yüklənir ----
let sdk;
const getSdk = async () => (sdk ??= (await import('@anthropic-ai/sdk')).default);
async function anthropicClient(apiKey) {
  const Anthropic = await getSdk();
  // Açar istifadəçinin özünə məxsusdur və onun brauzerindən çıxmır, ona görə brauzerdən istifadə məqbuldur.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });
}

// ---- OpenAI-uyğun API-lər (OpenAI, Gemini-nin OpenAI uyğunluq endpoint-i, OpenRouter) ----
const COMPAT = {
  openai: { base: 'https://api.openai.com/v1' },
  gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  openrouter: { base: 'https://openrouter.ai/api/v1' },
};

export class AIError extends Error {
  constructor(code, detail) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

async function compatFetch(provider, apiKey, path, body) {
  let res;
  try {
    res = await fetch(`${COMPAT[provider].base}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...(body && { 'Content-Type': 'application/json' }),
        ...(provider === 'openrouter' && { 'X-Title': 'Lexa' }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AIError('network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || data?.[0]?.error?.message || '';
    const code =
      res.status === 401 || res.status === 403 || /api[ _-]?key/i.test(msg) ? 'auth'
        : res.status === 402 ? 'balance'
          : res.status === 429 ? (/quota|billing|credit/i.test(msg) ? 'balance' : 'rate')
            : res.status === 400 || res.status === 404 || res.status === 422 ? 'bad_request'
              : 'server';
    throw new AIError(code, msg);
  }
  return data;
}

// ---- Avtomatik model seçimi ----
// Hər provayder üçün sürətli və ucuz, amma söhbət və düzəliş üçün kifayət qədər güclü model.
// OpenAI və Gemini-də model adları tez-tez yenilənir, ona görə hesabda olan ən yeni "mini/flash" seçilir.
const AUTO_EFFORT = 'low';
const MODELS_CACHE = 'lexa-models-cache';

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(MODELS_CACHE)) || {};
  } catch {
    return {};
  }
}
function writeCache(cache) {
  try {
    localStorage.setItem(MODELS_CACHE, JSON.stringify(cache));
  } catch {
    /* boş */
  }
}

const version = (id, re) => parseFloat(id.match(re)?.[1] || '0');
function newest(ids, re) {
  return ids.filter((id) => re.test(id)).sort((a, b) => version(b, re) - version(a, re))[0];
}

const ANTHROPIC_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'];

// Provayderin hesabda istifadə oluna bilən modellərinin siyahısı (manual rejimdə təklif kimi göstərilir).
export async function listModels(provider, apiKey) {
  const cache = readCache();
  const hit = cache[provider];
  if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return hit.ids;

  let ids;
  if (provider === 'anthropic') {
    ids = ANTHROPIC_MODELS;
  } else {
    const data = await compatFetch(provider, apiKey, '/models');
    ids = (data.data || [])
      .map((m) => String(m.id).replace(/^models\//, ''))
      .filter((id) => !/embed|whisper|tts|dall-e|image|audio|realtime|moderation|transcribe|search|veo|imagen|aqa/i.test(id))
      .sort();
  }
  cache[provider] = { at: Date.now(), ids };
  writeCache(cache);
  return ids;
}

export async function autoChoice(provider, apiKey) {
  if (provider === 'anthropic') return { model: 'claude-haiku-5-5', effort: AUTO_EFFORT };
  let ids = [];
  try {
    ids = await listModels(provider, apiKey);
  } catch {
    /* siyahı alınmasa ehtiyat modelə keçirik */
  }
  if (provider === 'openai') {
    return { model: newest(ids, /^gpt-(\d+(?:\.\d+)?)-mini$/) || 'gpt-4o-mini', effort: AUTO_EFFORT };
  }
  if (provider === 'gemini') {
    return { model: newest(ids, /^gemini-(\d+(?:\.\d+)?)-flash$/) || 'gemini-flash-latest', effort: AUTO_EFFORT };
  }
  // OpenRouter: mümkünsə Claude Haiku, yoxsa Gemini Flash, yoxsa OpenRouter-in öz avtomatik seçimi
  return {
    model:
      newest(ids, /^anthropic\/claude-haiku-(\d+(?:[.-]\d+)?)$/) ||
      newest(ids, /^google\/gemini-(\d+(?:\.\d+)?)-flash$/) ||
      'openrouter/auto',
    effort: AUTO_EFFORT,
  };
}

// Tənzimləmələrə görə hazırkı provayder, model və effort.
export async function currentChoice() {
  const { apiKey, manual, choices } = loadSettings();
  const provider = detectProvider(apiKey);
  if (!provider) return null;
  const auto = await autoChoice(provider, apiKey);
  const chosen = manual ? choices[provider] : null;
  return {
    provider,
    apiKey,
    model: chosen?.model?.trim() || auto.model,
    effort: chosen?.effort || auto.effort,
  };
}

// ---- Açarın yoxlanması (pulsuz: yalnız model siyahısı və ya açar məlumatı soruşulur) ----
export async function testKey(apiKey) {
  const provider = detectProvider(apiKey);
  if (!provider) throw new AIError('unknown_key');
  if (provider === 'anthropic') {
    try {
      await (await anthropicClient(apiKey)).models.list({ limit: 1 });
    } catch (err) {
      throw fromAnthropic(err);
    }
  } else if (provider === 'openrouter') {
    await compatFetch(provider, apiKey, '/key');
  } else {
    await compatFetch(provider, apiKey, '/models');
  }
  return provider;
}

function fromAnthropic(err) {
  const A = sdk;
  if (!A) return new AIError('server', err?.message);
  if (err instanceof A.AuthenticationError || err instanceof A.PermissionDeniedError) return new AIError('auth');
  if (err instanceof A.RateLimitError) return new AIError('rate');
  if (err instanceof A.BadRequestError) {
    return new AIError(/credit|balance|billing/i.test(err.message) ? 'balance' : 'bad_request', err.message);
  }
  if (err instanceof A.APIConnectionError) return new AIError('network');
  return new AIError('server', err?.message);
}

// ---- Strukturlaşdırılmış (JSON) cavab ----
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new AIError('bad_output');
  }
}

export async function generateJson({ system, prompt, schema }) {
  const choice = await currentChoice();
  if (!choice) throw new AIError('no_key');
  const { provider, apiKey, model, effort } = choice;

  if (provider === 'anthropic') {
    let response;
    try {
      response = await (await anthropicClient(apiKey)).messages.create({
        model,
        max_tokens: 4000,
        system,
        output_config: { effort, format: { type: 'json_schema', schema } },
        messages: [{ role: 'user', content: prompt }],
      });
    } catch (err) {
      throw fromAnthropic(err);
    }
    if (response.stop_reason === 'refusal') throw new AIError('refused');
    const text = response.content.find((b) => b.type === 'text')?.text;
    if (!text) throw new AIError('bad_output');
    return parseJson(text);
  }

  // OpenAI-uyğun: əvvəl JSON sxemi və effort ilə, model dəstəkləmirsə sadələşdirilmiş sorğu ilə
  const jsonHint = `\n\nRespond only with a JSON object that matches this JSON schema:\n${JSON.stringify(schema)}`;
  const messages = [
    { role: 'system', content: system + jsonHint },
    { role: 'user', content: prompt },
  ];
  const effortField = provider === 'openrouter' ? { reasoning: { effort } } : { reasoning_effort: effort };
  const attempts = [
    { response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } }, ...effortField },
    { response_format: { type: 'json_object' } },
    {},
  ];

  let lastErr;
  for (const extra of attempts) {
    try {
      const data = await compatFetch(provider, apiKey, '/chat/completions', { model, messages, ...extra });
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new AIError('bad_output');
      return parseJson(text);
    } catch (err) {
      lastErr = err;
      if (!(err instanceof AIError) || !['bad_request', 'bad_output'].includes(err.code)) throw err;
    }
  }
  throw lastErr;
}

// ---- İstifadəçi üçün xəta mesajları ----
export function errorMessage(err) {
  const map = {
    no_key: 'API açarı yoxdur. Tənzimləmələr bölməsində əlavə et.',
    unknown_key: 'Bu açar tanınmadı. Uyğun açar növləri sahənin altında yazılıb.',
    auth: 'API açarı yanlışdır, ləğv olunub və ya bu modelə icazəsi yoxdur.',
    balance: 'Hesabda kifayət qədər balans və ya limit yoxdur.',
    rate: 'Çox tez-tez sorğu göndərildi. Bir az gözləyib yenidən yoxla.',
    network: 'İnternet bağlantısı yoxdur və ya AI serverinə çatmaq olmur.',
    refused: 'Bu mesaja cavab verilmədi. Başqa cür yaz.',
    bad_output: 'AI düzgün formatda cavab vermədi. Yenidən yoxla və ya başqa model seç.',
    bad_request: 'Sorğu qəbul olunmadı. Model adını yoxla.',
    server: 'AI serverində xəta baş verdi. Bir az sonra yenidən yoxla.',
  };
  const base = map[err?.code] || err?.message || 'Xəta baş verdi. Yenidən yoxla.';
  return err?.code === 'bad_request' && err.detail ? `${base} (${err.detail})` : base;
}
