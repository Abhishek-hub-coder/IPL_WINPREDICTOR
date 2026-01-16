import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const OUTPUT_FILE = path.join(DATA_DIR, 'scenario_dataset.json');

const scenarios = [];

const files = fs.readdirSync(DATA_DIR);

for (const file of files) {
    if (!file.endsWith('.json')) continue;
    if (file === 'scenario_dataset.json') continue;

    const match = JSON.parse(
        fs.readFileSync(path.join(DATA_DIR, file), 'utf-8')
    );

    if (!match.info || !match.innings) continue;

    const teamA = match.info.teams[0];
    const teamB = match.info.teams[1];
    const winner = match.info.outcome?.winner;

    match.innings.forEach((innings, inningsIndex) => {
        const battingTeam = innings.team;
        let runs = 0;
        let wickets = 0;

        innings.overs.forEach(overObj => {
            overObj.deliveries.forEach(delivery => {
                runs += delivery.runs.total;
                if (delivery.wickets) wickets += delivery.wickets.length;
            });

            const oversDone = overObj.over + 1;
            const ballsRemaining = (20 - oversDone) * 6;

            if (ballsRemaining <= 0 || wickets >= 10) return;

            scenarios.push({
                teamA,
                teamB,
                battingTeam,
                oversDone,
                ballsRemaining,
                runsScored: runs,
                wicketsFallen: wickets,
                remainingRuns: inningsIndex === 1
                    ? match.info.outcome?.by?.runs
                        ? null
                        : null
                    : null, // target optional
                winner
            });
        });
    });
}

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(scenarios, null, 2));
console.log(`Scenario dataset generated: ${scenarios.length} rows`);
