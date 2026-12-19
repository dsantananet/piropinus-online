# PiroPinus Online

Formulário online de apoio ao fogo controlado em pinhal bravo, baseado no Excel
**PiroPinus 2.5.1** (Guia de Fogo Controlado em Pinhal Bravo, dezembro de 2026) de
Paulo Fernandes, Carlos Loureiro e Hermínio Botelho. O Excel original está em
`data/piropinus2.5.1_port_0_tqmf.xlsx` e é a base de todas as fórmulas
(ver `docs/formulas.md`). Implementação web não oficial.

## Utilização
Abrir `index.html` (ou publicar no GitHub Pages). Clicar no mapa para escolher o
ponto, preencher combustível/povoamento/prescrição, e ler resultados + relatório
em texto (copiar ou descarregar .md/JSON/CSV).

- **IPMA**: estações e observações de `api.ipma.pt` (dados abertos); botão usa a
  estação mais próxima e preenche temperatura, humidade e vento a 10 m.
- **ECMWF**: previsão IFS 0,25° via Open-Meteo (`models=ecmwf_ifs025`), horária e
  diária de 7 dias; preenche os campos meteorológicos.
- **Mapa**: Leaflet + OpenStreetMap, vista nacional de Portugal e zoom local;
  estações IPMA coloridas pela prescrição genérica indicativa.

## Publicação
O site público é https://dsantananet.github.io/piropinus-online/ .
O GitHub Pages publica a raiz da branch `main` pelo modo legado; não existe
um workflow Actions neste repositório. No IGNISPYRO, o projeto é divulgado
nas notícias, com ligação ao site e ao código de origem.

## Limitações e aviso
Apoio à decisão apenas. **Não substitui prescrição oficial, autorização nem
avaliação no terreno.** DMC/FFMC e dias sem chuva devem ser confirmados; a cor das
estações no mapa é indicativa (sem combustível local). Ver limitações em `docs/formulas.md`.

## Resultado visual, mapa nacional e GEE
- Veredicto grande verde→vermelho (índice de prescrição 0–100), escalas/gauges
  e gráficos (ECMWF 48 h, velocidade/probabilidade), além de tabela e texto.
- Mapa nacional automático: grelha ~0,25° sobre Portugal continental, ECMWF
  (Open-Meteo multi-localização) com o combustível do formulário, cores
  verde→vermelho, seletor Hoje/+6 dias, Nacional/Local.
- **Clicar num lugar (ou pesquisar/geolocalização/coordenadas) mostra logo o
  resultado desse lugar**, sem botão extra.
- Mapas base sem ArcGIS: Carta Militar do arquivo NAS (cache 2019, até nível16) por GeoServer WMTS; OpenTopoMap; OSM; ortofoto DGT2025 do Continente e híbrido com nomes. Fora da cobertura DGT mantém-se OSM. Claro/escuro via CARTO. A data do arquivo não comprova atualização cartográfica.
- GEE: `gee/piropinus_gee.js` para o Earth Engine Code Editor (ERA5-Land,
  NDVI Sentinel-2, declive SRTM); exige conta/autenticação GEE própria.
  Na página há estimativas em-browser (VPD, orvalho) rotuladas como estimadas.
