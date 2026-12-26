import Order from '../model/order.js'

const STATUS_FLOW = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']

const advanceOrders = async () => {
    try {
        // find all orders that are not delivered or cancelled
        const activeOrders = await Order.find({
            status: { $nin: ['DELIVERED', 'CANCELLED'] }
        })

        for (const order of activeOrders) {
            const currentIndex = STATUS_FLOW.indexOf(order.status)
            if (currentIndex < STATUS_FLOW.length - 1) {
                order.status = STATUS_FLOW[currentIndex + 1]
                await order.save()
                console.log(`Order ${order._id} advanced to ${order.status}`)
            }
        }
    } catch (e) {
        console.error('Simulator error:', e.message)
    }
}

export const startSimulator = () => {
    setInterval(advanceOrders, 30 * 1000) // advance every 30 seconds
    console.log('Order simulator started')
}
