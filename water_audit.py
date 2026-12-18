"""Audit water extent and build an offline dashboard for 2P.

Run from a QGIS Python environment with GDAL, SciPy, NumPy and Pillow.
On Debian with python3-qgis, python3-scipy and python3-pil installed:
    /usr/bin/python3 water_audit.py
Open research/out/index.html or research/out/Tirupati.qgz. The generated
directory is disposable. Do not store survey edits in the exported GeoPackage.

Uses project data/feb.tif, data/mar.tif and static/sites.js. Optional matching
20 m B11 crops need the same scaling as B03 and the date and description
metadata checked below. MNDWI retains 20 m information on a 10 m grid.
Contains modified Copernicus Sentinel data 2025. Method references:
https://doi.org/10.1080/01431169608948714
https://doi.org/10.1080/01431160600589179
https://www.fao.org/4/X5744E/x5744e0c.htm

The 17 components include patches beyond the original six survey sites.
Never treat a component as a verified lake boundary or species detection.
"""
from pathlib import Path
import csv
import json
import hashlib
import os

import numpy as np
from scipy.ndimage import label
from osgeo import gdal, ogr
from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'research' / 'out'
OUT.mkdir(parents=True, exist_ok=True)
GRID = (333280, 10, 0, 1509780, 0, -10)
gdal.UseExceptions()


def ratio(a, b, ok):
    """Avoid integer underflow, zero denominators and invalid observations."""
    a, b = a.astype(float), b.astype(float)
    return np.divide(a-b, a+b, out=np.full_like(a, np.nan), where=ok & (a+b > 0))


def save(ds, name, arr):
    path = OUT / (name+'.tif')
    dst = gdal.GetDriverByName('GTiff').Create(str(path), 768, 640, 1,
                                                gdal.GDT_Float32, ['COMPRESS=DEFLATE'])
    dst.SetGeoTransform(GRID)
    dst.SetProjection(ds.GetProjection())
    dst.SetMetadata(ds.GetMetadata())
    band = dst.GetRasterBand(1)
    band.SetNoDataValue(-9999)
    band.WriteArray(np.where(np.isfinite(arr), arr, -9999))
    dst = band = None


def read(key, date):
    path = ROOT / 'data' / (key+'.tif')
    ds = gdal.Open(str(path))
    ref = ds.GetSpatialRef()
    if (ds.GetGeoTransform() != GRID or ref.GetAuthorityCode(None) != '32644'
            or (ds.RasterXSize, ds.RasterYSize) != (768, 640)
            or ds.GetMetadataItem('date') != date
            or [ds.GetRasterBand(i+1).GetDescription() for i in range(ds.RasterCount)]
            != ['B02','B03','B04','B08','SCL']):
        raise ValueError('Unexpected grid, date or band definitions')
    b, g, r, n, scl = ds.ReadAsArray().astype(float)
    ok = np.isin(scl,[4,5,6,7]) & (g+n > 0) & (n+r > 0)
    w, v = ratio(g,n,ok), ratio(n,r,ok)
    for name, arr in [('ndwi',w),('ndvi',v),('mask',np.where(ok,w>0,np.nan))]:
        save(ds,key+'_'+name,arr)
    swir = ROOT / 'data' / (key+'_B11.tif')
    if swir.exists():
        src = gdal.Open(str(swir))
        if (src.GetGeoTransform() != (333280,20,0,1509780,0,-20)
                or not src.GetSpatialRef().IsSame(ref) or src.RasterCount != 1
                or (src.RasterXSize,src.RasterYSize) != (384,320)
                or src.GetMetadataItem('date') != date
                or src.GetRasterBand(1).GetDescription() != 'B11'):
            raise ValueError('Expected matching native SWIR crop')
        s = src.ReadAsArray().repeat(2,0).repeat(2,1)
        save(ds,key+'_mndwi',ratio(g,s,ok & (s>0)))
    rgb = (255*np.clip(np.stack((r,g,b),axis=2)/2800,0,1)**0.74).astype('uint8')
    rgb[~ok] = [35,43,56]
    Image.fromarray(rgb).save(OUT/(key+'.jpg'),quality=89)
    rgb[w>0] = [16,210,233]
    Image.fromarray(rgb).save(OUT/(key+'_mask.jpg'),quality=89)
    return w,v,scl,dict(date=date,source=ds.GetMetadataItem('source'),
                        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                        swir=swir.exists())


