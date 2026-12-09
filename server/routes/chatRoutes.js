import express from 'express';
import {
  getConversation,
  sendChatMessage,
  applyChatModification,
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/:tripId', getConversation);
router.post('/:tripId', sendChatMessage);
router.post('/:tripId/apply/:messageId', applyChatModification);

export default router;
