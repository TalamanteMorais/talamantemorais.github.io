T=https://www.tcmgo.tc.br/site
pip install -q playwright 2>&1 | tail -1
(H=www.tcmgo.tc.br
openssl s_client -connect $H:443 -servername $H </dev/null 2>/dev/null | openssl x509 > l.pem
a=$(openssl x509 -in l.pem -noout -text | grep -oE 'CA Issuers - URI:.*' | head -1 | sed 's/.*URI://'); echo "emissor $a"
curl -s --max-time 15 "$a" -o i.crt; openssl x509 -inform der -in i.crt -out i.pem 2>/dev/null || cp i.crt i.pem
cat /etc/ssl/certs/ca-certificates.crt i.pem > b.pem
C="curl -sSL --max-time 20 --cacert b.pem -A Mozilla/5.0"
for u in 2024/04/in-004-24 2026/02/RN-02-2026-1 2025/10/rn-n-6-25 2024/0{9,}/ac-con-00010-24 2024/10/ac-con-00010-24 2024/10/AC-CON-00010-24 2024/11/ac-con-00010-24 2024/12/ac-con-00010-24 2017/06/ac-con-00010-24; do $C -o /dev/null -w '%{http_code} %{content_type} ' $T/wp-content/uploads/$u.pdf; echo $u; done
$C -o /dev/null -w '%{http_code} decisoes\n' $T/decisoes/
$C $T/legislacao/atos-normativos-do-tcm/ > x.html; grep -oE 'href="[^"]*(legislacao|consulta|ementa)[^"]*"' x.html | sort -u | grep -iE 'consult|ementa|normas' | head -20
for u in $(grep -oiE 'href="[^"]*consulta[^"]*"' x.html | cut -d'"' -f2 | grep tcmgo | grep -v pdf | sort -u | head -4); do echo "-- $u"; $C $u | grep -oiE 'href="[^"]*(10-24|consulta[^"]*2024|ementa)[^"]*"' | sort -u | head -15; done
echo "== RN7"; $C $T/2026/06/tcmgo-regulamenta-fiscalizacao-de-subsidios-e-beneficios-de-agentes-politicos-municipais/ | sed 's/<[^>]*>/ /g' | tr -s ' \n\t' ' ' | grep -oiE '.{300}revoga.{300}' | head -1
$C $T/legislacao/atos-normativos-do-tcm/in/ | grep -oE 'href="[^"]*2026[^"]*"' | sort -u | head
$C $T/legislacao/atos-normativos-do-tcm/in/instrucoes-normativas-resolucoes-normativas-do-tcmgo-2025/ | sed 's/<[^>]*>/ /g' | tr -s ' \n\t' ' ' | grep -oiE '.{120}abate.{500}' | head -1
) > a.txt 2>&1 &
cat > t.py <<'P'
import asyncio
from playwright.async_api import async_playwright
async def f(b,u):
    p=await b.new_page(locale="pt-BR")
    try:
        r=await p.goto(u,timeout=30000); await p.wait_for_timeout(15000)
        t=" ".join((await p.inner_text("body")).split()); print(r.status,u,p.url,len(t),"::",t[:450],flush=True)
    except Exception as e: print("ERRO",u,str(e)[:150])
async def m():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(channel="chrome")
        us=[f"https://pesquisa.apps.tcu.gov.br/doc/acordao-completo/{a}/Plen%C3%A1rio" for a in "1008/2025 1100/2025 1564/2025 1855/2025 214/2025 2666/2025 28/2026".split()]
        us+=["https://portal.stf.jus.br/jurisprudenciaRepercussao/verAndamentoProcesso.asp?incidente=6600698&numeroProcesso=1428742&classeProcesso=ARE&numeroTema=1260"]
        await asyncio.gather(*[f(b,u) for u in us])
asyncio.run(m())
P
python3 t.py; wait; echo "=== TCMGO"; cat a.txt