def polygons(ds, common, a, b):
    classes = np.where(common, (a>0)*1 + (b>0)*2, np.nan)
    save(ds,'change',classes)
    path = OUT / 'change.gpkg'
    drv = ogr.GetDriverByName('GPKG')
    if path.exists():
        drv.DeleteDataSource(str(path))
    dst = drv.CreateDataSource(str(path))
    layer = dst.CreateLayer('water', ds.GetSpatialRef(), ogr.wkbPolygon)
    layer.CreateField(ogr.FieldDefn('code',ogr.OFTInteger))
    src = gdal.Open(str(OUT/'change.tif'))
    band = src.GetRasterBand(1)
    gdal.Polygonize(band,band.GetMaskBand(),layer,0,[])
    totals = [0]*4
    for feat in layer:
        totals[feat['code']] += feat.GetGeometryRef().Area()/10000
    totals = [round(v,2) for v in totals]
    assert totals == [np.sum(classes==i)/100 for i in range(4)]
    return totals


def run():
    a, va, sa, first = read('feb','2025-02-03')
    b, vb, sb, second = read('mar','2025-03-25')
    common = np.isfinite(a)&np.isfinite(b)
    strict = common & (sa!=7) & (sb!=7)
    totals = polygons(gdal.Open(str(ROOT/'data/mar.tif')),common,a,b)
    assert totals[1:] == [50.75,18.98,196.19]
    cases = []
    for name,mask in [('base',common),('exclude SCL 7',strict)]:
        for cut in [-.05,0,.05]:
            x,y = [int(np.sum((scene>cut)&mask))/100 for scene in [a,b]]
            cases.append(dict(quality=name,cut=cut,valid_ha=int(mask.sum())/100,
                              feb=x,mar=y,delta=round(y-x,2)))
    source = (ROOT/'static/sites.js').read_text().split('=',1)[1].strip().rstrip(';')
    ids,_ = label(b>0,np.ones((3,3)))
    sites = []
    for i,pt in enumerate(json.loads(source),1):
        x,y = pt['x'],pt['y']
        code = ids[y,x]
        m = ids==code
        assert code and m.sum()/100 == pt['ha']
        for date,w,v in [('February',a,va),('March',b,vb)]:
            wet = m & (w>0)
            sites.append(dict(site='T%02d'%i,date=date,x=x,y=y,edge=pt['edge'],
                              footprint=pt['ha'],valid=np.sum(m&np.isfinite(w))/100,
                              water=wet.sum()/100,conservative=np.sum(m&(w>.05))/100,
                              ndvi=round(float(np.median(v[wet])),3) if wet.any() else None))
    result = dict(sources=[first,second],totals=totals,cases=cases,sites=sites)
    for key in ['cases','sites']:
        with (OUT/(key+'.csv')).open('w',newline='') as f:
            writer = csv.DictWriter(f,fieldnames=result[key][0])
            writer.writeheader()
            writer.writerows(result[key])
    (OUT/'results.json').write_text(json.dumps(result,indent=2,allow_nan=False))
    print(json.dumps(result,indent=2))




def gis():
    from qgis.core import QgsApplication,QgsProject,QgsRasterLayer,QgsVectorLayer,Qgis,QgsReferencedRectangle
    os.environ.setdefault('QT_QPA_PLATFORM','offscreen')
    app = QgsApplication([],False)
    app.initQgis()
    project = QgsProject.instance()
    path = str(OUT/'Tirupati.qgz')
    project.setFileName(path)
    layers = [QgsRasterLayer(str(OUT/(name+'.tif')),name) for name in
              ['feb_ndwi','feb_ndvi','feb_mask','mar_ndwi','mar_ndvi','mar_mask','change']]
    layers.append(QgsVectorLayer(str(OUT/'change.gpkg')+'|layername=water','Classes','ogr'))
    for layer in layers:
        if not layer.isValid() or layer.crs().authid() != 'EPSG:32644':
            raise ValueError('Invalid QGIS layer')
        project.addMapLayer(layer)
        project.layerTreeRoot().findLayer(layer.id()).setItemVisibilityChecked(layer.name()=='change')
    project.setCrs(layers[0].crs())
    project.viewSettings().setDefaultViewExtent(
        QgsReferencedRectangle(
            layers[0].extent(),project.crs()))
    if not project.write(path):
        raise IOError(path)
    project.clear()
    assert project.read(path) and len(project.mapLayers()) == 8
    assert all(layer.isValid() for layer in project.mapLayers().values())
    print('QGIS',Qgis.QGIS_VERSION,'saved and reopened 8 valid EPSG:32644 layers')
    project.clear()


