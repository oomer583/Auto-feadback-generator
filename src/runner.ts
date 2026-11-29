import fs from 'fs';
import path from 'path';
import { chromium, BrowserContextOptions } from 'playwright';
import { COUNTRY_PROFILES } from './locales';
import { VirtualUserPlan } from './planner';
import { extractPageSnapshot } from './discovery';
import { askJson } from './ai';

export interface StepLog {
  step: number;
  simulatedSecond: number;
  url: string;
  action: string;
  target: string;
  value?: string;
  reason: string;
  screenshotPath: string;
}

export interface UserRunResult {
  userId: string;
  personaName: string;
  countryCode: string;
  device: 'desktop' | 'mobile';
  focusFlow: string;
  goal: string;
  status: 'completed' | 'stuck' | 'error';
  consoleErrors: string[];
  networkErrors: string[];
  steps: StepLog[];
}

interface NextActionDecision {
  done: boolean;
  action: 'click' | 'fill' | 'press' | 'scroll' | 'wait';
  selector?: string;
  value?: string;
  reason: string;
}

export async function runVirtualUser(
  userPlan: VirtualUserPlan,
  startUrl: string,
  maxSteps: number,
  runDir: string
): Promise<UserRunResult> {
  const profile = COUNTRY_PROFILES[userPlan.countryCode] || COUNTRY_PROFILES.TR;
  const consoleErrors: string[] = [];
  const networkErrors: string[] = [];
  const steps: StepLog[] = [];

  const contextOptions: BrowserContextOptions = {
    locale: profile.locale,
    timezoneId: profile.timezoneId,
    geolocation: profile.geolocation,
    permissions: ['geolocation'],
    viewport:
      userPlan.device === 'mobile'
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    isMobile: userPlan.device === 'mobile',
    hasTouch: userPlan.device === 'mobile',
  };

  if (profile.proxy) {
    contextOptions.proxy = { server: profile.proxy };
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  let status: 'completed' | 'stuck' | 'error' = 'stuck';

  try {
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(PageError: );
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        networkErrors.push(${res.status()}  );
      }
    });

    await page.goto(startUrl, { waitUntil: 'networkidle', timeout: 30000 });

    const userShotDir = path.join(runDir, userPlan.id);
    fs.mkdirSync(userShotDir, { recursive: true });

    const history: string[] = [];

    for (let stepNum = 1; stepNum <= maxSteps; stepNum++) {
      const snapshot = await extractPageSnapshot(page);
      const shotFile = path.join(userShotDir, step-.png);
      await page.screenshot({ path: shotFile, fullPage: false });

      const decision = await askJson<NextActionDecision>(
        You are simulating a real human user in a web browser.
Persona:  (Location: , , Device: )
Goal: 

Pick the single best next browser action based on the current page snapshot and previous steps.
If the goal is achieved or no further useful step exists, set "done": true.

Allowed actions:
- "click": click element matching "selector"
- "fill": fill input/textarea matching "selector" with "value"
- "press": press keyboard key like "Enter" or "Escape" (value = key name)
- "scroll": scroll down ("value": "down") or up ("value": "up")
- "wait": wait briefly ("value": "1000")

Return JSON:
{
  "done": boolean,
  "action": "click" | "fill" | "press" | "scroll" | "wait",
  "selector": "optional css selector from snapshot",
  "value": "optional text/key/direction",
  "reason": "short explanation"
},
        Step /\nPrevious actions:\n\n\nCurrent Snapshot:\n
      );

      steps.push({
        step: stepNum,
        simulatedSecond: stepNum * 2,
        url: page.url(),
        action: decision.done ? 'done' : decision.action,
        target: decision.selector || '-',
        value: decision.value,
        reason: decision.reason,
        screenshotPath: shotFile,
      });

      history.push(Step :   ());

      if (decision.done) {
        status = 'completed';
        break;
      }

      try {
        if (decision.action === 'click' && decision.selector) {
          await page.locator(decision.selector).first().click();
        } else if (decision.action === 'fill' && decision.selector) {
          await page.locator(decision.selector).first().fill(decision.value || '');
        } else if (decision.action === 'press') {
          await page.keyboard.press(decision.value || 'Enter');
        } else if (decision.action === 'scroll') {
          const delta = decision.value === 'up' ? -500 : 500;
          await page.mouse.wheel(0, delta);
        } else if (decision.action === 'wait') {
          await page.waitForTimeout(Number(decision.value) || 1000);
        }
        await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      } catch (actErr: any) {
        consoleErrors.push(ActionError at step : );
      }
    }
  } catch (err: any) {
    status = 'error';
    consoleErrors.push(FatalUserError: );
  } finally {
    await browser.close();
  }

  return {
    userId: userPlan.id,
    personaName: userPlan.personaName,
    countryCode: userPlan.countryCode,
    device: userPlan.device,
    focusFlow: userPlan.focusFlow,
    goal: userPlan.goal,
    status,
    consoleErrors,
    networkErrors,
    steps,
  };
}

export async function runUsersWithConcurrencyLimit(
  users: VirtualUserPlan[],
  startUrl: string,
  maxSteps: number,
  runDir: string,
  concurrency = 2
): Promise<UserRunResult[]> {
  const results: UserRunResult[] = new Array(users.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < users.length) {
      const current = nextIndex++;
      results[current] = await runVirtualUser(users[current], startUrl, maxSteps, runDir);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, users.length) }, () => worker());
  await Promise.all(workers);
  return results;
}
