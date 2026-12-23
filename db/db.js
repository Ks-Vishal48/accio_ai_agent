import mongoose from 'mongoose'
import 'dotenv/config'

const connectDB=async ()=>{
    try{
        await mongoose.connect(process.env.MONGODB_URI)
        console.log("mongodb connected")
    }
    catch(e){
        console.log("error:",e)
    }
}
export default connectDB