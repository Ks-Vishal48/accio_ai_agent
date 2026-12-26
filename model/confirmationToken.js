import mongoose from 'mongoose'

const confirmationTokenSchema = new mongoose.Schema({
    user_id:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cart_snapshot: Object,  // snapshot of cart at preview time
    total:     Number,
    expiresAt: { type: Date, required: true },
    token: { type: String, required: true, unique: true }

})

const ConfirmationToken = mongoose.model('ConfirmationToken', confirmationTokenSchema)
export default ConfirmationToken
