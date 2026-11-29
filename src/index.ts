interface RunRequest {
  targetUrl?: string;
  task?: string;
  countries?: string[];
  personaCount?: number;
}

interface SimulatedStep {
  step: number;
  simulatedSecond: number;
  action: 'navigate' | 'inspect' | 'click' | 'fill' | 'verify';
  target: string;
  thought: string;
  reason: string;
  status: 'pass' | 'warning';
}

interface FrictionFinding {
  userId: string;
  personaName: string;
  countryCode: string;
  device: 'desktop' | 'mobile';
  severity: 'critical' | 'moderate' | 'info';
  title: string;
  detail: string;
  recommendation: string;
}

interface VirtualUserResult {
  userId: string;
  personaName: string;
  role: string;
  countryCode: string;
  device: 'desktop' | 'mobile';
  patience: 'low' | 'medium' | 'high';
  focusFlow: string;
  task: string;
  goal: string;
  status: 'completed';
  frictionScore: number;
  steps: SimulatedStep[];
}

export interface Env {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function handleRun(request: Request): Promise<Response> {
  try {
    const rawBody = await request.text();
    if (!rawBody.trim()) {
      return jsonResponse({ error: 'Bos istek govdesi gonderildi.' }, 400);
    }

    const body = JSON.parse(rawBody) as RunRequest;
    const targetUrl = body.targetUrl ? body.targetUrl.trim() : '';
    const userTask =
      body.task && body.task.trim()
        ? body.task.trim()
        : 'Siteyi ilk kez ziyaret eden bir kullanici gibi ana degeri anlamak ve kritik aksiyonu tamamlamak';

    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return jsonResponse({ error: 'Gecerli bir http/https URL gir.' }, 400);
    }

    const countries =
      Array.isArray(body.countries) && body.countries.length > 0
        ? body.countries
        : ['AZ', 'NL', 'TR'];

    const pageRes = await fetch(targetUrl, {
      headers: { 'User-Agent': 'OMNILIGHT-MaskeradeMirror/1.0' },
      redirect: 'follow',
    });
    const html = await pageRes.text();

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : targetUrl;

    const metaDescMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const hasMetaDescription = Boolean(metaDescMatch && metaDescMatch[1].trim().length > 0);

    const htmlLangMatch = html.match(/<html[^>]+lang=["']([^"']*)["']/i);
    const detectedLang = htmlLangMatch ? htmlLangMatch[1].trim() : 'belirtilmemis';

    const linkMatches = Array.from(
      html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)
    )
      .map((m) => (m[2] ? m[2].replace(/<[^>]+>/g, '').trim() : '') || (m[1] ? m[1].trim() : ''))
      .filter(Boolean)
      .slice(0, 8);

