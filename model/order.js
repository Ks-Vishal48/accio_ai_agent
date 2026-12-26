import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
    dish_id:    String,
    name:       String,
    price:      Number,
    quantity:   Number
})

const orderSchema = new mongoose.Schema({
    user_id:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    restaurant_id: { type: String, required: true },
    items:         [orderItemSchema],
    total:         Number,
    status:        {
        type: String,
        enum: ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
        default: 'PLACED'
    }
}, { timestamps: true })

const Order = mongoose.model('Order', orderSchema)
export default Order
