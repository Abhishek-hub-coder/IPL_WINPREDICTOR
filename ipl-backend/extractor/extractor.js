import fs from 'fs';
import path from 'path';

//  Change only this line to control output file name
const outputFileName = 'scenario_dataset.json';  // <--- change to 'my_output.json' to write elsewhere

const folderPath = path.join(path.resolve(), 'data');
const outputPath = path.join(folderPath, outputFileName);

let scenarios = [];

const files = fs.readdirSync(folderPath);

files
  .filter(file => file.endsWith('.json') && file !== outputFileName)
  .forEach(file => {
    try {
      const filePath = path.join(folderPath, file);
      const obj = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

      const teamA = obj.info?.teams?.[0];
      const teamB = obj.info?.teams?.[1];
      const winner = obj.info?.outcome?.winner || 'Unknown';
      const target = obj.innings?.[1]?.target?.runs;

      if (!obj.innings?.[1] || !target || !teamA || !teamB) return;

      let totalRun = 0;
      let wicketFallen = 0;
      const overs = obj.innings[1].overs;

      for (let i = 0; i < overs.length; i++) {
        const deliveries = overs[i].deliveries;

        const runsInOver = deliveries.reduce((sum, del) => sum + del.runs.total, 0);
        const wicketsInOver = deliveries.filter(del => del.wicket != null).length;

        totalRun += runsInOver;
        wicketFallen += wicketsInOver;

        const remainingRuns = target - totalRun;

        scenarios.push({
          teamA,
          teamB,
          winner,
          remainingRuns,
          wicketFallen,
          overDone: i + 1
        });
      }
    } catch (e) {
      console.error(`Error in file ${file}:`, e.message);
    }
  });

// Write to the selected output file
fs.writeFileSync(outputPath, JSON.stringify(scenarios, null, 2), 'utf-8');
console.log(`Successfully wrote ${scenarios.length} scenarios to: ${outputFileName}`);
