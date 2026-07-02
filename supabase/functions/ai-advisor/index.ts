// Supabase Edge Function: ai-advisor
// Deployed at: /functions/v1/ai-advisor
// Runtime: Deno

import Anthropic from 'npm:@anthropic-ai/sdk'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { positions, metrics } = await req.json()

    const anthropic = new Anthropic({
      apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
    })

    // Build detailed position summary
    const positionsSummary = positions
      .slice(0, 25)
      .map((p: Record<string, unknown>) =>
        `- ${p.ticker} (${p.name}): ${p.quantity} szt., wartość ${p.currentValue} PLN, ` +
        `zysk ${((p.gainLossPercent as number ?? 0) * 100).toFixed(1)}%, sektor: ${p.sector}, kraj: ${p.country}`
      )
      .join('\n')

    const systemPrompt = `Jesteś ekspertem finansowym analizującym portfele inwestycyjne.
Twoja analiza jest profesjonalna, konkretna i oparta na rzeczywistych danych.
Odpowiadasz wyłącznie w języku polskim.
Generujesz ustrukturyzowany JSON bez żadnego innego tekstu.`

    const userPrompt = `Przeanalizuj poniższy portfel inwestycyjny i wygeneruj raport JSON.

METRYKI PORTFELA:
- Wartość łączna: ${metrics.totalValue} PLN
- Zysk/strata: ${metrics.totalGainLoss} PLN (${(metrics.totalGainLossPercent * 100).toFixed(2)}%)
- CAGR: ${(metrics.cagr * 100).toFixed(2)}%
- Sharpe: ${metrics.sharpeRatio}
- Max Drawdown: ${(metrics.maxDrawdown * 100).toFixed(2)}%
- Zmienność: ${(metrics.volatility * 100).toFixed(2)}%
- Yield dywidend: ${(metrics.dividendYield * 100).toFixed(2)}%

POZYCJE:
${positionsSummary}

Wygeneruj JSON w formacie:
{
  "overallScore": <0-100>,
  "summary": "<2-3 zdania ocena portfela>",
  "healthStatus": "<excellent|good|fair|poor|critical>",
  "risks": [
    {
      "type": "<concentration|volatility|drawdown|currency|geographic|sector|dividend|valuation>",
      "severity": "<critical|warning|info>",
      "title": "<krótki tytuł>",
      "description": "<szczegółowy opis>",
      "metric": <liczba lub null>,
      "threshold": <liczba lub null>
    }
  ],
  "opportunities": [...],
  "recommendations": [
    {
      "action": "<buy|sell|reduce|increase|hold|rebalance|diversify>",
      "priority": "<high|medium|low>",
      "ticker": "<ticker lub null>",
      "rationale": "<uzasadnienie>",
      "estimatedImpact": "<opis wpływu>"
    }
  ],
  "concentrationIssues": [
    {
      "dimension": "<ticker|sector|country|currency|assetClass>",
      "label": "<nazwa>",
      "weight": <0-1>,
      "threshold": <0-1>,
      "excess": <0-1>
    }
  ],
  "positionScores": [
    {
      "ticker": "<ticker>",
      "score": <0-100>,
      "potential": "<high|medium|low>",
      "risk": "<high|medium|low>",
      "summary": "<1 zdanie>"
    }
  ]
}`

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const rawText = response.content[0].type === 'text' ? response.content[0].text : ''

    // Parse JSON from response
    const jsonMatch = rawText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON found in response')

    const analysis = JSON.parse(jsonMatch[0])

    return new Response(
      JSON.stringify({
        analysis: {
          ...analysis,
          id: crypto.randomUUID(),
          generatedAt: new Date().toISOString(),
          model: 'claude-sonnet-4-6',
          rawReport: rawText,
          tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('[ai-advisor]', err)
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
