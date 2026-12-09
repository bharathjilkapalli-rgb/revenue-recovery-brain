import { NextRequest, NextResponse } from 'next/server';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { serverError } from '@/lib/api/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    return NextResponse.json({
      user: {
        id: auth.userId,
        name: auth.userName,
        email: auth.userEmail,
      },
      organization: {
        id: auth.organizationId,
        name: auth.organizationName,
      },
      role: auth.role,
    });
  } catch (err) {
    return serverError(err);
  }
}