def report():
    payload = (OUT/'results.json').read_text()
    template = """<!doctype html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>2P | Water persistence</title>
<style>
*{box-sizing:border-box}body{background:#f2f5f1;color:#133e3b;margin:auto;max-width:1200px;padding:4%;font:16px/1.5 system-ui}
main{display:grid;grid-template-columns:1.35fr 1fr;gap:22px}section,article{background:white;border-radius:16px;padding:20px}
h1{font:normal clamp(34px,5vw,62px) Georgia;margin:8px 0}h2{font:normal 30px Georgia;margin:10px 0}
small{letter-spacing:2px;color:#34645a}select,button,a{font:inherit;padding:8px;background:#e4eee9;border:0;color:#134a44;border-radius:7px;max-width:100%;margin-bottom:6px}
nav{display:flex;gap:12px;flex-wrap:wrap;margin:20px 0}button{background:#15554f;color:white;cursor:pointer}
figure{position:relative;margin:0}img{width:100%;display:block;border-radius:10px}i{position:absolute;width:22px;height:22px;transform:translate(-50%,-50%);border:3px solid white;border-radius:50%;box-shadow:0 0 0 2px #174441}
article{margin-top:22px}strong{font-size:32px;font-weight:500}p{margin:12px 0}
@media(max-width:760px){main{display:block}section{margin-bottom:16px}}@media print{nav{display:none}}
</style>
<small>2P &nbsp; / &nbsp; TIRUPATI EAST &nbsp; · &nbsp; SENTINEL-2 L2A</small>
<h1>Where did open water persist?</h1>
<p>Compare two observations from 2025 inside fixed March patches. The ring marks the selected sampling point.</p>
<nav><select id=site aria-label="Patch"></select><select id=period aria-label="Date"><option>February 3</option><option selected>March 25</option></select>
<select id=layer aria-label="Layer"><option>Water overlay</option><option>RGB</option></select>
<select id=fish aria-label="Survey target"><option>Rohu</option><option>Catla</option><option>Mrigal</option></select>
<button onclick="window.print()">Save PDF</button><a href="sites.csv">Site CSV</a><a href="cases.csv">Sensitivity CSV</a></nav>
<main><section><figure><img id=map alt="Tirupati East satellite crop"><i id=pin></i></figure>
<p>Cyan indicates NDWI &gt; 0 on the overlay. Navy marks excluded pixels. North is up. Scene width 7.68 km.</p></section>
<section aria-live=polite><small id=heading></small><h2>Candidate water</h2><div id=stats></div>
<hr><h2 id=species></h2><p id=advice></p><p><b>Suitability unknown.</b> No independent local observations. Sampling guidance only. No population or presence estimates.</p>
<a href="https://www.fao.org/4/X5744E/x5744e0c.htm">FAO feeding ecology ↗</a></section></main>
<article><small>WHOLE CROP · COMMON VALID AREA</small><h2>How sensitive is the change?</h2>
<select id=quality aria-label="Quality mask"><option>Include SCL 7</option><option>Exclude SCL 7</option></select>
<select id=cut aria-label="NDWI threshold"><option>−0.05</option><option selected>0.00</option><option>+0.05</option></select><p id=delta></p>
Two dates cannot establish a trend. The thresholds above apply only to this comparison.</article>
<p>Contains modified Copernicus Sentinel data 2025. Research lead · Sadguna Prabhath</p>
<script>
const data=RESULTS, el=id=>document.getElementById(id), idx=id=>el(id).selectedIndex;
data.sites.filter(s=>s.date==='March').forEach(s=>el('site').add(new Option(s.site)));
function draw(){
 const s=data.sites[idx('site')*2+idx('period')], c=data.cases[idx('quality')*3+idx('cut')];
 el('map').src=['feb','mar'][idx('period')]+(idx('layer')?'':'_mask')+'.jpg';
 el('pin').style.left=(s.x+.5)/7.68+'%';el('pin').style.top=(s.y+.5)/6.4+'%';
 el('heading').textContent=s.site+' · '+el('period').value+(s.edge?' · CLIPPED':'');
 el('stats').innerHTML='<strong>'+s.water.toFixed(2)+' ha</strong> of '+s.footprint+' ha<p>Valid area '+s.valid+' ha · Median water NDVI '+(s.ndvi??'unavailable')+'</p><p>At NDWI &gt; 0.05, '+s.conservative+' ha remains within this footprint.</p>';
 el('species').textContent=el('fish').value+' survey';
 el('advice').textContent=['Sample the water column at multiple depths and record plankton and oxygen.','Inspect surface plankton and measure near-surface oxygen.','Inspect bottom substrate and take near-bed oxygen readings.'][idx('fish')];
 el('delta').textContent=c.feb+' ha → '+c.mar+' ha ('+c.delta+' ha) over '+c.valid_ha+' valid ha.';
}
document.addEventListener('change',draw);draw();
</script></html>"""
    (OUT/'index.html').write_text(template.replace('RESULTS',payload),encoding='utf8')


if __name__ == "__main__":
    run()
    report()
    gis()
