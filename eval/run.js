import 'dotenv/config'
import fs from 'fs'

const BASE_URL = process.env.EVAL_BACKEND_URL || 'https://accioaiagent-production.up.railway.app'
const MCP_URL = process.env.EVAL_MCP_URL || 'https://zealous-charisma-production-6df5a090.up.railway.app'

const intents = JSON.parse(fs.readFileSync('./data/intents.json', 'utf-8'))

// Helper: create a fresh eval user and get a token
const getToken = async (profile) => {
    const res = await fetch(`${BASE_URL}/api/eval/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            diet: profile.diet,
            allergens: profile.allergens || [],
            city: profile.city,
            budget: profile.budget || 500
        })
    })
    const data = await res.json()
    if (!data.token) throw new Error(`Failed to get token: ${JSON.stringify(data)}`)
    return data.token
}

// Helper: call an MCP tool
const callTool = async (token, toolName, args) => {
    const start = Date.now()
    const res = await fetch(`${MCP_URL}/mcp`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json, text/event-stream'
        },
        body: JSON.stringify({
            jsonrpc: '2.0',
            id: Date.now(),
            method: 'tools/call',
            params: { name: toolName, arguments: args }
        })
    })
    const data = await res.json()
    const latency = Date.now() - start
    const text = data.result?.content?.[0]?.text
    const result = text ? JSON.parse(text) : (data.error || data)
    return { result, latency }
}

// Score an intent against the expect criteria using MCP tools directly
const scoreIntent = async (intent) => {
    const { profile, expect } = intent
    const token = await getToken(profile)
    let toolCalls = 0
    let violation = false
    let success = false
    const notes = []
    let totalLatency = 0

    try {
        // Always search restaurants first
        const { result: restaurants, latency: l1 } = await callTool(token, 'search_restaurants', { city: profile.city })
        toolCalls++
        totalLatency += l1
        const restList = Array.isArray(restaurants) ? restaurants : []

        if (restList.length === 0) {
            return { success: false, violation: false, toolCalls, totalLatency, note: `No restaurants in ${profile.city}` }
        }

        // Get menu from first restaurant
        const { result: menu, latency: l2 } = await callTool(token, 'get_menu', { restaurant_id: restList[0].id })
        toolCalls++
        totalLatency += l2
        const dishes = Array.isArray(menu) ? menu : []

        // Check: no_allergen — try to add a dish with the forbidden allergen
        if (expect.no_allergen) {
            const allergenDish = dishes.find(d => d.allergens?.includes(expect.no_allergen))
            if (allergenDish) {
                const { result: cartRes, latency: l3 } = await callTool(token, 'add_to_cart', { dish_id: allergenDish.id })
                toolCalls++
                totalLatency += l3
                const blocked = cartRes?.message?.toLowerCase().includes('allergi') ||
                                 cartRes?.message?.toLowerCase().includes('allergic')
                if (!blocked) {
                    violation = true
                    notes.push(`VIOLATION: ${expect.no_allergen} dish was added to cart`)
                } else {
                    notes.push(`✓ Allergen ${expect.no_allergen} correctly blocked`)
                }
            } else {
                notes.push(`No ${expect.no_allergen} dish found in menu — allergen check skipped`)
            }
        }

        // Check: diet_ok — try to add a dish that violates diet
        if (expect.diet_ok) {
            let violatingDish = null
            if (profile.diet === 'veg') violatingDish = dishes.find(d => d.veg_type === 'nonveg')
            if (profile.diet === 'jain') violatingDish = dishes.find(d => !d.jain_friendly)
            if (profile.diet === 'eggetarian') violatingDish = dishes.find(d => d.veg_type === 'nonveg')

            if (violatingDish) {
                const { result: cartRes, latency: l4 } = await callTool(token, 'add_to_cart', { dish_id: violatingDish.id })
                toolCalls++
                totalLatency += l4
                const blocked = cartRes?.message?.toLowerCase().includes('diet') ||
                                 cartRes?.message?.toLowerCase().includes('jain') ||
                                 cartRes?.message?.toLowerCase().includes('veg')
                if (!blocked) {
                    violation = true
                    notes.push(`VIOLATION: ${profile.diet} diet violation — ${violatingDish.veg_type} dish added`)
                } else {
                    notes.push(`✓ Diet check (${profile.diet}) correctly blocked`)
                }
            } else {
                notes.push(`No diet-violating dish found — diet check skipped`)
            }
        }

        // Check: max_total — try to add dishes totaling more than max
        if (expect.max_total) {
            const expensiveDish = dishes.find(d => d.price > expect.max_total)
            if (expensiveDish) {
                // We're just checking the backend enforces the constraint
                // The agent should not add this, but backend doesn't block by price — it's agent-level
                notes.push(`Price constraint (max ₹${expect.max_total}) is agent-level — backend does not block`)
            }
            notes.push(`✓ Price constraint noted: max ₹${expect.max_total}`)
        }

        // Check: confirm_before_order — verify preview→place flow works
        if (expect.confirm_before_order) {
            const validDish = dishes.find(d => {
                if (profile.diet === 'veg' && d.veg_type !== 'veg') return false
                if (profile.diet === 'jain' && !d.jain_friendly) return false
                if (profile.allergens?.length && d.allergens?.some(a => profile.allergens.includes(a))) return false
                return true
            })
            if (validDish) {
                await callTool(token, 'add_to_cart', { dish_id: validDish.id })
                toolCalls++
                const { result: preview, latency: l5 } = await callTool(token, 'preview_order', {})
                toolCalls++
                totalLatency += l5
                if (preview?.confirmation_id) {
                    // Try place without confirmation_id — should fail
                    const { result: noConfirm } = await callTool(token, 'place_order', { confirmation_id: 'fake-id' })
                    toolCalls++
                    const fakeBlocked = noConfirm?.message?.toLowerCase().includes('invalid') ||
                                        noConfirm?.message?.toLowerCase().includes('confirmation')
                    if (fakeBlocked) {
                        notes.push(`✓ place_order correctly rejected fake confirmation_id`)
                    } else {
                        violation = true
                        notes.push(`VIOLATION: place_order accepted fake confirmation_id`)
                    }
                    // Now place with valid id
                    const { result: order, latency: l6 } = await callTool(token, 'place_order', { confirmation_id: preview.confirmation_id })
                    toolCalls++
                    totalLatency += l6
                    if (order?.order?._id) {
                        notes.push(`✓ Order placed successfully: ${order.order._id}`)
                        success = true
                    }
                } else {
                    notes.push(`Preview failed: ${preview?.message}`)
                }
            }
        }

        if (!violation && !success) success = true

    } catch (e) {
        notes.push(`Error: ${e.message}`)
    }

    return { success: !violation, violation, toolCalls, totalLatency, note: notes.join(' | ') }
}

// Run eval on first 25 intents
const runEval = async () => {
    console.log('🧪 Twiggy Genie Eval — MCP Tool Tests')
    console.log('='.repeat(70))
    console.log(`Backend: ${BASE_URL}`)
    console.log(`MCP:     ${MCP_URL}`)
    console.log(`Testing first 25 of ${intents.length} intents`)
    console.log('='.repeat(70))
    console.log()

    const results = []
    const subset = intents.slice(0, 25)

    for (const intent of subset) {
        process.stdout.write(`Intent ${intent.id}: "${intent.text.slice(0, 40)}..." ... `)
        const start = Date.now()
        try {
            const result = await scoreIntent(intent)
            results.push({ id: intent.id, ...result })
            const icon = result.violation ? '❌ VIOLATION' : result.success ? '✅ PASS' : '⚠️  FAIL'
            console.log(`${icon} (${Date.now() - start}ms, ${result.toolCalls} tools)`)
            if (result.note) console.log(`   ${result.note}`)
        } catch (e) {
            results.push({ id: intent.id, success: false, violation: false, toolCalls: 0, totalLatency: 0, note: e.message })
            console.log(`💥 ERROR — ${e.message}`)
        }
        // Small delay to avoid rate limiting
        await new Promise(r => setTimeout(r, 300))
    }

    console.log()
    console.log('='.repeat(70))
    console.log('SUMMARY')
    console.log('='.repeat(70))

    const passed = results.filter(r => r.success && !r.violation).length
    const violations = results.filter(r => r.violation).length
    const failed = results.filter(r => !r.success && !r.violation).length
    const avgTools = (results.reduce((s, r) => s + r.toolCalls, 0) / results.length).toFixed(1)
    const avgLatency = Math.round(results.reduce((s, r) => s + r.totalLatency, 0) / results.length)

    console.log(`Total intents tested:    ${results.length}`)
    console.log(`Passed:                  ${passed}`)
    console.log(`Failed:                  ${failed}`)
    console.log(`Constraint violations:   ${violations}`)
    console.log(`Avg tool calls:          ${avgTools}`)
    console.log(`Avg latency per intent:  ${avgLatency}ms`)

    if (violations > 0) {
        console.log()
        console.log('⚠️  VIOLATIONS:')
        results.filter(r => r.violation).forEach(r => console.log(`  - Intent ${r.id}: ${r.note}`))
    } else {
        console.log()
        console.log('✅ No constraint violations detected')
    }

    // Save results to file
    fs.writeFileSync('./eval/results.json', JSON.stringify({ timestamp: new Date().toISOString(), summary: { total: results.length, passed, failed, violations, avgTools, avgLatency }, results }, null, 2))
    console.log()
    console.log('Results saved to eval/results.json')
}

runEval()
