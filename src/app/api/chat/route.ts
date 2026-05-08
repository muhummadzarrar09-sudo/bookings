import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const sdk = await ZAI.create();
    const response = await sdk.chat.completions.create({
      model: 'glm-4-flash',
      messages: [
        {
          role: 'system',
          content:
            'You are Bookings AI, a helpful scheduling assistant. You help users with scheduling, booking, time management, and using the Bookings platform. Be concise, friendly, and helpful. Keep responses under 200 words. Use markdown formatting for better readability when appropriate.',
        },
        { role: 'user', content: message },
      ],
    });

    const aiMessage = response.choices?.[0]?.message?.content ?? 'No response available'; // FIXED: V6-H17 — null-safe LLM response access

    return NextResponse.json({ message: aiMessage });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate response' },
      { status: 500 }
    );
  }
}
