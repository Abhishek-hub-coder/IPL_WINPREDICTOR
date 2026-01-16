
import fs from 'fs';
import path from 'path';
import Match from '../models/Match.js';

// ===============================
// IMPORT MATCH DATA TO MONGODB
// ===============================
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

        if (jsonData.meta && jsonData.info && jsonData.innings) {
          await Match.create(jsonData);
        } else {
          failedFiles.push(file);
        }
      } catch (err) {
        failedFiles.push(file);
      }
    }

    res.status(200).json({
      message: 'Data imported successfully',
      failedFiles
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===============================
// LOAD SCENARIO DATASET
// ===============================
const scenarioData = JSON.parse(
  fs.readFileSync(
    path.join(path.resolve(), 'data', 'scenario_dataset.json'),
    'utf-8'
  )
);

// ===============================
// ESTIMATE WINNING PROBABILITY
// ===============================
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

    // ---------- Edge cases ----------
    if (runsToWin <= 0) {
      return res.status(200).json({
        winningProbability: {
          [chasingTeam]: "100.00%",
          [battingFirst]: "0.00%"
        },
        scenarios: []
      });
    }

    if (ballsRemaining <= 0 || oversCompleted >= 20) {
      return res.status(200).json({
        winningProbability: {
          [chasingTeam]: "0.00%",
          [battingFirst]: "100.00%"
        },
        scenarios: []
      });
    }

    // ---------- Historical Head-to-Head ----------
    const matches = await Match.find({
      'info.teams': { $all: [teamA, teamB] },
      'info.outcome.winner': { $in: [teamA, teamB] }
    });

    const winsA = matches.filter(m => m.info.outcome.winner === teamA).length;
    const winsB = matches.filter(m => m.info.outcome.winner === teamB).length;

    const historicalProb =
      winsA + winsB > 0 ? (winsA / (winsA + winsB)) * 100 : 50;

    // ---------- Match Context Score ----------
    const pressureFactor = runsToWin / ballsRemaining;
    const baseScore = (wicketsRemaining / 10) * (1 / pressureFactor) * 100;
    const contextScore = Math.min(Math.max(baseScore, 0), 100);

    const contextWeight = 0.85;
    const historicalWeight = 0.15;

    let finalProbA, finalProbB;

    if (chasingTeam === teamA) {
      finalProbA =
        contextWeight * contextScore +
        historicalWeight * historicalProb;
      finalProbB = 100 - finalProbA;
    } else {
      finalProbB =
        contextWeight * contextScore +
        historicalWeight * historicalProb;
      finalProbA = 100 - finalProbB;
    }

    // ===============================
    // SCENARIO SIMILARITY (FIXED)
    // ===============================
    const similarScenarios = scenarioData
      .filter(d =>
        [d.teamA, d.teamB].includes(teamA) &&
        [d.teamA, d.teamB].includes(teamB) &&
        d.remainingRuns >= 0 // remove finished matches
      )
      .map(d => ({
        ...d,
        similarity:
          (0.6 * Math.abs(d.remainingRuns - runsToWin)) +
          (0.3 * Math.abs(d.overDone - oversCompleted)) +
          (0.1 * Math.abs(d.wicketFallen - wicketsFallen))
      }))
      .sort((a, b) => a.similarity - b.similarity)
      .slice(0, 5);

    const formattedScenarios = similarScenarios.map((d, i) => ({
      scenario: `Scenario ${i + 1}`,
      teams: [d.teamA, d.teamB],
      battingFirst,
      runScored: runsScored,
      wicketsFallen: d.wicketFallen,
      oversCompleted: d.overDone,
      runsRequired: d.remainingRuns,
      winner: d.winner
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
    res.status(500).json({ error: error.message });
  }
};

// ===============================
// GET ALL MATCHES
// ===============================
export const getAllMatches = async (req, res) => {
  try {
    const matches = await Match.find();
    res.status(200).json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
