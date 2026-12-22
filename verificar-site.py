"""Vigia semanal do site: páginas próprias, links das consultas oficiais e atualização das publicações.

Só é tratado como falha o que exige correção: página própria fora do ar, link inexistente (404/410)
ou publicações paradas. Recusas e demoras de órgãos públicos ficam apenas no registro, porque muitos
bloqueiam acessos automáticos vindos de fora do Brasil.
"""

import json
import re
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

SITE = "https://talamante-adv.com.br/"
DIAS_SEM_NOVIDADE = 15
AGENTE = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"


def consultar(url, tentativas=3):
    """Devolve (código HTTP ou None, detalhe)."""
    resposta = (None, "sem tentativa")
    for tentativa in range(tentativas):
        if tentativa:
            time.sleep(10)
        try:
            pedido = urllib.request.Request(url, headers={"User-Agent": AGENTE, "Accept-Language": "pt-BR"})
            with urllib.request.urlopen(pedido, timeout=30) as r:
                return r.status, r.geturl()
        except urllib.error.HTTPError as erro:
            resposta = (erro.code, str(erro.reason))
        except Exception as erro:  # rede, certificado ou tempo esgotado
            resposta = (None, f"{type(erro).__name__}: {erro}")
    return resposta


def main():
    falhas, avisos = [], []

    paginas = [p.name for p in sorted(Path(".").glob("*.html"))]
    for nome in ["", *paginas, "links-publicacoes.json", "sitemap.xml"]:
        codigo, detalhe = consultar(SITE + nome)
        print(f"site  {codigo}  {nome or 'página inicial'}")
        if codigo != 200:
            falhas.append(f"Página do site com problema: {SITE + nome} ({codigo or detalhe})")

    html = Path("consultas-oficiais.html").read_text(encoding="utf-8")
    for url in re.findall(r'<li><a href="(https?://[^"]+)"', html):
        codigo, detalhe = consultar(url, tentativas=2)
        print(f"link  {codigo}  {url}  {detalhe}")
        if codigo in (404, 410):
            falhas.append(f"Link inexistente em Consultas Oficiais: {url}")
        elif codigo != 200:
            avisos.append(f"{url} ({codigo or detalhe})")

    itens = json.loads(Path("links-publicacoes.json").read_text(encoding="utf-8"))
    datas = [i["published_at"] for i in itens if i.get("source") != "MANUAL"]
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
