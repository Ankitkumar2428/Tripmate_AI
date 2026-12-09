import express from 'express';
import {
  generateTrip,
  generateTripStream,
  getTrips,
  getTripById,
  updateTrip,
  regenerateTrip,
  deleteTrip,
} from '../controllers/tripController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/generate', generateTrip);
router.post('/generate/stream', generateTripStream);
router.get('/', getTrips);
router.get('/:id', getTripById);
router.put('/:id', updateTrip);
router.post('/:id/regenerate', regenerateTrip);
router.delete('/:id', deleteTrip);

export default router;
