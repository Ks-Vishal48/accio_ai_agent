import connectDB from './db/db.js'
import express from 'express'
import 'dotenv/config'
import authRoutes from './routes/auth.js'
import restaurantRoutes from './routes/restaurant.js'
import cartRoutes from './routes/cart.js'
import orderRoutes from './routes/order.js'
import {startSimulator}  from './controller/orderStimulator.js'
import evalRoutes from './routes/eval.js'
import cors from 'cors'

const app=express()
app.use(cors({
    origin: ['http://localhost:3000', 'https://accio-ai-agent.vercel.app'],
    credentials: true
}))

app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/restaurants', restaurantRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/eval', evalRoutes)



const start=async ()=>{
    try {
        await connectDB();
        startSimulator()
        app.listen(process.env.PORT, () => {
            console.log("server running successfully")
        })
    } catch (error) {
        console.error("Failed to start server:", error)
    }
}
    
start()



