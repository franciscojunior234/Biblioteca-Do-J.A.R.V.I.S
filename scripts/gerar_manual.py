import os
import re
from importlib import import_module
from datetime import datetime


IGNORED_DIRS = {
    ".git",
    "__pycache__",
    ".wwebjs_auth",
    ".wwebjs_cache",
    "node_modules",
    "dist",
    "build",
    "venv",
    "env",
}

IGNORED_FILES = {
    "Manual_Oficial_Agente_Consultor.md",
    "Manual_Tecnico_Oficial_Willian.pdf",
}


def limpar_texto(texto):
    """Remove elementos que atrapalham a leitura do manual consolidado."""
    emoji_pattern = re.compile(
        r"[\U00010000-\U0010ffff]"
        r"|[\u2600-\u27FF]"
        r"|[\u2300-\u23FF]"
        r"|[\u25A0-\u25FF]"
        r"|[\u2190-\u21FF]"
        r"|[\u2000-\u206F]"
        r"|[\u2900-\u297F]"
        r"|[\u2B00-\u2BFF]",
        flags=re.UNICODE,
    )

    texto = emoji_pattern.sub("", texto)
    texto = re.sub(
        r"```[a-zA-Z0-9_-]*\n[\s\S]*?```",
        "\n*[Bloco de codigo omitido para fluidez da leitura arquitetural]*\n",
        texto,
    )
    texto = re.sub(r"> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]", "", texto)
    return texto.strip()


def gerar_arvore(dir_path, ignore_list, prefix=""):
    tree_str = ""

    try:
        items = sorted(os.listdir(dir_path), key=str.lower)
    except PermissionError:
        return ""

    items = [
        item
        for item in items
        if item not in ignore_list
        and item not in IGNORED_FILES
        and not item.startswith(".")
    ]

    for index, item in enumerate(items):
        path = os.path.join(dir_path, item)
        is_last = index == len(items) - 1
        connector = "+-- " if is_last else "|-- "
        tree_str += f"{prefix}{connector}{item}\n"

        if os.path.isdir(path):
            extension = "    " if is_last else "|   "
            tree_str += gerar_arvore(path, ignore_list, prefix + extension)

    return tree_str


def ler_markdown(caminho):
    try:
        with open(caminho, "r", encoding="utf-8") as arquivo:
            return arquivo.read()
    except UnicodeDecodeError:
        with open(caminho, "r", encoding="latin-1") as arquivo:
            return arquivo.read()


def listar_markdowns(root_dir):
    arquivos = []

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = [
            pasta
            for pasta in dirs
            if pasta not in IGNORED_DIRS and not pasta.startswith(".")
        ]

        for file in files:
            if not file.lower().endswith(".md"):
                continue
            if file in IGNORED_FILES or "manual_oficial" in file.lower():
                continue

            caminho_completo = os.path.join(root, file)
            caminho_relativo = os.path.relpath(caminho_completo, root_dir).replace("\\", "/")
            arquivos.append(caminho_relativo)

    return sorted(
        arquivos,
        key=lambda item: (
            0 if "readme" in item.lower() or "leiame" in item.lower() else 1,
            item.lower(),
        ),
    )


def montar_capa(nome_projeto):
    data_geracao = datetime.now().strftime("%d/%m/%Y %H:%M")

    return f"""
<div style="text-align: center; margin-top: 150px;">
    <h1 style="font-size: 32px; color: #2c3e50;">Manual Tecnico e Documentacao de Arquitetura</h1>
    <h2 style="font-size: 24px; color: #34495e;">{nome_projeto}</h2>
    <br><br><br><br>
    <h3 style="font-size: 18px; color: #7f8c8d;">Autor e Responsavel Tecnico</h3>
    <p style="font-size: 22px; font-weight: bold; color: #2c3e50;">Sr. Junior</p>
    <p style="font-size: 14px; color: #555;">Documentacao tecnica gerada automaticamente pelo assistente J.A.R.V.I.S.</p>
    <br><br><br><br><br><br>
    <p style="font-size: 14px; color: #95a5a6;">Gerado em {data_geracao}</p>
</div>

<div style="page-break-after: always;"></div>
"""


