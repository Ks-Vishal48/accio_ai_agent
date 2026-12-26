import express from 'express'
import  {evalToken}  from '../controller/evalController.js'

const router = express.Router()
router.post('/token', evalToken)
export default router
