import { NextResponse } from 'next/server'
import { getCustomerFromSession } from '@/lib/customer-auth'

export async function GET() {
  try {
    const customer = await getCustomerFromSession()

    if (!customer) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    return NextResponse.json({
      authenticated: true,
      customer: {
        id: customer.id,
        email: customer.email,
        title: customer.title,
        first_name: customer.first_name,
        last_name: customer.last_name,
        full_name: customer.full_name,
        auth_provider: customer.auth_provider,
      },
    })
  } catch (error) {
    console.error('[customer] check-auth error:', error)
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
