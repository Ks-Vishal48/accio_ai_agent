import mongoose from 'mongoose'

const restaurantSchema=new mongoose.Schema({
    id: { type: String, unique: true },
    name:String,
    city:String,
    cuisine:String,
    description:String,
    lat:Number,
    lng:Number,
    rating:Number,
    open_hours:String,
    is_open:Boolean,
    price_band:Number
})

const Restaurant=mongoose.model('Restaurant',restaurantSchema)

export default Restaurant