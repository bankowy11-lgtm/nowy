import type { Position } from '@/types'

export const MY_PORTFOLIO_DATA: Omit<Position, 'id' | 'portfolioId' | 'addedAt' | 'updatedAt'>[] = [
  { ticker:'ASML', name:'ASML Holding N.V.',        quantity:2.5526,  averagePrice:1206.52, totalCost:3079.85,  currency:'PLN', sector:'Technologiczny', industry:'Półprzewodniki',         country:'Holandia',        exchange:'EURONEXT', assetClass:'stocks', tags:[] },
  { ticker:'GOOGL',name:'Alphabet Inc.',             quantity:2.2111,  averagePrice:313.37,  totalCost:692.87,   currency:'PLN', sector:'Technologiczny', industry:'Internet',                country:'USA',             exchange:'NASDAQ',   assetClass:'stocks', tags:[] },
  { ticker:'ASB',  name:'ASBIS Enterprises PLC',    quantity:85.0,    averagePrice:59.85,   totalCost:5087.25,  currency:'PLN', sector:'Technologiczny', industry:'Dystrybucja IT',          country:'Cypr',            exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'CBF',  name:'Cyber Folks S.A.',          quantity:15.8013, averagePrice:221.50,  totalCost:3499.99,  currency:'PLN', sector:'Technologiczny', industry:'Hosting / Cloud',         country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'DIAG', name:'Diagnostyka S.A.',          quantity:12.0,    averagePrice:160.40,  totalCost:1924.80,  currency:'PLN', sector:'Medyczny',       industry:'Diagnostyka',             country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'DNG',  name:'Digital Network S.A.',      quantity:75.0,    averagePrice:210.93,  totalCost:15819.75, currency:'PLN', sector:'Media',          industry:'Usługi cyfrowe',          country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'MU',   name:'Micron Technology Inc.',    quantity:2.2357,  averagePrice:1069.72, totalCost:2391.43,  currency:'PLN', sector:'Technologiczny', industry:'Pamięci RAM',             country:'USA',             exchange:'NASDAQ',   assetClass:'stocks', tags:[] },
  { ticker:'MSFT', name:'Microsoft Corporation',     quantity:2.6,     averagePrice:417.12,  totalCost:1084.51,  currency:'PLN', sector:'Technologiczny', industry:'Oprogramowanie / Cloud',  country:'USA',             exchange:'NASDAQ',   assetClass:'stocks', tags:[] },
  { ticker:'PFC',  name:'Petrofac Limited',          quantity:200.0,   averagePrice:0.0932,  totalCost:18.64,    currency:'PLN', sector:'Energetyczny',   industry:'Usługi naftowe',          country:'Wielka Brytania', exchange:'LSE',      assetClass:'stocks', tags:[] },
  { ticker:'SNDK', name:'SanDisk Corporation',       quantity:2.0,     averagePrice:1739.27, totalCost:3478.54,  currency:'PLN', sector:'Technologiczny', industry:'Pamięci masowe',          country:'USA',             exchange:'NASDAQ',   assetClass:'stocks', tags:[] },
  { ticker:'SPX',  name:'SpaceX (prywatny)',         quantity:19.0,    averagePrice:191.60,  totalCost:3640.40,  currency:'PLN', sector:'Kosmiczny',      industry:'Rakiety / Satelity',      country:'USA',             exchange:'OTHER',    assetClass:'stocks', notes:'Spółka prywatna — ceny online niedostępne', tags:[] },
  { ticker:'SYN2', name:'Syn2bio S.A.',              quantity:65.0459, averagePrice:0.01,    totalCost:0.65,     currency:'PLN', sector:'Biotechnologiczny',industry:'Biotechnologia',         country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'SNK',  name:'Synektik S.A.',             quantity:65.0459, averagePrice:276.16,  totalCost:17964.08, currency:'PLN', sector:'Medyczny',       industry:'Robotyka medyczna',       country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'PKN',  name:'PKN Orlen S.A.',            quantity:100.0,   averagePrice:55.20,   totalCost:5520.00,  currency:'PLN', sector:'Energetyczny',   industry:'Paliwa / Petrochemia',   country:'Polska',          exchange:'GPW',      assetClass:'stocks', tags:[] },
  { ticker:'NVDA', name:'NVIDIA Corporation',        quantity:10.0,    averagePrice:850.00,  totalCost:8500.00,  currency:'USD', sector:'Technologiczny', industry:'GPU / AI',               country:'USA',             exchange:'NASDAQ',   assetClass:'stocks', tags:[] },
]

export function buildPositions(portfolioId: string): Position[] {
  const now = new Date().toISOString()
  return MY_PORTFOLIO_DATA.map(p => ({
    ...p,
    id:          crypto.randomUUID(),
    portfolioId,
    addedAt:     now,
    updatedAt:   now,
    currentValue: p.totalCost,
  }))
}

export const PORTFOLIO_TOTAL_COST = MY_PORTFOLIO_DATA.reduce((s, p) => s + p.totalCost, 0)
