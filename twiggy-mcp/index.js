import express from 'express'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import 'dotenv/config'

const app = express()
app.use(express.json())

const BASE_URL = process.env.BACKEND_URL || 'http://localhost:5000'

// helper to call backend with user token
const api = (token) => ({
    get: async (path) => {
        const res = await fetch(`${BASE_URL}${path}`, {
            headers: { Authorization: `Bearer ${token}` }
        })
        return res.json()
    },
    post: async (path, body) => {
        const res = await fetch(`${BASE_URL}${path}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
        return res.json()
    },
    delete: async (path) => {
        const res = await fetch(`${BASE_URL}${path}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        })
        return res.json()
    }
})

const createMcpServer = (token) => {
    const server = new McpServer({ name: 'twiggy', version: '1.0.0' })
    const client = api(token)

    server.tool('search_restaurants',
        'Search for open restaurants by city, cuisine, rating, price band or veg filter',
        {
            city: z.string().describe('City name e.g. Bengaluru, Mumbai'),
            cuisine: z.string().optional().describe('Cuisine type e.g. South Indian, Chinese'),
            veg: z.boolean().optional().describe('Set true to show only restaurants with veg dishes'),
            rating: z.number().optional().describe('Minimum rating e.g. 4.0'),
            maxPrice: z.number().optional().describe('Maximum price band 1-4')
        },
        async ({ city, cuisine, veg, rating, maxPrice }) => {
            const params = new URLSearchParams({ city })
            if (cuisine) params.append('cuisine', cuisine)
            if (veg) params.append('veg', 'true')
            if (rating) params.append('rating', rating)
            if (maxPrice) params.append('maxPrice', maxPrice)
            const data = await client.get(`/api/restaurants?${params}`)
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('get_menu',
        'Get the menu of a specific restaurant by restaurant id',
        {
            restaurant_id: z.string().describe('Restaurant ID e.g. R001'),
            veg_type: z.string().optional().describe('Filter by veg, egg or nonveg'),
            jain: z.boolean().optional().describe('Set true for jain friendly dishes only'),
            maxPrice: z.number().optional().describe('Maximum dish price in rupees'),
            maxSpice: z.number().optional().describe('Maximum spice level 1-5')
        },
        async ({ restaurant_id, veg_type, jain, maxPrice, maxSpice }) => {
            const params = new URLSearchParams()
            if (veg_type) params.append('veg_type', veg_type)
            if (jain) params.append('jain', 'true')
            if (maxPrice) params.append('maxPrice', maxPrice)
            if (maxSpice) params.append('maxSpice', maxSpice)
            const data = await client.get(`/api/restaurants/${restaurant_id}/menu?${params}`)
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('add_to_cart',
        'Add a dish to the cart. Automatically enforces diet and allergen rules.',
        {
            dish_id: z.string().describe('Dish ID e.g. D0001'),
            quantity: z.number().optional().describe('Quantity to add, default 1')
        },
        async ({ dish_id, quantity }) => {
            const data = await client.post('/api/cart/add', { dish_id, quantity: quantity || 1 })
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('view_cart',
        'View the current cart with all items and total price',
        {},
        async () => {
            const data = await client.get('/api/cart')
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('preview_order',
        'Preview the order and get a confirmation id. Must be called before place_order.',
        {},
        async () => {
            const data = await client.post('/api/orders/preview', {})
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('place_order',
        'Place the order using the confirmation id from preview_order. Never call this without a valid confirmation id.',
        {
            confirmation_id: z.string().describe('Confirmation ID received from preview_order')
        },
        async ({ confirmation_id }) => {
            const data = await client.post('/api/orders/place', { confirmation_id })
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('track_order',
        'Track the current status of an order',
        {
            order_id: z.string().describe('Order ID to track')
        },
        async ({ order_id }) => {
            const data = await client.get(`/api/orders/${order_id}/track`)
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    server.tool('cancel_order',
        'Cancel an order. Only possible if status is PLACED or ACCEPTED.',
        {
            order_id: z.string().describe('Order ID to cancel')
        },
        async ({ order_id }) => {
            const data = await client.delete(`/api/orders/${order_id}/cancel`)
            return { content: [{ type: 'text', text: JSON.stringify(data) }] }
        }
    )

    return server
}

app.post('/mcp', async (req, res) => {
      const authHeader = req.headers.authorization
    const token = authHeader?.replace('Bearer ', '').trim()
    if (!token) return res.status(401).json({ message: 'No token provided' })

    try {
        const server = createMcpServer(token)
        const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
            enableJsonResponse: true
        }) 
        await server.connect(transport)
        await transport.handleRequest(req, res, req.body)
    } catch (e) {
        console.error('MCP error:', e)
        res.status(500).json({ message: e.message })
    }
})

app.get('/health', (req, res) => res.json({ status: 'ok' }))

const PORT = process.env.PORT || process.env.MCP_PORT || 4000
app.listen(PORT, () => console.log(`MCP server running on port ${PORT}`))
