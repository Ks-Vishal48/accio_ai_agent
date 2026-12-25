import express from 'express'
import { addToCart, viewCart, clearCart } from '../controller/cartController.js'
import authMiddleware from '../middleware/authmiddleware.js'

const router = express.Router()

router.post('/add', authMiddleware, addToCart)
router.get('/', authMiddleware, viewCart)
router.delete('/clear', authMiddleware, clearCart)

export default router
