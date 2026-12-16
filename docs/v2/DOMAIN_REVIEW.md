# Buying decisions and independent calculations

The display rounds EUR via sl-SI at the boundary. Expense totals, thresholds and price gaps use integer cents. A missing value displays as a dash. Zero is meaningful. The displayed budget is transient and compares average monthly running outflow plus a payment during repayment. It excludes the separate initial outlay. Zero entries can understate actual spending.

## Independent cross-check

The implementation amortizes the balance month by month using a numerically stable payment. A separate 60-digit decimal calculation discounted each unit payment at nominal annual percent divided by 1200. Divide principal by the sum of those discounts to obtain the payment. At month t, multiply the payment by the sum of discounts on the remaining months. Interest to date equals paid instalments plus remaining principal minus starting principal. Independent results below reproduce tests/domain.test.ts, rounded here to cents. See [reference script](phase2/reference.py). Inputs are synthetic with €1,600 annual running costs and 10% annual loss on the remaining value.

|Price / down / months / %|Payment|Interest 36 / 60|Balance 60|Economic 36 / 60|Cash 60|
|---|---:|---:|---:|---:|---:|
|20000 / 0 / 72 / 6|331.46|2827.83 / 3738.65|3851.19|13047.83 / 19928.85|27887.47|
|42000 / 10000 / 84 / 38|1093.01|34135.14 / 51763.07|18182.67|50317.14 / 76962.49|83580.40|
|12000 / 0 / 36 / 100|1059.38|26137.55 / 26137.55|0|34189.55 / 39051.67|46137.55|
|24000 / 5000 / 48 / 5|437.56|1863.23 / 2002.72|0|13167.23 / 19830.96|34002.72|
|100 / 0 / 600 / 100|8.33|300 / 500|100.00|5127.10 / 8540.95|8500|

Economic cost includes cumulative running costs, compounded loss and interest. Cash includes purchase or down payment, instalments paid and running costs. No additional principal enters economic cost. For €12,000 over 120 months at zero interest with zero other costs, five years consume €6,000 cash and leave €6,000 owing with zero modeled economic loss. Full down payment carries no interest. Fractional duration, missing inputs and unsafe amounts have rejection tests. No fees, balloon payment, tax advice, lender rounding or forecast residual values are assumed.

At 10,000 km per year, 18 kWh/100 km at €0.20 gives €360. Seven litres at €1.50 gives €1,050. Five litres at €1.60 gives €800. Four litres at €1.50 plus ten kWh at €0.20 gives €800 for a hybrid when both consumptions are averages over all kilometres. Energy scales with distance. Tests include 10 million km and zero driving. Monthly economic cost divides the five-year total by 60. Cost/km divides by five annual distances and stays undefined when distance is zero.

## Evidence and comparisons

Month buckets use the recorded calendar date. The selected year's sum includes those buckets and the latest dated odometer is displayed separately. An odometer decrease warrants clarification. It cannot establish tampering. Comparison gaps use the lowest known price. Weights order or hide groups. The tool does not calculate a winning vehicle. Ordered observations remove exact duplicates, keep distinct amounts, flag timestamp anomalies and distinguish conditional prices. A local sample uses one observation per eligible linked vehicle, excluding the subject. Its median averages the two central amounts for even samples. No sale-price prediction follows.

A field count divided by the total, rounded to percent, measures completeness. The interface names present and missing fields. Seller descriptions remain attributed claims, personal verification remains buyer-supplied evidence. Missing VIN, contradictory accident statements, coverage exclusions, maintenance documentation, spelling errors, grammatical variations and double negatives inform follow-up questions. Examples include “Ni nepoškodovan” and “Garancija ne krije akumulatorja”. Neither supports an automatic mechanical conclusion. Rule matching cannot reliably resolve every clause, sarcasm or typo.