    const formCount = (html.match(/<form[\s>]/gi) || []).length;
    const buttonCount = (html.match(/<button[\s>]|type=["']submit["']/gi) || []).length;
    const inputCount = (html.match(/<input[\s>]|<textarea[\s>]|<select[\s>]/gi) || []).length;

    const flows = ['Ilk Izlenim ve Deger Onerisi'];
    if (linkMatches.length > 0) flows.push('Navigasyon ve Sayfa Kesfi');
    if (formCount > 0 || inputCount > 0) flows.push('Form ve Bilgi Girisi Akisi');
    if (buttonCount > 0) flows.push('Ana Aksiyon (CTA) ve Donusum Adimi');
    flows.push('Bolge, Dil ve Ekran Boyutu Uyumu');

    const requestedCount =
      typeof body.personaCount === 'number' && !Number.isNaN(body.personaCount)
        ? Math.min(Math.max(body.personaCount, 3), 8)
        : Math.min(Math.max(flows.length + countries.length, 3), 8);

    const personas = [
      {
        name: 'Sabirsiz Mobil Kullanici',
        role: 'Ilk Ziyaretci',
        device: 'mobile' as const,
        patience: 'low' as const,
        goal: 'Telefonda oyalanmadan aradigi seyi ilk ekranda bulmak',
      },
      {
        name: 'Detayci Arastirmaci',
        role: 'Potansiyel Musteri',
        device: 'desktop' as const,
        patience: 'high' as const,
        goal: 'Sayfa metinlerini, guven unsurlarini ve baglantilari incelemek',
      },
      {
        name: 'Gorev Odakli Deneyici',
        role: 'Aktif Kullanici',
        device: 'desktop' as const,
        patience: 'medium' as const,
        goal: 'Verilen gorevi en az adimda ve surtunmesiz tamamlamak',
      },
      {
        name: 'Bolgesel Ziyaretci A',
        role: 'Yurt Disi Kullanici',
        device: 'mobile' as const,
        patience: 'medium' as const,
        goal: 'Kendi bolge ve dil beklentisine gore sayfanin netligini olcmek',
      },
      {
        name: 'Bolgesel Ziyaretci B',
        role: 'Karsilastirmaci Kullanici',
        device: 'desktop' as const,
        patience: 'low' as const,
        goal: 'Alternatiflerle kiyaslayarak karar vermeyi hizlandirmak',
      },
    ];

    const findings: FrictionFinding[] = [];

    if (!hasMetaDescription) {
      findings.push({
        userId: 'user-1',
        personaName: personas[0].name,
        countryCode: countries[0],
        device: personas[0].device,
        severity: 'moderate',
        title: 'Meta aciklama (description) eksik veya bos',
        detail: 'Paylasim ve arama ozetlerinde sayfanin ne sundugu net gorunmeyebilir.',
        recommendation: 'Sayfaya gorevi ve degeri ozetleyen net bir meta description ekle.',
      });
    }

    if (formCount === 0 && inputCount === 0) {
      findings.push({
        userId: 'user-3',
        personaName: personas[2].name,
        countryCode: countries[2 % countries.length],
        device: personas[2].device,
        severity: 'info',
        title: 'Sayfada dogrudan form veya veri giris alani bulunamadi',
        detail: 'Kullanici bir form doldurmak isterse dogrudan etkilesim alani gorunmuyor.',
        recommendation: 'Etkilesim veya basvuru gerekiyorsa net bir CTA veya form akisi ekle.',
      });
    }

    const users: VirtualUserResult[] = Array.from({ length: requestedCount }, (_, idx) => {
      const p = personas[idx % personas.length];
      const countryCode = countries[idx % countries.length];
      const flow = flows[idx % flows.length];
      const hasFormFlow = formCount > 0 || inputCount > 0;
      const step3Target = hasFormFlow
        ? 'Form / Giris Alanlari (' + Math.max(formCount, inputCount) + ')'
        : buttonCount > 0
          ? 'Aksiyon Butonu (' + buttonCount + ' adet)'
          : 'Ana Gorev Kontrolu';

      const step3Action: SimulatedStep['action'] = hasFormFlow
        ? 'fill'
        : buttonCount > 0
          ? 'click'
          : 'verify';

      const userFriction = !hasMetaDescription && idx === 0 ? 25 : idx === 2 && !hasFormFlow ? 15 : 5;

      if (idx === 1 && detectedLang === 'belirtilmemis') {
        findings.push({
          userId: 'user-' + (idx + 1),
          personaName: p.name,
          countryCode,
          device: p.device,
          severity: 'moderate',
          title: 'HTML dil (lang) etiketi belirtilmemis (' + countryCode + ')',
          detail: countryCode + ' lokasyonundan gelen tarayici ve erisilebilirlik araclarinda dil baglami net degil.',
          recommendation: '<html> etiketine uygun lang degeri ekle.',
        });
      }

      const steps: SimulatedStep[] = [
        {
          step: 1,
          simulatedSecond: 1,
          action: 'navigate',
          target: targetUrl,
          thought:
            p.name +
            ' olarak "' +
            userTask +
            '" gorevi icin ' +
            countryCode +
            ' (' +
            p.device +
            ') oturumuyla siteyi aciyorum.',
          reason: countryCode + ' lokasyonundan ' + p.device + ' cihazla giris ve HTTP durum kontrolu',
          status: pageRes.ok ? 'pass' : 'warning',
        },
        {
          step: 2,
          simulatedSecond: 3,
          action: 'inspect',
          target: linkMatches[idx % Math.max(linkMatches.length, 1)] || pageTitle,
          thought:
            'Sayfa basligi "' +
            pageTitle +
            '". "' +
            flow +
            '" acisindan aradigim yonlendirmeyi ve icerigi ariyorum.',
          reason: flow + ' kapsaminda baglanti ve icerik yapisini inceleme',
          status: 'pass',
        },
        {
          step: 3,
          simulatedSecond: 5,
          action: step3Action,
          target: step3Target,
          thought:
            p.patience === 'low'
              ? 'Sabrim sinirli; gorevi uzatmadan en belirgin aksiyonu deneyip sonucun netligine bakacagim.'
              : 'Gorevi tamamlamak icin bir sonraki adimi dogrulayip akista surtunme olup olmadigini not aliyorum.',
          reason: p.name + ' (' + p.role + ') icin gorev tamamlama ve surtunme degerlendirmesi',
          status: 'pass',
        },
      ];

      return {
        userId: 'user-' + (idx + 1),
        personaName: p.name,
        role: p.role,
        countryCode,
        device: p.device,
        patience: p.patience,
        focusFlow: flow,
        task: userTask,
        goal: p.goal,
        status: 'completed',
        frictionScore: userFriction,
        steps,
      };
    });

    const crossSessionSummary = {
      headline:
        users.length +
        ' sentetik persona ' +
        countries.join(', ') +
        ' lokasyonlarinda gorevi tamamladi.',
      observedSignals: {
        httpStatus: pageRes.status,
        detectedLang,
        hasMetaDescription,
        linksFound: linkMatches.length,
        formsFound: formCount,
        inputsFound: inputCount,
        buttonsFound: buttonCount,
      },
      findings,
    };

    const report = {
      runId: 'run-' + Date.now(),
      targetUrl,
      pageTitle,
      httpStatus: pageRes.status,
      task: userTask,
      createdAt: new Date().toISOString(),
      identifiedFlows: flows,
      totalVirtualUsers: users.length,
      crossSessionSummary,
      users,
    };

    return jsonResponse(report, 200);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Beklenmeyen hata olustu';
    return jsonResponse({ error: message }, 500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/api/run') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Sadece POST istegi destekleniyor.' }, 405);
      }
      return handleRun(request);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('OMNILIGHT Worker aktif. /api/run POST endpointini kullan.', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },
};
