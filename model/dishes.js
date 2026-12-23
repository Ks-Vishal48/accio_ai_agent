import mongoose from 'mongoose'

const dishSchema=new mongoose.Schema({
    id: { type: String, unique: true },   
    restaurant_id: String,
    name: String,
    veg_type: String,
    jain_friendly: Boolean,
    spice_level: Number,
    allergens: [String],
    price: Number,
    prep_minutes: Number,
    rating: Number
})
const Dish=mongoose.model('Dish',dishSchema)
export default Dish