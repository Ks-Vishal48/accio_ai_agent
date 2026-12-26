import crypto from 'crypto'
import Cart from '../model/cart.js'
import Order from '../model/order.js'
import ConfirmationToken from '../model/confirmationToken.js'

export const previewOrder = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user_id: req.user._id })
        if (!cart || cart.items.length === 0)
            return res.status(400).json({ message: 'Cart is empty' })

        const total = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0)

        // budget warning
        if (total > 2000) {
            // don't block, just warn
        }

        const token = crypto.randomUUID()
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes

        await ConfirmationToken.create({
            user_id: req.user._id,
            cart_snapshot: cart.toObject(),
            total,
            token,
            expiresAt
        })

        res.json({
            confirmation_id: token,
            items: cart.items,
            total,
            message: 'Confirm this order? Send the confirmation_id to place_order',
            expires_in: '5 minutes'
        })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}

export const placeOrder = async (req, res) => {
    try {
         console.log('body:', req.body)
         console.log('confirmation_id:', req.body?.confirmation_id)
        const { confirmation_id } = req.body

        const tokenDoc = await ConfirmationToken.findOne({ token: confirmation_id })
        console.log('tokenDoc:', tokenDoc)
        if (!tokenDoc) return res.status(400).json({ message: 'Invalid confirmation id' })
        if (tokenDoc.expiresAt < new Date()) return res.status(400).json({ message: 'Confirmation expired, preview again' })
        if (tokenDoc.user_id.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Not your confirmation token' })

        const cart = tokenDoc.cart_snapshot

        const order = await Order.create({
            user_id: req.user._id,
            restaurant_id: cart.restaurant_id,
            items: cart.items,
            total: tokenDoc.total,
            status: 'PLACED'
        })

        // clear cart and token
        await Cart.findOneAndDelete({ user_id: req.user._id })
        await ConfirmationToken.findByIdAndDelete(tokenDoc._id)

        res.json({ message: 'Order placed!', order })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}

export const trackOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
        if (!order) return res.status(404).json({ message: 'Order not found' })
        if (order.user_id.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Not your order' })

        res.json({ order_id: order._id, status: order.status, items: order.items, total: order.total })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}

export const cancelOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
        if (!order) return res.status(404).json({ message: 'Order not found' })
        if (order.user_id.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Not your order' })

        const cancellable = ['PLACED', 'ACCEPTED']
        if (!cancellable.includes(order.status))
            return res.status(400).json({ message: `Cannot cancel order in ${order.status} status` })

        order.status = 'CANCELLED'
        await order.save()
        res.json({ message: 'Order cancelled', order })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}


