import { chromium, Page } from 'playwright';

export interface InteractiveElement {
  id: number;
  tag: string;
  type: string;
  text: string;
  placeholder: string;
  href: string;
  selector: string;
}

export interface SiteSnapshot {
  url: string;
  title: string;
  headings: string[];
  bodyTextSummary: string;
  elements: InteractiveElement[];
}

export async function extractPageSnapshot(page: Page): Promise<SiteSnapshot> {
  const title = await page.title();
  const url = page.url();

  const data = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean)
      .slice(0, 15);

    const bodyTextSummary = (document.body.innerText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2000);

    const nodes = Array.from(
      document.querySelectorAll('a, button, input, select, textarea, [role="button"]')
    );

    const elements: InteractiveElement[] = [];
    let counter = 1;

    for (const el of nodes) {
      const htmlEl = el as HTMLElement;
      const rect = htmlEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const tag = el.tagName.toLowerCase();
      const type = el.getAttribute('type') || '';
      const text = (htmlEl.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 80);
      const placeholder = (el.getAttribute('placeholder') || '').trim().slice(0, 80);
      const href = (el.getAttribute('href') || '').trim();

      let selector = '';
      if (el.id) {
        selector = #;
      } else if (el.getAttribute('name')) {
        selector = ${tag}[name=""];
      } else if (el.getAttribute('data-testid')) {
        selector = [data-testid=""];
      } else {
        htmlEl.setAttribute('data-omni-id', String(counter));
        selector = [data-omni-id=""];
      }

      elements.push({ id: counter++, tag, type, text, placeholder, href, selector });
      if (elements.length >= 60) break;
    }

    return { headings, bodyTextSummary, elements };
  });

  return { url, title, ...data };
}

export async function discoverSite(targetUrl: string): Promise<SiteSnapshot> {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });
    return await extractPageSnapshot(page);
  } finally {
    await browser.close();
  }
}
