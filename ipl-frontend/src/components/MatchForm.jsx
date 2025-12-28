// Import React, Axios for API calls, and Formik with Yup for form handling and validation
import React, { useState } from 'react';
import axios from 'axios';
import { useFormik } from 'formik';
import * as Yup from 'yup';

// List of all IPL teams to use in dropdowns
const teams = [
  'Chennai Super Kings', 'Delhi Capitals', 'Gujarat Titans',
  'Kolkata Knight Riders', 'Lucknow Super Giants', 'Mumbai Indians',
  'Punjab Kings', 'Rajasthan Royals', 'Royal Challengers Bangalore',
  'Sunrisers Hyderabad'
];

const MatchForm = () => {
  const [result, setResult] = useState(null); // Holds the result from backend API

  // Initialize Formik for form state and validation using Yup
  const formik = useFormik({
    initialValues: {
      teamA: '',
      teamB: '',
      battingFirst: '',
      runsScored: '',
      wicketsFallen: '',
      oversCompleted: '',
      runsToWin: ''
    },
    validationSchema: Yup.object({
      teamA: Yup.string().required('Required'),
      teamB: Yup.string()
        .required('Required')
        .notOneOf([Yup.ref('teamA')], 'Team B cannot be the same as Team A'),
      battingFirst: Yup.string().required('Required'),
      runsScored: Yup.number().min(0).required('Required'),
      wicketsFallen: Yup.number().min(0).max(10).required('Required'),
      oversCompleted: Yup.number().min(0).max(20).required('Required'),
      runsToWin: Yup.number().min(1).required('Required')
    }),
    // On form submission, send a POST request to the backend
    onSubmit: async (values) => {
      try {
        const response = await axios.post('http://localhost:5000/api/matches/estimate', values);
        setResult(response.data); // Set the received result in local state
      } catch (error) {
        alert('Error: ' + error.response?.data?.error || 'Something went wrong');
      }
    }
  });

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center p-6" style={{ backgroundImage: "url('/efd7831e-e61b-4fd7-9747-26a776e8ee8d.jpg')" }}>
      <div className="bg-white bg-opacity-90 p-6 rounded-2xl shadow-lg w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-4 text-center text-indigo-700">Cricket Match Probability Estimator</h2>

        {/* Main Form UI */}
        <form onSubmit={formik.handleSubmit} className="grid grid-cols-1 gap-4">
          
          {/* Team A Dropdown */}
          <div>
            <label className="font-medium">Team A</label>
            <select
              name="teamA"
              value={formik.values.teamA}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            >
              <option value="">Select Team A</option>
              {teams.map(team => (
                <option key={team} value={team}>{team}</option>
              ))}
            </select>
            {formik.touched.teamA && formik.errors.teamA && (
              <div className="text-red-500 text-sm">{formik.errors.teamA}</div>
            )}
          </div>

          {/* Team B Dropdown */}
          <div>
            <label className="font-medium">Team B</label>
            <select
              name="teamB"
              value={formik.values.teamB}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            >
              <option value="">Select Team B</option>
              {teams.map(team => (
                <option key={team} value={team}>{team}</option>
              ))}
            </select>
            {formik.touched.teamB && formik.errors.teamB && (
              <div className="text-red-500 text-sm">{formik.errors.teamB}</div>
            )}
          </div>

          {/* Batting First Dropdown */}
          <div>
            <label className="font-medium">Team Batting First</label>
            <select
              name="battingFirst"
              value={formik.values.battingFirst}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            >
              <option value="">Select Team Batting First</option>
              {[formik.values.teamA, formik.values.teamB].filter(Boolean).map(team => (
                <option key={team} value={team}>{team}</option>
              ))}
            </select>
            {formik.touched.battingFirst && formik.errors.battingFirst && (
              <div className="text-red-500 text-sm">{formik.errors.battingFirst}</div>
            )}
          </div>

          <hr className="my-4" />

          {/* Numeric Fields: Runs Scored */}
          <div>
            <label className="font-medium">Runs Scored</label>
            <input
              type="number"
              name="runsScored"
              value={formik.values.runsScored}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            />
            {formik.touched.runsScored && formik.errors.runsScored && (
              <div className="text-red-500 text-sm">{formik.errors.runsScored}</div>
            )}
          </div>

          {/* Wickets Fallen */}
          <div>
            <label className="font-medium">Wickets Fallen</label>
            <input
              type="number"
              name="wicketsFallen"
              value={formik.values.wicketsFallen}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            />
            {formik.touched.wicketsFallen && formik.errors.wicketsFallen && (
              <div className="text-red-500 text-sm">{formik.errors.wicketsFallen}</div>
            )}
          </div>

          {/* Overs Completed */}
          <div>
            <label className="font-medium">Overs Completed</label>
            <input
              type="number"
              step="0.1"
              name="oversCompleted"
              value={formik.values.oversCompleted}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            />
            {formik.touched.oversCompleted && formik.errors.oversCompleted && (
              <div className="text-red-500 text-sm">{formik.errors.oversCompleted}</div>
            )}
          </div>

          {/* Runs to Win */}
          <div>
            <label className="font-medium">Runs Required to Win</label>
            <input
              type="number"
              name="runsToWin"
              value={formik.values.runsToWin}
              onChange={formik.handleChange}
              className="w-full p-2 border rounded"
            />
            {formik.touched.runsToWin && formik.errors.runsToWin && (
              <div className="text-red-500 text-sm">{formik.errors.runsToWin}</div>
            )}
          </div>

          {/* Submit Button */}
          <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">
            Estimate Probability
          </button>
        </form>

        {/* Display Result if Available */}
        {result && (
          <div className="mt-6">
            <h3 className="text-lg font-bold mb-2 text-green-700">Winning Probability</h3>
            <p>{result.teamA}: {result.winningProbability[result.teamA]}</p>
            <p>{result.teamB}: {result.winningProbability[result.teamB]}</p>

            <h4 className="text-md font-semibold mt-4 mb-2 text-blue-700">Closest Scenarios:</h4>
            {result.scenarios.map((sc, index) => (
              <div key={index} className="mb-2 border p-2 rounded bg-gray-50">
                <p><strong>{sc.scenario}</strong></p>
                <p>Teams: {sc.teams[0]} vs {sc.teams[1]}</p>
                <p>Batting First: {sc.battingFirst}</p>
                <p>Run Scored: {sc.runScored}, Wickets Fallen: {sc.wicketsFallen}, Overs Completed: {sc.oversCompleted}</p>
                <p>Runs Still Required: {sc.runsRequired}</p>
                <p>Winning Team: {sc.winner}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchForm;
