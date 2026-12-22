T=https://www.tcmgo.tc.br/site
curl -s --max-time 15 http://crt.sectigo.com/SectigoPublicServerAuthenticationCADVR36.crt -o i.crt; openssl x509 -inform der -in i.crt -out i.pem
cat /etc/ssl/certs/ca-certificates.crt i.pem > b.pem
C="curl -sSL --max-time 20 --cacert b.pem -A Mozilla/5.0"
sudo apt-get install -y -q poppler-utils >/dev/null 2>&1 &
$C $T/instrucoes-normativas-resolucoes-normativas-do-tcmgo-2026/ > y.html; sed 's/<[^>]*>/ /g' y.html | tr -s ' \n\t' ' ' | grep -oE 'RN 00?7/(20)?26.{0,900}' | head -1
grep -oE 'href="[^"]*pdf"' y.html | sort -u | grep -i 'rn' 
$C -w '\n%{http_code} ementario\n' $T/ementario-atos-normativos-resolucoes/ | sed 's/<script.*<\/script>//g' | tee e.html | tail -1; grep -oE 'href="[^"]*pdf"' e.html | sort -u | head
wait
for u in $(grep -oE 'href="[^"]*pdf"' y.html | cut -d'"' -f2 | sort -u | grep -iE 'rn[^/]*0?7'); do echo "## $u"; $C $u -o r.pdf; pdftotext -layout r.pdf - | tr -s ' \n' ' ' | grep -oiE '.{60}revog.{400}' | head -5; done
$C $T/wp-content/uploads/2024/09/ac-con-00010-24.pdf -o c.pdf; pdftotext c.pdf - | head -15 | tr '\n' ' '
