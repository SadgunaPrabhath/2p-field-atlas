# 2P Fish Count for QGIS 4.2.1

1. Download FishCount2P.zip and keep it zipped. In QGIS choose Plugins > Manage and Install Plugins > Install from ZIP. Select the plugin ZIP. Enable 2P Fish Count.
2. Open the extracted 2P-Tirupati.qgz or your own georeferenced polygon layer. For the supplied project, turn on March site boundaries and click its layer name. Use Select Features to select exactly one polygon. The numbered markers are points, so use the polygon layer underneath.
3. Open Plugins > 2P Field Atlas > 2P Fish Count. The dock shows geodesic hectares. Use a verified boundary that matches the surveyed water and date. A patch is not necessarily a whole lake.
4. Enter the population, survey date and source, choose the method and enter all three inputs. Check assumptions before calculating. Use Try fictional example only for a demonstration. Reload saved survey exits the example.
5. Export CSV for each run. Store with polygon keeps one survey on that feature in the project. Save the project with Ctrl+S. Re-selecting the same feature recalls the estimate. Geometry, CRS or feature ID changes require re-entry. Export before editing geometry or replacing surveys.

## Interpreting results

Density mode requires estimated fish per hectare plus lower and upper bounds for the same survey population. It multiplies all three by geodesic area, rounding the estimate to the nearest fish and the interval outwards. Bounds are user supplied. No uncertainty in surface area is included. A single camera frame, a species list or a catch per hour is not a density survey.

Individual matching mode uses existing records from two independent surveys of the same closed population. Enter distinct individually identified fish A, distinct fish B and shared identities R. The Chapman estimate is (A+1)(B+1)/(R+1) minus one. The equal-tailed 95% confidence set inverts hypergeometric tails. Small overlaps can produce very wide intervals. Zero overlap, counts above 10,000 and extreme search ranges are unsupported. Do not input repeated frame counts or species-level matches. Movement, unequal detectability or misidentification can invalidate results.

Example for testing only: 100 distinct fish, 80 distinct fish, 20 shared IDs gives approximately 389 fish (95% interval 291 to 604). These numbers are fictional. They are not results for Tirupati. Neither method infers abundance from NDWI or polygon area alone.

Method reference: Alaska Department of Fish and Game, Fishery Data Series 09-32, equations 3–4. https://www.adfg.alaska.gov/FedAidPDFs/FDS09-32.pdf
