import mongoose from 'mongoose'

const cartItemSchema = new mongoose.Schema({
    dish_id:     { type: String, required: true },
    name:        String,
    price:       Number,
    quantity:    { type: Number, default: 1 },
    veg_type:    String,
    jain_friendly: Boolean,
    allergens:   [String],
    restaurant_id: String
})

const cartSchema = new mongoose.Schema({
    user_id:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items:         [cartItemSchema],
    restaurant_id: { type: String, default: null } // cart is locked to one restaurant
}, { timestamps: true })

const Cart = mongoose.model('Cart', cartSchema)
export default Cart
