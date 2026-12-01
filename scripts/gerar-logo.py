"""Gera os SVGs do logo do Quest Log a partir da fonte Star Avenue.

Uso (precisa de Python 3 e do pacote fonttools):
    python scripts/gerar-logo.py caminho/para/staravenue.ttf

A Star Avenue é gratuita só para uso pessoal, então o arquivo da fonte NUNCA entra
no repositório. Este script converte as letras em contornos (paths de SVG): o logo
fica como desenho, e o SVG não depende da fonte para aparecer.

As regras visuais (cores, deslocamento das camadas, contorno, estrela) estão em
docs/identidade-visual.md. Se elas mudarem, mude aqui e rode o script de novo.

Arquivos gerados:
    public/logo.svg        versão completa: cinco camadas e a estrela
    public/logo-barra.svg  versão da barra do app: creme com eco vermelho e ciano
    public/icone.svg       ícone do app: "ql" em três camadas, sobre fundo escuro
    src/app/icon.svg       favicon: "ql" creme com eco vermelho
"""

import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

RAIZ = Path(__file__).resolve().parent.parent

FUNDO = "#08060D"
SUPERFICIE = "#14111C"
BORDA = "#2A2438"
CONTORNO = "#0B0812"
CREME = "#F4EBD0"
FILME = "#FF4D3D"
SERIE = "#FF5CC0"
JOGO = "#2FE3EE"
LIVRO = "#46EE7E"
ESTRELA = "#FFCB2E"


class Fonte:
    def __init__(self, caminho):
        self.ttf = TTFont(caminho)
        self.em = self.ttf["head"].unitsPerEm
        self.cmap = self.ttf.getBestCmap()
        self.glifos = self.ttf.getGlyphSet()
        self.larguras = self.ttf["hmtx"]
        kern = self.ttf["kern"].kernTables[0].kernTable if "kern" in self.ttf else {}
        self.kern = kern

    def caminho(self, texto, x0=0.0, base=0.0):
        """Devolve o atributo d do texto e a caixa (x_min, y_min, x_max, y_max) em coordenadas de SVG."""
        svg = SVGPathPen(self.glifos)
        x = x0
        caixa = [float("inf"), float("inf"), float("-inf"), float("-inf")]
        anterior = None
        for letra in texto:
            nome = self.cmap[ord(letra)]
            if anterior is not None:
                x += self.kern.get((anterior, nome), 0)
            # A fonte usa y para cima; o SVG usa y para baixo.
            transformacao = (1, 0, 0, -1, x, base)
            self.glifos[nome].draw(TransformPen(svg, transformacao))
            limites = BoundsPen(self.glifos)
            self.glifos[nome].draw(limites)
            if limites.bounds:
                xmin, ymin, xmax, ymax = limites.bounds
                caixa[0] = min(caixa[0], x + xmin)
                caixa[1] = min(caixa[1], base - ymax)
                caixa[2] = max(caixa[2], x + xmax)
                caixa[3] = max(caixa[3], base - ymin)
            x += self.larguras[nome][0]
            anterior = nome
        return svg.getCommands(), tuple(caixa)


def numero(valor):
    return f"{valor:.1f}".rstrip("0").rstrip(".")


def camadas(d, cores_e_deslocamentos, contorno_visivel):
    """Desenha as camadas de baixo para cima. O contorno fica atrás do preenchimento
    (paint-order), então a parte visível dele é metade da espessura do traço."""
    partes = []
    for cor, deslocamento in cores_e_deslocamentos:
        partes.append(
            f'<path d="{d}" transform="translate(0 {numero(deslocamento)})" fill="{cor}" '
            f'stroke="{CONTORNO}" stroke-width="{numero(contorno_visivel * 2)}" '
            f'stroke-linejoin="round" paint-order="stroke"/>'
        )
    return "\n    ".join(partes)


def estrela(cx, cy, raio):
    """Estrela de quatro pontas com os lados curvos para dentro."""
    k = raio * 0.13
    return (
        f"M{numero(cx)} {numero(cy - raio)}"
        f"Q{numero(cx + k)} {numero(cy - k)} {numero(cx + raio)} {numero(cy)}"
        f"Q{numero(cx + k)} {numero(cy + k)} {numero(cx)} {numero(cy + raio)}"
        f"Q{numero(cx - k)} {numero(cy + k)} {numero(cx - raio)} {numero(cy)}"
        f"Q{numero(cx - k)} {numero(cy - k)} {numero(cx)} {numero(cy - raio)}Z"
    )


def svg(largura, altura, titulo, corpo, defs=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {numero(largura)} {numero(altura)}" '
        f'role="img" aria-labelledby="titulo">\n'
        f'  <title id="titulo">{titulo}</title>\n'
        f"{defs}"
        f"  {corpo}\n"
        f"</svg>\n"
    )


