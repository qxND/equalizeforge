import { IntentSchema } from '@equalizeforge/schema';
import { generateEQ } from '@equalizeforge/engine';
import { z } from 'zod';

const GenerateRequestSchema = z.object({
	text: z.string().min(1),
});

function stubAI(text: string) {
	const lower = text.toLowerCase();

	const looksVideo =
		lower.includes('assistir') || lower.includes('anime') || lower.includes('filme') || lower.includes('série') || lower.includes('serie');

	if (looksVideo) {
		return {
			mode: 'video',
			target: text,
			confidence: 0.7,
			notes: 'stub-ai',
			features: {
				dialogue: 0.7,
				impact: 0.55,
				bass: 0.5,
				brightness: 0.55,
				harshness: 0.4,
				dynamic_range: 0.6,
			},
		};
	}

	return {
		mode: 'music',
		target: text,
		confidence: 0.7,
		notes: 'stub-ai',
		features: {
			bass: 0.6,
			vocals: 0.55,
			energy: 0.6,
			brightness: 0.55,
			harshness: 0.45,
			dynamic_range: 0.6,
		},
	};
}

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/health') {
			return new Response(JSON.stringify({ ok: true }), {
				headers: { 'content-type': 'application/json' },
			});
		}

		if (url.pathname === '/generate' && request.method === 'POST') {
			const body = await request.json().catch(() => null);
			const parsed = GenerateRequestSchema.safeParse(body);
			if (!parsed.success) {
				return new Response(JSON.stringify({ error: 'Invalid request' }), {
					status: 400,
					headers: { 'content-type': 'application/json' },
				});
			}

			const aiRaw = stubAI(parsed.data.text);
			const intentResult = IntentSchema.safeParse(aiRaw);

			if (!intentResult.success) {
				// fallback neutro caso até o stub falhe (padrão de produção)
				return new Response(JSON.stringify({ error: 'Intent validation failed' }), {
					status: 500,
					headers: { 'content-type': 'application/json' },
				});
			}

			const out = generateEQ(intentResult.data);

			return new Response(JSON.stringify({ intent: intentResult.data, eq: out }, null, 2), {
				headers: { 'content-type': 'application/json' },
			});
		}

		return new Response('Not Found', { status: 404 });
	},
};
