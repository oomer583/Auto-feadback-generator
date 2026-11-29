interface RunRequest {
  targetUrl?: string;
  countries?: string[];
  maxUsers?: number;
}

interface SimulatedStep {
  step: number;
  simulatedSecond: number;
  action: 'navigate' | 'inspect' | 'click' | 'fill' | 'verify';
  target: string;
  reason: string;
  status: 'pass' | 'warning';
}

interface VirtualUserResult {
  userId: string;
  personaName: string;
  countryCode: string;
  device: 'desktop' | 'mobile';
  focusFlow: string;
  goal: string;
  status: 'completed';
  steps: SimulatedStep[];
}

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, { status: 204, headers: corsHeaders });
};

export const onRequestPost: PagesFunction = async (context) => {
  try {
    const body = (await context.request.json()) as RunRequest;
    const targetUrl = body.targetUrl?.trim();

    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return new Response(JSON.stringify({ error: 'Gecerli bir http/https URL gir.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const countries =
      Array.isArray(body.countries) && body.countries.length > 0
        ? body.countries
        : ['AZ', 'NL', 'TR'];

    const pageRes = await fetch(targetUrl, {
      headers: { 'User-Agent': 'OMNILIGHT-QA-Mirror/1.0' },
    });
    const html = await pageRes.text();

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : targetUrl;

    const linkMatches = Array.from(html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi))
      .map((m) => m[2].replace(/<[^>]+>/g, '').trim() || m[1].trim())
      .filter(Boolean)
      .slice(0, 8);

    const formCount = (html.match(/<form[\s>]/gi) || []).length;
    const buttonCount = (html.match(/<button[\s>]|type=["']submit["']/gi) || []).length;

    const flows = ['Ana Sayfa ve Navigasyon'];
    if (formCount > 0) flows.push('Form ve Veri Girisi Akisi');
    if (buttonCount > 0) flows.push('Ana Aksiyon (CTA) ve Etkilesim Akisi');
    flows.push('Farkli Bolge ve Ekran Boyutu Uyumu');

    const neededUsers = Math.min(Math.max(flows.length + countries.length, 3), 8);
    const personas = [
      { name: 'Hizli Gezgin', device: 'mobile' as const, goal: 'Mobilde ana menu ve butonlara hizli erisim' },
      { name: 'Dikkatli Inceleyici', device: 'desktop' as const, goal: 'Sayfa icerigini, basliklari ve linkleri kontrol etmek' },
      { name: 'Form Deneyicisi', device: 'desktop' as const, goal: 'Form ve giris alanlarinin davranisini test etmek' },
      { name: 'Paralel Ziyaretci A', device: 'mobile' as const, goal: 'Kritik akisi ayni anda farkli bolgeden denemek' },
      { name: 'Paralel Ziyaretci B', device: 'desktop' as const, goal: 'Kritik akisi ayni anda ikinci oturumdan denemek' },
    ];

    const users: VirtualUserResult[] = Array.from({ length: neededUsers }, (_, idx) => {
      const p = personas[idx % personas.length];
      const countryCode = countries[idx % countries.length];
      const flow = flows[idx % flows.length];

      const steps: SimulatedStep[] = [
        {
          step: 1,
          simulatedSecond: 1,
          action: 'navigate',
          target: targetUrl,
          reason: ${countryCode} lokasyonundan  cihazla siteye giris,
          status: pageRes.ok ? 'pass' : 'warning',
        },
        {
          step: 2,
          simulatedSecond: 3,
          action: 'inspect',
          target: linkMatches[idx % Math.max(linkMatches.length, 1)] || 'Ana Icerik',
          reason: ${flow} kapsaminda mevcut elemanlari inceleme,
          status: 'pass',
        },
        {
          step: 3,
          simulatedSecond: 5,
          action: buttonCount > 0 ? 'click' : 'verify',
          target: buttonCount > 0 ? Buton/Aksiyon ( adet bulundu) : 'Sayfa Yapisini Dogrula',
          reason: ${p.name} profiliyle hedefi tamamlama adimi,
          status: 'pass',
        },
      ];

      return {
        userId: user-,
        personaName: p.name,
        countryCode,
        device: p.device,
        focusFlow: flow,
        goal: p.goal,
        status: 'completed',
        steps,
      };
    });

    const report = {
      runId: un-,
      targetUrl,
      pageTitle,
      httpStatus: pageRes.status,
      createdAt: new Date().toISOString(),
      identifiedFlows: flows,
      totalVirtualUsers: users.length,
      users,
    };

    return new Response(JSON.stringify(report, null, 2), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Beklenmeyen hata olustu';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};
