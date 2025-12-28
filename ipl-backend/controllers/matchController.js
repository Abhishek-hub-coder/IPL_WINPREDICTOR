import fs from 'fs';
import path from 'path';
import Match from '../models/Match.js';
import * as ss from 'simple-statistics';// for statistical helpers.
// simple-statistics is a lightweight JavaScript library designed for statistical operations and basic machine learning tasks. 

//  Importing JSON Match Files

// It finds the data/ folder and reads all file names inside it.
// Loop Through Each File and kip non-JSON files (e.g. .txt, .csv) and Parses each file into a JS object.

// If the object has required cricket data: meta, info, and innings, it's saved into MongoDB using the Mongoose model Match.
// At the end, it returns a success message and a list of files that failed to import.


export const importMatches = async (req, res) => {
    try {
      const folderPath = path.resolve('./data');
      const files = fs.readdirSync(folderPath);
  
      const failedFiles = [];
  
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
  
        const filePath = path.join(folderPath, file);
        const content = fs.readFileSync(filePath, 'utf-8');
  
        try {
          const jsonData = JSON.parse(content);
  
          // Check that required fields exist
          if (jsonData.meta && jsonData.info && jsonData.innings) {
            await Match.create(jsonData);
          } else {
            failedFiles.push(file);
          }
        } catch (parseErr) {
          console.error(`Failed to parse ${file}:`, parseErr.message);
          failedFiles.push(file);
        }
      }
  
      res.status(200).json({
        message: 'Data imported successfully',
        failedFiles
      });
    } catch (err) {
      console.error('Import failed:', err.message);
      res.status(500).json({ error: err.message });
    }
  };


  
// reading the scenario data.
  const scenarioData = JSON.parse(
    fs.readFileSync(path.join(path.resolve(), 'data', 'scenario_dataset.json'), 'utf-8')
  );
  
//  Read the request body (user input)
export const estimateProbability = async (req, res) => {
  try {
    const {
      teamA,
      teamB,
      battingFirst,
      runsScored,
      wicketsFallen,
      oversCompleted,
      runsToWin
    } = req.body;

    const chasingTeam = battingFirst === teamA ? teamB : teamA;
    const ballsCompleted = oversCompleted * 6;
    const ballsRemaining = 120 - ballsCompleted;
    const wicketsRemaining = 10 - wicketsFallen;

    if (runsToWin <= 0) {
      return res.status(200).json({
        teamA,
        teamB,
        winningProbability: {
          [chasingTeam]: "100.00%",
          [battingFirst]: "0.00%"
        },
        scenarios: []
      });
    }

    if (ballsRemaining <= 0 || oversCompleted >= 20) {
      return res.status(200).json({
        teamA,
        teamB,
        winningProbability: {
          [chasingTeam]: "0.00%",
          [battingFirst]: "100.00%"
        },
        scenarios: []
      });
    }

    if (ballsRemaining <= 6 && runsToWin > 28) {
      return res.status(200).json({
        teamA,
        teamB,
        winningProbability: {
          [chasingTeam]: "1.00%",
          [battingFirst]: "99.00%"
        },
        scenarios: []
      });
    }

    // Fetch historical matches between the two teams from the MongoDB database
const matches = await Match.find({
  'info.teams': { $all: [teamA, teamB] },                    // Match must involve both teamA and teamB
  'info.outcome.winner': { $in: [teamA, teamB] }             // Result must be available, and one of the teams should be the winner
});

// Count the number of wins for each team from the filtered matches
const winsA = matches.filter(m => m.info.outcome.winner === teamA).length;
const winsB = matches.filter(m => m.info.outcome.winner === teamB).length;

// Calculate historical win probability for teamA
// If no historical data is found, default to 50%
const historicalProb = (winsA + winsB > 0) ? (winsA / (winsA + winsB)) * 100 : 50;

// Calculate "pressure factor" — how tough the chase is
// More runs and fewer balls => higher pressure => lower baseScore
const pressureFactor = runsToWin / ballsRemaining;

// Base score to reflect current match situation (0–100 scale)
// Takes into account wickets remaining (a team with more wickets has more resources)
// and inversely relates to pressureFactor (more pressure = lower score)
const baseScore = (wicketsRemaining / 10) * (1 / pressureFactor) * 100;

// Clamp the context score to a range of [0, 100]
const contextScore = Math.min(Math.max(baseScore, 0), 100);

// We assign weights to both historical performance and current context
const contextWeight = 0.85;
const historicalWeight = 0.15;

// Combine historical and context scores to calculate final winning probability
let finalProbA, finalProbB;

if (chasingTeam === teamA) {
  // If teamA is chasing, apply weights to get its probability
  finalProbA = contextWeight * contextScore + historicalWeight * historicalProb;
  finalProbB = 100 - finalProbA; // Team B gets the remaining probability
} else {
  // If teamB is chasing
  finalProbB = contextWeight * contextScore + historicalWeight * historicalProb;
  finalProbA = 100 - finalProbB;
}

// Scenario-based analysis using uploaded scenario dataset (scenario_dataset.json)
const similarScenarios = scenarioData
  .filter(d =>
    [d.teamA, d.teamB].includes(teamA) &&
    [d.teamA, d.teamB].includes(teamB)            // Keep only those scenarios where both teams are involved
  )
  .map(d => ({
    ...d,
    // Calculate a similarity score for each scenario
    // Lower values = more similar to current match situation
    similarity:
      Math.abs(d.remainingRuns - runsToWin) +       // Compare required runs
      Math.abs(d.wicketFallen - wicketsFallen) +    // Compare number of wickets fallen
      Math.abs(d.overDone - oversCompleted)         // Compare overs done so far
  }))
  .sort((a, b) => a.similarity - b.similarity)       // Sort by similarity (ascending)
  .slice(0, 5);                                       // Pick top 5 most similar scenarios

// Format the output to send useful details about the similar scenarios
const formattedScenarios = similarScenarios.map((d, i) => ({
  scenario: `Scenario ${i + 1}`,                     // Give each scenario a name
  teams: [d.teamA, d.teamB],                         // Teams involved
  battingFirst,                                      // Who batted first (from live input)
  runScored: runsScored,                             // Runs scored so far (live input)
  wicketsFallen: d.wicketFallen,                     // Wickets fallen in historical scenario
  oversCompleted: d.overDone,                        // Overs done in scenario
  runsRequired: d.remainingRuns,                     // Runs needed in that scenario
  winner: d.winner                                   // Who won that scenario
}));


    return res.status(200).json({
      teamA,
      teamB,
      winningProbability: {
        [teamA]: `${finalProbA.toFixed(2)}%`,
        [teamB]: `${finalProbB.toFixed(2)}%`
      },
      scenarios: formattedScenarios
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};


 
  
  

  
      

























// 3. Get all matches
export const getAllMatches = async (req, res) => {
    try {
        const matches = await Match.find();
        res.status(200).json(matches);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
