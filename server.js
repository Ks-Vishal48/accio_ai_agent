import connectDB from './db/db.js'
import express from 'express'
import 'dotenv/config'

const app=express()
app.use(express.json())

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


