"""Fetch 2025 Kalyani locality crops and compare the largest common-water component."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from osgeo import gdal
import numpy as np
from scipy.ndimage import label
from PIL import Image
from water_audit import ratio, OUT
gdal.UseExceptions()
gdal.SetConfigOption('GDAL_DISABLE_READDIR_ON_OPEN','EMPTY_DIR')
bands = ['B02','B03','B04','B08','SCL','B11']
def crop(pair):
    d,band = pair
    f = 2 if band in ('SCL','B11') else 1
    url=f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/44/P/LA/2025/{int(d[4:6])}/S2B_44PLA_{d}_0_L2A/{band}.tif'
    dest=OUT/f'K_{d}_{band}.tif'
    if not dest.exists():
        ds=gdal.Translate(str(dest),'/vsicurl/'+url,srcWin=[880//f,8360//f,768//f,768//f],creationOptions=['COMPRESS=DEFLATE'])
        ds.SetMetadata(dict(source=url,date=d))
        ds=None
    ds=gdal.Open(str(dest))
    assert ds.GetGeoTransform()==(308800,10*f,0,1516420,0,-10*f)
    assert ds.GetSpatialRef().GetAuthorityCode(None)=='32644'
    print(url,flush=True)
    return ds.ReadAsArray().astype(float).repeat(f,0).repeat(f,1)

def export(name,d):
    src=gdal.Open(str(OUT/'K_20250216_B03.tif'))
    ds=gdal.GetDriverByName('GTiff').Create(str(OUT/(name+'.tif')),768,768,1,gdal.GDT_Float32,['COMPRESS=DEFLATE'])
    ds.SetGeoTransform(src.GetGeoTransform())
    ds.SetProjection(src.GetProjection())
    ds.GetRasterBand(1).SetNoDataValue(-9999)
    ds.GetRasterBand(1).WriteArray(np.where(np.isfinite(d),d,-9999))

if __name__=='__main__':
    dates=['20250216','20250308']
    with ThreadPoolExecutor(5) as pool:
        frames=list(pool.map(crop,[(d,b) for d in dates for b in bands]))
    values=[]
    for i,d in enumerate(dates):
        b,g,r,n,s,w=frames[6*i:6*i+6]
        ok=np.isin(s,[4,5,6])&(g+n>0)&(n+r>0)&(w>0)
        ndwi,ndvi,mndwi = ratio(g,n,ok),ratio(n,r,ok),ratio(g,w,ok)
        rgb=(255*np.clip(np.stack((r,g,b),axis=2)/2800,0,1)**.74).astype('uint8')
        Image.fromarray(rgb).save(OUT/(d+'.jpg'))
        for name,arr in [('ndwi',ndwi),('ndvi',ndvi),('mndwi',mndwi)]:
            export(d+'_'+name,arr)
        values.append((ok,ndwi,mndwi,rgb))
    common=values[0][0]&values[1][0]
    print('common ha',common.sum()/100)
    for d,(_,w,m,rgb) in zip(dates,values):
        ids,_=label(common&(w>0)&(m>0),np.ones((3,3)))
        if not ids.any(): raise ValueError("No qualifying common-water pixels")
        water=ids==(np.bincount(ids.ravel())[1:].argmax()+1)
        y,x=np.where(water)
        print(d,'largest ha',water.sum()/100,'extent pixels',x.min(),x.max(),y.min(),y.max())
        export(d+'_largest',np.where(common,water,np.nan))
        rgb[water]=[0,214,230]
        Image.fromarray(rgb).save(OUT/(d+'_water.jpg'))
