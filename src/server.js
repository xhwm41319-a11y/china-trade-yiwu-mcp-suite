#!/usr/bin/env node
/**
 * Zero-dependency MCP (Model Context Protocol) JSON-RPC 2.0 stdio server
 * wrapping gingery_blowtorch's 6 Apify China Sourcing & Cross-Border Trade Actors.
 */

import readline from 'node:readline';

export const TOOLS = [
  {
    name: 'search_yiwu_market',
    actorId: 'gingery_blowtorch~yiwu-market-supplier-directory',
    description: 'Search 46,315 verified Yiwu International Trade City booths and 196,652 wholesale SKUs in English or Chinese (returns CNY/USD prices, MOQ, district/floor/stall).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'English or Chinese product keyword (e.g. "watch", "necklace", "thermos").' },
        mode: { type: 'string', enum: ['products', 'shops'], default: 'products' },
        maxPriceUsd: { type: 'number' },
        maxMoq: { type: 'integer' },
        maxResults: { type: 'integer', default: 10 }
      }
    }
  },
  {
    name: 'reverse_calculate_yiwu_profit',
    actorId: 'gingery_blowtorch~yiwu-sourcing-profit-calculator',
    description: 'Evaluate Amazon FBA / TikTok Shop / Shopify / eBay profitability from Yiwu wholesale benchmarks, landed freight/duties, channel fees, and reverse-calculated max factory price ceiling.',
    inputSchema: {
      type: 'object',
      required: ['productQuery', 'targetRetailPriceUsd'],
      properties: {
        productQuery: { type: 'string' },
        targetRetailPriceUsd: { type: 'number' },
        salesChannel: { type: 'string', enum: ['amazon_fba', 'tiktok_shop', 'shopify_dtc', 'ebay', 'etsy', 'wholesale_b2b'], default: 'amazon_fba' },
        destinationCountry: { type: 'string', default: 'United States' },
        orderQuantity: { type: 'integer', default: 500 },
        unitWeightGrams: { type: 'number', default: 250 }
      }
    }
  },
  {
    name: 'calculate_china_freight',
    actorId: 'gingery_blowtorch~china-freight-landed-cost-calculator',
    description: 'Calculate door-to-door freight (Ocean LCL/FCL, Air, Express, Rail), volumetric weight, LCL-vs-FCL break-even CBM, import duties/VAT, and customs checklist.',
    inputSchema: {
      type: 'object',
      required: ['productName', 'destinationCountry', 'totalWeightKg', 'totalVolumeCbm', 'cargoValueUsd'],
      properties: {
        productName: { type: 'string' },
        destinationCountry: { type: 'string' },
        originCity: { type: 'string', default: 'Yiwu' },
        totalWeightKg: { type: 'number' },
        totalVolumeCbm: { type: 'number' },
        cargoValueUsd: { type: 'number' },
        incoterm: { type: 'string', default: 'DDP' }
      }
    }
  },
  {
    name: 'optimize_3d_container_fba_packing',
    actorId: 'gingery_blowtorch~multi-sku-container-fba-optimizer',
    description: 'Run 3D mixed-SKU container loading (20GP/40GP/40HQ/45HQ), US GMA / EU EPAL palletization, center-of-gravity check, and Amazon FBA box compliance audit.',
    inputSchema: {
      type: 'object',
      required: ['items'],
      properties: {
        items: { type: 'array', description: 'List of SKU cartons with lengthCm, widthCm, heightCm, weightKg, quantity, uprightOnly.' },
        targetMode: { type: 'string', default: 'auto_container' },
        palletizeFirst: { type: 'boolean', default: true },
        complianceRegion: { type: 'string', enum: ['US_FBA', 'EU_UK_FBA', 'GENERAL_EXPORT'], default: 'US_FBA' }
      }
    }
  },
  {
    name: 'enrich_b2b_wholesale_buyers',
    actorId: 'gingery_blowtorch~b2b-wholesale-buyer-lead-enricher',
    description: 'Crawl overseas storefront/company URLs to extract buying/wholesale emails, WhatsApp, Shopify/WooCommerce stack, Faire partner signals, and 0-100 buyer fit score.',
    inputSchema: {
      type: 'object',
      required: ['urls'],
      properties: {
        urls: { type: 'array', items: { type: 'string' } },
        targetNiches: { type: 'array', items: { type: 'string' } },
        maxPagesPerSite: { type: 'integer', default: 4 }
      }
    }
  },
  {
    name: 'check_china_hs_rebate_compliance',
    actorId: 'gingery_blowtorch~china-hs-rebate-compliance-matrix',
    description: 'Look up live official USITC HTS & UK HMRC tariff rates, China export VAT rebate rate (13%/9%/0%), Section 301 warnings, and regulatory compliance checklist.',
    inputSchema: {
      type: 'object',
      required: ['productQuery'],
      properties: {
        productQuery: { type: 'string' },
        unitFobUsd: { type: 'number' },
        containsBattery: { type: 'boolean', default: false },
        foodContact: { type: 'boolean', default: false },
        childrenProduct: { type: 'boolean', default: false }
      }
    }
  }
];

export async function invokeApifyActor(actorId, args, token, fetchImpl = fetch) {
  if (!token) {
    throw new Error('APIFY_TOKEN environment variable is required to invoke Apify Actors.');
  }
  const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;
  const resp = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Apify API error HTTP ${resp.status}: ${errText.slice(0, 400)}`);
  }
  return await resp.json();
}

export async function handleJsonRpcMessage(msg, { token = process.env.APIFY_TOKEN, fetchImpl = fetch } = {}) {
  const { id, method, params } = msg || {};

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'china-sourcing-yiwu-mcp', version: '1.0.0' }
      }
    };
  }

  if (method === 'notifications/initialized' || id === undefined) {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))
      }
    };
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const tool = TOOLS.find((t) => t.name === toolName);
    if (!tool) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` }
      };
    }
    try {
      const data = await invokeApifyActor(tool.actorId, params?.arguments || {}, token, fetchImpl);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }]
        }
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: err.message }]
        }
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` }
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const reply = await handleJsonRpcMessage(msg);
      if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}
