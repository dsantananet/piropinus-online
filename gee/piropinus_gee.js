// PiroPinus — valores estimados no Google Earth Engine (GEE)
// Como usar: abrir https://code.earthengine.google.com (conta GEE própria,
// autenticação Google), colar este script, ajustar PONTO/DATA e Run.
// Devolve estimativas para preencher o PiroPinus Online: ERA5-Land
// (temperatura, ponto de orvalho → HR, vento 10 m, precipitação),
// NDVI Sentinel-2 (vigor/coberto), declive SRTM. São ESTIMATIVAS de
// reanálise/satélite, não medições no terreno nem dados GEE ao vivo no site.
var PONTO = ee.Geometry.Point([-8.4, 40.2]); // lon, lat — lugar a calcular
var DATA = '2026-12-16';                     // dia de interesse (passado)
var ini = ee.Date(DATA), fim = ini.advance(1, 'day');

// ERA5-Land horário (ECMWF) — médias do dia
var era5 = ee.ImageCollection('ECMWF/ERA5_LAND/HOURLY')
  .filterDate(ini, fim)
  .select(['temperature_2m', 'dewpoint_temperature_2m',
           'u_component_of_wind_10m', 'v_component_of_wind_10m',
           'total_precipitation_hourly']);
var eraMean = era5.mean();
var vento = eraMean.expression(
  'sqrt(u*u+v*v)*3.6', {u: eraMean.select('u_component_of_wind_10m'),
                         v: eraMean.select('v_component_of_wind_10m')})
  .rename('vento10_kmh');
var hr = eraMean.expression(
  '100*exp((17.625*td)/(243.04+td))/exp((17.625*t)/(243.04+t))',
  {t: eraMean.select('temperature_2m').subtract(273.15),
   td: eraMean.select('dewpoint_temperature_2m').subtract(273.15)})
  .rename('humidade_relativa_pct');

// Sentinel-2 NDVI (mediana 30 dias, nuvens <20%)
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(PONTO).filterDate(ini.advance(-30, 'day'), fim)
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
  .median();
var ndvi = s2.normalizedDifference(['B8', 'B4']).rename('ndvi_sentinel2');

// Declive SRTM (%)
var declive = ee.Terrain.slope(ee.Image('USGS/SRTMGL1_003'))
  .multiply(Math.PI / 180).tan().multiply(100).rename('declive_pct');

var img = ee.Image.cat([
  eraMean.select('temperature_2m').subtract(273.15).rename('temp_c'),
  hr, vento,
  era5.sum().select('total_precipitation_hourly').multiply(1000).rename('precip_mm_dia'),
  ndvi, declive]);

print('Estimativas GEE no ponto (preencher no PiroPinus Online):',
  img.reduceRegion({reducer: ee.Reducer.mean(), geometry: PONTO.buffer(500),
                    scale: 1000, maxPixels: 1e6}));
Map.centerObject(PONTO, 11);
Map.addLayer(ndvi, {min: 0, max: 0.9, palette: ['red', 'yellow', 'green']}, 'NDVI');
Map.addLayer(PONTO, {color: 'blue'}, 'Lugar');
