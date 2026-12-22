"""Vigia semanal do site: páginas próprias, links oficiais (consultas e biblioteca) e atualização das publicações.

Só é tratado como falha o que exige correção: página própria fora do ar, link inexistente (404/410)
ou publicações paradas. Recusas e demoras de órgãos públicos ficam apenas no registro, porque muitos
bloqueiam acessos automáticos vindos de fora do Brasil.
"""

import html
import json
import re
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

SITE = "https://talamante-adv.com.br/"
DIAS_SEM_NOVIDADE = 15
# Órgãos em que a data é a da publicação; nos demais é a da coleta e nada indicaria.
ORGAOS_COM_DATA_REAL = {"TCU", "STJ", "TCE-SP", "PNCP"}
AGENTE = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"


def consultar(url, tentativas=3):
    """Devolve (código HTTP ou None, detalhe). O curl garante o limite total de tempo por tentativa."""
    codigo, detalhe = None, "sem tentativa"
    for tentativa in range(tentativas):
        if tentativa:
            time.sleep(5)
        r = subprocess.run(
            ["curl", "-sSL", "-o", "/dev/null", "--max-time", "20", "-A", AGENTE,
             "-H", "Accept-Language: pt-BR", "-w", "%{http_code} %{url_effective}", url],
            capture_output=True, text=True)
        numero, _, final = r.stdout.partition(" ")
        codigo = int(numero or 0) or None
        detalhe = final if r.returncode == 0 else r.stderr.strip()
        if codigo == 200:
            break
    return codigo, detalhe


def main():
    falhas, avisos = [], []

    paginas = [p.name for p in sorted(Path(".").glob("*.html"))]
    nomes = ["", *paginas, "links-publicacoes.json", "sitemap.xml"]
    with ThreadPoolExecutor(4) as grupo:
        respostas = list(grupo.map(consultar, [SITE + n for n in nomes]))
    for nome, (codigo, detalhe) in zip(nomes, respostas):
        print(f"site  {codigo}  {nome or 'página inicial'}")
        if codigo != 200:
            falhas.append(f"Página do site com problema: {SITE + nome} ({codigo or detalhe})")

    links = {}
    for pagina, nome in (("consultas-oficiais.html", "Consultas Oficiais"),
                         ("conteudos-Legislacao-e-Jurisprudencia.html", "Legislação e Jurisprudência")):
        texto = Path(pagina).read_text(encoding="utf-8")
        for url in re.findall(r'<li>\s*<a[^>]*?href="(https?://[^"]+)"', texto):
            links.setdefault(html.unescape(url), nome)
    with ThreadPoolExecutor(6) as grupo:
        respostas = list(grupo.map(lambda u: consultar(u, tentativas=2), links))
    for url, (codigo, detalhe) in zip(links, respostas):
        print(f"link  {codigo}  {url}  {detalhe}")
        if codigo in (404, 410):
            falhas.append(f"Link inexistente em {links[url]}: {url}")
        elif codigo != 200:
            avisos.append(f"{url} ({codigo or detalhe})")

    itens = json.loads(Path("links-publicacoes.json").read_text(encoding="utf-8"))
    datas = [i["published_at"] for i in itens if i.get("source") in ORGAOS_COM_DATA_REAL]
    dias = (date.today() - date.fromisoformat(max(datas))).days if datas else None
    print(f"publicações: {len(itens)} itens; mais recente há {dias} dia(s)")
    if dias is None or dias > DIAS_SEM_NOVIDADE:
        falhas.append(f"Publicações sem novidade há {dias} dias: conferir a rotina diária")

    if avisos:
        print("\nSem confirmação automática (não é falha):", *avisos, sep="\n- ")

    Path("relatorio-vigia.md").write_text(
        "O vigia semanal do site encontrou:\n\n" + "\n".join(f"- {f}" for f in falhas) + "\n"
        if falhas else "", encoding="utf-8")
    print("\nRESULTADO:", "FALHAS\n- " + "\n- ".join(falhas) if falhas else "tudo certo")


if __name__ == "__main__":
    main()
