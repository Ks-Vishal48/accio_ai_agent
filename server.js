import connectDB from './db/db.js'
import express from 'express'
import 'dotenv/config'
import authRoutes from './routes/auth.js'
import restaurantRoutes from './routes/restaurant.js'

const app=express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/restaurants', restaurantRoutes)

const start=async ()=>{
    try {
        await connectDB();

        app.listen(process.env.PORT, () => {
            console.log("server running successfully")
        })
    } catch (error) {
        console.error("Failed to start server:", error)
    }
}
    
start()



