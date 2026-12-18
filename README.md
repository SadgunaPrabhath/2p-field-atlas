# 2P · Aquatic monitoring and fish detection

## Reproduce the water measurements

Research lead Sadguna Prabhath · Collaborator Phanindra Reddy Dhanireddy

Use system Python with QGIS 3.40, GDAL, NumPy, SciPy and Pillow. Run in a fresh checkout because reprocessing replaces derived files.

```sh
/usr/bin/python3 water_audit.py
/usr/bin/python3 kalyani.py
```

Open `research/out/index.html` for Tirupati East. The February 3 and March 25, 2025 scenes yielded 246.94 and 215.17 ha of candidate water at NDWI above zero. Across six settings, the estimated decline ranged from 19.40 to 35.81 ha.

The [Kalyani script](kalyani.py) retrieves separate Sentinel-2 L2A crops from the [public archive](https://registry.opendata.aws/sentinel-2-l2a-cogs/). Load the two largest-patch GeoTIFFs in QGIS. On February 16 and March 8, 2025, the largest connected patch passing both NDWI and MNDWI thresholds measured 89.15 and 87.50 ha. SWIR was sampled at 20 m and repeated to the 10 m grid. These spectral patches have no verified administrative boundaries. Their difference may include classification error. Fish occurrence and abundance require independent observations.

Contains modified Copernicus Sentinel data 2025.

[Open the atlas](https://sadgunaprabhath.github.io/2p-field-atlas/)  ·  [Watch the walkthrough](https://sadgunaprabhath.github.io/2p-field-atlas/2P-Demo.mp4)  ·  [Read the report](2P-Report.pdf)

[QGIS project](2P-QGIS.zip) · [A3 map](2P-Water-Change.pdf)

**Tirupati East, Andhra Pradesh** · Research lead — Sadguna Prabhath · ANVESHANA 2026 (SSIR)

How much of a lake appears to be water on a given date? How many fish are visible in a camera frame from a field visit? This local research application keeps those measurements separate and lets an observer link them by site.

The hosted version includes the interactive map, catalogue, survey log and a precomputed camera example. Run the local app for new media or GeoTIFF exports.

![Species explorer](screens/species.jpg)

## Species explorer

Click the fish name to search 36,132 FishBase v25.04 species by common or scientific name, family or numeric identifier. Filters include worldwide, India (2,743 unique present entries), India freshwater (1,072), global freshwater (18,148), marine and brackish. These subsets overlap. The first four entries have stylized illustrations. Other species use reference cards. The four simulated patterns repeat across species and have no predictive meaning.

Catalogue attribution: FishBase.org Team, FishBase v25.04, [source parquet tables](https://huggingface.co/datasets/cboettig/fishbase/tree/main/data/fb/v25.04/parquet), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Adapted for noncommercial research and education. Joined species, families and country by FamCode and SpecCode. India filter uses C_Code 356 and CurrentPresence present, freshwater subset requires Freshwater 1 in that country table. Deduplicated by SpecCode. Rohu is displayed for Roho labeo. Catla uses Labeo catla. Missing common names fall back to binomials. Keep this snapshot order for browser visit indices and export CSV before upgrades.

Select a survey species.  These are selectable survey targets. Their inclusion is not a local occurrence record. The illustrations are stylized. Toggle Satellite to see the source imagery. Background rings decorate the map and do not depict bathymetry or elevation.

T01–T06 are study IDs for selected connected patches in the 25 March mask at NDWI > 0. A patch may be part of a larger lake or include misclassified land. These are not official boundaries. Identifiers stay fixed as you adjust the separate atlas. Run python pools.py after build.py to rebuild the map from the supplied scenes. Review IDs and back up records before changing inputs.

- Field surveys starts empty. For each comparable targeted visit, record a confirmed sighting or a search with no detection. Record only one result per date, site and fish. Exclude uncertain IDs and avoid changes in sampling effort.
- The observed detection rate is positive visits divided by all targeted visits. The 95% Wilson interval assumes independent, comparable trials. Repeated visits can be correlated. Small samples are especially uncertain. This rate does not estimate occupancy, abundance or catch probability. The camera detector does not assign species.
- Demo data uses fictional visit counts for interaction testing only. Demo GeoJSON is flagged and exported separately. Never use it as field evidence.
- Survey records exports or imports plain UTF-8 CSV with header date,site,species,detected and one row per visit. Use ISO dates, T01 to T06, the scientific name shown under the selector and 1 for seen or 0 for searched without detection. Exact duplicates are skipped and conflicts reject the entire import. Field visits remain local to the browser. Export backups.
- Open the Species GeoJSON in QGIS for the six sample points, mapped area, species and rate. A null rate means no visits. View in atlas opens the corresponding March pixel.

![Water atlas](screens/atlas.jpg)

## Run locally

Extract the complete folder. On Windows with Python 3.11 x64 on PATH, double-click Start.bat. Leave the console open while using the app. If a page opens before startup finishes, refresh http://127.0.0.1:8765. Close with Ctrl+C. Keep the app on localhost and use trusted media only.

For macOS/Linux or manual setup, use a fresh Python 3.11 environment.

    python -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt
    python launch.py

Windows activation is .venv\Scripts\activate.bat in cmd. The Windows launcher installs dependencies on first use. Rerun pip after changing requirements. The first camera upload downloads a pinned ONNX model (~11 MB) from Hugging Face and checks SHA-256. To warm the cache, run python -m unittest -v. Offline use is possible after setup. A separate HTML preview supports map and sample exploration without Python. It has no live inference or raster export.

## Three-minute walkthrough

1. Select Compare and drag the divider. February stays on the left. Pan after zooming. Try RGB to check whether cyan patches resemble open water. Switch to NDWI and change the cutoff. The numbers refer to the full common valid area, regardless of zoom. The large number in comparison mode is March.
2. Select a pixel on either side. Its acquisition date stays attached when you move the divider. Save a site name or a field note. For the same location on both dates, select each date and save separately.
3. Open Fish review. Raise the minimum score to remove low-confidence boxes. Upload an underwater photo or short video. Click timeline bars to inspect frames and download the detection CSV. If the site is known, link the selected frame to its saved point. Linking replaces its previous frame summary. Enter actual camera date and field conditions in the note. Satellite dates are independent of observation dates.
4. Open Field log, locate a point or download the whole GeoJSON. Browser storage is local to the origin. Export before switching computers or clearing it. Media is processed locally, temporary video files are removed and exports contain no original images. Linked summaries include the original filename. Review names and exact coordinates before sharing.

![Fish review](screens/fish.jpg)

## What the two scenes show

| Sentinel-2 L2A scene | Candidate water at NDWI > 0 |
| --- | ---: |
| S2B_44PLA_20250203_0_L2A | 246.94 ha |
| S2B_44PLA_20250325_0_L2A | 215.17 ha |

The difference is −31.77 ha within 4,913.64 ha valid on both dates. Each pixel contributes 100 m². This is a two-date spectral comparison. Shadows, shallow water, aquatic plants, mixed shoreline pixels and classification errors can shift the result. Do not infer a long-term trend, water volume, fish abundance or species from these measurements.

Contains modified Copernicus Sentinel data 2025. Input [February](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/44/P/LA/2025/2/S2B_44PLA_20250203_0_L2A/B03.tif) and [March](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/44/P/LA/2025/3/S2B_44PLA_20250325_0_L2A/B03.tif) green COGs and sibling bands via Earth Search. The included crops contain B02, B03, B04, B08 and nearest-neighbour SCL in that order. Source reflectance values are already offset-corrected and scaled by 10,000. RGB uses a display stretch. NDWI = (B03 − B08)/(B03 + B08). NDVI = (B08 − B04)/(B08 + B04). Both denominators must be positive. Retain SCL classes 4–7, including unclassified pixels. Inspect uncertain pixels manually. Individual rasters use their own valid extent.

## Estimate fish abundance in QGIS

[Download FishCount2P.zip](https://github.com/SadgunaPrabhath/2p-field-atlas/raw/refs/heads/main/FishCount2P.zip) · [Instructions and assumptions](FishCount-Guide.md)

In QGIS 4.2.1, install the plugin ZIP using Plugins → Manage and Install Plugins → Install from ZIP. Select one water polygon in the March site boundaries layer or another polygon dataset. Open 2P Fish Count from the 2P Field Atlas menu. Supply a measured density range or two surveys with matching individual identities. Store a survey and save the project to recall the result on selection.

No field population counts are included. The fictional example is locked against export and storage. Satellite extent alone cannot establish abundance.

## QGIS field project

[Download the QGIS project](https://github.com/SadgunaPrabhath/2p-field-atlas/raw/refs/heads/main/2P-QGIS.zip) · [View the A3 change map](2P-Water-Change.pdf)

Extract the archive and open FieldGIS/2P-Tirupati.qgz. The portable project contains 15 layers, 10 map themes, an editable GeoPackage with linked site and visit tables, source rasters and an A3 layout. Tested in QGIS 4.2.1. Use FieldGIS/export_visits.py to transfer confirmed survey records into the web atlas.

| Surface water class | Area |
|---|---:|
| Detected on both dates | 196.19 ha |
| February only | 50.75 ha |
| March only | 18.98 ha |

These polygon totals were checked against classified pixels. The six numbered sites are survey candidates, with no field observations assumed.

## QGIS workflow

Set project CRS to EPSG:32644 (UTM 44N). Load the downloaded GeoTIFFs and drag the GeoJSON in as EPSG:4326. Use paletted values 0 and 1 for the mask, with 0 transparent and 1 blue. Index and mask NoData is −9999. GeoJSON coordinates interpolate pixel centres from crop corners. For exact grid placement use easting 333280 + 10 × (col + 0.5) and northing 1509780 − 10 × (row + 0.5). Join environmental records by a stable site identifier and observation time. Use Sample raster values for external environmental rasters. Keep the original acquisition dates.

## Camera method and attribution

[Michael Akridge's grayscale YOLO11 fish detector](https://huggingface.co/akridge/yolo11-fish-detector-grayscale) is an external pretrained model (AGPL-3.0). Weights are downloaded separately. See app.py for the pinned revision and digest. Check upstream licensing before redistribution or hosted use. [NOAA MOUSS training image 00005](https://huggingface.co/datasets/akridge/MOUSS_fish_imagery_dataset_grayscale_small/blob/fc8851db5ff372a0528e600a1f6d6098df34917f/images/train/00005.jpg) is a demonstration fixture. No accuracy estimate is derived from it.

Grayscale letterboxing to 640 × 640, ONNX Runtime CPU inference, score floor 0.10 and IoU NMS 0.45. Coordinates in CSV are fractions of the original frame from the top left. Each detection has one row, with a blank box row for an empty frame. Count repeats across rows for the same time. Video uses nominal fps, one sample per second at most, up to 30 seconds or 3,600 decoded frames. Peak count is simultaneous detections in one sampled frame. Motion, turbidity, occlusion and domain shift can produce errors. There is no tracking or species classifier.

For local validation, collect independently labelled freshwater clips with permission. Split by site and recording session. Choose thresholds on validation data, then report precision and recall at IoU 0.5 and per-frame count MAE on held-out clips. Include empty frames. For water validation compare against independently digitized shorelines on matching dates. No local field validation has been completed.

## Reproduction and tests

- python -m unittest -v checks common area, all eight raster exports, rejected file type, photo inference and generated video sampling.
- python acquire.py optionally requests the original crops into regenerated/ using GDAL network access. The provided files are sufficient. Compare pixels and metadata before replacing inputs.
- python build.py regenerates static/data.js from data/ and the model. Restart after changing imagery. The UI targets this exact grid and date pair.
- python package.py writes the standalone preview and source ZIP one directory above the project. It excludes weights and the virtual environment.
- Local API documentation is available at http://127.0.0.1:8765/docs. This single-user workstation app has no authentication or multi-user isolation. Do not expose it directly to the internet.