def logo_completo(fonte):
    em = fonte.em
    d, (xmin, ymin, xmax, ymax) = fonte.caminho("quest log")
    contorno = 0.08 * em
    passos = [(LIVRO, 1.40 * em), (JOGO, 1.05 * em), (SERIE, 0.70 * em), (FILME, 0.35 * em), (CREME, 0)]

    # A estrela fica acima do fim da palavra, na altura das hastes do "t" e do "l".
    raio = 0.22 * em
    cx = xmax - 0.16 * em
    cy = ymin + 0.02 * em

    margem = 0.25 * em
    x0 = xmin - contorno - margem
    y0 = min(ymin, cy - raio) - margem
    x1 = max(xmax, cx + raio) + contorno + margem
    y1 = ymax + 1.40 * em + contorno + margem

    defs = (
        "  <defs>\n"
        '    <filter id="brilho" x="-10%" y="-10%" width="120%" height="120%">\n'
        f'      <feGaussianBlur in="SourceGraphic" stdDeviation="{numero(0.035 * em)}" result="borrado"/>\n'
        '      <feComponentTransfer in="borrado" result="fraco"><feFuncA type="linear" slope="0.55"/></feComponentTransfer>\n'
        '      <feMerge><feMergeNode in="fraco"/><feMergeNode in="SourceGraphic"/></feMerge>\n'
        "    </filter>\n"
        "  </defs>\n"
    )
    corpo = (
        f'<g transform="translate({numero(-x0)} {numero(-y0)})" filter="url(#brilho)">\n'
        f"    {camadas(d, passos, contorno)}\n"
        f'    <path d="{estrela(cx, cy, raio)}" fill="{ESTRELA}"/>\n'
        "  </g>"
    )
    return svg(x1 - x0, y1 - y0, "Quest Log", corpo, defs)


def logo_barra(fonte):
    em = fonte.em
    d, (xmin, ymin, xmax, ymax) = fonte.caminho("quest log")
    contorno = 0.035 * em
    passos = [(JOGO, 0.12 * em), (FILME, 0.06 * em), (CREME, 0)]
    margem = 0.05 * em
    x0 = xmin - contorno - margem
    y0 = ymin - contorno - margem
    x1 = xmax + contorno + margem
    y1 = ymax + 0.12 * em + contorno + margem
    corpo = f'<g transform="translate({numero(-x0)} {numero(-y0)})">\n    {camadas(d, passos, contorno)}\n  </g>'
    return svg(x1 - x0, y1 - y0, "Quest Log", corpo)


def ql_em_quadro(fonte, passos, contorno, titulo, com_borda, folga):
    """Desenha o "ql" centralizado num quadrado escuro de cantos arredondados."""
    em = fonte.em
    d, (xmin, ymin, xmax, ymax) = fonte.caminho("ql")
    maior_deslocamento = max(deslocamento for _, deslocamento in passos)
    largura_texto = xmax - xmin + 2 * contorno
    altura_texto = ymax - ymin + maior_deslocamento + 2 * contorno
    lado = max(largura_texto, altura_texto) * folga
    raio = lado * 0.22
    dx = (lado - largura_texto) / 2 - xmin + contorno
    dy = (lado - altura_texto) / 2 - ymin + contorno
    borda = (
        f' stroke="{BORDA}" stroke-width="{numero(lado * 0.03)}"' if com_borda else ""
    )
    meio = lado * 0.015 if com_borda else 0
    corpo = (
        f'<rect x="{numero(meio)}" y="{numero(meio)}" width="{numero(lado - 2 * meio)}" '
        f'height="{numero(lado - 2 * meio)}" rx="{numero(raio)}" fill="{FUNDO}"{borda}/>\n'
        f'  <g transform="translate({numero(dx)} {numero(dy)})">\n    {camadas(d, passos, contorno)}\n  </g>'
    )
    return svg(lado, lado, titulo, corpo)


def icone(fonte):
    em = fonte.em
    passos = [(JOGO, 0.26 * em), (SERIE, 0.13 * em), (CREME, 0)]
    return ql_em_quadro(fonte, passos, 0.06 * em, "Quest Log", com_borda=False, folga=1.25)


def favicon(fonte):
    em = fonte.em
    passos = [(FILME, 0.12 * em), (CREME, 0)]
    return ql_em_quadro(fonte, passos, 0.06 * em, "Quest Log", com_borda=True, folga=1.16)


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    fonte = Fonte(sys.argv[1])
    saidas = {
        RAIZ / "public" / "logo.svg": logo_completo(fonte),
        RAIZ / "public" / "logo-barra.svg": logo_barra(fonte),
        RAIZ / "public" / "icone.svg": icone(fonte),
        RAIZ / "src" / "app" / "icon.svg": favicon(fonte),
    }
    for caminho, conteudo in saidas.items():
        caminho.parent.mkdir(parents=True, exist_ok=True)
        caminho.write_text(conteudo, encoding="utf-8")
        print(f"gerado: {caminho.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
