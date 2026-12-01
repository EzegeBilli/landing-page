type ArticleBlock =
  | { kind: "paragraph" | "heading"; text: string }
  | { kind: "list"; items: string[] };

export function parseArticleBody(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  for (const section of body.split(/\r?\n\s*\r?\n/)) {
    let paragraph: string[] = [];
    let list: string[] | undefined;
    function flushParagraph() {
      if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }

    for (const line of section.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)) {
      if (line.startsWith("## ")) {
        flushParagraph();
        list = undefined;
        blocks.push({ kind: "heading", text: line.slice(3) });
      } else if (line.startsWith("- ")) {
        flushParagraph();
        if (!list) {
          list = [];
          blocks.push({ kind: "list", items: list });
        }
        list.push(line.slice(2));
      } else {
        list = undefined;
        paragraph.push(line);
      }
    }
    flushParagraph();
  }
  return blocks;
}
