# China Sourcing & Yiwu Trade MCP Server

One Model Context Protocol (MCP) server exposing **6 specialized China wholesale sourcing & cross-border logistics tools** to Claude Desktop, Cursor, VS Code, Windsurf, and Dify/n8n AI Agents.

## Included Tools

1. `search_yiwu_market` — Search 46,315 Yiwu booths & 196,652 SKUs (`gingery_blowtorch/yiwu-market-supplier-directory`)
2. `reverse_calculate_yiwu_profit` — Amazon FBA / TikTok / Shopify profit & max Yiwu factory price ceiling (`gingery_blowtorch/yiwu-sourcing-profit-calculator`)
3. `calculate_china_freight` — Ocean LCL/FCL, Air, Express, Rail & landed cost (`gingery_blowtorch/china-freight-landed-cost-calculator`)
4. `optimize_3d_container_fba_packing` — Mixed-SKU 3D container, US/EU pallet & FBA box check (`gingery_blowtorch/multi-sku-container-fba-optimizer`)
5. `enrich_b2b_wholesale_buyers` — Storefront wholesale/stockist/email/WhatsApp enrichment (`gingery_blowtorch/b2b-wholesale-buyer-lead-enricher`)
6. `check_china_hs_rebate_compliance` — Live USITC HTS + UK HMRC tariffs, China export rebate & compliance (`gingery_blowtorch/china-hs-rebate-compliance-matrix`)

## Claude Desktop / Cursor Config

```json
{
  "mcpServers": {
    "china-sourcing-yiwu": {
      "command": "node",
      "args": ["/path/to/china-sourcing-mcp/src/server.js"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or connect directly to Apify's hosted MCP endpoint (`https://mcp.apify.com`) with OAuth or token.
