# Northstar Office | Sales and profitability

**Why did gross profit fall 8.9% when net revenue grew 5.8%?**

In this fictional office-products case study, orders grew 15.2%, but the business earned less on each dollar of sales. Two of nine region–product combinations accounted for the entire decline in gross profit. The analysis identifies where to investigate pricing first.

[Interactive dashboard](dashboard.html) · [Sales data](data/weekly_sales.csv) · [SQL analysis](analysis/sales.sql) · [Validation script](analysis/check.py)

![Profit bridge from $460,241 to $419,140. Gross sales grew $189,630, while discounts increased $124,670 and costs increased $106,061.](assets/profit-bridge.svg)

## Explore the dashboard

1. Open [dashboard.html](dashboard.html) on GitHub, choose **Download raw file**, then open the saved file in a browser. Alternatively, download the repository ZIP and extract it first. The dashboard runs offline without a sign-in or local server.
2. In **Gross profit change by segment**, select **Europe × Desks**. The charts and comparison periods update together. Gross margin fell from 40.0% to 13.4% in this segment.
3. Reset the filters and compare **North America × Chairs**. Use a chart’s menu to inspect its source rows. On small screens, scroll horizontally in the profit chart and the detailed table.

## Findings

The comparison uses two consecutive four-week periods in 2026. All amounts are in US dollars.

| Metric | Jul 20 – Aug 16 | Aug 17 – Sep 13 | Change |
|---|---:|---:|---:|
| Orders | 5,157 | 5,940 | +15.2% |
| Net revenue | $1,111,395 | $1,176,355 | +5.8% |
| Gross profit | $460,241 | $419,140 | −8.9% |
| Gross margin | 41.41% | 35.63% | −5.78 pp |
| Discount rate | 5.00% | 13.47% | +8.47 pp |

**Revenue missed the four-week target by $90,304.** Net revenue reached 92.9% of the $1,266,659 plan. The plan assumes 14% order growth and a 5% discount at list prices.

**Discounts and costs grew faster than gross sales.** The $189,630 increase in gross sales was smaller than the $230,731 combined increase in discounts and product costs. The difference explains the $41,101 decline in gross profit.

| Segment | Change in gross profit | Current discount rate |
|---|---:|---:|
| Europe · Desks | −$45,149 | 34.2% |
| North America · Chairs | −$16,893 | 20.1% |
| Other seven segments combined | +$20,941 | 7.0% |
| **All segments** | **−$41,101** | **13.5%** |

### Pricing recommendation

Test a smaller discount on desks in Europe first. Compare gross profit per eligible customer with a control group receiving the existing offer, and monitor orders and conversion as safeguards. A test would require customer exposure and conversion data beyond this weekly sample. The observed figures cannot establish how many purchases depended on discounts.

## Reproduce the analysis

Run this command from the extracted project folder with Python 3.9 or later. It uses the standard library and an in-memory SQLite database.

```bash
python analysis/check.py
```

The script validates the CSV, runs [three SQL views](analysis/sales.sql), and prints the period metrics, profit bridge and all nine segments. It checks for missing or duplicate keys, tests the revenue arithmetic on every row, and reconciles both explanations of the profit change to **−$41,101**. The first line of a successful run confirms the coverage.

```text
Checks passed for 72 rows, 8 weeks and 9 segments.
```

## Data and calculation notes

- **Source** — [OpenAI Data’s Northstar Office sample](https://persistent.oaistatic.com/plugins/data/examples/8c5422b4368e6a5f0f47e1cddd5420bc6464693d545678c2b627a2acd1ed0dc1/dashboard/snapshot.a54caf1eb86de0693cd5684012f68b8b8c2067e2dc814492394a25e3740d31dd.json), using the 72 records in `queries.business_review.rows`. All records are synthetic.
- **Grain** — One row per Monday-starting week, region and product category. The eight complete weeks cover three regions and three categories. Each row aggregates orders.
- **Net revenue** — Gross sales at list prices less discounts. Taxes and shipping are excluded. The sample does not model returns or cancellations.
- **Gross margin** — Total gross profit divided by total net revenue. Gross profit equals net revenue less modeled product costs.
- **Discount rate** — Total discounts divided by total gross sales. Both rates use ratios of sums. The abbreviation *pp* means percentage points.
- **Target gap** — Net revenue less planned revenue. The sample sets target orders for each current week and segment using the matching previous week, rounded to whole orders.

## Implementation

The [interactive dashboard](dashboard.html) is a self-contained export built with OpenAI Data, React and JavaScript. The [dashboard modules](src/) contain the project-specific calculations, layout and styles. They depend on the Data runtime bundled in the HTML. The Python and SQL analysis runs independently of that runtime. [Third-party notices](THIRD_PARTY_NOTICES.txt) cover the bundled dependencies.

**Nantha K** · Data Analyst portfolio · [GitHub profile](https://github.com/Sanmugananthank)
