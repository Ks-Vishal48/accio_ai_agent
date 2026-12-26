import express from 'express'
import { previewOrder, placeOrder, trackOrder, cancelOrder } from '../controller/orderController.js'
import authMiddleware from '../middleware/authmiddleware.js'

const router = express.Router()

router.post('/preview', authMiddleware, previewOrder)
router.post('/place', authMiddleware, placeOrder)
router.get('/:id/track', authMiddleware, trackOrder)
router.delete('/:id/cancel', authMiddleware, cancelOrder)

export default router
