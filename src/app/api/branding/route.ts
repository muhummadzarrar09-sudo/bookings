import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const DEFAULT_BRANDING = {
  primaryColor: '#10B981',
  secondaryColor: '#14B8A6',
  fontFamily: 'Inter',
  welcomeMessage: 'Welcome! Pick a time that works for you.',
  logoUrl: null,
  hideBranding: false,
  customCss: '',
};

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const branding = await db.brandingSetting.findUnique({
    where: { userId },
  });

  if (!branding) {
    return NextResponse.json(DEFAULT_BRANDING);
  }

  return NextResponse.json({
    primaryColor: branding.primaryColor,
    secondaryColor: branding.secondaryColor,
    fontFamily: branding.fontFamily,
    welcomeMessage: branding.welcomeMessage,
    logoUrl: branding.logoUrl,
    hideBranding: branding.hideBranding,
    customCss: branding.customCss,
  });
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { userId, primaryColor, secondaryColor, fontFamily, welcomeMessage, logoUrl, hideBranding, customCss } = body;

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const branding = await db.brandingSetting.upsert({
    where: { userId },
    update: {
      primaryColor,
      secondaryColor,
      fontFamily,
      welcomeMessage,
      logoUrl,
      hideBranding,
      customCss,
    },
    create: {
      userId,
      primaryColor: primaryColor ?? '#10B981',
      secondaryColor: secondaryColor ?? '#14B8A6',
      fontFamily: fontFamily ?? 'Inter',
      welcomeMessage: welcomeMessage ?? 'Welcome! Pick a time that works for you.',
      logoUrl,
      hideBranding: hideBranding ?? false,
      customCss: customCss ?? '',
    },
  });

  return NextResponse.json({
    primaryColor: branding.primaryColor,
    secondaryColor: branding.secondaryColor,
    fontFamily: branding.fontFamily,
    welcomeMessage: branding.welcomeMessage,
    logoUrl: branding.logoUrl,
    hideBranding: branding.hideBranding,
    customCss: branding.customCss,
  });
}
