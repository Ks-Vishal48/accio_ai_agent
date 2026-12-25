import express from 'express'
import  { getRestaurants, getMenu } from '../controller/restaurantController.js'


const router = express.Router()

router.get('/', getRestaurants)
router.get('/:id/menu', getMenu)
export default router