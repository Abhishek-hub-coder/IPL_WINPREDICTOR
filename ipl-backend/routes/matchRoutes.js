import express from 'express';
import { importMatches, estimateProbability,getAllMatches } from '../controllers/matchController.js';


const router = express.Router();

router.post('/import', importMatches);
router.post('/estimate', estimateProbability);
router.get('/all', getAllMatches);

export default router;
