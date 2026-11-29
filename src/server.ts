import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { discoverSite } from './discovery';
import { createAutonomousTestPlan } from './planner';
import { runUsersWithConcurrencyLimit } from './runner';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(process.cwd(), 'public')));
app.use('/results', express.static(path.join(process.cwd(), 'results')));

const PORT = Number(process.env.PORT) || 3000;
const MAX_VIRTUAL_USERS = Number(process.env.MAX_VIRTUAL_USERS) || 8;
const MAX_STEPS_PER_USER = Number(process.env.MAX_STEPS_PER_USER) || 10;
const CONCURRENCY_LIMIT = Number(process.env.CONCURRENCY_LIMIT) || 2;

app.post('/api/run', async (req, res) => {
  try {
    const { targetUrl, countries } = req.body as {
      targetUrl?: string;
      countries?: string[];
    };

    if (!targetUrl || !targetUrl.startsWith('http')) {
      return res.status(400).json({ error: 'Valid http/https targetUrl is required.' });
    }

    const allowedCountries =
      Array.isArray(countries) && countries.length > 0
        ? countries
        : ['AZ', 'NL', 'TR'];

    const runId = un-;
    const runDir = path.join(process.cwd(), 'results', runId);
    fs.mkdirSync(runDir, { recursive: true });

    const snapshot = await discoverSite(targetUrl);
    const plan = await createAutonomousTestPlan(
      snapshot,
      allowedCountries,
      MAX_VIRTUAL_USERS
    );

    const userResults = await runUsersWithConcurrencyLimit(
      plan.virtualUsers,
      targetUrl,
      MAX_STEPS_PER_USER,
      runDir,
      CONCURRENCY_LIMIT
    );

    const report = {
      runId,
      targetUrl,
      createdAt: new Date().toISOString(),
      sitePurpose: plan.sitePurpose,
      identifiedFlows: plan.identifiedFlows,
      totalVirtualUsers: userResults.length,
      users: userResults,
    };

    const reportPath = path.join(runDir, 'results.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

    return res.json({
      ...report,
      reportUrl: /results//results.json,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Execution failed' });
  }
});

app.get('/api/runs', (_req, res) => {
  const baseDir = path.join(process.cwd(), 'results');
  if (!fs.existsSync(baseDir)) return res.json({ runs: [] });

  const runs = fs
    .readdirSync(baseDir)
    .filter((name) => fs.existsSync(path.join(baseDir, name, 'results.json')))
    .sort()
    .reverse();

  return res.json({ runs });
});

app.listen(PORT, () => {
  console.log(OMNILIGHT QA Runner running at http://localhost:);
});
