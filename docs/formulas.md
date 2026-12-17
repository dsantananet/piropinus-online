# Mapeamento de fórmulas Excel → JavaScript

Base: `data/piropinus2.5.1_port_0_tqmf.xlsx`, PiroPinus 2.5.1 (dezembro de 2026),
Paulo Fernandes, Carlos Loureiro e Hermínio Botelho. Referência: Fernandes, Loureiro &
Botelho (2012), *Computers and Electronics in Agriculture* 81:58–61.
Implementação web **não oficial**; coeficientes transcritos das células indicadas.

| Folha/célula | Grandeza | Fórmula JS (`app.js: calc`) |
|---|---|---|
| 1. COMB. G8 | Carga folhada superficial | `2.163*espL^0.926` |
| G11 | Carga folhada inferior | `4.791*espF^0.922` |
| G14/G17 | Lenhoso <6 / >6 mm | `0.278*coberto`, `0.937*coberto` |
| G21 | Arbustos | `0.555*(coberto*altura)^0.743` |
| G25 | Ervas/fetos | `0.14*coberto*altura` |
| G27–G38 | Altura sub-bosque, complexo, cargas Q–U | médias ponderadas e somas da folha |
| G45–G47 | Cargas por tempo desde fogo | `1.108*BA^0.473*(1-exp(-0.871*anos))`, etc. (BA com DAP/densidade) |
| 2. PRESCR. GEN. | Prescrição genérica | ótimo T<13, vento 3–6, fino 15–21%, folhada inf. >150%, dias 4–12; mínimos T<20, vento 1–12, fino ≥12%, inf. ≥100%, dias ≥2 |
| 2b / RESUMO C51 | Classe FWI | ótimo T<20, FFMC 75–<87, DMC 10–<20; fora (+)/(–), sub-ótimo, indicadores opostos |
| 3. PRESCR N10 | Humidade inf. p/ redução máx. | `(55437.398-574.771*R)/(R+209.613)` |
| N77 | DMC limite | `-ln((H-10)/275)/0.04106` (lenta) ou `/0.16371` (rápida) |
| N84/N86/M90 | Dessecação/chama máx. | `%*(Htree-Hbase)+Hbase`; `/4.314`; `(H-0.171T+0.231V)/3.77` |
| 4. HUMID H8/H27 | Humidade fino | `(1.53+1.235*época)*HR^0.503*exp(-0.009T)*exp(-0.08*dias)` + correção insolação (input, tabela da folha) |
| H30 | Humidade folhada inferior | `275*exp(-0.04106*DMC)` lenta, `275*exp(-0.16371*DMC)` rápida |
| 5. FOGO H5:J6 | Prob. propagação | logística `-12.249+0.27*Hfine(+2.862 contra)+4.206/2.869 tipo-0.245T` |
| H11:I11 | Quebras na frente | `100-100/(1+exp(-13.046+0.495*Hfine+1.989 contra-0.136*dias))` |
| H24 | Velocidade contra | `60*0.213*exp(-0.04*Hfine)*(cobertoSub+1)^0.264` |
| I28/I29 | Velocidade a favor | `60*0.773*V^0.707*exp(-0.039*Hfine+0.062*declive°)*(espL[+alturaSub*100])^0.188` |
| H34/I34 | Comprimento chama | contra `1.223*(ROS/60)^0.87*cargaSup^0.361*exp(-0.018H)`; favor `0.451*(ROS/60)^0.305*cargaSup^0.79*exp(-0.04H)` |
| H35/I35 | Intensidade | `117.7*chama^1.381`; `185.2*chama^1.842` |
| 6. PLAN IGNIÇ | Rendimento/sub-unidades | `linha*ROScontra/10000`; `parcela/(ROS*horas)`; `sub/ROS` |
| 7. ÁRV I11/J11 | Dessecação bruta | `230.5*chama*sin(atan2(V/3.6,2.24√chama))/(60-T)`, truncada base–topo |
| I25/J25 | Mortalidade (DAP<15) | `100/(1+exp(7.9768-13.478*rel+0.3274*DAP-2.5494*época))` |
| 8. DIN. COMB. | Reduções | sup. `100exp(-2.619e-6*Hfine^2.957)`; inf. `86.798-0.342*Hinf` [0,100]; arbustos `100-0.02*Hfine^2.053`; ervas 90%; deposição folha 8 |
| 10. METEO | Vento superfície (Albini) | altura dominante, área basal, espaçamento, coberto copas, fração f, vento topo e razão `0.555/√(f*3.28*Hdom)` |

Não implementado: folhas 9 (pós-fogo) em detalhe, evolução temporal completa da folha 8,
tabelas D1/D2 da folha 3 (substituídas pelas fórmulas fechadas), tabela de insolação
da folha 4 (correção é input). Dias sem chuva e DMC/FFMC não são derivados das APIs.
