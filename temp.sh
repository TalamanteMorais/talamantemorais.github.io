UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
g(){ f=$(mktemp); c=$(curl -sSL --max-time 25 -A "$UA" -o $f -w '%{http_code} %{content_type} %{size_download}' "$1" 2>&1|tail -1); echo "$c | $1 | $(iconv -c -f latin1 -t utf8 $f | tr '\n' ' ' | grep -aoiE '<title>[^<]*' | head -1 | cut -c1-120)"; }
P=https://www.planalto.gov.br/ccivil_03
T=https://www.tcmgo.tc.br/site
for u in $P/_ato2019-2022/2021/lei/l14133.htm $P/_ato2023-2026/2025/decreto/d12807.htm $P/_ato2015-2018/2016/lei/l13303.htm $P/leis/leis_2001/l10257.htm $P/leis/lcp/lcp225.htm $P/_ato2023-2026/2026/lei/l15335.htm $P/_ato2023-2026/2026/lei/l15353.htm \
 https://www.gov.br/compras/pt-br/acesso-a-informacao/legislacao/instrucoes-normativas/instrucao-normativa-seges-mgi-no-512-de-3-de-dezembro-de-2025 \
 https://www.gov.br/compras/pt-br/nllc/legislacao-14-133-por-tema/outros/valores-estabelecidos-na-lei-no \
 https://www.gov.br/tesouronacional/pt-br/contabilidade-e-custos/manuais/manual-de-contabilidade-aplicada-ao-setor-publico-mcasp-1 \
 "https://www.tce.sp.gov.br/sites/default/files/publicacoes/Boletim%20de%20Atualiza%C3%A7%C3%A3o%20de%20Licita%C3%A7%C3%B5es%20e%20Contratos%20-%20Consolidado_1.pdf" \
 https://www.tcees.tc.br/wp-content/uploads/formidable/44/Informativo-de-Jurisprudencia-136.pdf \
 "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2483603" \
 "https://portal.stf.jus.br/jurisprudenciaRepercussao/verAndamentoProcesso.asp?incidente=6600698&numeroProcesso=1428742&classeProcesso=ARE&numeroTema=1260" \
 https://www.stf.jus.br/arquivo/cms/informativoSTF/anexo/Informativo_PDF/Informativo_stf_1210.pdf \
 "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=17&data=20/09/2021&captchafield=firstAccess" \
 $T/wp-content/uploads/2024/04/in-004-24.pdf $T/wp-content/uploads/2026/02/RN-02-2026-1.pdf $T/wp-content/uploads/2025/10/rn-n-6-25.pdf $T/legislacao/atos-normativos-do-tcm/ $T/legislacao/atos-normativos-do-tcm/in/ $T/decisoes/; do g "$u" & sleep 0.2; done; wait
echo "=== TCMGO indice"
curl -sSL --max-time 25 -A "$UA" $T/legislacao/atos-normativos-do-tcm/ | grep -oiE 'href="[^"]*(consulta|ac-con|ementa)[^"]*"' | cut -d'"' -f2 | sort -u | tee /tmp/ix | head -20
head -6 /tmp/ix | while read u; do case $u in *.pdf) ;; *) echo "-- $u"; curl -sSL --max-time 25 -A "$UA" "$u" | grep -oiE 'href="[^"]*(10-24|2024|ementa)[^"]*"' | sort -u | head -25;; esac; done
for m in 2024/09 2024/10 2024/11 2024/12 2017/06; do for n in ac-con-00010-24 AC-CON-00010-24; do u=$T/wp-content/uploads/$m/$n.pdf; echo "$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 -A "$UA" $u) $u"; done; done
echo "=== RN 7/26"; curl -sSL --max-time 25 -A "$UA" $T/2026/06/tcmgo-regulamenta-fiscalizacao-de-subsidios-e-beneficios-de-agentes-politicos-municipais/ | sed 's/<[^>]*>/ /g' | tr -s ' \n\t' ' ' | grep -oiE '.{250}revoga.{300}' | head -2
curl -sSL --max-time 25 -A "$UA" $T/legislacao/atos-normativos-do-tcm/in/instrucoes-normativas-resolucoes-normativas-do-tcmgo-2025/ | sed 's/<[^>]*>/ /g' | tr -s ' \n\t' ' ' | grep -oiE '(RN|Resolução Normativa)[^.]{0,12}0?06/(20)?25.{0,600}' | head -2
echo "=== TCU"
for a in 1008/2025 1100/2025 1564/2025 1855/2025 214/2025 2666/2025 28/2026; do (d=$(timeout 70 google-chrome --headless=new --no-sandbox --user-data-dir=/tmp/c${a/\//_} --virtual-time-budget=30000 --dump-dom "https://pesquisa.apps.tcu.gov.br/doc/acordao-completo/$a/Plen%C3%A1rio" 2>/dev/null | sed 's/<[^>]*>/ /g' | tr -s ' \n' ' '); echo "$a :: ${#d} :: $(echo "$d" | grep -oiE '(ac[^ ]{4,6}o [0-9.]+/20[0-9]+|[0-9]{3}\.[0-9]{3}/20[0-9]{2}-[0-9])' | sort | uniq -c | sort -rn | head -4 | tr '\n' ';')") & done; wait