def montar_manual(root_dir):
    nome_pasta = os.path.basename(root_dir)
    nome_projeto = nome_pasta.replace("_", " ").replace("-", " ").title()

    print(f"Iniciando documentacao para o projeto: {nome_projeto}")
    print(f"Raiz analisada: {root_dir}")

    print("Mapeando estrutura do sistema...")
    arvore_estrutura = gerar_arvore(root_dir, IGNORED_DIRS)

    conteudo_final = montar_capa(nome_projeto)
    conteudo_final += f"""
# Estrutura e Arquitetura de Diretorios

Abaixo esta o mapeamento automatizado da estrutura atual do sistema `{nome_projeto}`.

```text
{nome_pasta}/
{arvore_estrutura}
```

<div style="page-break-after: always;"></div>
"""

    arquivos_markdown = listar_markdowns(root_dir)

    if not arquivos_markdown:
        conteudo_final += "\n# Documentacao Encontrada\n\nNenhum arquivo Markdown foi encontrado para consolidacao.\n"
        return conteudo_final

    corpo_texto = []

    for arquivo_relativo in arquivos_markdown:
        caminho_absoluto = os.path.join(root_dir, arquivo_relativo)

        print(f"Incluindo documentacao: {arquivo_relativo}")
        texto = limpar_texto(ler_markdown(caminho_absoluto))

        texto = texto.replace("Ronda Virtual", nome_projeto)
        texto = texto.replace("Agente JOTA", nome_projeto)

        titulo = os.path.basename(arquivo_relativo).replace(".md", "").replace("_", " ").title()

        if not texto.startswith("# "):
            corpo_texto.append(f"# {titulo}\n")

        corpo_texto.append(texto)
        corpo_texto.append("\n---\n")

    conteudo_final += "\n" + "\n\n".join(corpo_texto)
    return conteudo_final


def salvar_pdf(conteudo_final, pdf_output_path, nome_projeto):
    try:
        markdown_pdf = import_module("markdown_pdf")
        MarkdownPdf = markdown_pdf.MarkdownPdf
        Section = markdown_pdf.Section
    except ImportError:
        print("Aviso: biblioteca 'markdown-pdf' nao encontrada. Apenas o Markdown foi gerado.")
        print("Para gerar o PDF, instale com: pip install markdown-pdf")
        return False

    pdf = MarkdownPdf(toc_level=0)
    pdf.meta["title"] = f"Manual Tecnico Oficial - {nome_projeto}"
    pdf.meta["author"] = "Sr. Junior"

    partes = conteudo_final.split('<div style="page-break-after: always;"></div>')

    for parte in partes:
        if parte.strip():
            pdf.add_section(Section(parte.strip()))

    pdf.save(pdf_output_path)
    return True


def main():
    root_dir = os.getcwd()
    nome_pasta = os.path.basename(root_dir)
    nome_projeto = nome_pasta.replace("_", " ").replace("-", " ").title()

    md_output_path = os.path.join(root_dir, "Manual_Oficial_Agente_Consultor.md")
    pdf_output_path = os.path.join(root_dir, "Manual_Tecnico_Oficial_Willian.pdf")

    conteudo_final = montar_manual(root_dir)

    with open(md_output_path, "w", encoding="utf-8") as arquivo:
        arquivo.write(conteudo_final)

    print(f"Markdown consolidado gerado com sucesso em: {md_output_path}")
    print("Iniciando conversao para PDF...")

    if salvar_pdf(conteudo_final, pdf_output_path, nome_projeto):
        print(f"PDF oficial gerado com sucesso em: {pdf_output_path}")


if __name__ == "__main__":
    main()
