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

## Publicar no GitHub Pages
1. Criar repositório no GitHub e enviar esta pasta (`git init`, commit, push).
2. Settings → Pages → Source: **GitHub Actions** (workflow `.github/workflows/pages.yml` incluído).
3. O site fica em `https://<utilizador>.github.io/<repo>/`.

## Limitações e aviso
Apoio à decisão apenas. **Não substitui prescrição oficial, autorização nem
avaliação no terreno.** DMC/FFMC e dias sem chuva devem ser confirmados; a cor das
estações no mapa é indicativa (sem combustível local). Ver limitações em `docs/formulas.md`.
