import { askJson } from './ai';
import { SiteSnapshot } from './discovery';

export interface VirtualUserPlan {
  id: string;
  personaName: string;
  countryCode: string;
  device: 'desktop' | 'mobile';
  goal: string;
  focusFlow: string;
}

export interface TestPlanResponse {
  sitePurpose: string;
  identifiedFlows: string[];
  virtualUsers: VirtualUserPlan[];
}

export async function createAutonomousTestPlan(
  snapshot: SiteSnapshot,
  allowedCountries: string[],
  maxUsers: number
): Promise<TestPlanResponse> {
  const systemPrompt = You are a Principal QA Architect. Analyze the given website snapshot and decide how many virtual users are needed to thoroughly test all critical flows, edge cases, and multi-user overlaps.
Rules:
1. Do NOT ask for user count; decide the optimal number of virtual users yourself based on the complexity of the site (between 2 and ).
2. Assign distinct, realistic personas and goals to each user.
3. For critical flows (like forms, auth, checkout, main CTA), intentionally assign 2-3 users to test the same flow with different inputs/behaviors (e.g. valid vs invalid input, fast clicker vs careful reader).
4. Distribute users across these country codes: .
5. Mix 'desktop' and 'mobile' devices.

Return JSON matching this exact schema:
{
  "sitePurpose": "string",
  "identifiedFlows": ["string"],
  "virtualUsers": [
    {
      "id": "user-1",
      "personaName": "string",
      "countryCode": "AZ",
      "device": "desktop",
      "goal": "specific task to perform on the site",
      "focusFlow": "flow name"
    }
  ]
};

  const userPrompt = Website Snapshot:\n;
  const plan = await askJson<TestPlanResponse>(systemPrompt, userPrompt);

  plan.virtualUsers = (plan.virtualUsers || []).slice(0, maxUsers);
  return plan;
}
